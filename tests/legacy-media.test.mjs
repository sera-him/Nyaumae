import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { getCharacterLegacyImages, legacyCharacterImageCount } from '../src/data/characterLegacyImages.ts';
import { getCharacterImageLocal, getCharacterImageSetLocal } from '../src/data/characterImages.ts';
import { characters } from '../src/data/characters.ts';
import { stories } from '../src/data/stories.ts';
import { parsePlacementTarget } from '../scripts/placement-coverage-lib.ts';

const ROOT = process.cwd();

const EXPECTED = [
  'characters/alice.jpg',
  'characters/amiya.jpg',
  'characters/lila.jpg',
  'characters/mia.jpg',
  'characters/miacubic.jpg',
  'characters/miia.jpeg',
  'characters/miia.jpg',
  'characters/miya.jpg',
  'fox-penguin.jpg',
  'fsiii-banner.jpg',
  'story-agi-pyramid.jpg',
];

test('11 张历史图片原文件全部保留且非空', () => {
  for (const rel of EXPECTED) {
    const file = join(ROOT, 'public', rel);
    assert.ok(existsSync(file), rel);
    assert.ok(statSync(file).size > 1000, rel);
  }
});

test('8 张角色历史图映射到真实角色，且不进入默认头像或卡片轮播', () => {
  assert.equal(legacyCharacterImageCount(), 8);
  const ids = ['alice', 'amiya', 'lila', 'mia', 'miacubic', 'miia', 'miya'];
  const seen = [];
  for (const id of ids) {
    assert.ok(characters.some((c) => c.id === id), `unknown character ${id}`);
    const list = getCharacterLegacyImages(id);
    assert.ok(list.length >= 1);
    const canonical = getCharacterImageLocal(id);
    const rotating = getCharacterImageSetLocal(id) ?? [];
    for (const item of list) {
      seen.push(item.src);
      assert.notEqual(item.src, canonical, `${id} default portrait replaced`);
      assert.ok(!rotating.includes(item.src), `${id} canonical card rotation polluted`);
      assert.ok(item.captionZh.length >= 10 && item.captionEn.length >= 10 && item.note.length >= 10);
      assert.ok(existsSync(join(ROOT, 'public', item.src)), item.src);
    }
  }
  assert.equal(new Set(seen).size, 8);
});

test('其余 3 张根目录图接入真实数据源和面板源码', () => {
  const fp = stories.find((s) => s.id === 'fox-penguin');
  assert.ok(fp?.chapters[2].images?.includes('/fox-penguin.jpg'));
  const checks = [
    ['src/sections/MiiaWorld.tsx', 'localSrc="/story-agi-pyramid.jpg"'],
    ['src/pages/MathModelsPage.tsx', 'src="/fsiii-banner.jpg"'],
    ['src/data/characterLegacyImages.ts', "'/characters/alice.jpg'"],
  ];
  for (const [file, needle] of checks) {
    assert.ok(readFileSync(join(ROOT, file), 'utf8').includes(needle), `${file} missing ${needle}`);
  }
});

test('媒体落点间接承接解析后指向真实存在的父实体语义格式', () => {
  const c = parsePlacementTarget('characters:miia / characters:mia / characters:amiya / characters:miya / characters:miacubic / characters:lila / characters:alice（图集随父角色面板展示，不另立实体）');
  assert.equal(c.bucket, 'targets');
  assert.equal(c.indirect, true);
  assert.equal(c.targets.length, 7);
  const p = parsePlacementTarget('math:fsiii / miia:index / stories:fox-penguin / stories:agi-land（插图随父面板与章节展示，不另立实体）');
  assert.equal(p.bucket, 'targets');
  assert.equal(p.indirect, true);
  assert.equal(p.targets.length, 4);
});
