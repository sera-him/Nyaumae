/**
 * Build-time static exporter for Neural Connection.
 *
 * The site is a client-rendered React app: without JavaScript, every URL only
 * served `<div id="root"></div>`. Crawlers that do not execute JavaScript (most
 * AI crawlers, and a large share of search-engine fetches) therefore saw one
 * empty homepage for all 200+ URLs.
 *
 * This script runs after `vite build` and, for every public URL, writes
 * `dist/<path>/index.html` containing:
 *   - route-specific title/description/OG/canonical/robots metadata
 *   - a real, readable HTML article (story chapters, character dossiers, world
 *     entries, game descriptions, ...) plus internal links
 *   - JSON-LD structured data
 * It also regenerates sitemap.xml, robots.txt, feed.xml, llms.txt, 404.html and
 * the legacy redirect table.
 *
 * The injected HTML is the same content the app renders, just simplified; React
 * replaces it on mount, so this is prerendered content, not cloaking.
 */
import { build } from 'esbuild';
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { fileURLToPath } from 'node:url';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const root = resolve(scriptDir, '..');
const dist = resolve(root, 'dist');
const tmpDir = resolve(root, 'tmp');

const FALLBACK_SITE_URL = 'https://nyaumae.pages.dev/';
const SITE_NAME = 'Neural Connection';
const AUTHOR = 'Nyaumæ';
/** IndexNow key — the file `<key>.txt` proves domain ownership to Bing/Yandex. */
const INDEXNOW_KEY = '9f2c7a4e6b1d8c3f5a0e7b2d4c6a8f01';

/* ------------------------------------------------------------------ */
/* small utilities                                                     */
/* ------------------------------------------------------------------ */

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ESCAPES[ch]);
}

function characterArchiveName(character) {
  return character.id === 'zero' ? `${character.name}（主档案）`
    : character.id === 'extra-zero' ? `${character.name}（补充档案）` : character.name;
}

function escJson(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
}

function siteJoin(siteUrl, routePath) {
  if (!routePath || routePath === '/') return siteUrl;
  return `${siteUrl.replace(/\/+$/, '')}/${routePath.replace(/^\/+/, '')}`;
}

function normalizePath(pathname) {
  const withoutTrailing = pathname.replace(/\/+$/, '');
  return withoutTrailing || '/';
}

function stripGenerated(html) {
  return html
    .replace(/<style id="seo-shell-style">[\s\S]*?<\/style>\s*/g, '')
    .replace(/<script type="application\/ld\+json" data-seo="1">[\s\S]*?<\/script>\s*/g, '')
    .replace(/<link\s+rel="alternate"[^>]*href="https:\/\/[^"]*\/feed\.xml"[^>]*>\s*/g, '')
    .replace(/<div id="root">[\s\S]*<\/div>/, '<div id="root"></div>');
}

async function loadExportSource() {
  mkdirSync(tmpDir, { recursive: true });
  const outfile = resolve(tmpDir, 'site-export-source.bundle.mjs');
  await build({
    entryPoints: [resolve(scriptDir, 'site-export-source.ts')],
    bundle: true,
    format: 'esm',
    outfile,
    platform: 'node',
    logLevel: 'silent',
  });
  return import(`${pathToFileURL(outfile).href}?v=${Date.now()}`);
}

/* ------------------------------------------------------------------ */
/* prose rendering                                                     */
/* ------------------------------------------------------------------ */

function renderTable(cells) {
  const clean = cells.map((cell) => cell.trim());
  if (clean.length === 0) return '';
  const headers = clean.slice(0, 17);
  const rows = [];
  for (let i = 17; i < clean.length; i += 17) {
    const row = clean.slice(i, i + 17);
    if (row.some(Boolean)) rows.push(row);
  }
  if (rows.length === 0) {
    return `<div class="seo-table"><table><tbody><tr>${clean.map((cell) => `<td>${esc(cell)}</td>`).join('')}</tr></tbody></table></div>`;
  }
  return `<div class="seo-table"><table><thead><tr>${headers.map((cell) => `<th>${esc(cell)}</th>`).join('')}</tr></thead><tbody>${rows
    .map((row) => `<tr>${row.map((cell) => `<td>${esc(cell)}</td>`).join('')}</tr>`)
    .join('')}</tbody></table></div>`;
}

function renderInline(text) {
  let out = esc(text);
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
  return out;
}

function proseToHtml(source) {
  if (!source) return '';
  const tables = [];
  let text = String(source).replace(/\r\n/g, '\n');
  text = text.replace(/\[\[TABLE\|([\s\S]*?)\]\]/g, (_, inner) => {
    tables.push(inner);
    return `\n\n@@TABLE${tables.length - 1}@@\n\n`;
  });

  const blocks = text.split(/\n{2,}/);
  const html = [];
  for (const rawBlock of blocks) {
    const block = rawBlock.trim();
    if (!block) continue;

    const tableMatch = block.match(/^@@TABLE(\d+)@@$/);
    if (tableMatch) {
      const cells = tables[Number(tableMatch[1])] ?? '';
      html.push(renderTable(cells.split('|')));
      continue;
    }

    if (block.startsWith('### ')) {
      html.push(`<h3>${renderInline(block.slice(4))}</h3>`);
      continue;
    }
    if (block.startsWith('## ')) {
      html.push(`<h2>${renderInline(block.slice(3))}</h2>`);
      continue;
    }
    if (block.startsWith('# ')) {
      html.push(`<h2>${renderInline(block.slice(2))}</h2>`);
      continue;
    }
    if (block.startsWith('> ')) {
      html.push(`<blockquote>${renderInline(block.replace(/^> /gm, ''))}</blockquote>`);
      continue;
    }

    const lines = block.split('\n');
    if (lines.every((line) => /^[-*] /.test(line.trim()))) {
      html.push(`<ul>${lines.map((line) => `<li>${renderInline(line.trim().slice(2))}</li>`).join('')}</ul>`);
      continue;
    }
    html.push(`<p>${renderInline(block).replace(/\n/g, '<br />')}</p>`);
  }
  return html.join('\n');
}

/* ------------------------------------------------------------------ */
/* HTML fragments                                                      */
/* ------------------------------------------------------------------ */

function linkList(items, actionCards = false) {
  const list = items.filter(Boolean);
  if (list.length === 0) return '';
  if (actionCards) {
    return `<ul class="seo-link-list seo-resume-links">${list
      .map((item) => `<li><a href="${esc(item.href)}"><strong>${esc(item.title)}</strong>${item.description ? `<span>${esc(item.description)}</span>` : ''}</a></li>`)
      .join('')}</ul>`;
  }
  return `<ul class="seo-link-list">${list
    .map((item) => `<li><a href="${esc(item.href)}">${esc(item.title)}</a>${item.description ? ` <span>${esc(item.description)}</span>` : ''}</li>`)
    .join('')}</ul>`;
}

function cardList(items) {
  const list = items.filter(Boolean);
  if (list.length === 0) return '';
  return `<div class="seo-cards">${list
    .map(
      (item) => `<article class="seo-card">
        <h3><a href="${esc(item.href)}">${esc(item.title)}</a></h3>
        ${item.meta ? `<p class="seo-card-meta">${esc(item.meta)}</p>` : ''}
        ${item.description ? `<p>${esc(item.description)}</p>` : ''}
      </article>`,
    )
    .join('')}</div>`;
}

function simpleTable(headers, rows) {
  return `<div class="seo-table"><table><thead><tr>${headers
    .map((head) => `<th>${esc(head)}</th>`)
    .join('')}</tr></thead><tbody>${rows
    .map((row) => `<tr>${row.map((cell) => `<td>${esc(cell)}</td>`).join('')}</tr>`)
    .join('')}</tbody></table></div>`;
}

function breadcrumbs(items) {
  const list = items.filter(Boolean);
  if (list.length === 0) return '';
  return `<nav class="seo-crumbs" aria-label="面包屑">${list
    .map((item, index) =>
      item.href
        ? `<a href="${esc(item.href)}">${esc(item.label)}</a>`
        : `<span>${esc(item.label)}</span>`,
    )
    .join('<b>/</b>')}</nav>`;
}

/* ------------------------------------------------------------------ */
/* story helpers                                                       */
/* ------------------------------------------------------------------ */

function isStoryFormattingArtifact(line) {
  const trimmed = line.trim();
  return /^-+$/.test(trimmed) || /^=+$/.test(trimmed) || /^<a id="[^"]+"><\/a>$/.test(trimmed);
}

function parseTextStory(source) {
  const parts = [];
  let currentPart = null;
  let currentChapter = null;

  const commitChapter = () => {
    if (!currentPart || !currentChapter) return;
    currentPart.chapters.push({
      title: currentChapter.title,
      content: currentChapter.lines.join('\n').trim(),
    });
    currentChapter = null;
  };

  for (const line of String(source).replace(/^\uFEFF/, '').split(/\r?\n/)) {
    if (isStoryFormattingArtifact(line)) continue;
    if (!line.startsWith('## ')) {
      if (currentChapter) currentChapter.lines.push(line);
      continue;
    }

    commitChapter();
    const title = line.slice(3).trim();
    const isPartHeading = /^第.+[篇卷]/.test(title) || /^Part\b/i.test(title);
    const isChapterHeading = /^(第.+章|尾声)/.test(title) || /^(Chapter|Epilogue)\b/i.test(title);

    if (isPartHeading) {
      currentPart = { title, chapters: [] };
      parts.push(currentPart);
    } else if (isChapterHeading) {
      if (!currentPart) {
        currentPart = { title: '正文', chapters: [] };
        parts.push(currentPart);
      }
      currentChapter = { title, lines: [] };
    }
  }

  commitChapter();
  return parts.filter((part) => part.chapters.length > 0);
}

