import {priorAsset30} from './donghai-wave10-history.mjs';
import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
const pub='public/local-scene/donghai/',sha=b=>createHash('sha256').update(b).digest('hex');
export const w29=JSON.parse(fs.readFileSync(new URL('./fixtures/donghai-w29/runtime-proof.json',import.meta.url),'utf8'));
export const priorAsset=(file)=>{const r=Object.values(w29.regions).find(x=>x.file===file),now=priorAsset30(file);if(!r)return now;assert.equal(sha(now),r.newSHA);const oldHeader=fs.readFileSync(new URL(r.oldHeader,import.meta.url));assert.equal(sha(oldHeader),r.oldHeaderSHA);const start=now.readUInt32LE(12)+28,bin=now.subarray(start,start+r.oldBINBytes);assert.equal(sha(bin),r.oldBINSHA);const raw=Buffer.concat([oldHeader,bin]);assert.equal(raw.length,r.oldBytes);assert.equal(sha(raw),r.oldSHA);return raw;};
export const priorRevision=(file,actual)=>{const r=Object.values(w29.regions).find(x=>x.file===file);return r?r.oldSHA.slice(0,20):actual;};
