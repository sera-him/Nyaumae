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

/**
 * WG6-B02 回归护栏：首页轮播与故事封面引用的源文件必须真实存在于 public/。
 * 历史上这两处引用了管线从未产出的根级 .webp（/1.webp、/story-agi-land.webp 等），
 * 浏览器 404 后静默回退到通用备用背景，卡片看不出破损但内容封面被替换。
 */
test('实际首页星海媒体、世界图鉴原六幅及故事封面在 public/ 中真实存在', async () => {
  const { stories } = await import('../src/data/stories.ts');
  const { getStoryCovers } = await import('../src/data/storyCovers.ts');

  const publicFile = (src) => path.join(projectRoot, 'public', src.replace(/^\//, ''));

  for (const story of stories) {
    const covers = getStoryCovers(story.id);
    assert.ok(covers.length > 0, `${story.id}: 至少要有一张封面`);
    for (const cover of covers) {
      assert.ok(fs.existsSync(publicFile(cover)), `${story.id}: 封面文件缺失 ${cover}`);
    }
  }

  const portalSource = fs.readFileSync(path.join(projectRoot, 'src/pages/Portal.tsx'), 'utf8');
  const homeMedia = [...portalSource.matchAll(/(?:src|poster)="(\/media\/[^"\n]+)"/g)].map(match=>match[1]);
  assert.deepEqual(new Set(homeMedia),new Set(['/media/home/portal-ambient.mp4','/media/home/portal-ambient-poster.webp']));
  for(const src of homeMedia) assert.ok(fs.existsSync(publicFile(src)),`首页原媒体缺失 ${src}`);
  const gallery = fs.readFileSync(path.join(projectRoot,'src/sections/WorldOverview.tsx'),'utf8');
  const originalSlides = new Set([...gallery.matchAll(/\{\s*src:\s*'([^']+)'/g)].map(match=>match[1]));
  assert.deepEqual(originalSlides,new Set(['/1.jpg','/1-generated.png','/2.jpg','/2-time-nodes.png','/3.jpg','/3-generated.png']));
  assert.match(gallery,/\(_en \? slidesEn : slidesZh\)\.map/);
  assert.match(gallery,/世界图鉴 · 六幅原有插画/);
  assert.doesNotMatch(portalSource,/\{\s*src:\s*'\/(?:1|2|3)\./);
  for(const src of originalSlides) assert.ok(fs.existsSync(publicFile(src)),`世界图鉴原图缺失 ${src}`);
});
