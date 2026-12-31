// 站内搜索冒烟：验证 fullTextSearch / hybridSearch 在中英两个语料上的行为。
//
// 装载方式（WG6-O02）：直接用 node 的 TS 装载，与单测同一条路径
// （`--experimental-strip-types --import ./tests/ts-resolve-hooks.mjs`），不再起 vite 中间件。
//
// 为什么改：
//  1. WG6-O02 记录的现象是「断言打印完成后进程不退出，需超时强杀」。
//  2. 2026-12-27 复核时还发现更硬的问题：`server.ssrLoadModule('/src/data/fullSearchIndex.ts')`
//     连续两次 `transport invoke timed out after 60000ms`，脚本直接以 exit 1 失败。
//  3. 搜索索引本身不依赖 vite —— `tests/core.test.mjs` 就是直接 import 它跑断言的。
//     换成同一条装载路径后既不会挂起，也不会超时。
//
// 用法：npm run test:search
//   （等价于 node --experimental-strip-types --import ./tests/ts-resolve-hooks.mjs scripts/search-smoke.mjs）
import { fullTextSearch } from '../src/data/fullSearchIndex.ts';
import { hybridSearch } from '../src/lib/hybridSearch.ts';

const failures = [];

function check(name, ok, detail) {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures.push(name);
}

const cases = [
  ['zh "咪呀"', '咪呀', 'zh-CN'],
  ['en "Miia"', 'Miia', 'en'],
  ['zh "Miia" (en word in zh corpus)', 'Miia', 'zh-CN'],
  ['en "咪呀" (zh word in en corpus → expect 0)', '咪呀', 'en'],
  ['en "compound chess"', 'compound chess', 'en'],
  ['zh "复合象棋"', '复合象棋', 'zh-CN'],
  ['en "qet"', 'qet', 'en'],
  ['zh "QET"', 'QET', 'zh-CN'],
];

const counts = new Map();
for (const [label, q, locale] of cases) {
  const hits = fullTextSearch(q, locale);
  counts.set(label, hits.length);
  console.log(`${label}: ${hits.length} hits` + (hits[0] ? ` | top: ${hits[0].item.id}` : ''));
}

// 语料分区是站点约定：英文模式只查英文语料，中文词在英文语料里必须 0 命中。
check('中文语料能搜到「咪呀」', counts.get('zh "咪呀"') > 0, `${counts.get('zh "咪呀"')} 条`);
check('英文语料能搜到 "Miia"', counts.get('en "Miia"') > 0, `${counts.get('en "Miia"')} 条`);
check('英文语料搜中文词为 0', counts.get('en "咪呀" (zh word in en corpus → expect 0)') === 0);
check('中文语料能搜到「复合象棋」', counts.get('zh "复合象棋"') > 0, `${counts.get('zh "复合象棋"')} 条`);

console.log('\nhybridSearch locale behavior:');
const h1 = hybridSearch('谁和小满关系最好', 5, 'zh-CN');
const h2 = hybridSearch('who is closest to Xiaoman', 5, 'en');
const h3 = hybridSearch('咪呀', 5, 'en');
console.log(`zh query → ${h1.length} hits, top ${h1[0]?.item.id ?? '-'}`);
console.log(`en query → ${h2.length} hits, top ${h2[0]?.item.id ?? '-'}`);
console.log(`en corpus with zh query → ${h3.length} hits (expect 0)`);

check('hybridSearch 中文查询有命中', h1.length > 0);
check('hybridSearch 英文查询有命中', h2.length > 0);
check('hybridSearch 英文语料搜中文词为 0', h3.length === 0);
check('hybridSearch 空查询返回空数组', hybridSearch('   ').length === 0);

if (failures.length) {
  console.log(`\n${failures.length} 项未通过。`);
  process.exit(1);
}
console.log('\n全部通过。');
