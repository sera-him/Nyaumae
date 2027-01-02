import{rawW33}from'./donghai-wave14-history.mjs';
import fs from'node:fs';import assert from'node:assert/strict';import{createHash}from'node:crypto';
const root='public/local-scene/donghai/',dir='tests/fixtures/donghai-w33/',read=rawW33,h=b=>createHash('sha256').update(b).digest('hex'),cs=JSON.parse(read(dir+'prior-contract.json')),cache=new Map;
export const changed33=new Set(['transit.glb',...Object.values(cs).map(c=>c.file)]);
export function priorAsset33(f){if(cache.has(f))return cache.get(f);const b=read(root+f),c=Object.values(cs).find(c=>c.file===f);if(!c)return b;assert.equal(h(b),c.newSHA);const hdr=read(c.oldHeader),n=b.readUInt32LE(12),oldBin=b.subarray(n+28,n+28+c.oldBINBytes);assert.equal(h(hdr),c.oldHeaderSHA);assert.equal(h(oldBin),c.oldBINSHA);const old=Buffer.concat([hdr,oldBin]);assert.equal(old.length,c.oldBytes);assert.equal(h(old),c.oldSHA);cache.set(f,old);return old}
export function rawW32(f){if(f===root+'names.json')return read(dir+'old-w32-names.json');if(f==='public/sw.js')return read(dir+'old-w32-sw.js');if(f.startsWith(root)&&changed33.has(f.slice(root.length)))return priorAsset33(f.slice(root.length));return read(f)}