function chapterExcerpt(content, length = 120) {
  const plain = String(content).replace(/\[\[TABLE\|[\s\S]*?\]\]/g, '').replace(/\s+/g, ' ').trim();
  return plain.length > length ? `${plain.slice(0, length)}…` : plain;
}

/* ------------------------------------------------------------------ */
/* inventory                                                           */
/* ------------------------------------------------------------------ */

function buildInventory(data) {
  const { routeManifest, getPageMetadata, exportPlaygroundItems, exportProviderIds, stories, storyText, characterGuardData } = data;
  const pages = new Map();
  const add = (path, kind, payload = {}) => {
    const normalized = normalizePath(path);
    if (!pages.has(normalized)) pages.set(normalized, { path: normalized, kind, ...payload });
  };

  // Story chapters + character dossiers + game pages + API providers first,
  // so they win over the generic canonical-route entry for the same path.
  for (const story of stories) {
    if (story.contentSource) {
      const parts = parseTextStory(storyText);
      parts.forEach((part, partIndex) => {
        part.chapters.forEach((chapter, chapterIndex) => {
          add(`/stories/${story.id}/parts/${partIndex + 1}/chapters/${chapterIndex + 1}`, 'chapter', {
            story, part, chapter, partIndex, chapterIndex,
          });
        });
      });
    } else {
      story.chapters.forEach((chapter, index) => {
        add(`/stories/${story.id}/chapters/${index + 1}`, 'chapter', { story, chapter, index });
      });
    }
  }

  for (const character of characterGuardData) {
    add(`/characters/${character.id}`, 'character', { character });
  }

  for (const [id, item] of Object.entries(exportPlaygroundItems())) {
    add(`/playground/${item.category}/${id}`, 'game', { gameId: id, item });
  }

  for (const provider of exportProviderIds()) {
    add(`/api/${provider.id}`, 'provider', { provider });
  }

  add('/about', 'about');

  const routeKinds = {
    '/': 'home',
    '/stories': 'stories-index',
    '/characters': 'characters-index',
    '/world/overview': 'world-overview',
    '/world/places': 'world-places',
    '/world/settings': 'world-settings',
    '/world/qet': 'world-qet',
    '/world/timeline': 'world-timeline',
    '/world/organizations': 'world-organizations',
    '/world/dictionary': 'world-dictionary',
    '/world/prime-focus': 'world-prime-focus',
    '/world/pacific-islands': 'world-pacific',
    '/miia/world': 'miia-world',
    '/miia/math': 'miia-math',
    '/miia/poems': 'miia-poems',
    '/math/fsiii': 'math-fsiii',
    '/math/fla': 'math-fla',
    '/math/height-weight': 'math-height-weight',
    '/playground/games': 'games-index',
    '/playground/scratch': 'scratch-index',
  };

  for (const route of Object.keys(routeManifest())) {
    if (route.includes('?')) continue;
    if (route.startsWith('/stories/')) continue; // story landing redirects to chapter 1
    const meta = getPageMetadata(route);
    if (!meta || meta.noIndex) continue;
    add(route, routeKinds[route] ?? 'generic');
  }

  pages.delete('/stories/little-girl-in-giant-country'); // no direct landing? it is not added anyway
  return Array.from(pages.values());
}

/* ------------------------------------------------------------------ */
/* page content builders                                               */
/* ------------------------------------------------------------------ */

