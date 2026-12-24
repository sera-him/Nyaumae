import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calculateVeilDecision, formatVeilNumber } from '../src/lib/veilDecisionCalculator.ts';
import {
  evaluateWorldRule,
  formatWorldRuleNumber,
} from '../src/lib/worldRuleCalculatorEngine.ts';
import {
  WORLD_RULE_CALCULATOR_CONFIGS,
  WORLD_RULE_CALCULATOR_CONFIG_MAP,
} from '../src/data/worldRuleCalculators.ts';
import { WORLD_RULE_CALCULATOR_PLACEMENTS } from '../src/data/worldRuleCalculatorPlacements.ts';

test('hybridSearch module exists and exports hybridSearch', () => {
  const src = readFileSync('src/lib/hybridSearch.ts', 'utf-8');
  assert.match(src, /export function hybridSearch/);
});

test('storageSync has versioned migration + import guards', () => {
  const src = readFileSync('src/lib/storageSync.ts', 'utf-8');
  assert.match(src, /STORAGE_EXPORT_VERSION/);
  assert.match(src, /unsupported-storage-version/);
  assert.match(src, /migrateVersioned/);
});

test('cloudSync covers comments/likes/progress', () => {
  const src = readFileSync('src/lib/cloudSync.ts', 'utf-8');
  assert.match(src, /addComment/);
  assert.match(src, /toggleLike/);
  assert.match(src, /saveProgress/);
});

test('i18n defaults to zh-CN with en toggle', () => {
  const src = readFileSync('src/lib/i18n.ts', 'utf-8');
  assert.match(src, /zh-CN/);
  assert.match(src, /'en'|"en"/);
  const html = readFileSync('index.html', 'utf-8');
  assert.match(html, /lang="zh-CN"/);
  assert.match(html, /feed\.xml/);
});

test('site language switch translates via source-level L() dictionary instead of reloading', () => {
  const dict = readFileSync('src/lib/translations/dictionary.ts', 'utf-8');
  assert.match(dict, /EXACT_TRANSLATIONS/);
  assert.match(dict, /PHRASE_TRANSLATIONS/);

  // i18n 重构后：翻译在源头经 L()/MANUAL_EN 完成，运行时 DOM 翻译器（pageTranslator.ts）已移除。
  const manual = readFileSync('src/lib/translations/manual.ts', 'utf-8');
  assert.match(manual, /export const MANUAL_EN/);
  assert.match(manual, /getLocale/);

  const aids = readFileSync('src/components/SiteAids.tsx', 'utf-8');
  assert.doesNotMatch(aids, /location\.reload\(\)/);
});

test('canon review flow wraps guard', () => {
  const src = readFileSync('src/conversation/canonReview.ts', 'utf-8');
  assert.match(src, /canonGuard/);
  assert.match(src, /recordDecision/);
});


test('veil decision calculator applies the strict 10σ threshold', () => {
  const passing = calculateVeilDecision('55', '0.3');
  assert.equal(passing.valid, true);
  assert.equal(passing.threshold, 53);
  assert.equal(passing.margin, 2);
  assert.equal(passing.passes, true);

  const equal = calculateVeilDecision('53', '0.3');
  assert.equal(equal.threshold, 53);
  assert.equal(equal.margin, 0);
  assert.equal(equal.passes, false);

  assert.equal(calculateVeilDecision('50', '0').passes, false);
  assert.equal(calculateVeilDecision('50.0001', '0').passes, true);
});

test('veil decision calculator handles impossible thresholds and invalid inputs', () => {
  const impossible = calculateVeilDecision('100', '5.1');
  assert.equal(impossible.valid, true);
  assert.equal(impossible.threshold, 101);
  assert.equal(impossible.passes, false);

  const empty = calculateVeilDecision('', '0.3');
  assert.equal(empty.valid, false);
  assert.equal(empty.supportError, true);
  assert.equal(empty.sigmaError, false);
  assert.equal(empty.threshold, null);

  assert.equal(calculateVeilDecision('101', '0.3').supportError, true);
  assert.equal(calculateVeilDecision('55', '-0.1').sigmaError, true);
  assert.equal(calculateVeilDecision('not-a-number', '0.3').valid, false);
});

