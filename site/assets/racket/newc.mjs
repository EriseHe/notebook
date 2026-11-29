const encoder = new TextEncoder();

export function concatBytes(parts) {
  const bytes = new Uint8Array(parts.reduce((size, part) => size + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    bytes.set(part, offset);
    offset += part.length;
  }
  return bytes;
}

// Linux initramfs accepts concatenated newc archives, including after a gzip member.
export function newc(entries) {
  const parts = [];
  let inode = 0;
  function write(name, { data = '', mode = 0o100644, major = 0, minor = 0, mtime = 0 }) {
    const filename = encoder.encode(name + '\0');
    const content = typeof data === 'string' ? encoder.encode(data) : data;
    const header = encoder.encode(
      '070701' +
        [++inode, mode, 0, 0, 1, mtime, content.length, 0, 0, major, minor, filename.length, 0]
          .map((number) => number.toString(16).padStart(8, '0'))
          .join(''),
    );
    parts.push(
      header,
      filename,
      new Uint8Array(-(header.length + filename.length) & 3),
      content,
      new Uint8Array(-content.length & 3),
    );
  }

  const directories = new Set();
  for (const [name, entry] of entries) {
    const segments = name.split('/');
    let parent = '';
    for (const segment of segments.slice(0, -1)) {
      parent = parent ? parent + '/' + segment : segment;
      if (!directories.has(parent)) {
        write(parent, { mode: 0o40755 });
        directories.add(parent);
      }
    }
    if ((entry.mode & 0o170000) === 0o040000) directories.add(name);
    write(name, entry);
  }
  write('TRAILER!!!', { mode: 0 });
  return concatBytes(parts);
}