function buildContent(page, data) {
  const {
    stories, storyEditorial, characterEditorial, additionalCharacterAppearances,
    worldConcepts, readingRoutes, siteAuthorNote, miiaTextIndex, miiaTexts, miiaWish,
    timelineEvents, organizations, zhihuaClasses, dictionary, fsiiiRankings,
    heightWeightModel, modelNames, mathFormulas, worldviewStats, worldviewNotes, hypothesis,
    aiEnergyNote, fairnessRulesNote, medicationAccessNote, meltdownFieldNote,
    muGuangPlan, miyaCircle, xinyuanLog, primeFocus, nationsZh, chinaPolicyZh,
    poems, extraPoems, miiaStoryFragments, aboutFacts, aboutBoundaries, aboutSummary, aboutFaqs,
    characterGuardData, characters, zeroChar, extraCharacters, gameHintTexts,
  } = data;

  const allCharacters = [...characters, zeroChar, ...extraCharacters.filter(character => character.id !== 'zero')];
  const characterById = new Map(allCharacters.map((character) => [character.id, character]));
  const supplementaryZero = extraCharacters.find(character => character.id === 'zero');
  if (supplementaryZero) characterById.set('extra-zero', supplementaryZero);
  const storyById = new Map(stories.map((story) => [story.id, story]));
  const guardById = new Map(characterGuardData.map((character) => [character.id, character]));
  const storiesFeaturing = (characterId) =>
    Object.values(storyEditorial).filter((entry) => entry.characterIds.includes(characterId));

  const siteFooterLinks = [
    { href: '/stories', title: '故事目录', description: '全部原创故事与完整阅读入口。' },
    { href: '/characters', title: '角色档案', description: '角色、人物关系与阵营。' },
    { href: '/world/overview', title: '世界概览', description: '世界观、编年史与组织设定。' },
    { href: '/about', title: '关于本站', description: '站点定义、作者与内容边界。' },
  ];

  const formulaSection = `<section><h2>模型公式</h2><ul class="seo-formula-list">${
    (mathFormulas ?? []).map((item) => `<li><strong>${esc(item.name)}</strong><code>${esc(item.formula)}</code></li>`).join('')
  }</ul></section>`;

  switch (page.kind) {
    case 'home': {
      return {
        kicker: 'NEURAL CONNECTION',
        h1: 'Neural Connection — nyaumæ 的故事宇宙',
        lead: '由 Nyaumæ 创作的数字故事宇宙：原创长篇与短篇故事、角色档案、世界观设定、数学实验、可玩游戏，以及带站内来源的 AI 阅读助手。',
        body: [
          `<section><h2>这是一个什么样的网站</h2><p>${siteAuthorNote} 网站以“故事 → 角色 → 世界观 → 规则与游戏”的顺序组织内容，读者可以先从任意一篇故事进入，再沿人物档案与设定继续探索。</p><p>现阶段收录 ${stories.length} 部故事作品、${characterGuardData.length} 份角色档案，以及编年史、组织机构、QET 选拔、世界规则、词典与未来线等设定资料。</p></section>`,
          `<section><h2>常用名词</h2><dl class="seo-defs">${worldConcepts.slice(0, 6).map((concept) => `<dt>${esc(concept.name)}</dt><dd>${esc(concept.definition)}</dd>`).join('')}</dl><p><a href="/world/dictionary">查看完整的世界词典 →</a></p></section>`,
          `<section><h2>三条阅读路线</h2>${readingRoutes.map((route) => `<h3>${esc(route.title)}</h3><p>${esc(route.description)}</p>${linkList(route.steps)}`).join('')}</section>`,
          `<section><h2>故事作品</h2>${cardList(stories.map((story) => ({ href: `/stories/${story.id}`, title: story.title, meta: storyEditorial[story.id]?.lengthLabel, description: storyEditorial[story.id]?.summary })))}</section>`,
        ].join('\n'),
        links: siteFooterLinks,
        extraLinks: [{ href: '/about', title: '关于本站', description: '作者、内容规模与引用说明。' }],
      };
    }

    case 'about': {
      return {
        kicker: 'ABOUT',
        h1: '关于 Neural Connection 与 Nyaumæ',
        lead: aboutSummary,
        body: [
          `<section><h2>关键事实</h2>${simpleTable(['项目', '内容'], aboutFacts.map((fact) => [fact.label, fact.value]))}</section>`,
          `<section><h2>内容规模</h2><p>${stories.length} 部故事作品、${characterGuardData.length} 份角色档案，另有世界观设定、数学实验与可玩游戏。</p>${linkList([
            { href: '/stories', title: '故事目录', description: '全部作品与章节入口。' },
            { href: '/characters', title: '角色档案', description: '按阵营与年龄整理的人物资料。' },
            { href: '/world/overview', title: '世界概览', description: '世界规模、核心区域与基本问题。' },
          ])}</section>`,
          `<section><h2>常用名词</h2><dl class="seo-defs">${worldConcepts.map((concept) => `<dt>${esc(concept.name)}<small>${esc(concept.layerLabel)}</small></dt><dd>${esc(concept.definition)}</dd>`).join('')}</dl></section>`,
          `<section><h2>内容与数据边界</h2><ul>${aboutBoundaries.map((item) => `<li>${esc(item)}</li>`).join('')}</ul></section>`,
          `<section><h2>常见问题</h2><dl class="seo-defs">${aboutFaqs.map((item) => `<dt>${esc(item.question)}</dt><dd>${esc(item.answer)}</dd>`).join('')}</dl></section>`,
        ].join('\n'),
        links: siteFooterLinks,
      };
    }

    case 'stories-index': {
      const storyCards = stories.map((story) => {
        const editorial = storyEditorial[story.id];
        return {
          href: `/stories/${story.id}`,
          title: story.title,
          meta: [story.subtitle, editorial?.lengthLabel].filter(Boolean).join(' · '),
          description: editorial?.summary ?? '',
        };
      });
      return {
        kicker: 'STORIES',
        h1: '故事目录',
        lead: `Neural Connection 收录 ${stories.length} 部原创故事：从星界馆的群像短篇，到大人国的两卷长篇；每部作品都可以从第一章开始连续阅读。`,
        body: [
          `<section><h2>全部作品</h2>${cardList(storyCards)}</section>`,
          `<section><h2>阅读建议</h2><ul>${Object.values(storyEditorial).map((entry) => `<li><strong>${esc(storyById.get(entry.storyId)?.title ?? entry.storyId)}</strong>（${esc(entry.layerLabel)}）：${esc(entry.prerequisite)}</li>`).join('')}</ul></section>`,
        ].join('\n'),
        links: [
          { href: '/characters', title: '角色档案', description: '先认识人物，再读故事。' },
          { href: '/world/overview', title: '世界概览', description: '理解故事发生的世界框架。' },
        ],
      };
    }

    case 'characters-index': {
      const groups = new Map();
      for (const guard of characterGuardData) {
        const full = characterById.get(guard.id);
        const label = full?.groupLabel ?? guard.category ?? '其他';
        if (!groups.has(label)) groups.set(label, []);
        groups.get(label).push({ guard, full });
      }
      return {
        kicker: 'CHARACTERS',
        h1: '角色档案',
        lead: `Neural Connection 的 ${characterGuardData.length} 份角色档案，覆盖 M/I/A 家族、哲华系、因派系、德澜思拓与《大人国的小女孩》角色群。`,
        body: Array.from(groups.entries())
          .map(([label, items]) => `<section><h2>${esc(label)}</h2>${cardList(items.map(({ guard, full }) => ({
            href: `/characters/${guard.id}`,
            title: characterArchiveName(guard),
            meta: full?.title ?? guard.title ?? guard.category,
            description: chapterExcerpt(guard.bio, 80),
          })))}</section>`)
          .join('\n'),
        links: [
          { href: '/stories', title: '故事目录', description: '从故事里认识这些角色。' },
          { href: '/world/organizations', title: '组织机构', description: '角色所属的学校与公司。' },
        ],
      };
    }

    case 'character': {
      const { character: guard } = page;
      const full = characterById.get(guard.id);
      const editorial = characterEditorial[guard.id];
      const appearances = additionalCharacterAppearances[guard.id] ?? [];
      const stories = storiesFeaturing(guard.id).map((entry) => ({
        href: `/stories/${entry.storyId}`,
        title: storyById.get(entry.storyId)?.title ?? entry.storyId,
        description: entry.summary,
      }));
      const profileRows = (full?.profile ?? []).map((row) => [row.label, row.value]);
      const docket = [
        full?.groupLabel ? `阵营：${full.groupLabel}` : '',
        full?.age ? `年龄：${full.age} 岁` : '',
        full?.fsiii !== undefined ? `FSIII：${full.fsiii}` : '',
        full?.species ? `物种：${full.species}` : '',
      ].filter(Boolean);
      return {
        kicker: 'CHARACTER DOSSIER',
        h1: `${characterArchiveName(guard)}｜角色档案`,
        lead: `${characterArchiveName(guard)}${guard.title ? `，${guard.title}` : ''}${guard.category ? `（${guard.category}）` : ''}。${guard.bio}`,
        body: [
          `<section><h2>档案</h2>${docket.length ? `<p class="seo-meta">${esc(docket.join(' · '))}</p>` : ''}<p>${esc(guard.bio)}</p>${profileRows.length ? simpleTable(['项目', '内容'], profileRows) : ''}<p class="seo-meta">本页是 Neural Connection 的虚构角色档案；人物关系与出场记录以故事正文为准。</p></section>`,
          editorial ? `<section><h2>人物导读</h2><p>${esc(editorial.introduction)}</p>${editorial.motivations.length ? `<h3>目标与动机</h3><ul>${editorial.motivations.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>` : ''}${editorial.tensions.length ? `<h3>内在矛盾</h3><ul>${editorial.tensions.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>` : ''}</section>` : '',
          `<section><h2>出场作品</h2>${stories.length ? linkList(stories) : '<p>暂未收录该角色的独立出场页。</p>'}</section>`,
          appearances.length ? `<section><h2>相关页面</h2>${linkList(appearances)}</section>` : '',
        ].join('\n'),
        links: [
          { href: '/characters', title: '全部角色', description: '返回角色档案目录。' },
          ...(guard.id === 'zero' ? [{ href: '/characters/extra-zero', title: '打开补充档案' }] : guard.id === 'extra-zero' ? [{ href: '/characters/zero', title: '打开主档案' }] : []),
          ...(editorial?.reading ?? []),
        ],
      };
    }

    case 'chapter': {
      const { story, chapter, part, index, partIndex, chapterIndex } = page;
      const editorial = storyEditorial[story.id];
      const firstChapterHref = story.contentSource
        ? `/stories/${story.id}/parts/1/chapters/1`
        : `/stories/${story.id}/chapters/1`;
      const prevHref = part
        ? (chapterIndex > 0
          ? `/stories/${story.id}/parts/${partIndex + 1}/chapters/${chapterIndex}`
          : partIndex > 0
            ? null
            : null)
        : (index > 0 ? `/stories/${story.id}/chapters/${index}` : null);
      const nextHref = part
        ? (chapterIndex + 1 < part.chapters.length ? `/stories/${story.id}/parts/${partIndex + 1}/chapters/${chapterIndex + 2}` : null)
        : (index + 1 < story.chapters.length ? `/stories/${story.id}/chapters/${index + 2}` : null);
      return {
        kicker: 'STORY READER',
        h1: chapter.title,
        lead: `《${story.title}》${part ? `${part.title} · 第 ${chapterIndex + 1} 章` : `第 ${index + 1} 章`}。${editorial?.summary ?? ''}`,
        body: [
          `<article class="seo-article">${proseToHtml(chapter.content)}</article>`,
          `<p class="seo-meta">本页为《${esc(story.title)}》的正文预渲染版本；交互式阅读器、字号与主题设置需加载站点脚本。</p>`,
        ].join('\n'),
        links: [
          { href: firstChapterHref, title: `《${story.title}》第一章`, description: '从第一章重新开始阅读。' },
          { href: '/stories', title: '故事目录', description: '返回全部作品。' },
          ...(editorial?.related ?? []),
        ],
        prevNext: [
          prevHref ? { href: prevHref, title: '上一章' } : null,
          nextHref ? { href: nextHref, title: '下一章' } : null,
        ].filter(Boolean),
      };
    }

    case 'world-overview':
      return {
        kicker: 'WORLD / OVERVIEW',
        h1: '世界概览',
        lead: 'Neural Connection 的世界规模、核心区域与基本问题。现实事件与架空设定共用同一条公元时间轴。',
        body: [
          `<section><h2>世界总纲</h2>${worldviewNotes.map((note) => `<p>${esc(note)}</p>`).join('')}</section>`,
          `<section><h2>关键数值</h2>${simpleTable(['指标', '数值'], worldviewStats.map((item) => [item.label, `${item.value} ${item.unit}`]))}</section>`,
          `<section><h2>核心概念</h2><dl class="seo-defs">${worldConcepts.map((concept) => `<dt>${esc(concept.name)}</dt><dd>${esc(concept.definition)}</dd>`).join('')}</dl></section>`,
        ].join('\n'),
        links: [
          { href: '/world/places', title: '地点', description: '东海市与海风乐园地点档案。' },
          { href: '/world/settings', title: '世界设定', description: '规则、制度与平行设想。' },
          { href: '/world/timeline', title: '编年史', description: '把故事与设定放到时间轴上。' },
          { href: '/world/organizations', title: '组织机构', description: '哲华学校、德澜思拓与因派。' },
        ],
      };

    case 'world-places': {
      const park = JSON.parse(readFileSync(resolve(scriptDir, '..', 'public', 'world', 'places', 'sea-breeze-park.zh.json'), 'utf8'));
      const body = `<section id="donghai-city"><h2>${esc(park.city)}</h2><article id="donghai-sea-breeze-park"><h2>${esc(park.title)}</h2>${park.sections.map(s => `<section><h3>${esc(s.heading)}</h3>${s.intro.map(p => `<p>${esc(p)}</p>`).join('')}${s.rows.length ? simpleTable(s.headings, s.rows) : ''}${s.after.map(p => `<p>${esc(p)}</p>`).join('')}</section>`).join('')}</article></section>`;
      return { kicker: 'WORLD / PLACES', h1: '地点 · 东海海风乐园', lead: park.notice, body, links: [{ href: '/world/overview', title: '世界概览', description: '回到世界档案。' }] };
    }

    case 'world-settings':
      return {
        kicker: 'WORLD / SETTINGS',
        h1: '世界设定',
        lead: '世界规则、制度设计与平行设想。以下条目区分“世界规则”“角色愿景”与“现实假说”，不把虚构设定写成现实结论。',
        body: [
          `<section><h2>核心概念</h2><dl class="seo-defs">${worldConcepts.map((concept) => `<dt>${esc(concept.name)}<small>${esc(concept.layerLabel)}</small></dt><dd>${esc(concept.definition)}</dd>`).join('')}</dl></section>`,
          `<section><h2>若干设定条目</h2><p>${esc(hypothesis)}</p><p>${esc(miyaCircle)}</p><p>${esc(muGuangPlan)}</p><p>${esc(xinyuanLog)}</p><p>${esc(aiEnergyNote)}</p><p>${esc(fairnessRulesNote)}</p></section>`,
          `<section><h2>内容提示</h2><p>${esc(medicationAccessNote)}</p><p>${esc(meltdownFieldNote)}</p></section>`,
        ].join('\n'),
        links: [
          { href: '/world/overview', title: '世界概览', description: '先看世界总纲。' },
          { href: '/world/dictionary', title: '词典与诗歌', description: '世界专用词汇与角色诗稿。' },
          { href: '/world/prime-focus', title: '未来线', description: '含剧透的未来设定。' },
        ],
      };

    case 'world-timeline':
      return {
        kicker: 'WORLD / TIMELINE',
        h1: '编年史',
        lead: '从 2016 年的关键证明到未来线，按公元年份排列世界事件。',
        body: `<section><h2>事件年表</h2>${simpleTable(['年份', '事件', '说明'], timelineEvents.map((event) => [event.year, event.title, event.desc]))}</section>`,
        links: [
          { href: '/world/organizations', title: '组织机构', description: '事件涉及的组织。' },
          { href: '/stories', title: '故事目录', description: '从故事看事件。' },
        ],
      };

    case 'world-organizations':
      return {
        kicker: 'WORLD / ORGANIZATIONS',
        h1: '组织机构',
        lead: '哲华学校、德澜思拓、因派与《心界》等组织的定位、预算与成员。',
        body: [
          `<section><h2>组织一览</h2>${organizations.map((org) => `<h3>${esc(org.name)}</h3><p>${esc(org.description)}</p><p class="seo-meta">年度预算：${esc(org.budget)}${org.members?.length ? ` · 主要成员：${esc(org.members.join('、'))}` : ''}</p>`).join('')}</section>`,
          `<section><h2>哲华学校的班级结构</h2>${simpleTable(['学院', '班级', '方向'], zhihuaClasses.map((item) => [item.college, item.name, item.direction]))}</section>`,
        ].join('\n'),
        links: [
          { href: '/world/timeline', title: '编年史', description: '组织成立与关键事件。' },
          { href: '/characters', title: '角色档案', description: '组织中的具体人物。' },
        ],
      };

    case 'world-dictionary':
      return {
        kicker: 'WORLD / DICTIONARY',
        h1: '词典与诗歌',
        lead: '世界专用词汇、猫娘语词表与角色诗稿。',
        body: [
          `<section><h2>词汇表（节选）</h2>${simpleTable(['词', '释义', '标签'], dictionary.slice(0, 120).map((entry) => [entry.word, entry.meaning, (entry.tags ?? []).join('、')]))}<p class="seo-meta">共收录 ${dictionary.length} 条词条。</p></section>`,
          poems?.length ? `<section><h2>诗稿</h2>${poems.slice(0, 12).map((poem) => `<h3>${esc(poem.title)}</h3>${proseToHtml(poem.content)}`).join('')}</section>` : '',
        ].join('\n'),
        links: [
          { href: '/world/settings', title: '世界设定', description: '词汇背后的规则。' },
          { href: '/miia/poems', title: '诗歌碎片', description: '咪呀空间的角色短稿。' },
        ],
      };

    case 'world-prime-focus':
      return {
        kicker: 'WORLD / PRIME FOCUS',
        h1: '未来线 · Prime Focus',
        lead: '未来线中的考试辅助软件与评价环境。以下内容含剧透，应与现阶段档案分开阅读。',
        body: `<section><h2>${esc(primeFocus.title)}</h2>${primeFocus.sections.map((section) => `<h3>${esc(section.subtitle)}</h3>${proseToHtml(section.content)}`).join('')}</section>`,
        links: [
          { href: '/world/settings', title: '世界设定', description: '回到现阶段规则。' },
          { href: '/characters', title: '角色档案', description: '未来线角色的现阶段档案。' },
        ],
      };

    case 'world-pacific':
      return {
        kicker: 'WORLD / PACIFIC',
        h1: '西太平洋诸岛国',
        lead: '西太平洋岛国的设定索引：国家定位、产业与中国往来政策。',
        body: [
          `<section><h2>国家一览</h2>${simpleTable(['国家', '设定'], nationsZh.map((nation) => [nation.name, nation.desc]))}</section>`,
          `<section><h2>往来政策</h2>${simpleTable(['情形', '政策'], chinaPolicyZh.map((policy) => [policy.label, policy.detail]))}</section>`,
        ].join('\n'),
        links: [{ href: '/world/overview', title: '世界概览', description: '回到世界总纲。' }],
      };

    case 'world-qet':
      return {
        kicker: 'WORLD / QET',
        h1: 'QET 选拔',
        lead: 'QET 是包含笔试与实践环节的选拔制度：理论报名上限 65,536 人、笔试最多通过 256 人、最终录取 16 人；实际报名约 1,000—1,500 人。',
        body: [
          `<section><h2>制度要点</h2><p>${esc(worldConcepts.find((concept) => concept.id === 'qet')?.definition ?? '')}</p>${simpleTable(['指标', '数值'], worldviewStats.map((item) => [item.label, `${item.value} ${item.unit}`]))}</section>`,
          `<section><h2>写作边界</h2><p>理论上限不等于现实报名规模；页面中的数字用于说明制度设计，不构成现实招生数据。</p></section>`,
        ].join('\n'),
        links: [
          { href: '/world/organizations', title: '哲华学校', description: 'QET 与学院体系的关系。' },
          { href: '/world/timeline', title: '编年史', description: '选拔制度的时间位置。' },
        ],
      };

    case 'miia-world':
      return {
        kicker: 'MIIA / WORLD',
        h1: '咪呀的世界',
        lead: '咪呀的私人文本：秩序、学习压力、注意力与“想被看见”的愿望。角色私稿不等同于群体故事中的已发生事件。',
        body: [
          `<section><h2>十段文本索引</h2>${simpleTable(['编号', '标题', '摘要'], miiaTextIndex.map((item) => [String(item.id), item.title, item.summary]))}</section>`,
          `<section><h2>文本</h2>${miiaTexts.map((text) => `<h3>${esc(text.title)}</h3>${proseToHtml(text.content)}`).join('')}</section>`,
          `<section><h2>愿望</h2><p>${esc(miiaWish)}</p></section>`,
        ].join('\n'),
        links: [
          { href: '/characters/miia', title: '咪呀角色档案', description: '人物目标、矛盾与关系。' },
          { href: '/stories/agi-land', title: 'AGI 应许之地', description: '她的社会设想。' },
          { href: '/miia/math', title: '咪呀的数学笔记', description: '函数、无穷与分类。' },
        ],
      };

    case 'miia-math':
      return {
        kicker: 'MIIA / MATH',
        h1: '咪呀的数学笔记',
        lead: '咪呀用自己的语言接近函数、无穷与分类。数学与程序设计为她提供有结构、有规则、答案明确的空间。',
        body: `<section><h2>阅读提示</h2><p>这一页收录角色私稿中的数学表达，属于角色视角，不作为教材或定理证明。</p><p>相关人物与故事见下方链接。</p></section>${formulaSection}`,
        links: [
          { href: '/characters/miia', title: '咪呀角色档案', description: '她的目标与数学兴趣。' },
          { href: '/math/fsiii', title: 'FSIII 排名', description: '站内数值模型。' },
          { href: '/miia/world', title: '咪呀的世界', description: '私人文本索引。' },
        ],
      };

    case 'miia-poems': {
      const poemItems = [...(poems ?? []), ...(extraPoems ?? []), ...(miiaStoryFragments ?? [])];
      return {
        kicker: 'MIIA / POEMS',
        h1: '诗歌碎片',
        lead: '角色短稿与诗：规则、猫、愿望与日常观察。',
        body: `<section><h2>诗稿</h2>${poemItems.map((poem) => `<h3>${esc(poem.title)}</h3>${proseToHtml(poem.content)}`).join('')}</section>`,
        links: [
          { href: '/miia/world', title: '咪呀的世界', description: '私人文本。' },
          { href: '/world/dictionary', title: '词典与诗歌', description: '世界词汇与诗稿。' },
        ],
      };
    }

    case 'math-fsiii':
      return {
        kicker: 'MATH / FSIII',
        h1: 'FSIII 排名',
        lead: 'FSIII（Full Scale Intrinsic Intelligence Index）是由 FSIQ 经站内公式转换的角色排名指标；NCTB 综合探索分不是 FSIQ，也没有使用 FSIII 公式。',
        body: `<section><h2>排名</h2>${simpleTable(['排名', '角色', 'FSIII'], fsiiiRankings.map((row) => [String(row.rank), row.name, String(row.score)]))}</section>`,
        links: [
          { href: '/characters', title: '角色档案', description: '返回人物资料。' },
          { href: '/math/height-weight', title: '身高体重模型', description: '另一组站内数值模型。' },
        ],
      };

    case 'math-height-weight':
      return {
        kicker: 'MATH / MODEL',
        h1: '身高体重模型',
        lead: '以身高为自变量的体重模型：列名对应十种拟合方式，数值为模型输出。',
        body: `<section><h2>模型数据</h2>${simpleTable(['身高 (m)', ...modelNames], heightWeightModel.map((row) => [String(row.height), ...row.values.map((value) => value.toFixed(2))]))}<p class="seo-meta">列名：${esc(modelNames.join('、'))}</p></section>${formulaSection}`,
        links: [
          { href: '/math/fsiii', title: 'FSIII 排名', description: '角色数值排名。' },
          { href: '/characters', title: '角色档案', description: '数据对应的人物。' },
        ],
      };

    case 'math-fla':
      return {
        kicker: 'MATH / FLA',
        h1: 'PEMS-L FLA',
        lead: 'PEMS-L FLA 的站内说明页：用公式与数据理解认知体系。',
        body: `<section><h2>说明</h2><p>该页属于站内数学实验的一部分，展示模型定义与计算口径；不构成学术结论或现实测量标准。</p></section>`,
        links: [
          { href: '/math/fsiii', title: 'FSIII 排名', description: '相关数值指标。' },
          { href: '/math/height-weight', title: '身高体重模型', description: '另一组模型。' },
        ],
      };

    case 'games-index':
    case 'scratch-index': {
      const category = page.kind === 'games-index' ? 'games' : 'scratch';
      const items = Object.entries(data.exportPlaygroundItems())
        .filter(([, item]) => item.category === category)
        .map(([id, item]) => ({
          href: `/playground/${category}/${id}`,
          title: item.label,
          description: category === 'games' ? '可直接在浏览器中游玩或查看规则。' : 'Scratch 作品，可在站内直接打开。',
        }));
      return {
        kicker: category === 'games' ? 'PLAYGROUND / GAMES' : 'PLAYGROUND / SCRATCH',
        h1: category === 'games' ? '可玩游戏' : 'Scratch 小游戏',
        lead: category === 'games'
          ? '站内可玩的规则游戏与实验：复合象棋、概率三子棋、建设城市、猫鼠迷踪等。'
          : '站内收录的 Scratch 作品与互动小游戏。',
        body: `<section><h2>全部条目</h2>${cardList(items)}</section>`,
        links: [
          { href: '/playground/games', title: '可玩游戏', description: '规则游戏与实验。' },
          { href: '/playground/scratch', title: 'Scratch 小游戏', description: '互动作品。' },
        ],
      };
    }

    case 'game': {
      const { gameId, item } = page;
      const hint = gameHintTexts.find((entry) => entry.href === `/playground/${item.category}/${gameId}`);
      return {
        kicker: 'PLAYGROUND / GAME',
        h1: item.label,
        lead: `${item.label} 是 Neural Connection 游戏实验场中的${item.category === 'scratch' ? ' Scratch 作品' : '可玩条目'}。`,
        body: `<section><h2>玩法与说明</h2><p>${hint?.texts?.length ? hint.texts.map((text) => esc(text)).join('</p><p>') : '打开页面即可在浏览器中直接体验；规则与提示会随页面一起加载。'}</p><p>该条目属于${item.category === 'scratch' ? ' Scratch 作品' : '可玩游戏'}，由站内程序在浏览器中运行，不需要安装客户端。</p></section>`,
        links: [
          { href: `/playground/${item.category}`, title: item.category === 'scratch' ? 'Scratch 小游戏' : '可玩游戏', description: item.category === 'scratch' ? '返回同类目目录。' : '返回游戏目录，查看全部游戏与规则。' },
          ...(item.category === 'scratch' ? [{ href: '/playground/games', title: '游戏实验场', description: '全部游戏与规则。' }] : []),
        ],
      };
    }

    case 'provider':
      return {
        kicker: 'API REFERENCE',
        h1: `${page.provider.label} API 参考`,
        lead: `查看 ${page.provider.label} 的模型接口、端点与配置说明。本站使用 BYOK：密钥只保存在本机浏览器。`,
        body: `<section><h2>说明</h2><p>该页是服务商请求格式参考，不提供真实账户用量或密钥。要实际调用模型，请前往 AI 设置填写自己的密钥。</p></section>`,
        links: [
          { href: '/api', title: 'API 目录', description: '全部服务商索引。' },
          { href: '/settings/ai', title: 'AI 设置', description: '配置模型与密钥。' },
        ],
      };

    default: {
      // Generic page: keep the route description and give crawlers real links.
      return {
        kicker: 'NEURAL CONNECTION',
        h1: metaTitleFor(page.path, data),
        lead: metaDescriptionFor(page.path, data),
        body: '',
        links: siteFooterLinks,
      };
    }
  }
}

function metaTitleFor(path, data) {
  return data.getPageMetadata(path)?.title ?? SITE_NAME;
}

function metaDescriptionFor(path, data) {
  return data.getPageMetadata(path)?.description ?? '';
}

/* ------------------------------------------------------------------ */
/* structured data                                                     */
/* ------------------------------------------------------------------ */

function structuredData(page, meta, siteUrl, buildDate, data) {
  const url = siteJoin(siteUrl, meta.canonicalPath === '/' ? '/' : meta.canonicalPath);
  const graph = [
    {
      '@type': 'WebPage',
      '@id': `${url}#webpage`,
      url,
      name: meta.title,
      description: meta.description,
      inLanguage: 'zh-CN',
      isPartOf: { '@id': `${siteUrl}#website` },
      dateModified: buildDate,
      potentialAction: {
        '@type': 'ReadAction',
        target: [url],
      },
    },
    {
      '@type': 'WebSite',
      '@id': `${siteUrl}#website`,
      url: siteUrl,
      name: SITE_NAME,
      alternateName: ['nyaumæ 的故事宇宙', 'nyaumae'],
      description: '由 Nyaumæ 创作的故事宇宙：原创故事、角色档案、世界观设定、数学实验与可玩游戏。',
      inLanguage: 'zh-CN',
      author: { '@id': `${siteUrl}#author` },
    },
    {
      '@type': 'Person',
      '@id': `${siteUrl}#author`,
      name: AUTHOR,
      alternateName: ['nyaumæ', 'nyaumae'],
      description: 'Neural Connection 的作者与世界观创作者。',
    },
  ];

  if (page.kind === 'chapter') {
    graph.push({
      '@type': 'Article',
      '@id': `${url}#article`,
      headline: page.chapter.title,
      description: meta.description,
      articleBody: String(page.chapter.content).slice(0, 1200),
      wordCount: String(page.chapter.content).length,
      inLanguage: 'zh-CN',
      author: { '@id': `${siteUrl}#author` },
      isPartOf: {
        '@type': 'Book',
        name: page.story.title,
        url: siteJoin(siteUrl, `/stories/${page.story.id}`),
      },
      mainEntityOfPage: { '@id': `${url}#webpage` },
    });
  } else if (page.kind === 'character') {
    graph.push({
      '@type': 'ProfilePage',
      '@id': `${url}#profile`,
      mainEntity: {
        '@type': 'Person',
        name: page.character.name,
        description: page.character.bio,
        disambiguatingDescription: page.character.title ?? page.character.category ?? '虚构角色',
      },
    });
  } else if (page.kind === 'stories-index' || page.kind === 'characters-index') {
    graph.push({
      '@type': 'CollectionPage',
      '@id': `${url}#collection`,
      name: meta.title,
      description: meta.description,
      hasPart: page.kind === 'stories-index'
        ? data.stories.map((story) => ({ '@type': 'Book', name: story.title, url: siteJoin(siteUrl, `/stories/${story.id}`) }))
        : data.characterGuardData.map((character) => ({ '@type': 'Person', name: characterArchiveName(character), url: siteJoin(siteUrl, `/characters/${character.id}`) })),
    });
  } else if (page.kind === 'about') {
    graph.push({
      '@type': 'AboutPage',
      '@id': `${url}#about`,
      mainEntity: { '@id': `${siteUrl}#author` },
    });
    graph.push({
      '@type': 'FAQPage',
      '@id': `${url}#faq`,
      mainEntity: data.aboutFaqs.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: { '@type': 'Answer', text: item.answer },
      })),
    });
  }

  return { '@context': 'https://schema.org', '@graph': graph };
}

