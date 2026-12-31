import { isDeepStrictEqual } from 'node:util';
import { deflateRawSync } from 'node:zlib';

// Only constant exports without object aliasing can make this round trip safely.
// Production uses the same small synchronous decoder for every language and route.
export function packedStaticModule(namespace, decoder = import.meta.resolve('fflate')) {
  const data = { ...namespace };
  const seen = new WeakSet();
  function check(value) {
    if (!value || typeof value !== 'object') return;
    if (seen.has(value) || !Object.isExtensible(value)) throw Error('Shared or frozen data must not be packed');
    seen.add(value);
    for (const child of Object.values(value)) check(child);
  }
  check(data);
  const raw = Buffer.from(JSON.stringify(data), 'utf8');
  if (!isDeepStrictEqual(data, JSON.parse(raw.toString('utf8')))) throw Error('Non-JSON data must not be packed');
  const packed = deflateRawSync(raw, { level: 9 }).toString('base64');
  const exports = Object.keys(data).map(k => {
    if (!/^[A-Za-z_$][\w$]*$/.test(k)) throw Error('Unexpected named export');
    return 'export const ' + k + '=data[' + JSON.stringify(k) + '];';
  });
  const source = [
    'import {inflateSync} from ' + JSON.stringify(decoder) + ';',
    'const encoded=' + JSON.stringify(packed) + ';',
    'const bytes=Uint8Array.fromBase64 ? Uint8Array.fromBase64(encoded) : (()=>{',
    '  const text=atob(encoded),buf=new Uint8Array(text.length);',
    '  for(let i=0;i<text.length;i++) buf[i]=text.charCodeAt(i);',
    '  return buf;',
    '})();',
    'const out=inflateSync(bytes);',
    'if(out.length!==' + raw.length + ') throw Error("Data length");',
    'const data=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(out));',
    ...exports,
  ].join('\n');
  return { source, rawBytes:raw.length, encodedBytes:Buffer.byteLength(source), exports:exports.length };
}

