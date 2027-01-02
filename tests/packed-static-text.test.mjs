import {test} from 'node:test';import assert from 'node:assert/strict';
import * as zh from '../src/data/extraStories.ts';import * as en from '../src/data/extraStories.en.ts';import {packedStaticModule} from '../scripts/pack-static-text.mjs';
for(const [lang,source] of Object.entries({zh,en}))test('original '+lang+' creative texts preserve every exact export after offline packing',async()=>{const p=packedStaticModule(source);const value=await import('data:text/javascript;base64,'+Buffer.from(p.source).toString('base64'));assert.deepEqual({...value},{...source});assert(p.encodedBytes<p.rawBytes);console.log(lang,p.rawBytes,p.encodedBytes,p.exports)});

import * as settingsZh from '../src/data/worldSettings.ts';import * as settingsEn from '../src/data/worldSettings.en.ts';
for(const [lang,source]of Object.entries({settingsZh,settingsEn}))test(lang+' exact 86 export graphs with no shared identity transformed offline',async()=>{assert.equal(Object.keys(source).length,86);const seen=new WeakSet();function visit(x){if(x===null||typeof x!=='object')return;assert(!seen.has(x),'unexpected shared object identity');seen.add(x);for(const y of Object.values(x))visit(y)}visit({...source});const p=packedStaticModule(source),v=await import('data:text/javascript;base64,'+Buffer.from(p.source).toString('base64'));assert.deepEqual({...v},{...source});assert(p.encodedBytes<p.rawBytes);console.log(lang,p.rawBytes,p.encodedBytes,p.exports)});


for (const name of ['stories', 'stories.en', 'characters', 'characters.en', 'dictionary',
  'dictionary.en', 'landAllocationPolicy', 'landAllocationPolicy.en', 'chess', 'chess.en']) {
  test('production text round-trip ' + name, async () => {
    const original = await import('../src/data/' + name + '.ts');
    const packed = packedStaticModule(original);
    const result = await import('data:text/javascript;base64,' + Buffer.from(packed.source).toString('base64'));
    assert.deepEqual({ ...result }, { ...original });
    assert.ok(packed.encodedBytes < packed.rawBytes);
  });
}

test('reject lossy packing', () => {
  const object = {};
  assert.throws(() => packedStaticModule({ x: undefined }));
  assert.throws(() => packedStaticModule({ a: object, b: object }));
  assert.throws(() => packedStaticModule({ items: Object.freeze([1]) }));
});

for (const name of ['dictionary','manualExtra']) {
  test('whole-site exact translation keys, order and phrase priority survive packing: '+name, async () => {
    const original=await import('../src/lib/translations/'+name+'.ts');
    const packed=packedStaticModule(original);
    assert.ok(packed.encodedBytes<packed.rawBytes*.8);
    for (const source of [packed.source,packed.source.replace('Uint8Array.fromBase64 ?', 'false ?')]) {
      const m=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
      assert.deepEqual({...m},{...original});
      for (const k of Object.keys(original)) assert.deepEqual(Object.entries(m[k]),Object.entries(original[k]));
    }
  });
}