test('veil decision number formatting suppresses floating-point noise', () => {
  assert.equal(formatVeilNumber(50 + 10 * 0.29), '52.9');
  assert.equal(formatVeilNumber(0), '0');
  assert.equal(formatVeilNumber(-2), '-2');
});

function defaultsForRule(id) {
  return Object.fromEntries(
    WORLD_RULE_CALCULATOR_CONFIG_MAP[id].fields.map((field) => [field.key, field.defaultValue]),
  );
}

function runRule(id, overrides = {}) {
  return evaluateWorldRule(id, { ...defaultsForRule(id), ...overrides });
}

function metricValue(result, index = 0) {
  return result.metrics[index].valueZh;
}

test('all 35 world-rule calculators have valid bilingual defaults and placements', () => {
  assert.equal(WORLD_RULE_CALCULATOR_CONFIGS.length, 35);
  assert.equal(WORLD_RULE_CALCULATOR_PLACEMENTS.length, 32);
  const placedIds = WORLD_RULE_CALCULATOR_PLACEMENTS.flatMap((item) => item.calculatorIds);
  assert.equal(new Set(placedIds).size, 35);
  assert.deepEqual([...placedIds].sort(), WORLD_RULE_CALCULATOR_CONFIGS.map((item) => item.id).sort());

  const source = readFileSync('src/sections/WorldSettings.tsx', 'utf-8');
  for (const config of WORLD_RULE_CALCULATOR_CONFIGS) {
    const defaults = defaultsForRule(config.id);
    const result = evaluateWorldRule(config.id, defaults);
    assert.equal(result.valid, true, `${config.id} default inputs must be valid`);
    for (const field of config.fields) {
      if (field.type !== 'number') continue;
      const value = Number(defaults[field.key]);
      assert.ok(Number.isFinite(value), `${config.id}.${field.key} default must be numeric`);
      if (field.min !== undefined) assert.ok(value >= field.min, `${config.id}.${field.key} below min`);
      if (field.max !== undefined) assert.ok(value <= field.max, `${config.id}.${field.key} above max`);
    }
    assert.ok(result.status || result.metrics.length > 0, `${config.id} must show a result`);
    assert.ok(config.titleZh && config.titleEn && config.formulaZh && config.formulaEn);
    assert.equal(
      source.split(`<WorldRuleCalculator calculatorId="${config.id}" en={_en} />`).length - 1,
      1,
      `${config.id} should be mounted exactly once`,
    );
  }
});

test('world-rule formulas cover p2r, importance, era, probability and elder rate', () => {
  assert.equal(metricValue(runRule('p2r', { r: '0.5' })), '1');
  assert.equal(metricValue(runRule('importance'), 2), '6');
  assert.equal(metricValue(runRule('nyaumaeEra', { age: '25' })), '1');
  assert.equal(runRule('sacrificeRisk', { poolSize: '100', selected: '25' }).metrics[0].valueZh, '25%');
  assert.match(runRule('elderDevelopment', { years: '60', affected: 'yes' }).metrics[0].valueZh, /^50$/);

  assert.equal(runRule('externalGoodness', { majorityVoluntary: 'no', notVoluntary: 'yes' }).status.tone, 'reject');
  assert.equal(runRule('externalGoodness', { majorityVoluntary: 'no', notVoluntary: 'no' }).status.tone, 'neutral');

  assert.equal(runRule('arkAdmission', { probability: '10' }).status.tone, 'pass');
  assert.equal(runRule('arkAdmission', { x: '0', y: '0', probability: '10' }).metrics[1].valueZh, '不符合');
  assert.equal(runRule('arkAdmission', { x: '0', y: '0', probability: '9.999' }).status.tone, 'pass');

  assert.equal(runRule('glove', { g: '0.9', population: '200', target: '100', slope: '0.01' }).status.tone, 'reject');
});

