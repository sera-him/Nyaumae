/**
 * 最小 numpy .npz 读取器：ZIP（deflate/存储）里装 .npy 数组。
 * 本站的浏览器端小模型（CharLSTM / Nyau-GPT）共用，避免重复实现。
 */

export class NpzError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NpzError';
  }
}

export interface NpyArray {
  descr: string;
  shape: number[];
  data: Float32Array | Uint8Array;
}

export interface ZipEntry {
  name: string;
  method: number;
  compressedSize: number;
  localOffset: number;
}

function readU16(view: DataView, offset: number): number {
  return view.getUint16(offset, true);
}

function readU32(view: DataView, offset: number): number {
  return view.getUint32(offset, true);
}

export function parseZipEntries(buffer: ArrayBuffer): ZipEntry[] {
  const view = new DataView(buffer);
  const length = buffer.byteLength;
  let eocd = -1;
  for (let offset = length - 22; offset >= Math.max(0, length - 22 - 0xffff); offset -= 1) {
    if (readU32(view, offset) === 0x06054b50) {
      eocd = offset;
      break;
    }
  }
  if (eocd < 0) throw new NpzError('模型文件不是有效的 zip 包。');
  const total = readU16(view, eocd + 10);
  let cursor = readU32(view, eocd + 16);
  const entries: ZipEntry[] = [];
  for (let index = 0; index < total; index += 1) {
    if (cursor < 0 || cursor + 46 > length) throw new NpzError('模型包目录损坏。');
    if (readU32(view, cursor) !== 0x02014b50) throw new NpzError('模型包目录损坏。');
    const method = readU16(view, cursor + 10);
    const compressedSize = readU32(view, cursor + 20);
    const nameLength = readU16(view, cursor + 28);
    const extraLength = readU16(view, cursor + 30);
    const commentLength = readU16(view, cursor + 32);
    const localOffset = readU32(view, cursor + 42);
    const dirEnd = cursor + 46 + nameLength + extraLength + commentLength;
    if (dirEnd > length) throw new NpzError('模型包目录损坏。');
    const name = new TextDecoder().decode(new Uint8Array(buffer, cursor + 46, nameLength));
    entries.push({ name, method, compressedSize, localOffset });
    cursor = dirEnd;
  }
  return entries;
}

async function inflateRaw(bytes: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'undefined') {
    throw new NpzError('当前浏览器不支持解压模型文件，请更新浏览器，或改用本地安装包。');
  }
  const copy = bytes.slice();
  const stream = new Blob([copy]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export async function extractEntry(buffer: ArrayBuffer, entry: ZipEntry): Promise<Uint8Array> {
  const view = new DataView(buffer);
  if (entry.localOffset < 0 || entry.localOffset + 30 > buffer.byteLength) throw new NpzError('模型包目录损坏。');
  const nameLength = readU16(view, entry.localOffset + 26);
  const extraLength = readU16(view, entry.localOffset + 28);
  const start = entry.localOffset + 30 + nameLength + extraLength;
  if (start + entry.compressedSize > buffer.byteLength) throw new NpzError('模型包目录损坏。');
  const raw = new Uint8Array(buffer, start, entry.compressedSize);
  if (entry.method === 0) return raw.slice();
  if (entry.method === 8) return inflateRaw(raw);
  throw new NpzError(`不支持的压缩方式：${entry.method}`);
}

function parseHeader(header: string): { descr: string; shape: number[]; fortran: boolean } {
  const descr = /'descr':\s*'([^']+)'/.exec(header)?.[1] ?? '';
  const shapeText = /'shape':\s*\(([^)]*)\)/.exec(header)?.[1] ?? '';
  const fortran = /'fortran_order':\s*True/.test(header);
  const shape = shapeText.split(',').map((part) => part.trim()).filter(Boolean).map(Number);
  return { descr, shape, fortran };
}

export function parseNpy(bytes: Uint8Array): NpyArray {
  if (bytes[0] !== 0x93 || bytes[1] !== 0x4e || bytes[2] !== 0x55 || bytes[3] !== 0x4d || bytes[4] !== 0x50 || bytes[5] !== 0x59) {
    throw new NpzError('模型数组格式不正确。');
  }
  const major = bytes[6];
  const headerLength = major === 1 ? readU16(new DataView(bytes.buffer, bytes.byteOffset), 8) : readU32(new DataView(bytes.buffer, bytes.byteOffset), 8);
  const headerStart = major === 1 ? 10 : 12;
  const header = new TextDecoder('latin1').decode(bytes.subarray(headerStart, headerStart + headerLength));
  const { descr, shape, fortran } = parseHeader(header);
  if (fortran) throw new NpzError('暂不支持 Fortran 顺序的权重。');
  const dataStart = headerStart + headerLength;
  const count = shape.reduce((total, value) => total * value, 1);

  if (descr === '<f4' || descr === '|f4') {
    return { descr, shape, data: new Float32Array(bytes.slice(dataStart, dataStart + count * 4).buffer) };
  }
  if (descr.startsWith('<U')) {
    const width = Number(/^<U(\d+)$/.exec(descr)?.[1] ?? 0);
    if (!width) throw new NpzError('词表数据格式不正确。');
    return { descr, shape, data: bytes.slice(dataStart, dataStart + count * width * 4) };
  }
  throw new NpzError(`暂不支持的数据类型：${descr}`);
}

export function decodeUcs4(bytes: Uint8Array): string {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const total = Math.floor(bytes.byteLength / 4);
  const parts: string[] = [];
  for (let start = 0; start < total; start += 4096) {
    const end = Math.min(start + 4096, total);
    const codes: number[] = [];
    for (let index = start; index < end; index += 1) codes.push(view.getUint32(index * 4, true));
    parts.push(String.fromCodePoint(...codes));
  }
  return parts.join('');
}

export function arrayOf(entry: NpyArray): Float32Array {
  if (!(entry.data instanceof Float32Array)) throw new NpzError('权重类型不正确。');
  return entry.data;
}
