function writeU16(view, offset, value) { view.setUint16(offset, value, true); }
function writeU32(view, offset, value) { view.setUint32(offset, value >>> 0, true); }

/** Create a dependency-free ZIP archive with stored (uncompressed) entries. */
export function makeStoredZip(files, { TextEncoderClass = globalThis.TextEncoder, BlobClass = globalThis.Blob } = {}) {
  if (!Array.isArray(files)) throw new TypeError('files must be an array');
  if (!TextEncoderClass || !BlobClass) throw new TypeError('TextEncoder and Blob are required');
  if (files.length > 0xffff) throw new RangeError('ZIP supports at most 65535 files');
  const encoder = new TextEncoderClass();
  const parts = [];
  const central = [];
  let offset = 0;
  for (const file of files) {
    const name = encoder.encode(String(file.name));
    const data = typeof file.text === 'string' ? encoder.encode(file.text) : file.data;
    if (!(data instanceof Uint8Array)) throw new TypeError(`ZIP entry ${file.name} needs text or Uint8Array data`);
    if (name.length > 0xffff) throw new RangeError(`ZIP entry name too long: ${file.name}`);
    const crc = crc32(data);
    const header = new Uint8Array(30 + name.length);
    const local = new DataView(header.buffer);
    writeU32(local, 0, 0x04034b50); writeU16(local, 4, 20); writeU16(local, 6, 0x0800); writeU32(local, 14, crc);
    writeU32(local, 18, data.length); writeU32(local, 22, data.length); writeU16(local, 26, name.length);
    header.set(name, 30); parts.push(header, data);
    const record = new Uint8Array(46 + name.length);
    const directory = new DataView(record.buffer);
    writeU32(directory, 0, 0x02014b50); writeU16(directory, 4, 20); writeU16(directory, 6, 20); writeU16(directory, 8, 0x0800);
    writeU32(directory, 16, crc); writeU32(directory, 20, data.length); writeU32(directory, 24, data.length);
    writeU16(directory, 28, name.length); writeU32(directory, 42, offset); record.set(name, 46);
    central.push(record); offset += header.length + data.length;
  }
  const directorySize = central.reduce((sum, record) => sum + record.length, 0);
  const end = new Uint8Array(22); const footer = new DataView(end.buffer);
  writeU32(footer, 0, 0x06054b50); writeU16(footer, 8, files.length); writeU16(footer, 10, files.length);
  writeU32(footer, 12, directorySize); writeU32(footer, 16, offset);
  return new BlobClass([...parts, ...central, end], { type:'application/zip' });
}

export function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (~crc) >>> 0;
}