test('city reset, citizen upgrades, age titles and fundraising keep boundaries', () => {
  const expectedMeanYears = 1 / (365 * 0.0002354);
  assert.ok(metricValue(runRule('cityResetProbability')).includes(formatWorldRuleNumber(expectedMeanYears)));
  assert.equal(runRule('citizenUpgrade', { target: '13', biological: '12' }).status.tone, 'reject');
  assert.equal(runRule('citizenUpgrade', { current: '25', target: '26', biological: '26', passed: 'no' }).status.tone, 'pass');
  assert.equal(runRule('citizenUpgrade', { target: '5' }).status.tone, 'reject');

  assert.equal(metricValue(runRule('ageDigit', { age: '2' })), '小宝宝');
  assert.equal(metricValue(runRule('ageDigit', { age: '3' })), '小朋友');
  assert.equal(metricValue(runRule('ageDigit', { age: '59048' })), '祖师');

  assert.equal(runRule('fundraising', { shares: '50, 49.999' }).status.tone, 'reject');
  assert.equal(runRule('fundraising', { shares: '50, 50' }).status.tone, 'pass');

  const consensus = (shares) => runRule('fundraising', { shares, mode: 'consensus' });
  assert.equal(metricValue(consensus('100, 100, 100'), 0), '100%');
  assert.equal(metricValue(consensus('100, 99'), 0), '99%');
  assert.equal(metricValue(consensus('30, 40, 30.01'), 0), '33%');
  assert.equal(metricValue(consensus('90, 90, 90, 90, 10'), 0), '80%');
  assert.equal(metricValue(consensus('50, 49.999'), 0), '50%');
  assert.equal(metricValue(consensus('0, 0'), 0), '0%');
  assert.equal(consensus('100, 100').status.tone, 'neutral');
});

test('DB-PCF, welfare ratio test and tax V1 match formulas and patches', () => {
  const db = runRule('dbPcf');
  assert.equal(db.metrics[0].valueZh, '1125');
  assert.equal(db.metrics[2].valueZh, '120');
  assert.equal(db.metrics[3].valueZh, '36');

  assert.equal(runRule('welfareTest').status.tone, 'pass');
  assert.equal(runRule('welfareTest', { childP: '10', adultP: '3' }).status.tone, 'reject');
  assert.equal(runRule('welfareTest', { childAge: '4', childP: '100', adultP: '0' }).status.tone, 'pass');
  assert.equal(runRule('welfareTest', { childAge: '4', adultDeathStance: 'oppose' }).status.tone, 'reject');

  const headcount = runRule('taxV1', {
    declarations: '20, 20, 80, 0',
    outputs: '100, 100, 0, 0',
    mode: 'headcount',
  });
  assert.equal(headcount.metrics[0].valueZh, '80%');
  const patched = runRule('taxV1', {
    declarations: '20, 20, 80, 0',
    outputs: '100, 100, 0, 0',
    mode: 'output',
  });
  assert.equal(patched.metrics[0].valueZh, '20%');

  const tied = runRule('taxV1', { declarations: '10, 20', outputs: '10, 10', mode: 'headcount' });
  assert.equal(tied.status.tone, 'neutral');
  assert.match(tied.status.textZh, /最低者 10%/);
});

test('age, parent cost, teacher votes and school-seat accounting rules calculate', () => {
  assert.equal(runRule('selfChosenAge', { current: '10', years: '3', target: '13' }).status.tone, 'pass');
  assert.equal(runRule('selfChosenAge', { current: '10', years: '3', target: '14' }).status.tone, 'reject');
  assert.equal(runRule('ageOptIn', { tookExam: 'no' }).status.tone, 'neutral');
  assert.equal(metricValue(runRule('ageOptIn', { age: '20', examScore: '40' }), 1), '60');
  assert.equal(metricValue(runRule('parentPaying', { cost: '1000' }), 1), '2000');
  assert.equal(runRule('teacherVoting', { scores: '-4, -2, 0' }).status.tone, 'reject');
  assert.equal(runRule('teacherVoting', { scores: '-4, 2, 2' }).status.tone, 'pass');

  const seat = runRule('schoolSeatTrading', { price: '1000' });
  assert.equal(seat.metrics[0].valueZh, '950');
  assert.equal(seat.metrics[1].valueZh, '50');
});

