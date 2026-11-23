import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(path, 'utf-8');

const boxDuel = read('src/sections/BoxDuel.tsx');
const catMouse = read('src/pages/CatMouseGame.tsx');
const giantCatch = read('src/sections/GiantCatch.tsx');
const catMachine = read('src/sections/CatMachine.tsx');
const neuralEcho = read('src/sections/NeuralEcho.tsx');

/** 截取 BoxDuel 中某个函数声明到下一个函数声明之间的源码片段。 */
function sliceFunction(src, signature, nextSignature) {
  const start = src.indexOf(signature);
  assert.ok(start >= 0, `未找到函数声明: ${signature}`);
  const end = src.indexOf(nextSignature, start);
  return src.slice(start, end >= 0 ? end : src.length);
}

test('P0-2: continueOpening 在继续开箱前复位 blockRef（人类分支不再被永久拦截）', () => {
  const body = sliceFunction(boxDuel, 'function continueOpening()', 'function resolveDeal(');
  // 复位必须发生在 setPhase("opening") / AI 重新上锁之前，拒绝出价与拒绝议价后都能回到开箱流程。
  const resetPos = body.indexOf('blockRef.current = false');
  const phasePos = body.indexOf("setPhase('opening')");
  const relockPos = body.indexOf('blockRef.current = true');
  assert.ok(resetPos >= 0, 'continueOpening 必须先把 blockRef.current 复位为 false');
  if (phasePos >= 0) assert.ok(resetPos < phasePos, '复位必须早于回到 opening 阶段');
  if (relockPos >= 0) assert.ok(resetPos < relockPos, '复位必须早于 AI 分支重新上锁');
});

test('P2-18: 议价弹窗使用传入的真实出价，不再读渲染闭包里的陈旧 offer', () => {
  assert.match(boxDuel, /function showNegotiate\(baseOffer: number\)/);
  assert.match(boxDuel, /function submitNegotiate\(baseOffer: number\)/);
  // 提示显示真实当前出价
  assert.match(boxDuel, /inputHint: `当前出价: \$\{fmt\(baseOffer\)\}`/);
  // 下限校验对真实出价值生效
  assert.match(boxDuel, /if \(val < baseOffer\) return;/);
  // 不得再引用旧闭包 offer 做下限判断
  assert.doesNotMatch(boxDuel, /val < offer\b/);
  // 取消议价回到决策弹窗时带回最新出价
  assert.match(boxDuel, /proceedToDecision\(baseOffer\)/);
  // 决策弹窗的议价入口把当前出价传进弹窗回调
  assert.match(boxDuel, /action: \(\) => showNegotiate\(o\)/);
});

test('BB-03: 箱子网格宽屏使用有效 13 列写法，不再出现 Tailwind 无效类', () => {
  assert.match(boxDuel, /sm:grid-cols-\[repeat\(13,minmax\(0,1fr\)\)\]/);
  assert.doesNotMatch(boxDuel, /sm:grid-cols-13\b/);
});

test('CM-01: 额外猫爪价格固定为文案承诺的 2 鱼干', () => {
  assert.match(catMachine, /const extraMovePrice = 2;/);
  assert.doesNotMatch(catMachine, /4 - treatDrawerLevel/);
  assert.doesNotMatch(catMachine, /treatDrawerLevel/);
});

test('CHASE-03: 大人国页头 kicker 使用真实 &，不再渲染 &amp; 字面量', () => {
  assert.doesNotMatch(giantCatch, /&amp;/);
  assert.match(giantCatch, /GIANT & TINY/);
});

test('CHASE-06: 神经回响只要局内有进度就弹重开确认，后半局不再跳过确认', () => {
  assert.match(neuralEcho, /if \(turnIndex > 0 && !confirmAction\(/);
  assert.doesNotMatch(neuralEcho, /turnIndex < 32/);
});

test('P2-12: 玩家操控喵呜被围时有可见提示与停留跳过入口（不改胜负规则）', () => {
  assert.match(giantCatch, /const mouseTrapped =/);
  assert.match(giantCatch, /const skipMouseTurn = useCallback/);
  assert.match(giantCatch, /mouseTrapped && state\.phase === 'playing'/);
  // 兜底语义对齐 AI 侧：只推进回合，不判负/判胜
  assert.match(giantCatch, /stay put this turn|停留本回合/);
});

test('P2-1(11): 大人国日志在写入时按 locale 生成中英句子', () => {
  assert.match(giantCatch, /const logIsEn = \(\) => getLocale\(\) === 'en'/);
  assert.match(giantCatch, /Mew-mew scurries to/);
  assert.match(giantCatch, /Manman's fingertip lands on/);
});

test('P2-1(10): 神经回响阵营名 / 阶段名 / 行动提示在 EN 下走英文分支', () => {
  assert.match(neuralEcho, /PLAYER_NAME_EN/);
  assert.match(neuralEcho, /nameEn: 'Sprout'/);
  assert.match(neuralEcho, /to move/);
  assert.match(neuralEcho, /Cyan A/);
  assert.match(neuralEcho, /Violet B/);
});

test('P2-1(12): 猫鼠标题两段之间 EN 下补空格，中文下不补', () => {
  const spaces = catMouse.match(/\{_en \? ' ' : ''\}/g) ?? [];
  assert.ok(spaces.length >= 2, '标题与标语两处拼接都应有 locale 条件空格');
});
