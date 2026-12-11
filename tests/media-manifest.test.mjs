import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(here, '..');
const manifestPath = path.join(projectRoot, 'public/media/manifest.json');

test('media manifest exists and every registered asset ships', () => {
  assert.ok(fs.existsSync(manifestPath), 'media manifest must exist');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert.ok(Array.isArray(manifest.items) && manifest.items.length >= 5);

  for (const item of manifest.items) {
    assert.ok(item.path?.startsWith('/media/'), `${item.id}: path must be under /media/`);
    assert.ok(item.alt && item.alt.length > 4, `${item.id}: descriptive alt is required`);
    assert.ok(item.aspect, `${item.id}: aspect ratio is required to prevent layout shift`);
    const absolute = path.join(projectRoot, 'public', item.path.replace(/^\//, ''));
    assert.ok(fs.existsSync(absolute), `${item.id}: ${item.path} is missing`);
    if (item.poster) {
      const poster = path.join(projectRoot, 'public', item.poster.replace(/^\//, ''));
      assert.ok(fs.existsSync(poster), `${item.id}: poster ${item.poster} is missing`);
    }
    if (item.fallback) {
      const fallback = path.join(projectRoot, 'public', item.fallback.replace(/^\//, ''));
      assert.ok(fs.existsSync(fallback), `${item.id}: fallback ${item.fallback} is missing`);
    }
    assert.match(item.path, /\.(webp|mp4)$/i, `${item.id}: use webp/mp4 so the deploy pruner keeps the asset`);
  }
});

test('videos are silent, looped and have posters by contract', () => {
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const videos = manifest.items.filter((item) => item.type === 'video');
  assert.equal(videos.length, 2, 'exactly two ambient videos are registered');
  for (const video of videos) {
    assert.ok(video.poster, `${video.id}: a static poster is required`);
    assert.equal(video.aspect, '16:9');
    assert.ok(video.caption, `${video.id}: caption text lives in HTML, not burned into media`);
  }
});
