import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import tar from 'tar-stream';
import xz from 'xz-decompress';
import { newc } from '../assets/racket/newc.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const toolDir = path.join(root, '.tools', 'racket-downloads');
const debian = 'https://deb.debian.org/debian/pool/main/';
const bios = 'https://raw.githubusercontent.com/copy/v86/3d290f2fcdde31e41a70374fc87fc6ba19bc6849/bios/';

// Debian snapshot file IDs keep these inputs available when a mirror rotates them out.
const sources = {
  'debian-linux.deb': [
    debian + 'l/linux/linux-image-6.1.0-50-686-unsigned_6.1.176-1_i386.deb',
    '66da497253e9515b8101b7c94cf06a44574e63891cb29a323cf597de069e81d0',
    '01cc191fdf41d23f5a8a4ebe717b58197a2e9d3e',
  ],
  'racket79.deb': [
    debian + 'r/racket/racket_7.9+dfsg1-2_i386.deb',
    '15fe448dc6b8aabc686f3b846f600ca13d2b940a467c1cc396bff63d6d6f5010',
    'fe36e9f6e17b2355ce2f3dc3ed6582754af6e725',
  ],
  'racket79-common.deb': [
    debian + 'r/racket/racket-common_7.9+dfsg1-2_all.deb',
    'eecb46a93f15c87745e299d472521e22837d351e5c529c3f3b39b89788df13c0',
    '5e1eba6d9c642cf217e9e5a8e2e1e678a126f252',
  ],
  'libc6.deb': [
    debian + 'g/glibc/libc6_2.36-9+deb12u14_i386.deb',
    '76b12e06be66ec3fc2c1791d7d8cf34c2b828ed210e3913feeeb8edc9688f820',
    '44d5d3629a2d9c82d393eed374215c8d0c524483',
  ],
  'libgcc.deb': [
    debian + 'g/gcc-12/libgcc-s1_12.2.0-14+deb12u1_i386.deb',
    '56b95a550b342418f6c4765d5c9b08df2c7167134767e44f1f1bc82ced363ece',
    'f262242596b1ceb6e712e4c20d46a41d05323a5b',
  ],
  'libffi.deb': [
    debian + 'libf/libffi/libffi7_3.3-6_i386.deb',
    '5a0648df38b9b4228f25de2d7c28288a4743425bcb1a907398200b1a5a73a7af',
    'f1d440b4d0552ff0692822b80bdc6d6f42e80850',
  ],
  'busybox.deb': [
    debian + 'b/busybox/busybox-static_1.35.0-4+deb12u1+b1_i386.deb',
    '725ef9e6fbac4ab79b353165b05005e8c140d6e42177ebbc202ff1e13ded8b7c',
    'd6dba27d7ab2009d8f0c280f1931e544140a724e',
  ],
  'bios.bin': [bios + 'seabios.bin', '73e3f359102e3a9982c35fce98eb7cd08f18303ac7f1ba6ebfbe6cdc1c244d98'],
  'vgabios.bin': [bios + 'vgabios.bin', 'a4bc0d80cc3ca028c73dafa8fee396b8d054ce87ebd8abfbd31b06b437607880'],
};

const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');

async function download(name) {
  const [url, expected, snapshot] = sources[name];
  const filename = path.join(toolDir, name);
  const cached = await fs.readFile(filename).catch((error) => {
    if (error.code !== 'ENOENT') throw error;
    return null;
  });
  if (cached && digest(cached) === expected) return cached;
  for (const source of [url, snapshot && `https://snapshot.debian.org/file/${snapshot}`].filter(Boolean)) {
    const response = await fetch(source, { signal: AbortSignal.timeout(90000) }).catch(() => null);
    if (!response?.ok) continue;
    const bytes = Buffer.from(await response.arrayBuffer());
    if (digest(bytes) !== expected) throw new Error(`Racket runtime checksum mismatch for ${name}`);
    await fs.writeFile(filename, bytes);
    return bytes;
  }
  throw new Error(`Could not download the pinned Racket runtime input ${name}`);
}

function debTar(deb) {
  for (let offset = 8; offset + 60 <= deb.length;) {
    const size = Number(deb.toString('ascii', offset + 48, offset + 58));
    const start = offset + 60;
    if (deb.toString('ascii', offset, offset + 16).trim() === 'data.tar.xz')
      return new Blob([deb.subarray(start, start + size)]).stream();
    offset = start + size + (size % 2);
  }
  throw new Error('Expected data.tar.xz inside the verified Debian package');
}