test('lottery, stride, energy and combat resolvers preserve explicit source rules', () => {
  assert.equal(metricValue(runRule('swingLottery', { tickets: '3', shares: '1,1' }), 1), '1.5，1.5');
  assert.equal(metricValue(runRule('swingStride', { track: '30', shares: '1,2' })), '10，20');
  assert.equal(metricValue(runRule('winterBreak')), '1200');
  const energy = runRule('aiEnergy');
  assert.equal(energy.metrics[0].valueZh, '1');
  assert.equal(energy.metrics[1].valueZh, '860');

  assert.equal(runRule('combat').status.textZh.includes('反弹'), true);
  assert.equal(runRule('combat', { actionA: 'laser', actionB: 'laser' }).status.tone, 'neutral');
  assert.equal(runRule('combat', { energyA: '1', actionA: 'ddos' }).valid, false);
});

test('sentencing, hate metric, victim cap and regulation checks use exact comparisons', () => {
  const buyout = runRule('sentencingBuyout', { coerced: 'yes' });
  assert.equal(buyout.metrics[1].valueZh, '320000');
  assert.equal(buyout.metrics[2].valueZh, '170000');
  assert.equal(buyout.metrics[3].valueZh, '4.25 年');

  assert.equal(runRule('sentencingRange', { A: '8', B: '3', proposal: '5' }).status.tone, 'pass');
  assert.equal(runRule('sentencingRange', { A: '8', B: '3', proposal: '2.99' }).status.tone, 'reject');

  const hate = runRule('hateScore', {
    weights: '1,1',
    adultPunishments: '6,10',
    childPunishments: '2,4',
  });
  assert.equal(hate.metrics[2].valueZh, '5');
  assert.equal(hate.metrics[3].valueZh, '9');
  assert.equal(runRule('victimCap', { original: '12', reference: '8' }).metrics[0].valueZh, '8');

  assert.equal(runRule('regulationMonotonic', { c2: '2', p2: '4' }).status.tone, 'reject');
  assert.equal(runRule('regulationMonotonic', { p2: '5' }).status.tone, 'pass');
  assert.equal(runRule('regulationMonotonic', { c2: '2', u2: '0', k2: '0', p2: '5' }).status.tone, 'pass');

  assert.equal(runRule('regulationStartLine', { start: '6' }).status.tone, 'pass');
  assert.equal(runRule('regulationStartLine', { start: '14', selfLevel: '14' }).status.tone, 'reject');
  assert.equal(runRule('regulationStartLine', { start: '14.1', selfLevel: '14' }).status.tone, 'pass');
});

test('concentric circles, Nyaumae law and district permissions cover deterministic branches', () => {
  assert.equal(runRule('concentricMonotonic', { treatments: '1,1,2,4' }).status.tone, 'pass');
  assert.equal(runRule('concentricMonotonic', { treatments: '1,3,2,4' }).status.tone, 'reject');

  assert.match(metricValue(runRule('nyaumaeLaw')), /限制民事行为能力/);
  assert.equal(runRule('nyaumaeLaw', { age: '6', victimFault: 'none' }).metrics[2].valueZh, '达到年龄门槛');
  assert.equal(runRule('nyaumaeLaw', { age: '14' }).metrics[4].valueZh, '满 14 岁，可申请');

  assert.equal(runRule('sixDistricts', { district: 'A', substance: 'alcohol' }).status.tone, 'pass');
  assert.equal(runRule('sixDistricts', { district: 'A', substance: 'tobacco' }).status.tone, 'reject');
  assert.equal(runRule('sixDistricts', { district: 'E', substance: 'fentanyl' }).status.tone, 'pass');

  assert.equal(runRule('hateScore', { weights: '1,2', adultPunishments: '1' }).valid, false);
  assert.equal(runRule('p2r', { r: '0' }).valid, false);
});
