import fs from'node:fs';import assert from'node:assert/strict';import{createHash}from'node:crypto';import{gunzipSync}from'node:zlib';
const root='public/local-scene/donghai/',archive='tests/fixtures/donghai-w35/',read=f=>fs.readFileSync(f),H=b=>createHash('sha256').update(b).digest('hex'),prior='a42c1fe270ef0eb66dc5af26cbe831cbc0f30689a7920d57b200f16a508d643a',next='b6b1f8ad29730baebae8e598ab2e7815e7bc0853749c4b4cce16171af30d9261';let saved;
export function inverseCompactTransit(compact,head){
 assert.equal(H(compact),next);assert.equal(compact.readUInt32LE(8),compact.length);const bEnd=28+compact.readUInt32LE(12);assert.equal(head.length,28+head.readUInt32LE(12));const out=Buffer.alloc(head.readUInt32LE(head.length-8)),raw=compact.subarray(bEnd),old=JSON.parse(head.subarray(20,-8)),now=JSON.parse(compact.subarray(20,bEnd-8));assert.equal(old.bufferViews.length,2436);assert.equal(now.bufferViews.length,old.bufferViews.length);assert.equal(old.buffers[0].byteLength,out.length);assert.equal(now.buffers[0].byteLength,raw.length);
 const hide=v=>Object.fromEntries(Object.entries(v).filter(([k])=>k!=='byteOffset'));
 for(let i=0;i<old.bufferViews.length;i++){const a=old.bufferViews[i],b=now.bufferViews[i],oa=a.byteOffset??0,ob=b.byteOffset??0;assert.deepEqual(hide(a),hide(b));assert(oa>=0&&ob>=0&&oa+a.byteLength<=out.length&&ob+b.byteLength<=raw.length);assert.equal(raw.copy(out,oa,ob,ob+b.byteLength),b.byteLength);}
 const original=Buffer.concat([head,out]);assert.equal(original.length,16386076);assert.equal(H(original),prior);return original;
}
export function rawW33(f){if(f===root+'names.json')return read(archive+'old-w33-names.json');if(f==='public/sw.js')return read(archive+'old-w33-sw.js');if(f===root+'transit.glb'){return saved??=inverseCompactTransit(read(f),gunzipSync(read(archive+'transit-old-header.bin.gz')))}return read(f)}

// Reconstruct exact prior public transit bytes using immutable headers and recovered W33 BIN prefix.
export function historicalTransitReleases(){
 const rows=JSON.parse(read(archive+'transit-history.json')),old=rawW33(root+'transit.glb'),bin=old.subarray(28+old.readUInt32LE(12));
 return rows.map(r=>{const stored=read(r.header),head=r.gzip?gunzipSync(stored):stored;assert.equal(H(head),r.headerSHA);const bytes=Buffer.concat([head,bin.subarray(0,r.binBytes)]);assert.equal(bytes.length,r.bytes);assert.equal(H(bytes),r.sha256);assert.equal(r.rev,r.sha256.slice(0,20));return {...r,bytes};});
}
