import { V86 } from './libv86.mjs';
import { concatBytes, newc } from './newc.mjs';

const KiB = 1024;
const MAX_OUTPUT = 64 * KiB;
const MAX_CACHE = 2 * 1024 * KiB;
const PLAI = 'racket/collects/plai-typed/';
const upstream =
  'https://raw.githubusercontent.com/mflatt/plai-typed/07fd70cdf2678bc27e4d95346a7d5a2906410f99/plai-typed/';
const packageFiles = {
  'main.rkt': '13cb27de6dc886b1922b9cb2add9ca7245c892909e4ed20732dcf118415770f7',
  'untyped.rkt': 'b3be92dc16dd0fe87a2ef1af4290e4e50160fb57c74afdbe15530e083e3d48ab',
  'private/types.rkt': '60b38d8f7a8251b758c6e219975e85d418fb0a3a3a123e66b108a28d6e11381a',
  'private/collapse.rkt': 'ffdcb665e5401c9111fecd9b3165cf24d522e5d9c6320da7830e62df24c72b26',
  'private/fixup-quote.rkt': 'a6726b4521ff2e7b3b68b0349e682984443fa335507496eff253dad3743f0df6',
  'private/s-exp.rkt': '42767fd51aa888bcae648468d9c6048217b2ad7f4888d79f8594b64c01def954',
};
const compiledNames = new Set(
  Object.keys(packageFiles).map((name) => name.replace(/([^/]+)\.rkt$/, 'compiled/$1_rkt.zo')),
);
const decoder = new TextDecoder();
const asset = (name) => new URL(name, import.meta.url);

async function read(url) {
  const response = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (!response.ok) throw new Error('A Racket runtime file could not be downloaded. Try running again.');
  return new Uint8Array(await response.arrayBuffer());
}

async function fetchPackage() {
  return Promise.all(
    Object.entries(packageFiles).map(async ([name, expected]) => {
      const data = await read(upstream + name);
      const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
      if (Array.from(hash, (value) => value.toString(16).padStart(2, '0')).join('') !== expected)
        throw new Error('PLAI-Typed package verification failed.');
      return [PLAI + name, { data }];
    }),
  );
}

const decodeBase64 = (text) => Uint8Array.from(atob(text), (byte) => byte.charCodeAt(0));

function attachConsole(vm, packageEntries) {
  let line = '';
  let exitCode;
  let running = false;
  let compilerError = false;
  let cachePath = '';
  let cacheSize = 0;
  const compiled = new Map();
  const output = [];

  function handleLine(line) {
    if (!running && cachePath) {
      const data = decodeBase64(line);
      cacheSize += data.length;
      if (cacheSize > MAX_CACHE) throw new Error('The PLAI-Typed compiler cache exceeded its size limit.');
      compiled.set(PLAI + cachePath, { data, mtime: 1 });
      cachePath = '';
    } else if (!running && compilerError) {
      const detail = decoder.decode(decodeBase64(line).subarray(0, 4096));
      throw new Error(`PLAI-Typed could not initialize.\n${detail}`);
    } else if (!running && line === 'NOTEBOOK_COMPILER_ERROR') {
      compilerError = true;
    } else if (!running && line.startsWith('NOTEBOOK_CACHE=')) {
      cachePath = line.slice('NOTEBOOK_CACHE='.length);
      if (!compiledNames.has(cachePath) || compiled.has(PLAI + cachePath))
        throw new Error('Unexpected compiler cache response.');
    } else if (!running && line === 'NOTEBOOK_READY') {
      running = true;
      if (compiled.size) {
        const cache = newc([...packageEntries, ...compiled, ['compiler-ready', {}]]);
        postMessage({ type: 'cache', cache }, [cache.buffer]);
      }
      postMessage({ type: 'running' });
    } else if (running && exitCode === undefined && /^NOTEBOOK_EXIT=\d{1,3}$/.test(line)) {
      exitCode = Number(line.slice('NOTEBOOK_EXIT='.length));
    } else if (exitCode !== undefined && output.length < 2) {
      output.push(decodeBase64(line));
    } else if (line === 'NOTEBOOK_END' && output.length === 2) {
      const [stdout, stderr] = output;
      const length = stdout.length + stderr.length;
      const errorText = decoder.decode(stderr.subarray(0, Math.max(0, MAX_OUTPUT - stdout.length)));
      let error = null;
      if (length > MAX_OUTPUT) error = 'Output exceeded the 64 KiB limit.';
      else if (exitCode === 153) error = 'A file exceeded the guest file-size limit.';
      else if (exitCode === 137 || (exitCode !== 0 && /^out of memory[ \t]*\r?\n/i.test(errorText)))
        error = 'The program exceeded the available resources.';
      postMessage({
        type: 'result',
        exitCode,
        stdout: decoder.decode(stdout.subarray(0, MAX_OUTPUT)),
        stderr: errorText,
        error,
      });
    }
  }

  vm.add_listener('serial0-output-byte', (byte) => {
    try {
      if (byte === 10) {
        handleLine(line.endsWith('\r') ? line.slice(0, -1) : line);
        line = '';
      } else if (line.length >= (MAX_CACHE * 4) / 3) {
        throw new Error('The Racket guest exceeded its response size limit.');
      } else {
        line += String.fromCharCode(byte);
      }
    } catch (error) {
      postMessage({ type: 'error', message: error.message });
      vm.stop();
    }
  });
}

async function run({ source, cache }) {
  if (typeof source !== 'string' || new TextEncoder().encode(source).length > 64 * KiB)
    throw new Error('The source limit is 64 KiB.');
  const [kernel, bios, vga, image, packageEntries] = await Promise.all([
    read(asset('kernel.bin')),
    read(asset('bios.bin')),
    read(asset('vgabios.bin')),
    read(asset('guest.gz')),
    cache ? [] : fetchPackage(),
  ]);
  const program = newc([['program.rkt', { data: source }], ...packageEntries]);
  const padding = new Uint8Array(-image.length & 3);
  const initrd = concatBytes(cache ? [image, padding, cache, program] : [image, padding, program]);
  const vm = new V86({
    wasm_path: asset('v86.wasm').href,
    bios: { buffer: bios.buffer },
    vga_bios: { buffer: vga.buffer },
    bzimage: { buffer: kernel.buffer },
    initrd: { buffer: initrd.buffer },
    cmdline: 'console=ttyS0,115200 loglevel=0 pci=off rdinit=/notebook-init panic=-1',
    memory_size: 256 * 1024 * 1024,
    vga_memory_size: 1024 * 1024,
    disable_keyboard: true,
    disable_mouse: true,
    disable_speaker: true,
  });
  // With no relay, file system, or disk adapter, the guest only receives in-memory boot data.
  attachConsole(vm, packageEntries);
  vm.add_listener('emulator-ready', () => vm.run());
}

addEventListener(
  'message',
  ({ data }) => {
    run(data).catch((error) => postMessage({ type: 'error', message: error.message }));
  },
  { once: true },
);