/* ------------------------------------------------------------------ */
/* HTML assembly                                                       */
/* ------------------------------------------------------------------ */

const RESUME_STYLE = `
<style id="seo-resume-style">
  .seo-resume-panel { margin: 36px 0 0; padding: 16px; border: 1px solid rgba(139,92,246,.26); border-radius: 16px; background: linear-gradient(145deg,rgba(139,92,246,.09),rgba(255,255,255,.02)); }
  .seo-resume-panel h2 { margin: 0 0 14px; padding: 0; border: 0; color: #E1CBFF; }
  .seo-page .seo-resume-links { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 10px; list-style: none; padding: 0; margin: 0; }
  .seo-resume-links li { margin: 0; min-width: 0; }
  .seo-page .seo-resume-links a { display: flex; flex-direction: column; gap: 4px; min-height: 44px; height: 100%; box-sizing: border-box; padding: 12px; border: 1px solid rgba(166,133,255,.23); border-radius: 12px; background: rgba(255,255,255,.025); color: #DFC9FF; overflow-wrap: anywhere; }
  .seo-page .seo-resume-links a:hover { border-color: #66E9DA; color: #66E9DA; text-decoration: none; }
  .seo-page .seo-resume-links a:focus-visible { outline: 2px solid #66E9DA; outline-offset: 2px; }
  .seo-resume-links span { display: block; line-height: 1.5; color: #B9B2C9; font-size: 13px; }
  @media (max-width: 560px) { .seo-page .seo-resume-links { grid-template-columns: 1fr; } }
</style>`;

