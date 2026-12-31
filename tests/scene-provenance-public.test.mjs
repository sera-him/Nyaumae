/** Public reproducible gate. The original source-file line audit is a separate local-only gate.
 * This test checks all public records, original published scene data and actual published novel lines.
 * It does not claim to reconstruct or access the private evidence files.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const root = process.cwd();
const raw = readFileSync(resolve(root,'src/data/generated/easterEggProvenance.json'),'utf8');
const ui = JSON.parse(raw);
const chunk = JSON.parse(readFileSync(resolve(root,'public/local-scene/details/undetermined__pending.json'),'utf8'));
const novelLines = readFileSync(resolve(root,'public/stories-content/little-girl-in-giant-country.txt'),'utf8').split(/\r?\n/);
const original = new Map(chunk.entries.map(e=>[e.id,e]));
test('all 140 public provenance records preserve unique original IDs and A/B/C counts',()=>{
  assert.equal(ui.records.length,140);assert.equal(original.size,140);
  assert.equal(new Set(ui.records.map(r=>r.id)).size,140);
  assert.deepEqual(new Set(ui.records.map(r=>r.id)),new Set(original.keys()));
  assert.deepEqual(ui.summary.counts,{A:3,B:52,C:85});
  assert.deepEqual(Object.fromEntries(['A','B','C'].map(c=>[c,ui.records.filter(r=>r.category===c).length])),ui.summary.counts);
  assert.equal(ui.summary.total,140);assert.equal(ui.summary.non3DIntegrated,55);assert.equal(ui.summary.keptPending,85);assert.equal(ui.summary.promotedToCanonCount,0);
});
test('each published original field matches exactly without relying on private evidence storage',()=>{
  for(const record of ui.records)for(const field of ['id','name','scene','appearance','interaction','purpose','source','canon'])assert.equal(record[field],original.get(record.id)[field],`${record.id} ${field}`);
});
test('the three A records contain exact public novel evidence, not undocumented canon promotion',()=>{
  const a=ui.records.filter(r=>r.category==='A');
  assert.deepEqual(a.map(r=>r.id).sort(),['wg2b-0041','wg2b-0042','wg2b-0043']);
  for(const r of a){assert.ok(r.novelEvidence.length>=6);for(const q of r.novelEvidence)assert.equal(novelLines[q.line-1].trim(),q.quote,`${r.id} line ${q.line}`);assert.match(r.canonLabel,/候选/);assert.match(r.reason,/候选/);}
});
test('52 B remain candidate placements and 85 C remain pending, without canon promotion',()=>{
  for(const r of ui.records.filter(x=>x.category==='B')){assert.equal(r.canon,'候选·待 canon 复核');assert.ok(r.candidateSubareaLabel);assert.match(r.canonLabel,/非正史/);}
  for(const r of ui.records.filter(x=>x.category==='C')){assert.equal(r.canon,'候选·待 canon 复核');assert.equal(r.candidateSubareaLabel,'');assert.match(r.canonLabel,/保留待审/);assert.ok(r.reason.length>=30);}
});
test('the public provenance UI is mounted and its data has no local absolute paths',()=>{
  assert.doesNotMatch(raw,/[A-Za-z]:[\/]{1,2}|KimiData|\Users\Administrator/i);
  assert.match(readFileSync(resolve(root,'src/sections/WorldSettings.tsx'),'utf8'),/<EasterEggProvenanceArchive\s*\/>/);
});
