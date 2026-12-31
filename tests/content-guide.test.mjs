import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { stories } from '../src/data/stories.ts';
import { characters } from '../src/data/characters.ts';
import { extraCharacters } from '../src/data/extraCharacters.ts';
import { timelineEvents } from '../src/data/timeline.ts';
import { miiaTexts } from '../src/data/miiaTexts.ts';
import * as miiaTextData from '../src/data/miiaTexts.ts';
import * as miiaTextDataEn from '../src/data/miiaTexts.en.ts';
import * as extraStoryData from '../src/data/extraStories.ts';
import * as extraStoryDataEn from '../src/data/extraStories.en.ts';
import {
  additionalCharacterAppearances,
  characterEditorial,
  miiaTextIndex,
  readingRoutes,
  storyEditorial,
  worldConcepts,
} from '../src/data/contentGuide.ts';
import { NAVIGATION_GROUPS, getCanonicalInfo } from '../src/lib/routeManifest.ts';

const storyIds = new Set(stories.map((story) => story.id));
const characterIds = new Set([...characters, ...extraCharacters].map((character) => character.id));
const standalonePages = new Set([
  '/miia/world', '/miia/math', '/miia/poems',
  '/world/settings', '/world/timeline', '/world/overview', '/world/organizations',
  '/world/prime-focus', '/world/qet', '/math/fsiii',
]);

function assertKnownContentLink(link) {
  if (link.href.startsWith('/stories/')) {
    assert.ok(storyIds.has(link.href.slice('/stories/'.length)), `unknown story link: ${link.href}`);
    return;
  }
  if (link.href.startsWith('/characters/')) {
    assert.ok(characterIds.has(link.href.slice('/characters/'.length)), `unknown character link: ${link.href}`);
    return;
  }
  assert.ok(standalonePages.has(link.href), `unknown standalone content link: ${link.href}`);
}

test('Chinese editorial guide covers every main story exactly once', () => {
  assert.deepEqual(Object.keys(storyEditorial).sort(), [...storyIds].sort());
  for (const [storyId, editorial] of Object.entries(storyEditorial)) {
    assert.equal(editorial.storyId, storyId);
    assert.ok(editorial.summary.length >= 30, `${storyId} has a useful summary`);
    assert.ok(editorial.source.length > 0);
    assert.ok(editorial.layerLabel.length > 0);
    assert.ok(editorial.related.length > 0);
    for (const characterId of editorial.characterIds) {
      assert.ok(characterIds.has(characterId), `${storyId} references unknown character ${characterId}`);
    }
  }
});

test('all curated reading and appearance links resolve to existing content', () => {
  const links = [
    ...readingRoutes.flatMap((route) => route.steps),
    ...Object.values(storyEditorial).flatMap((entry) => entry.related),
    ...Object.values(characterEditorial).flatMap((entry) => entry.reading),
    ...Object.values(additionalCharacterAppearances).flat(),
  ];
  for (const link of links) assertKnownContentLink(link);
  for (const [characterId, appearances] of Object.entries(additionalCharacterAppearances)) {
    assert.ok(characterIds.has(characterId), `appearance list references unknown character ${characterId}`);
    assert.ok(appearances.length > 0);
  }
});

test('home page provides three complete reading routes', () => {
  assert.equal(readingRoutes.length, 3);
  assert.deepEqual(readingRoutes.map((route) => route.id), ['story', 'character', 'world']);
  for (const route of readingRoutes) {
    assert.equal(route.steps.length, 3);
    assert.ok(route.description.length > 0);
  }
});