const SHELL_STYLE = `
<style id="seo-shell-style">
  html { color-scheme: dark; }
  body { margin: 0; background: #0D0614; }
  .seo-page { box-sizing: border-box; max-width: 860px; margin: 0 auto; padding: 56px 22px 88px; color: #E9E4F2; font-family: "Noto Sans SC", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif; font-size: 16px; line-height: 1.9; }
  .seo-page a { color: #6FE3E6; text-decoration: none; }
  .seo-page a:hover { text-decoration: underline; }
  .seo-crumbs { font-size: 13px; color: #9A93AE; margin-bottom: 26px; }
  .seo-crumbs a { color: #9A93AE; }
  .seo-crumbs b { margin: 0 8px; font-weight: 400; }
  .seo-kicker { font-size: 12px; letter-spacing: .22em; color: #8B5CF6; text-transform: uppercase; margin: 0 0 10px; }
  .seo-page h1 { font-size: 32px; line-height: 1.35; margin: 0 0 14px; color: #FFFFFF; font-weight: 650; }
  .seo-lead { font-size: 16px; color: #B9B2C9; margin: 0 0 34px; }
  .seo-page h2 { font-size: 21px; margin: 40px 0 14px; color: #F4F0FA; border-bottom: 1px solid rgba(139,92,246,.22); padding-bottom: 8px; }
  .seo-page h3 { font-size: 17px; margin: 26px 0 8px; color: #E9E4F2; }
  .seo-page p { margin: 0 0 14px; }
  .seo-page ul, .seo-page ol { margin: 0 0 16px; padding-left: 22px; }
  .seo-page li { margin-bottom: 6px; }
  .seo-article p { text-indent: 0; }
  .seo-defs dt { font-weight: 600; color: #F4F0FA; margin-top: 12px; }
  .seo-defs dt small { font-weight: 400; color: #8B8AA0; margin-left: 8px; font-size: 12px; }
  .seo-defs dd { margin: 4px 0 0; color: #C9C3D8; }
  .seo-link-list li { margin-bottom: 8px; }
  .seo-link-list span { color: #9A93AE; font-size: 14px; }
  .seo-cards { display: grid; gap: 14px; margin-top: 8px; }
  .seo-card { border: 1px solid rgba(255,255,255,.10); border-radius: 12px; padding: 16px 18px; background: rgba(255,255,255,.03); }
  .seo-card h3 { margin: 0 0 4px; }
  .seo-card h3 a { color: #F4F0FA; }
  .seo-card p { margin: 0; color: #C9C3D8; font-size: 14px; }
  .seo-card-meta { color: #8B8AA0 !important; font-size: 12px !important; margin: 0 0 6px !important; }
  .seo-table { overflow-x: auto; margin: 12px 0 18px; }
  .seo-table table { width: 100%; border-collapse: collapse; font-size: 14px; }
  .seo-table th, .seo-table td { border: 1px solid rgba(255,255,255,.10); padding: 7px 10px; text-align: left; vertical-align: top; }
  .seo-table th { background: rgba(139,92,246,.12); color: #F4F0FA; font-weight: 600; }
  .seo-table td { color: #C9C3D8; }
  .seo-meta { color: #8B8AA0; font-size: 13px; }
  .seo-formula-list { list-style: none; padding: 0; margin: 12px 0 18px; display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 8px; }
  .seo-formula-list li { border: 1px solid rgba(255,255,255,.10); border-radius: 8px; padding: 8px 10px; }
  .seo-formula-list strong { display: block; color: #F4F0FA; font-size: 13px; }
  .seo-formula-list code { display: block; margin-top: 4px; color: #6FE3E6; font: 12px/1.5 ui-monospace, SFMono-Regular, Consolas, monospace; overflow-wrap: anywhere; }
  .seo-nav { display: flex; gap: 12px; flex-wrap: wrap; margin: 32px 0; }
  .seo-nav a { border: 1px solid rgba(111,227,230,.35); border-radius: 999px; padding: 6px 14px; font-size: 14px; }
  .seo-footer { margin-top: 56px; border-top: 1px solid rgba(255,255,255,.10); padding-top: 18px; font-size: 13px; color: #8B8AA0; }
  .text-home { max-width: 900px; }
  .text-home-bar { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: space-between; border: 1px solid rgba(111,227,230,.28); border-radius: 12px; background: rgba(111,227,230,.06); padding: 10px 14px; margin: 0 0 30px; font-size: 13px; color: #B9B2C9; }
  .text-home-bar strong { color: #6FE3E6; letter-spacing: .12em; font-weight: 600; }
  .text-home-bar i { font-style: normal; color: #6B647E; margin: 0 6px; }
  .text-home-bar a { color: #6FE3E6; }
  .text-home-nav { display: flex; flex-wrap: wrap; gap: 8px; margin: 6px 0 18px; }
  .text-home-nav a { border: 1px solid rgba(255,255,255,.16); border-radius: 999px; padding: 5px 13px; font-size: 14px; color: #E9E4F2; }
  .text-home-nav a:hover { border-color: #6FE3E6; color: #6FE3E6; text-decoration: none; }
  .text-home-note { margin: 0 0 34px; padding: 9px 0 9px 12px; border-left: 2px solid #8B5CF6; color: #B9B2C9; font-size: 14px; background: rgba(139,92,246,.07); }
  .text-home-actions { display: flex; flex-wrap: wrap; gap: 10px; margin: 40px 0 10px; }
  .text-home-actions a { border: 1px solid rgba(111,227,230,.4); border-radius: 999px; padding: 8px 18px; font-size: 14px; }
  .text-home-actions .primary { background: #6FE3E6; border-color: #6FE3E6; color: #0D0614; font-weight: 600; }
  .text-home-footnote { color: #8B8AA0; font-size: 13px; }
</style>`;