async function extractDeb(deb, select, entries) {
  const unpack = tar.extract();
  const stream = new xz.XzReadableStream(debTar(deb));
  unpack.end(Buffer.from(await new Response(stream).arrayBuffer()));
  for await (const entry of unpack) {
    const header = entry.header;
    const name = select(header.name.replace(/^\.\//, ''));
    if (!name || header.type === 'directory') {
      entry.resume();
      continue;
    }
    if (header.type === 'symlink') {
      entries.set(name, { data: header.linkname, mode: 0o120777 });
      entry.resume();
      continue;
    }
    if (header.type !== 'file') throw new Error(`Unexpected archive entry type for ${name}`);
    const chunks = [];
    for await (const chunk of entry) chunks.push(chunk);
    entries.set(name, { data: Buffer.concat(chunks), mode: 0o100000 | header.mode });
  }
}

function racketLibrary(name) {
  const relative = name.replace(/^usr\/share\/racket\//, '');
  if (relative.startsWith('collects/')) return 'racket/' + relative;
  if (relative.startsWith('pkgs/plai-lib/')) return 'racket/collects/plai/' + relative.slice(14);
  if (/^pkgs\/(?:scheme-lib|srfi-lite-lib)\/(?:scheme|srfi)\//.test(relative))
    return 'racket/collects/' + relative.split('/').slice(2).join('/');
  return null;
}

async function assembleRuntime() {
  await fs.mkdir(toolDir, { recursive: true });
  const guest = (await fs.readFile(new URL('./guest.sh', import.meta.url), 'utf8')).replace(/\r\n/g, '\n');
  const source = await fs.readFile(fileURLToPath(import.meta.url), 'utf8');
  const archiveWriter = await fs.readFile(new URL('../assets/racket/newc.mjs', import.meta.url), 'utf8');
  const key = digest(
    [guest, source, archiveWriter].map((value) => value.replace(/\r\n/g, '\n')).join('\0'),
  ).slice(0, 16);
  const kernel = path.join(toolDir, `kernel-${key}.bin`);
  const initrd = path.join(toolDir, `guest-${key}.gz`);
  const [seabios, vgabios] = await Promise.all([download('bios.bin'), download('vgabios.bin')]);
  const cached = await Promise.all([fs.readFile(kernel), fs.readFile(initrd)]).catch(() => null);
  if (cached) return { kernel: cached[0], initrd: cached[1], seabios, vgabios };

  const names = [
    'debian-linux.deb',
    'racket79.deb',
    'racket79-common.deb',
    'libc6.deb',
    'libgcc.deb',
    'libffi.deb',
    'busybox.deb',
  ];
  const [linux, racket, libraries, libc, libgcc, libffi, busybox] = await Promise.all(names.map(download));
  const entries = new Map();
  await extractDeb(linux, (name) => name === 'boot/vmlinuz-6.1.0-50-686' && 'linux', entries);
  const bzimage = entries.get('linux')?.data;
  if (!bzimage) throw new Error('The guest kernel is missing');
  entries.clear();

  await extractDeb(racket, (name) => name === 'usr/bin/racket' && 'racket/bin/racket', entries);
  await extractDeb(libraries, racketLibrary, entries);
  for (const library of [libc, libgcc, libffi]) {
    await extractDeb(
      library,
      (name) =>
        /^(lib|usr\/lib)\/(?:i386-linux-gnu\/)?(?:lib[^/]+\.so(?:\.[0-9]+)*|ld-linux\.so\.2)$/.test(name) &&
        name,
      entries,
    );
  }
  await extractDeb(busybox, (name) => name === 'bin/busybox' && name, entries);
  entries.set('bin/sh', { mode: 0o120777, data: 'busybox' });
  entries.set('dev/console', { mode: 0o20600, major: 5, minor: 1 });
  entries.set('dev/null', { mode: 0o20666, major: 1, minor: 3 });
  entries.set('dev/urandom', { mode: 0o20666, major: 1, minor: 9 });
  entries.set('dev/ttyS0', { mode: 0o20600, major: 4, minor: 64 });
  entries.set('etc/passwd', {
    data: 'root:x:0:0:root:/root:/bin/sh\nnobody:x:65534:65534:nobody:/work:/bin/sh\n',
  });
  entries.set('etc/group', { data: 'root:x:0:\nnogroup:x:65534:\n' });
  entries.set('proc', { mode: 0o40755 });
  entries.set('work', { mode: 0o40755 });
  entries.set('tmp', { mode: 0o120777, data: '/work' });
  entries.set('output', { mode: 0o40700 });
  entries.set('notebook-init', { mode: 0o100755, data: guest });
  const image = gzipSync(newc(entries), { level: 1 });
  await fs.writeFile(kernel, bzimage);
  await fs.writeFile(initrd, image);
  return { kernel: bzimage, initrd: image, seabios, vgabios };
}

let build;
export async function emitRacketRuntime(write, copy) {
  const runtime = await (build ??= assembleRuntime().catch((error) => {
    build = undefined;
    throw error;
  }));
  const dir = 'assets/racket';
  const v86 = path.join(root, 'node_modules', 'v86');
  await Promise.all([
    write(`${dir}/kernel.bin`, runtime.kernel),
    write(`${dir}/guest.gz`, runtime.initrd),
    write(`${dir}/bios.bin`, runtime.seabios),
    write(`${dir}/vgabios.bin`, runtime.vgabios),
    copy(path.join(v86, 'LICENSE'), `${dir}/v86-LICENSE.txt`),
    ...['libv86.mjs', 'v86.wasm', 'v86-fallback.wasm'].map((name) =>
      copy(path.join(v86, 'build', name), `${dir}/${name}`),
    ),
  ]);
}