test('the reading hub retains all story entries, including the formerly omitted star child', () => {
  const serialized = JSON.stringify(NAVIGATION_GROUPS);
  const hub = NAVIGATION_GROUPS.find(group => group.id === 'stories');
  assert.ok(hub.items.some(item => item.to === '/stories'));
  for (const story of stories) assert.ok(getCanonicalInfo('/stories/' + story.id), story.id);
  assert.ok(storyIds.has('star-child'));
  const page = readFileSync(new URL('../src/pages/StoriesPage.tsx', import.meta.url), 'utf8');
  assert.match(page, /stories\.map\(/);
  assert.ok(!serialized.includes('六个故事世界'));
  assert.ok(!serialized.includes('五个故事世界'));
});

test('world concept index has unique sourced entries and the confirmed QuaAGI definition', () => {
  assert.equal(worldConcepts.length, 10);
  assert.equal(new Set(worldConcepts.map((concept) => concept.id)).size, worldConcepts.length);
  for (const concept of worldConcepts) {
    assert.ok(concept.definition.length > 20);
    assert.ok(concept.source.length > 0);
    assert.ok(concept.layerLabel.length > 0);
  }
  const quaagi = worldConcepts.find((concept) => concept.id === 'quaagi');
  assert.ok(quaagi);
  assert.match(quaagi.definition, /Quantum AGI/);
  assert.match(quaagi.definition, /量子人工通用智能/);
});

test('Chinese timeline uses semantic ids and separates current, inferred and future material', () => {
  assert.equal(timelineEvents.length, 13);
  assert.equal(new Set(timelineEvents.map((event) => event.id)).size, timelineEvents.length);
  for (const event of timelineEvents) {
    assert.ok(event.id, 'every Chinese event has a semantic id');
    assert.ok(event.layer, `${event.id} has a content layer`);
    assert.ok(event.source, `${event.id} has a source`);
  }
  assert.equal(timelineEvents.find((event) => event.id === 'current-inferred')?.layer, 'inferred');
  for (const id of ['2028-prime-focus', '2030-eirene-created', '2032-damocles']) {
    const event = timelineEvents.find((entry) => entry.id === id);
    assert.equal(event?.layer, 'future');
    assert.equal(event?.spoiler, true);
  }
});

test('Miia text index matches the ten original texts without rewriting them', () => {
  assert.equal(miiaTexts.length, 10);
  assert.equal(miiaTextIndex.length, miiaTexts.length);
  assert.deepEqual(miiaTextIndex.map((entry) => entry.id), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  for (const entry of miiaTextIndex) {
    assert.ok(entry.title.length > 0);
    assert.ok(entry.summary.length >= 20);
  }
});

test('duplicate AGI and Star Child full texts exist only in the main story registry', () => {
  assert.ok(storyIds.has('agi-land'));
  assert.ok(storyIds.has('star-child'));
  assert.equal(miiaTextData.miiaAgiLand, undefined);
  assert.equal(miiaTextData.miiaAgiPoem, undefined);
  assert.equal(miiaTextDataEn.miiaAgiLandEn, undefined);
  assert.equal(miiaTextDataEn.miiaAgiPoemEn, undefined);
  assert.equal(extraStoryData.starChildStory, undefined);
  assert.equal(extraStoryDataEn.starChildStoryEn, undefined);
});

test('author identity, timeline wording and p2r summary do not regress', () => {
  const guideSource = readFileSync('src/data/contentGuide.ts', 'utf8');
  const timelineSource = readFileSync('src/data/timeline.ts', 'utf8');
  const timelineEnSource = readFileSync('src/data/timeline.en.ts', 'utf8');
  const portalSource = readFileSync('src/pages/Portal.tsx', 'utf8');
  const settingsSource = readFileSync('src/sections/WorldSettings.tsx', 'utf8');
  const settingsEnSource = readFileSync('src/data/worldSettings.en.ts', 'utf8');
  assert.match(guideSource, /Nyaumæ 是本站作者/);
  assert.match(guideSource, /区域码【06】为虚构设定/);
  assert.doesNotMatch(timelineSource, /五个不同时间节点的/);
  assert.doesNotMatch(timelineEnSource, /five "selves"/);
  assert.doesNotMatch(portalSource, /五个时间节点|Five Time Nodes/);
  assert.match(timelineSource, /五位不同个体/);
  assert.doesNotMatch(settingsSource, /互动强度 × 情感共鸣/);
  assert.match(settingsSource, /p₂r = −log₂r/);
  assert.match(settingsSource, /由本站作者 nyaumæ 提出的哲学体系/);
  assert.doesNotMatch(settingsEnSource, /nyaumæ is a 2nd-grade student/);
});