const TEXT_EDITION_NAV = [
  { href: '/stories', label: '故事' },
  { href: '/characters', label: '角色' },
  { href: '/world/overview', label: '世界观' },
  { href: '/miia/world', label: '咪呀空间' },
  { href: '/math/fsiii', label: '数学' },
  { href: '/playground/games', label: '游戏' },
  { href: '/chat', label: 'AI 对话' },
  { href: '/open-world', label: '开放世界' },
  { href: '/about', label: '关于' },
];

function textEditionBar() {
  return `<div class="text-home-bar"><span><strong>NEURAL CONNECTION</strong><i>/</i>纯文字版</span><a href="/">进入完整版 →</a></div>`;
}

function uniqueVisitorLinks(data, items) {
  const seen = new Set();
  return items.filter(item => {
    if (data.isNavigationExcluded(item.href) || seen.has(item.href)) return false;
    seen.add(item.href);
    return true;
  });
}

function visitorHomeDirectory(data) {
  return uniqueVisitorLinks(data, [
    ...data.NAVIGATION_GROUPS.map(group => ({ href: group.landing ?? group.root, label: group.label })),
    { href: '/open-world', label: '开放世界' },
    ...data.ROOT_DIRECTORY_ITEMS.map(item => ({ href: item.to, label: item.label })),
    { href: '/settings/ai', label: '设置' },
    { href: '/codex', label: '全站搜索' },
  ]);
}

function visitorChildDirectory(data, pagePath, content = {}) {
  const group = data.NAVIGATION_GROUPS.find(item => (item.landing ?? item.root) === pagePath);
  // Stories and games already render the complete direct child catalog.
  if (!group || group.id === 'stories' || group.id === 'playground') return [];
  const children = group.items.filter(item => item.to !== pagePath).map(item => ({ href: item.to, title: item.label }));
  if (group.id === 'world') children.push({ href: '/open-world', title: '开放世界' });
  // Chat skin choices belong to the AI landing, not a duplicate global drawer.
  if (group.id === 'ai') children.unshift(...Object.values(data.routeManifest())
    .filter(route => route.domain === 'chat' && route.canonical !== pagePath)
    .map(route => ({ href: route.canonical, title: route.label })));

  // Existing prose, breadcrumb and related links take precedence.
  const existing = new Set([
    ...Array.from(String(content.body ?? '').matchAll(/<a\b[^>]*\bhref="([^"]+)"/g), match => match[1]),
    ...(content.links ?? []).map(item => item.href),
    ...(content.crumbs ?? []).map(item => item.href),
  ].filter(Boolean).map(href => href.split(/[?#]/, 1)[0]));
  return uniqueVisitorLinks(data, children).filter(item => !existing.has(item.href));
}

function textEditionNav(items = TEXT_EDITION_NAV) {
  return `<nav class="text-home-nav" aria-label="主要入口">${items.map((item) => `<a href="${item.href}">${item.label}</a>`).join('')}</nav>`;
}

function textEditionNote(standalone) {
  return `<p class="text-home-note">${standalone
    ? '你正在阅读纯文字版。完整版包含图像、动效与站内 AI，可以随时切换回去。'
    : '完整版仍在加载。网络较慢或暂时离线时，可以先留在这里阅读；加载完成后，这一页会自动换成完整版。'}</p>`;
}

function textEditionFooter(standalone) {
  return `<div class="text-home-actions"><a class="primary" href="/">进入完整版</a>${standalone ? '' : '<a href="/text">留在纯文字版</a>'}</div><p class="text-home-footnote">纯文字版与完整版内容一致，只是去掉了图片、动效与交互组件。</p>`;
}

function assembleHtml(template, page, meta, content, siteUrl, buildDate, data, options = {}) {
  let html = stripGenerated(template);

  const title = meta.title;
  const description = meta.description;
  const canonical = siteJoin(siteUrl, meta.canonicalPath === '/' ? '/' : meta.canonicalPath);
  const robots = meta.noIndex ? 'noindex,follow' : 'index,follow';
  const preferredImage = meta.image ?? '/icons/icon-512x512.png';
  const imagePath = resolve(dist, preferredImage.replace(/^\/+/, ''));
  const image = siteJoin(siteUrl, existsSync(imagePath) ? preferredImage : '/icons/icon-512x512.png');

  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`);
  html = html.replace(/(<meta\s+name="description"\s+content=")[^"]*(")/, `$1${esc(description)}$2`);
  html = html.replace(/(<meta\s+property="og:title"\s+content=")[^"]*(")/, `$1${esc(title)}$2`);
  html = html.replace(/(<meta\s+property="og:description"\s+content=")[^"]*(")/, `$1${esc(description)}$2`);
  html = html.replace(/(<meta\s+property="og:url"\s+content=")[^"]*(")/, `$1${esc(canonical)}$2`);
  html = html.replace(/(<meta\s+name="twitter:title"\s+content=")[^"]*(")/, `$1${esc(title)}$2`);
  html = html.replace(/(<meta\s+name="twitter:description"\s+content=")[^"]*(")/, `$1${esc(description)}$2`);
  html = html.replace(/(<link\s+rel="canonical"\s+href=")[^"]*(")/, `$1${esc(canonical)}$2`);

  const ogImageTag = `<meta property="og:image" content="${esc(image)}" />`;
  const twitterImageTag = `<meta name="twitter:image" content="${esc(image)}" />`;
  if (!html.includes('og:image')) {
    html = html.replace('</head>', `    ${ogImageTag}\n    ${twitterImageTag}\n  </head>`);
  } else {
    html = html.replace(/(<meta\s+property="og:image"\s+content=")[^"]*(")/, `$1${esc(image)}$2`);
    html = html.replace(/(<meta\s+name="twitter:image"\s+content=")[^"]*(")/, `$1${esc(image)}$2`);
  }

  const robotsTag = `<meta name="robots" content="${robots}" />`;
  if (/<meta\s+name="robots"/.test(html)) {
    html = html.replace(/(<meta\s+name="robots"\s+content=")[^"]*(")/, `$1${robots}$2`);
  } else {
    html = html.replace('</head>', `    ${robotsTag}\n  </head>`);
  }

  const childLinks = options.textOnly ? [] : visitorChildDirectory(data, page.path, content);
  const childDirectory = childLinks.length
    ? '<section class="seo-resume-panel" aria-labelledby="seo-directory-heading"><h2 id="seo-directory-heading">栏目目录</h2>' + linkList(childLinks, true) + '</section>'
    : '';
  const jsonLd = `<script type="application/ld+json" data-seo="1">${escJson(structuredData(page, meta, siteUrl, buildDate, data))}</script>`;
  html = html.replace('</head>', `    ${jsonLd}\n    ${SHELL_STYLE}${!options.textOnly && (content.links?.length || childLinks.length) ? RESUME_STYLE : ''}\n  </head>`);

  const nav = content.prevNext?.length
    ? `<nav class="seo-nav">${content.prevNext.map((item) => `<a href="${esc(item.href)}">${esc(item.title)}</a>`).join('')}</nav>`
    : '';
  const linkSection = content.links?.length
    ? (options.textOnly
        ? `<section><h2>继续阅读</h2>${linkList(content.links)}</section>`
        : `<section class="seo-resume-panel" aria-labelledby="seo-resume-heading"><h2 id="seo-resume-heading">继续阅读</h2>${linkList(content.links, true)}</section>`)
    : '';
  const isHome = page.path === '/';
  const body = `<main class="seo-page${isHome ? ' text-home' : ''}">
${isHome ? textEditionBar() : ''}
${breadcrumbs(content.crumbs ?? [])}
<p class="seo-kicker">${esc(content.kicker)}</p>
<h1>${esc(content.h1)}</h1>
${content.lead ? `<p class="seo-lead">${esc(content.lead)}</p>` : ''}
${isHome ? `${textEditionNav(options.textOnly ? TEXT_EDITION_NAV : visitorHomeDirectory(data))}${textEditionNote(Boolean(options.textOnly))}` : ''}
${nav}
${childDirectory}
${content.body ?? ''}
${nav}
${linkSection}
<footer class="seo-footer"><p>Neural Connection · 作者 Nyaumæ · <a href="/about">关于本站</a> · <a href="/stories">故事目录</a> · <a href="/characters">角色档案</a> · <a href="/text">纯文字版</a></p></footer>
${isHome ? textEditionFooter(Boolean(options.textOnly)) : ''}
</main>`;

  html = html.replace('<div id="root"></div>', `<div id="root">${body}</div>`);
  if (options.textOnly) {
    html = html
      .replace(/<script\s+type="module"[^>]*><\/script>\s*/g, '')
      .replace(/<link\s+rel="modulepreload"[^>]*>\s*/g, '')
      .replace(/<link\s+rel="stylesheet"\s+crossorigin\s+href="\/assets\/[^"]+\.css">\s*/g, '')
      .replace(/<link\s+rel="preload"\s+as="style"\s+href="\/fonts\.css"\s*\/>\s*/g, '')
      .replace(/<link\s+rel="stylesheet"\s+href="\/fonts\.css"\s*\/>\s*/g, '');
  }
  return html;
}

/* ------------------------------------------------------------------ */
/* main                                                                */
/* ------------------------------------------------------------------ */

function buildBreadcrumbs(page) {
  const home = { label: '首页', href: '/' };
  switch (page.kind) {
    case 'home':
    case 'about':
      return page.kind === 'about' ? [home, { label: '关于本站' }] : [];
    case 'stories-index':
      return [home, { label: '故事目录' }];
    case 'chapter':
      return [home, { label: '故事目录', href: '/stories' }, { label: page.story.title, href: `/stories/${page.story.id}` }, { label: page.chapter.title }];
    case 'characters-index':
      return [home, { label: '角色档案' }];
    case 'character':
      return [home, { label: '角色档案', href: '/characters' }, { label: characterArchiveName(page.character) }];
    case 'world-overview':
    case 'world-places':
    case 'world-settings':
    case 'world-qet':
    case 'world-timeline':
    case 'world-organizations':
    case 'world-dictionary':
    case 'world-prime-focus':
    case 'world-pacific':
      return [home, { label: '世界观', href: '/world/settings' }, { label: page.h1 ?? labelForKind(page.kind) }];
    case 'miia-world':
    case 'miia-math':
    case 'miia-poems':
      return [home, { label: '咪呀', href: '/miia/world' }, { label: labelForKind(page.kind) }];
    case 'math-fsiii':
    case 'math-fla':
    case 'math-height-weight':
      return [home, { label: '数学', href: '/math/fsiii' }, { label: labelForKind(page.kind) }];
    case 'games-index':
    case 'scratch-index':
      return [home, { label: '游戏', href: '/playground/games' }, { label: labelForKind(page.kind) }];
    case 'game':
      return [home, { label: '游戏', href: '/playground/games' }, { label: page.item.label }];
    default:
      return [home, { label: labelForKind(page.kind) }];
  }
}

function labelForKind(kind) {
  const labels = {
    'world-overview': '世界概览', 'world-places': '地点', 'world-settings': '世界设定', 'world-qet': 'QET 选拔',
    'world-timeline': '编年史', 'world-organizations': '组织机构', 'world-dictionary': '词典与诗歌',
    'world-prime-focus': '未来线', 'world-pacific': '西太平洋诸岛国',
    'miia-world': '咪呀的世界', 'miia-math': '咪呀的数学笔记', 'miia-poems': '诗歌碎片',
    'math-fsiii': 'FSIII 排名', 'math-fla': 'PEMS-L FLA', 'math-height-weight': '身高体重模型',
    'games-index': '可玩游戏', 'scratch-index': 'Scratch 小游戏', game: '游戏', provider: 'API 参考',
    generic: '页面',
  };
  return labels[kind] ?? '页面';
}

export async function generateStaticPages() {
  const templatePath = resolve(dist, 'index.html');
  let template;
  try {
    template = readFileSync(templatePath, 'utf-8');
  } catch {
    console.log('generate-static-pages: dist missing, skipped');
    return { pages: 0 };
  }

  const data = await loadExportSource();
  const siteUrlMatch = template.match(/<meta\s+property="og:url"\s+content="([^"]+)"/);
  const siteUrl = siteUrlMatch ? new URL(siteUrlMatch[1]).origin + '/' : FALLBACK_SITE_URL;
  const buildDate = new Date().toISOString().slice(0, 10);

  const inventory = buildInventory(data);
  let written = 0;

  for (const page of inventory) {
    const metaBase = data.getPageMetadata(page.path);
    if (!metaBase || metaBase.noIndex) continue;

    let meta = {
      title: metaBase.title,
      description: metaBase.description,
      canonicalPath: page.path,
      image: metaBase.image,
    };

    if (page.kind === 'chapter') {
      const { story, chapter, part, index } = page;
      const chapterTitle = chapter.title;
      const position = part ? `${part.title} · 第 ${page.chapterIndex + 1} 章` : `第 ${index + 1} 章`;
      meta = {
        title: `${chapterTitle}｜${story.title} — ${SITE_NAME}`,
        description: `${position}：${chapterExcerpt(chapter.content)}`,
        canonicalPath: page.path,
        image: metaBase.image,
      };
    }

    const content = buildContent(page, data);
    content.crumbs = buildBreadcrumbs(page);

    const html = assembleHtml(template, page, meta, content, siteUrl, buildDate, data);
    // Cloudflare Pages serves `foo.html` at `/foo` and redirects a directory
    // index to `/foo/`. Flat files keep canonical URLs (no trailing slash)
    // identical to the URL search engines index.
    const outFile = page.path === '/'
      ? resolve(dist, 'index.html')
      : resolve(dist, `${page.path.replace(/^\/+/, '')}.html`);
    if (page.path !== '/') {
      // Drop the older directory-index variant so Cloudflare does not serve
      // the same page as both `/foo` and `/foo/`.
      const legacyIndex = resolve(dist, page.path.replace(/^\/+/, ''), 'index.html');
      if (existsSync(legacyIndex)) rmSync(legacyIndex);
    }
    mkdirSync(dirname(outFile), { recursive: true });
    writeFileSync(outFile, html, 'utf-8');
    written += 1;
  }

  // 纯文字版首页：独立地址 /text，不加载 React、图片与动效，
  // 供低带宽、离线或偏好纯文字阅读的访客停留。
  const textContent = buildContent({ path: '/', kind: 'home' }, data);
  const textMeta = {
    title: '纯文字版首页 — Neural Connection',
    description: 'Neural Connection 的纯文字入口：不加载图片、动效与站内脚本，直接阅读故事、角色、世界观与各内容入口。',
    canonicalPath: '/',
    noIndex: true,
    image: undefined,
  };
  const textHtml = assembleHtml(
    template,
    { path: '/', kind: 'home' },
    textMeta,
    textContent,
    siteUrl,
    buildDate,
    data,
    { textOnly: true },
  );
  writeFileSync(resolve(dist, 'text.html'), textHtml, 'utf-8');

  writeSitemap(inventory, data, siteUrl);
  writeRobots(siteUrl);
  writeLlms(inventory, data, siteUrl, siteUrl.replace(/\/$/, ''));
  writeFeed(inventory, data, siteUrl);
  write404(template, siteUrl, buildDate);
  writeRedirects(data, inventory);
  writeFileSync(resolve(dist, `${INDEXNOW_KEY}.txt`), INDEXNOW_KEY, 'utf-8');

  console.log(`generate-static-pages: ${written} pages, ${inventory.length} URLs in sitemap`);
  return { pages: written };
}

function writeSitemap(inventory, data, siteUrl) {
  const entries = inventory
    .filter((page) => !data.getPageMetadata(page.path)?.noIndex)
    .filter((page) => !page.path.startsWith('/api'))
    .map((page) => `  <url><loc>${esc(siteJoin(siteUrl, page.path))}</loc></url>`)
    .join('\n');
  writeFileSync(
    resolve(dist, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`,
    'utf-8',
  );
}

function writeRobots(siteUrl) {
  const aiBots = [
    'GPTBot', 'OAI-SearchBot', 'ChatGPT-User',
    'ClaudeBot', 'Claude-SearchBot',
    'PerplexityBot', 'Perplexity-User',
    'Google-Extended', 'Applebot-Extended',
    'Bytespider', 'Baiduspider',
    'CCBot', 'meta-externalagent', 'cohere-ai',
  ];
  const lines = [
    '# Neural Connection — crawlers are welcome. Content is original fiction.',
    'User-agent: *',
    'Allow: /',
    'Disallow: /api',
    '',
    ...aiBots.map((bot) => `User-agent: ${bot}\nAllow: /\nDisallow: /api`),
    '',
    `Sitemap: ${siteUrl.replace(/\/+$/, '')}/sitemap.xml`,
    '',
  ].join('\n');
  writeFileSync(resolve(dist, 'robots.txt'), lines, 'utf-8');
}

function writeLlms(inventory, data, siteUrl, origin) {
  const {
    stories, storyEditorial, characterGuardData, worldConcepts, aboutFacts, aboutBoundaries, storyText,
  } = data;

  const storyLines = stories.map((story) => {
    const editorial = storyEditorial[story.id];
    return `- [${story.title}](${siteJoin(siteUrl, `/stories/${story.id}`)}): ${editorial?.summary ?? ''}${editorial?.lengthLabel ? `（${editorial.lengthLabel}）` : ''}`;
  });

  const chapterCount = inventory.filter((page) => page.kind === 'chapter').length;

  const content = `# Neural Connection — nyaumæ 的故事宇宙

> Neural Connection 是作者 Nyaumæ 创建的数字故事宇宙，收录 ${stories.length} 部原创故事（约 ${chapterCount} 章）、${characterGuardData.length} 份角色档案、世界观设定、数学实验与可玩游戏。

## 关键事实

${aboutFacts.map((fact) => `- ${fact.label}：${fact.value}`).join('\n')}

- 站点地址：${origin}/
- 完整页面清单：${origin}/sitemap.xml
- 更新订阅：${origin}/feed.xml
- 内容边界：${aboutBoundaries.join(' ')}
- 引用建议：引用故事或设定时请保留对应页面 URL，并注明作者 Nyaumæ。

## 核心页面

- [首页](${origin}/)：站点入口与目录。
- [故事目录](${origin}/stories)：全部作品与章节入口。
- [角色档案](${origin}/characters)：${characterGuardData.length} 份人物资料。
- [世界概览](${origin}/world/overview)：世界规模、核心区域与基本问题。
- [世界设定](${origin}/world/settings)：规则、制度与平行设想。
- [编年史](${origin}/world/timeline)：按公元年份排列的世界事件。
- [组织机构](${origin}/world/organizations)：哲华学校、德澜思拓、因派与《心界》。
- [词典与诗歌](${origin}/world/dictionary)：世界专用词汇与诗稿。
- [关于本站](${origin}/about)：作者、内容规模与引用说明。

## 全部故事

${storyLines.join('\n')}

## 常用名词

${worldConcepts.map((concept) => `- **${concept.name}**（${concept.layerLabel}）：${concept.definition}`).join('\n')}

## 说明

- 本站为个人创作站，故事、角色与组织均为虚构；与现实人物、机构、地点无对应关系。
- 站内 AI 对话使用访客自己的模型密钥（BYOK），密钥只保存在本机浏览器。
- 页面正文可直接抓取；无需执行 JavaScript 即可读取。
`;
  writeFileSync(resolve(dist, 'llms.txt'), content, 'utf-8');
}

function writeFeed(inventory, data, siteUrl) {
  const items = inventory
    .filter((page) => page.kind === 'chapter')
    .slice(0, 60)
    .map((page) => {
      const meta = data.getPageMetadata(page.path);
      const link = siteJoin(siteUrl, page.path);
      const title = `${page.chapter.title}｜${page.story.title}`;
      return `  <item><title>${esc(title)}</title><link>${esc(link)}</link><guid>${esc(link)}</guid><description>${esc(meta?.description ?? '')}</description></item>`;
    })
    .join('\n');
  writeFileSync(
    resolve(dist, 'feed.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>Neural Connection</title><link>${esc(siteUrl)}</link><description>nyaumæ 的故事宇宙更新</description>\n${items}\n</channel></rss>\n`,
    'utf-8',
  );
}

function write404(template, siteUrl, buildDate) {
  let html = stripGenerated(template);
  html = html.replace(/<title>[\s\S]*?<\/title>/, '<title>页面未找到 — Neural Connection</title>');
  html = html.replace(/(<meta\s+name="description"\s+content=")[^"]*(")/, '$1这条内容路径不存在。请返回首页，或打开全站搜索。$2');
  html = html.replace(/(<link\s+rel="canonical"\s+href=")[^"]*(")/, `$1${esc(siteUrl)}$2`);
  const body = `<main class="seo-page"><p class="seo-kicker">404 / NOT FOUND</p><h1>页面未找到</h1><p class="seo-lead">这条内容路径不存在，可能已经被移动或改名。</p><p><a href="/">返回首页</a> · <a href="/stories">故事目录</a> · <a href="/codex">全站搜索</a></p></main>`;
  html = html.replace('</head>', `${SHELL_STYLE}\n  </head>`);
  html = html.replace('<div id="root"></div>', `<div id="root">${body}</div>`);
  if (/<meta\s+name="robots"/.test(html)) {
    html = html.replace(/<meta\s+name="robots"\s+content="[^"]*"\s*\/>/, '<meta name="robots" content="noindex,follow" />');
  } else {
    html = html.replace('</head>', '    <meta name="robots" content="noindex,follow" />\n  </head>');
  }
  writeFileSync(resolve(dist, '404.html'), html, 'utf-8');
}

function writeRedirects(data, inventory) {
  const { exportAliasMap, stories } = data;
  const realPaths = new Set(inventory.map((page) => page.path));
  const lines = ['# Generated by scripts/generate-static-pages.mjs — legacy paths only.', '# Real pages are prerendered; unknown paths fall through to 404.html.'];
  const add = (from, to) => {
    // Never shadow a real page: static files win over redirects, and a rule
    // here would otherwise 301 the canonical URL of an indexable page.
    if (!realPaths.has(from)) lines.push(`${from} ${to} 301`);
  };
  for (const [from, to] of Object.entries(exportAliasMap())) {
    add(from, to);
  }
  for (const story of stories) {
    const target = story.contentSource
      ? `/stories/${story.id}/parts/1/chapters/1`
      : `/stories/${story.id}/chapters/1`;
    add(`/stories/${story.id}`, target);
    if (story.contentSource) {
      add(`/stories/${story.id}/chapters/1`, target);
    }
  }
  add('/characters/all', '/characters');
  add('/playground/rules', '/playground/games');
  add('/playground/rules/reach-finish', '/playground/games/reach-finish');
  add('/chat/legacy', '/chat');
  lines.push('');
  writeFileSync(resolve(dist, '_redirects'), lines.join('\n'), 'utf-8');
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  generateStaticPages().catch((error) => {
    console.error('generate-static-pages failed:', error);
    process.exitCode = 1;
  });
}
