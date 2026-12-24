import type {
  RuleCalculationResult,
  RuleMetric,
  RuleStatus,
  RuleValues,
} from './worldRuleCalculatorTypes';
import { WORLD_RULE_FIELD_ERROR } from './worldRuleCalculatorTypes';

export function formatWorldRuleNumber(value: number): string {
  if (!Number.isFinite(value)) return '∞';
  return String(Number(value.toFixed(6)));
}

function invalidResult(): RuleCalculationResult {
  return {
    valid: false,
    metrics: [],
    errorZh: WORLD_RULE_FIELD_ERROR.zh,
    errorEn: WORLD_RULE_FIELD_ERROR.en,
  };
}

function makeResult(metrics: RuleMetric[], status?: RuleStatus): RuleCalculationResult {
  return { valid: true, metrics, status };
}

function metric(labelZh: string, labelEn: string, value: number | string, valueEn?: string): RuleMetric {
  return {
    labelZh,
    labelEn,
    valueZh: typeof value === 'number' ? formatWorldRuleNumber(value) : value,
    valueEn: valueEn ?? (typeof value === 'number' ? formatWorldRuleNumber(value) : value),
  };
}

function numbers(values: RuleValues, keys: string[]): Record<string, number> | null {
  const parsed: Record<string, number> = {};
  for (const key of keys) {
    const raw = values[key];
    if (raw === undefined || raw.trim() === '') return null;
    const value = Number(raw);
    if (!Number.isFinite(value)) return null;
    parsed[key] = value;
  }
  return parsed;
}

function numberList(raw: string | undefined, min = -Infinity, max = Infinity): number[] | null {
  if (!raw || raw.trim() === '') return null;
  const tokens = raw.split(/[,，、;；\n\s]+/).filter(Boolean);
  if (!tokens.length) return null;
  const result = tokens.map(Number);
  return result.every((value) => Number.isFinite(value) && value >= min && value <= max) ? result : null;
}

function isNonNegativeInteger(value: number): boolean {
  return Number.isInteger(value) && value >= 0;
}

function weightedMean(values: number[], weights: number[]): number | null {
  if (values.length !== weights.length || !values.length) return null;
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  if (totalWeight <= 0) return null;
  return values.reduce((sum, value, index) => sum + value * weights[index], 0) / totalWeight;
}

function joinNumbers(values: number[]): string {
  return values.map(formatWorldRuleNumber).join('，');
}

interface SkillSpec {
  cost: number;
  attack?: number;
  nameZh: string;
  nameEn: string;
}

const SKILLS: Record<string, SkillSpec> = {
  discharge: { cost: 1, attack: 1, nameZh: '放电', nameEn: 'Discharge' },
  double: { cost: 2, attack: 2, nameZh: '双放电', nameEn: 'Double discharge' },
  high: { cost: 3, attack: 3, nameZh: '高压电', nameEn: 'High voltage' },
  laser: { cost: 4, attack: 4, nameZh: '激光', nameEn: 'Laser' },
  railgun: { cost: 6, attack: 4, nameZh: '电磁炮', nameEn: 'Railgun' },
  virus: { cost: 6, attack: 5, nameZh: '病毒', nameEn: 'Virus' },
  ddos: { cost: 8, attack: 5, nameZh: 'DDOS', nameEn: 'DDOS' },
  coin: { cost: 0, nameZh: '投币', nameEn: 'Coin' },
  ground: { cost: 0, nameZh: '接地', nameEn: 'Ground' },
  mirror: { cost: 1, nameZh: '镜子', nameEn: 'Mirror' },
  cage: { cost: 1, nameZh: '笼子', nameEn: 'Cage' },
  shield: { cost: 3, nameZh: '护罩', nameEn: 'Shield' },
  netshield: { cost: 1, nameZh: '网盾', nameEn: 'Net shield' },
  netpolice: { cost: 2, nameZh: '网警', nameEn: 'Net police' },
  computeshield: { cost: 3, nameZh: '算盾', nameEn: 'Compute shield' },
  supershield: { cost: 5, nameZh: '超级盾', nameEn: 'Super shield' },
};

function defenseResult(defender: string, attack: string): 'continue' | 'reflect' | 'none' {
  if (defender === 'supershield') return 'continue';
  if (defender === 'ground' && ['discharge', 'double', 'high'].includes(attack)) return 'continue';
  if (defender === 'mirror' && attack === 'laser') return 'reflect';
  if (defender === 'cage' && attack === 'railgun') return 'continue';
  if (defender === 'shield' && ['discharge', 'double', 'high', 'railgun', 'laser'].includes(attack)) return 'continue';
  if (defender === 'netshield' && attack === 'virus') return 'continue';
  if (defender === 'netpolice' && attack === 'virus') return 'reflect';
  if (defender === 'computeshield' && ['virus', 'ddos'].includes(attack)) return 'continue';
  return 'none';
}

function evaluateCombat(values: RuleValues): RuleCalculationResult {
  const n = numbers(values, ['energyA', 'energyB']);
  const a = SKILLS[values.actionA];
  const b = SKILLS[values.actionB];
  if (!n || !a || !b || n.energyA < 0 || n.energyB < 0 || n.energyA < a.cost || n.energyB < b.cost) {
    return invalidResult();
  }
  const afterA = n.energyA - a.cost + (values.actionA === 'coin' ? 1 : 0);
  const afterB = n.energyB - b.cost + (values.actionB === 'coin' ? 1 : 0);
  let outcome = '';
  let outcomeEn = '';
  let status: RuleStatus | undefined;
  const aAttack = a.attack !== undefined;
  const bAttack = b.attack !== undefined;

  if (aAttack && bAttack) {
    if (a.attack! > b.attack!) {
      outcome = 'A 胜：双方同时攻击，A 的攻击值更高。';
      outcomeEn = 'A wins: both attack and A has the higher attack value.';
      status = { tone: 'pass', textZh: outcome, textEn: outcomeEn };
    } else if (b.attack! > a.attack!) {
      outcome = 'B 胜：双方同时攻击，B 的攻击值更高。';
      outcomeEn = 'B wins: both attack and B has the higher attack value.';
      status = { tone: 'reject', textZh: outcome, textEn: outcomeEn };
    } else {
      outcome = '双方攻击值相同；原文未规定平局处理。';
      outcomeEn = 'Equal attack values; the original rule does not specify a tie-break.';
      status = { tone: 'neutral', textZh: outcome, textEn: outcomeEn };
    }
  } else if (aAttack) {
    const defense = defenseResult(values.actionB, values.actionA);
    if (defense === 'reflect') {
      outcome = `A 的攻击被${b.nameZh}反弹，A 败。`;
      outcomeEn = `A's attack is reflected by ${b.nameEn}; A loses.`;
      status = { tone: 'reject', textZh: outcome, textEn: outcomeEn };
    } else if (defense === 'continue') {
      outcome = '攻击被防御，游戏继续。';
      outcomeEn = 'The attack is defended; play continues.';
      status = { tone: 'neutral', textZh: outcome, textEn: outcomeEn };
    } else {
      outcome = '攻击未被防御，A 胜。';
      outcomeEn = 'The attack is undefended; A wins.';
      status = { tone: 'pass', textZh: outcome, textEn: outcomeEn };
    }
  } else if (bAttack) {
    const defense = defenseResult(values.actionA, values.actionB);
    if (defense === 'reflect') {
      outcome = `B 的攻击被${a.nameZh}反弹，B 败。`;
      outcomeEn = `B's attack is reflected by ${a.nameEn}; B loses.`;
      status = { tone: 'reject', textZh: outcome, textEn: outcomeEn };
    } else if (defense === 'continue') {
      outcome = '攻击被防御，游戏继续。';
      outcomeEn = 'The attack is defended; play continues.';
      status = { tone: 'neutral', textZh: outcome, textEn: outcomeEn };
    } else {
      outcome = '攻击未被防御，B 胜。';
      outcomeEn = 'The attack is undefended; B wins.';
      status = { tone: 'pass', textZh: outcome, textEn: outcomeEn };
    }
  } else {
    outcome = '双方均未攻击，游戏继续。';
    outcomeEn = 'Neither side attacks; play continues.';
    status = { tone: 'neutral', textZh: outcome, textEn: outcomeEn };
  }

  return makeResult([
    metric('A 行动后剩余算力', 'A compute after action', afterA),
    metric('B 行动后剩余算力', 'B compute after action', afterB),
  ], status);
}

export function evaluateWorldRule(id: string, values: RuleValues): RuleCalculationResult {
  switch (id) {
    case 'p2r': {
      const n = numbers(values, ['r']);
      if (!n || n.r <= 0) return invalidResult();
      return makeResult([
        metric('p₂r = −log₂r', 'p₂r = −log₂r', -Math.log2(n.r)),
        metric('公式输入 r', 'Input r', n.r),
      ], { tone: 'neutral', textZh: '这里只计算定义式，不从样本数值反推亲属关系。', textEn: 'This evaluates the definition only; kinship is not inferred from sample values.' });
    }
    case 'importance': {
      const scores = numberList(values.scores);
      const weights = numberList(values.weights, 0, 1);
      if (!scores || !weights || scores.length !== weights.length) return invalidResult();
      const adjusted = scores.map((score, index) => score * weights[index]);
      return makeResult([
        metric('参评项目数', 'Entries included', scores.length),
        metric('各项目折算分', 'Adjusted scores', joinNumbers(adjusted)),
        metric('最高重要程度', 'Maximum importance', Math.max(...adjusted)),
      ], { tone: 'neutral', textZh: '仅对本次输入的评分样本取最大值，不代表原文所说的全部未来已输入。', textEn: 'The maximum is taken over these sample inputs only, not literally all future evaluations.' });
    }
    case 'externalGoodness': {
      const allTrue = values.goodPosition === 'yes' && values.majorityVoluntary === 'yes' && values.positive === 'yes';
      const anyBadSignal = values.rulerAvoid === 'yes' || values.fewOnly === 'yes' || values.notVoluntary === 'yes';
      if (allTrue) {
        return makeResult([], { tone: 'pass', textZh: '满足三项好行为条件：外部判定为“好”。', textEn: 'All three good-behavior conditions hold: judged good externally.' });
      }
      if (anyBadSignal) {
        return makeResult([], { tone: 'reject', textZh: '至少出现一项负面条件：外部判定为“有可能是坏的”。', textEn: 'At least one negative condition holds: externally judged “potentially bad”.' });
      }
      return makeResult([], { tone: 'neutral', textZh: '既未满足完整的好行为条件，也未给出任一负面条件；原规则不作确定结论。', textEn: 'Neither the complete good-behavior condition nor a negative condition holds; the rule gives no definite verdict.' });
    }
    case 'nyaumaeEra': {
      const n = numbers(values, ['age']);
      if (!n || n.age < 0 || !Number.isInteger(n.age)) return invalidResult();
      const modulo = ((n.age % 12) + 12) % 12;
      return makeResult([
        metric('纪元年龄（年龄 mod 12）', 'Epoch age (age mod 12)', modulo),
        metric('取模前的年龄', 'Age before modulo', n.age),
      ]);
    }
    case 'sacrificeRisk': {
      const n = numbers(values, ['poolSize', 'selected']);
      if (!n || n.poolSize <= 0 || n.selected < 0 || n.poolSize > 1e9 || n.selected > 1e9 || !Number.isInteger(n.poolSize) || !Number.isInteger(n.selected) || n.selected > n.poolSize) return invalidResult();
      const risk = n.selected / n.poolSize;
      return makeResult([
        metric('单次抽取命中比例', 'Selection probability', `${formatWorldRuleNumber(risk * 100)}%`),
        metric('不命中比例', 'Non-selection probability', `${formatWorldRuleNumber((1 - risk) * 100)}%`),
        metric('抽签人数／抽签池', 'Selected / pool', `${n.selected} / ${n.poolSize}`),
      ], { tone: 'neutral', textZh: '适用于方案 1 的全体池或方案 2 的成人池；自愿加入／退出后的平摊规则须另输入重新分配后的风险参数。', textEn: 'Applies to the full pool in scheme 1 or adult pool in scheme 2; voluntary entry/exit redistribution needs its own pool parameters.' });
    }
    case 'arkAdmission': {
      const n = numbers(values, ['x', 'y', 'probability']);
      if (!n || n.probability < 0 || n.probability > 100) return invalidResult();
      const circle1 = n.x >= 0 && n.y >= 0 && n.x + n.y > 0;
      const circle2 = n.probability < 10;
      return makeResult([
        metric('标准一：双向正向好感', 'Criterion 1: mutual nonnegative affinity', circle1 ? '符合' : '不符合', circle1 ? 'Met' : 'Not met'),
        metric('标准二：归责概率 < 10%', 'Criterion 2: probability < 10%', circle2 ? '符合' : '不符合', circle2 ? 'Met' : 'Not met'),
      ], { tone: circle1 || circle2 ? 'pass' : 'reject', textZh: circle1 || circle2 ? '至少满足一套标准，属于两个标准集合的并集。' : '两套标准均不满足。', textEn: circle1 || circle2 ? 'At least one criterion is met (union of the two sets).' : 'Neither criterion is met.' });
    }
    case 'glove': {
      const n = numbers(values, ['g', 'population', 'target', 'slope']);
      if (!n || n.g < 0 || n.g > 1 || n.population < 0 || n.target < 0 || n.slope < 0) return invalidResult();
      const h = Math.max(0, n.slope * (n.population - n.target));
      const p = Math.min(1, n.g + h);
      return makeResult([
        metric('人头项 h', 'Population term h', h),
        metric('单次出生触发概率 p', 'Trigger probability per birth p', `${formatWorldRuleNumber(p * 100)}%`),
        metric('每 1000 次出生的期望触发数', 'Expected triggers per 1000 births', 1000 * p),
      ], { tone: p >= 1 ? 'reject' : 'neutral', textZh: 'g 和 h 的斜率由创始人参数给定；此处只代入原式 p = min(1, g + h)。', textEn: 'g and the slope of h are founder-supplied parameters; this only substitutes into p = min(1, g + h).' });
    }
    case 'cityResetProbability': {
      const n = numbers(values, ['dailyPercent', 'years']);
      if (!n || n.dailyPercent <= 0 || n.dailyPercent > 100 || n.years < 0) return invalidResult();
      const p = n.dailyPercent / 100;
      const annual = 1 - Math.pow(1 - p, 365);
      const horizon = 1 - Math.pow(1 - p, 365 * n.years);
      return makeResult([
        metric('平均触发间隔', 'Mean interval between resets', `${formatWorldRuleNumber(1 / (365 * p))} 年`, `${formatWorldRuleNumber(1 / (365 * p))} years`),
        metric('一年内至少触发一次', 'At least one reset in one year', `${formatWorldRuleNumber(annual * 100)}%`),
        metric('指定年数内至少触发一次', 'At least one reset within entered years', `${formatWorldRuleNumber(horizon * 100)}%`),
      ]);
    }
    case 'cityResetAllocation': {
      const n = numbers(values, ['assets', 'population', 'target', 'childlessAdults']);
      if (!n || n.assets < 0 || n.population <= 0 || n.target < 0 || n.childlessAdults < 0 || n.childlessAdults > n.population || ![n.population, n.target, n.childlessAdults].every(Number.isInteger)) return invalidResult();
      const weight1 = n.population - n.childlessAdults;
      const weight2 = n.target - n.childlessAdults;
      return makeResult([
        metric('可拆分财产的人均金额（按人口平分的示例）', 'Equal per-person share of total assets', n.assets / n.population),
        metric('满 25 岁且无子女者权重 N − M', 'Weight N − M for childless people aged ≥25', weight1),
        metric('其余人权重 T − M', 'Weight T − M for everyone else', weight2),
      ], { tone: weight1 < 0 || weight2 < 0 ? 'reject' : 'neutral', textZh: weight1 < 0 || weight2 < 0 ? '按原式计算出现负权重，输入组合需要复核。' : '权重按原式显示；房产等实物在原文中须先拍卖再平分所得。', textEn: weight1 < 0 || weight2 < 0 ? 'The literal formulas produce a negative weight; review the inputs.' : 'Weights follow the literal formulas; indivisible assets are auctioned before proceeds are split.' });
    }
    case 'citizenUpgrade': {
      const n = numbers(values, ['current', 'biological', 'target']);
      if (!n || ![n.current, n.biological, n.target].every(isNonNegativeInteger) || n.current < 6) return invalidResult();
      const testPassed = values.passed === 'yes' || n.current >= 25;
      const valid = values.applied === 'yes' && n.target >= n.current && n.target <= n.biological && testPassed;
      const level = valid ? n.target : n.current;
      return makeResult([
        metric('本次申请后的永久等级', 'Permanent level after this request', level),
        metric('是否达到强制义务教育上限 18 级', 'Reached level 18 compulsory-schooling ceiling', level >= 18 ? '是' : '否', level >= 18 ? 'Yes' : 'No'),
      ], { tone: valid ? 'pass' : 'reject', textZh: valid ? '申请有效：自愿申请、可升不可降、不超过生理年龄，且满足考试／免试条件。' : '本次申请不成立，等级保持原值；可能原因包括未申请、降级、超龄或考试未通过。', textEn: valid ? 'Request valid: voluntary, non-decreasing, within biological age, and test/exemption satisfied.' : 'Request invalid; level remains unchanged (application, downgrade, age or test condition failed).' });
    }
    case 'ageDigit': {
      const n = numbers(values, ['age']);
      if (!n || n.age < 0 || n.age > 59048) return invalidResult();
      const tiers = [
        [2, '小宝宝', 'Baby', '0–2'],
        [8, '小朋友', 'Child', '3–8'],
        [26, '大朋友', 'Older friend', '9–26'],
        [80, '大人', 'Adult', '27–80'],
        [242, '老人', 'Elder', '81–242'],
        [728, '仙人', 'Immortal', '243–728'],
        [2186, '仙人长老', 'Immortal elder', '729–2186'],
        [6560, '仙人资深长老', 'Senior immortal elder', '2187–6560'],
        [19682, '宗师', 'Grandmaster', '6561–19682'],
        [59048, '祖师', 'Founding master', '19683–59048'],
      ] as const;
      const tier = tiers.find(([max]) => n.age <= max)!;
      return makeResult([
        metric('年龄称谓', 'Age title', tier[1], tier[2]),
        metric('所在年龄区间', 'Age bracket', tier[3]),
      ]);
    }
    case 'elderDevelopment': {
      const n = numbers(values, ['years']);
      if (!n || n.years < 0) return invalidResult();
      const developmental = values.affected === 'yes' ? n.years * (5 / 6) : n.years;
      return makeResult([
        metric('发育／衰老对应的进程年数（约）', 'Development/ageing progress (approx.)', developmental),
        metric('相对普通速度少推进的时间', 'Time difference from ordinary rate', n.years - developmental),
      ], { tone: 'neutral', textZh: '“减慢 1/6”按速度为原来的 5/6 换算；原文为约数。', textEn: '“Slowed by 1/6” is converted to a rate of 5/6 of normal; the source value is approximate.' });
    }
    case 'fundraising': {
      const shares = numberList(values.shares, 0, 100);
      if (!shares) return invalidResult();
      if (values.mode === 'consensus') {
        const n = shares.length;
        let level = 0;
        let count = n;
        for (let p = 100; p >= 0; p -= 1) {
          const c = shares.filter((value) => value >= p).length;
          if (c * 100 >= p * n) {
            level = p;
            count = c;
            break;
          }
        }
        const actual = formatWorldRuleNumber((count / n) * 100);
        return makeResult([
          metric('最大满足档位 p*', 'Largest qualifying level p*', `${level}%`),
          metric('该档位：申报 ≥ p* 的人占比', 'Share of people declaring ≥ p*', `${actual}%（${count}/${n} 人）`, `${actual}% (${count}/${n})`),
        ], {
          tone: 'neutral',
          textZh: `从 100% 往下逐档扫描，第一个满足的档位是 ${level}%：至少 ${level}% 的人申报了 ≥${level}%。`,
          textEn: `Scanning downward from 100%, the first qualifying level is ${level}%: at least ${level}% of people declared ≥ ${level}%.`,
        });
      }
      const total = shares.reduce((sum, value) => sum + value, 0);
      const starts = total >= 100 - 1e-12;
      return makeResult([
        metric('认筹份额合计', 'Total subscribed share', `${formatWorldRuleNumber(total)}%`),
        metric('距 100% 的缺口／超出部分', 'Shortfall / surplus', total < 100 ? `缺口 ${formatWorldRuleNumber(100 - total)}%` : `超出 ${formatWorldRuleNumber(total - 100)}%`, total < 100 ? `Short by ${formatWorldRuleNumber(100 - total)}%` : `Above by ${formatWorldRuleNumber(total - 100)}%`),
      ], { tone: starts ? 'pass' : 'reject', textZh: starts ? '达到 100%，按规则启动并划款。' : '未达到 100%，项目取消，分文不收。', textEn: starts ? 'Reached 100%: launch and transfer funds.' : 'Below 100%: cancel with zero charge.' });
    }
    case 'dbPcf': {
      const n = numbers(values, ['B', 'S', 'A', 'R', 'tax', 'year']);
      if (!n || n.B <= 0 || n.S < 0 || n.A < 0 || n.R < 0 || n.tax < 0 || !Number.isInteger(n.year) || n.year < 1) return invalidResult();
      const subsidy = Math.max(0, (n.B - n.S) / n.B) * Math.min(n.A, n.R);
      const rebate = n.year <= 5 ? n.tax * 0.1 : 0;
      const domestic = values.domesticBrand === 'yes' ? n.tax * 0.03 : 0;
      return makeResult([
        metric('单项补贴金额', 'Individual subsidy', subsidy),
        metric('年度专项税抵扣券金额（100%）', 'Annual special-tax voucher (100%)', n.tax),
        metric('第 1–5 年企业研发返还（10%）', 'Years 1–5 R&D rebate (10%)', rebate),
        metric('国产品牌额外抵扣（3%）', 'Domestic-brand extra deduction (3%)', domestic),
        metric('专项账户提取比例示例', '20% earmarked account share of tax pool', n.tax * 0.2),
      ], { tone: 'neutral', textZh: 'B 需满足总补贴需求 ≤ 可用资金池；本模块只核算给定 B 下的金额，不替你解二分搜索。', textEn: 'B must satisfy total subsidy demand ≤ available pool; this computes amounts for a given B, not the binary-search solution.' });
    }
    case 'welfareTest': {
      const n = numbers(values, ['childAge', 'adultAge', 'childP', 'adultP']);
      if (!n || n.childAge < 0 || n.adultAge < 0 || n.childP < 0 || n.adultP < 0) return invalidResult();
      const childA = Math.max(0, n.childAge - 4);
      const adultA = Math.max(0, n.adultAge - 4);
      const stancePass = values.childDeathStance === values.adultDeathStance;
      const formulaBypassed = n.childAge <= 4;
      const left = n.childP * childA;
      const middle = n.adultP * childA;
      const right = n.childP * adultA;
      const formulaPass = formulaBypassed || (left <= middle + 1e-12 && middle <= right + 1e-12);
      const pass = stancePass && formulaPass;
      return makeResult([
        metric('第一关：立场自洽', 'Check 1: position consistency', stancePass ? '通过' : '未通过', stancePass ? 'Pass' : 'Fail'),
        metric('第二关：惩罚比例', 'Check 2: punishment ratio', formulaBypassed ? '有效年龄为 0，公式失效不插手' : (formulaPass ? '通过' : '未通过'), formulaBypassed ? 'Effective age 0: formula bypassed' : (formulaPass ? 'Pass' : 'Fail')),
        metric('左／中／右比较项', 'Left / middle / right terms', `${formatWorldRuleNumber(left)} / ${formatWorldRuleNumber(middle)} / ${formatWorldRuleNumber(right)}`),
      ], { tone: pass ? 'pass' : 'reject', textZh: pass ? '两关均通过，可获得原卡所列福利。' : '未同时通过两关，按规则以下福利全部为零。', textEn: pass ? 'Both checks pass; the listed benefits remain available.' : 'Both checks are required; failing means all listed benefits become zero.' });
    }
    case 'taxV1': {
      const declarations = numberList(values.declarations, 0, 100);
      const outputs = numberList(values.outputs, 0);
      if (!declarations || !outputs || declarations.length !== outputs.length || !declarations.length) return invalidResult();
      const candidates = [...new Set([0, ...declarations])];
      const mode = values.mode === 'output' ? 'output' : 'headcount';
      const entries = candidates.map((rate) => {
        const eligible = declarations.map((declaration, index) => declaration >= rate - 1e-12 ? index : -1).filter((index) => index >= 0);
        const base = mode === 'output'
          ? eligible.reduce((sum, index) => sum + outputs[index], 0)
          : eligible.length;
        return { rate, eligible, objective: rate * base, base };
      });
      const bestObjective = Math.max(...entries.map((entry) => entry.objective));
      const tied = entries.filter((entry) => Math.abs(entry.objective - bestObjective) < 1e-9).map((entry) => entry.rate);
      const best = entries.find((entry) => entry.rate === Math.min(...tied))!;
      const workers = declarations.map((d, index) => d >= best.rate - 1e-12 ? index : -1).filter((index) => index >= 0);
      const workerOutput = workers.reduce((sum, index) => sum + outputs[index], 0);
      const revenue = workerOutput * best.rate / 100;
      const perCapita = revenue / declarations.length;
      const zeroShareApprox = declarations.filter((d) => d === 0).length / declarations.length * 50;
      return makeResult([
        metric('最优税率 t*', 'Optimal rate t*', `${formatWorldRuleNumber(best.rate)}%`),
        metric('并列最优税率', 'Tied optimal rates', tied.length ? `${tied.map(formatWorldRuleNumber).join('%、')}%` : '—', `${tied.map(formatWorldRuleNumber).join(', ')}%`),
        metric('劳动者编号（从 1 开始）', 'Worker indices (from 1)', workers.length ? workers.map((index) => index + 1).join('、') : '无', workers.length ? workers.map((index) => index + 1).join(', ') : 'None'),
        metric('劳动者人数', 'Worker count', workers.length),
        metric('总税收（按产出计税）', 'Total tax revenue (from output)', revenue),
        metric('全民平分后每人所得', 'Equal dividend per person', perCapita),
        metric('零申报占比的近似公式', 'Zero-declaration approximation', `${formatWorldRuleNumber(zeroShareApprox)}%`),
      ], { tone: tied.length > 1 ? 'neutral' : 'pass', textZh: tied.length > 1 ? `最优目标值存在多个并列税率；为继续演示，下面按最低者 ${formatWorldRuleNumber(best.rate)}% 计算劳动者与分红。原规则未规定并列时的选择。` : `模式：${mode === 'output' ? '补丁版（产出之和）' : '原版（人数）'}；总税收按 t* × 劳动者产出之和计算。`, textEn: tied.length > 1 ? `Several rates tie for the optimum. To continue the demonstration, the lowest (${formatWorldRuleNumber(best.rate)}%) is used; the original rule gives no tie-break.` : `Mode: ${mode === 'output' ? 'patched (sum of output)' : 'original (headcount)'}; revenue is computed as t* times total worker output.` });
    }
    case 'selfChosenAge': {
      const n = numbers(values, ['current', 'years', 'target']);
      if (!n || ![n.current, n.years, n.target].every(isNonNegativeInteger)) return invalidResult();
      const maximum = n.current + n.years;
      const possible = n.target >= n.current && n.target <= maximum;
      return makeResult([
        metric('该时段内最高可达法律年龄', 'Maximum reachable legal age', maximum),
        metric('指定目标是否可达', 'Whether target is reachable', possible ? '可达' : '不可达', possible ? 'Reachable' : 'Not reachable'),
      ], { tone: possible ? 'pass' : 'reject', textZh: possible ? '目标可通过若干次 +1 与其余 +0 达到，无需跨岁跳升。' : '每年只能 +0 或 +1，且规则没有降低法律年龄的选项。', textEn: possible ? 'The target can be reached with +1 choices in some years and +0 in the rest.' : 'Only +0 or +1 is allowed each year; this rule has no age-reduction option.' });
    }
    case 'ageOptIn': {
      const n = numbers(values, ['age', 'examScore']);
      if (!n || n.age < 0 || n.examScore < 0 || n.examScore > 100) return invalidResult();
      const took = values.tookExam === 'yes';
      return makeResult([
        metric('年龄分数', 'Age score', n.age),
        metric('有效总分', 'Effective score', took ? String(n.age + n.examScore) : '负无穷（未考试）', took ? String(n.age + n.examScore) : '−∞ (no exam)'),
      ], { tone: took ? 'pass' : 'neutral', textZh: took ? '已参加考试，分数有效；原文未给各等级分数线，因此不强行判定级别。' : '未参加考试：按规则为负无穷分并固定为婴儿。', textEn: took ? 'Exam taken: score is valid. Grade thresholds are not specified, so no level is invented.' : 'No exam: score is −∞ and the person remains a baby by rule.' });
    }
    case 'parentPaying': {
      const n = numbers(values, ['cost']);
      if (!n || n.cost < 0) return invalidResult();
      const total = n.cost * 2;
      const accident = values.mode === 'accident';
      return makeResult([
        metric('非父母承担额', 'Paid by non-parents', 0),
        metric(accident ? '致其意外成为父母者的承担额' : '父母合计承担额', accident ? 'Paid by the party causing parental status' : 'Combined parent payment', total),
        metric('孩子相关代价中的父母／责任方合计倍数', 'Multiple of one person’s cost', 2),
      ], { tone: 'neutral', textZh: accident ? '意外成为父母：由使其成为父母的一方承担“你和孩子所有的代价”。' : '一般情形：父母承担自己的＋孩子的，即每人代价按两份计。', textEn: accident ? 'Accidental parenthood: the party causing it pays all costs for the parent and child.' : 'Ordinary case: parents pay their own plus the child’s cost, i.e. two shares.' });
    }
    case 'teacherVoting': {
      const scores = numberList(values.scores, -10, 10);
      if (!scores) return invalidResult();
      const mean = scores.reduce((sum, value) => sum + value, 0) / scores.length;
      const cancel = mean < 0;
      return makeResult([
        metric('计入投票数（不投票按 0 计入）', 'Votes counted (non-votes entered as 0)', scores.length),
        metric('平均分', 'Mean score', mean),
        metric('最低分并列规则提示', 'Minimum-note', '若这是所有老师的最低分，再看是否小于 0', 'If this is the lowest among all teachers, then check whether it is below 0'),
      ], { tone: cancel ? 'reject' : 'pass', textZh: cancel ? '该老师平均分为负；若同时也是最低分老师，取消全部年终奖。' : '该老师平均分不为负，单就本指标不触发年终奖取消。', textEn: cancel ? 'Mean is negative; if this teacher also has the lowest mean, cancel the full year-end bonus.' : 'Mean is not negative, so this metric alone does not cancel the bonus.' });
    }
    case 'schoolSeatTrading': {
      const n = numbers(values, ['price']);
      if (!n || n.price < 0) return invalidResult();
      return makeResult([
        metric('卖方实收（95%）', 'Seller receives (95%)', n.price * 0.95),
        metric('学校品牌补偿（5%）', 'School brand compensation (5%)', n.price * 0.05),
        metric('清算总价核对', 'Total reconciled', n.price),
      ]);
    }
    case 'swingLottery': {
      const n = numbers(values, ['tickets']);
      const shares = numberList(values.shares, 0);
      if (!n || !shares || n.tickets < 0 || !Number.isInteger(n.tickets)) return invalidResult();
      const total = shares.reduce((sum, value) => sum + value, 0);
      if (total <= 0) return invalidResult();
      const counts = shares.map((share) => share / total * n.tickets);
      return makeResult([
        metric('期望份额比例', 'Normalized shares', `${shares.map((s) => formatWorldRuleNumber(s / total * 100)).join('%、')}%`),
        metric(`按 ${n.tickets} 张彩票分配的期望张数`, `Expected tickets out of ${n.tickets}`, joinNumbers(counts)),
      ], { tone: 'neutral', textZh: '这是按份额分配的期望值；短期单次随机抽取仍可能连续偏离。', textEn: 'These are proportional expected allocations; short runs of random draws can still deviate.' });
    }
    case 'swingStride': {
      const n = numbers(values, ['track']);
      const shares = numberList(values.shares, 0);
      if (!n || !shares || n.track <= 0) return invalidResult();
      const total = shares.reduce((sum, value) => sum + value, 0);
      if (total <= 0) return invalidResult();
      const strides = shares.map((share) => n.track * share / total);
      return makeResult([
        metric('按份额比例折算的步长', 'Proportional stride lengths', joinNumbers(strides)),
        metric('步长总和（核对）', 'Stride sum check', strides.reduce((sum, value) => sum + value, 0)),
      ], { tone: 'neutral', textZh: '按原卡“份额大则步子大”的方向以固定总长折算；实际排队由步长最小／落后者先走。', textEn: 'Stride lengths are scaled by shares with fixed total length, following the source’s larger-share-larger-step direction; the runner with the smallest stride/behind position moves next.' });
    }
    case 'winterBreak': {
      const n = numbers(values, ['grade', 'base']);
      if (!n || n.grade <= 0 || n.base < 0) return invalidResult();
      return makeResult([
        metric('按线性比例推算的报告字数下限', 'Linearly extrapolated minimum word count', n.grade * n.base),
      ], { tone: 'neutral', textZh: '这是原文“按这个比例推”的外推计算；学校没有六年级，结果不构成实际作业规定。', textEn: 'This is the source’s linear extrapolation, not an actual assignment; the school has no sixth grade.' });
    }
    case 'aiEnergy': {
      const n = numbers(values, ['hours']);
      if (!n || n.hours < 0) return invalidResult();
      return makeResult([
        metric('按设定速率消耗的电量（度／kWh）', 'Energy used at stated rate (kWh)', n.hours / 12),
        metric('折合热量（kcal）', 'Equivalent heat (kcal)', n.hours / 12 * 860),
      ]);
    }
    case 'combat': return evaluateCombat(values);
    case 'sentencingBuyout': {
      const n = numbers(values, ['income', 'allowance', 'years', 'available']);
      if (!n || n.income < 0 || n.allowance < 0 || n.available < 0 || n.years < 0) return invalidResult();
      const annualPrice = Math.max(0, n.income - n.allowance);
      const basePrice = annualPrice * n.years;
      const coerced = values.coerced === 'yes';
      const price = basePrice * (coerced ? 2 : 1);
      const unpaid = Math.max(0, price - n.available);
      return makeResult([
        metric('每免一年刑的基础计价', 'Base price per forgiven year', annualPrice),
        metric('赎买总价格', 'Total buyout price', price),
        metric('本次可用资金抵扣后的未付余额', 'Unpaid balance after available funds', unpaid),
        metric('按 4 万／年折算的劳动清偿时间', 'Labour repayment time at 40,000/year', `${formatWorldRuleNumber(unpaid / 40000)} 年`, `${formatWorldRuleNumber(unpaid / 40000)} years`),
      ], { tone: unpaid > 0 ? 'reject' : 'pass', textZh: unpaid > 0 ? '可用资金不足，按原文进入劳动清偿计算；账本不计利息。' : '可用资金足以覆盖本次赎买价。', textEn: unpaid > 0 ? 'Available funds are insufficient; labour repayment applies, with no interest on the ledger.' : 'Available funds cover the buyout price.' });
    }
    case 'sentencingRange': {
      const n = numbers(values, ['A', 'B', 'proposal']);
      if (!n || n.A < 0 || n.B < 0 || n.proposal < 0) return invalidResult();
      const lower = Math.min(n.A, n.B);
      const upper = Math.max(n.A, n.B);
      const pass = n.proposal >= lower - 1e-12 && n.proposal <= upper + 1e-12;
      return makeResult([
        metric('区间下限／上限', 'Lower / upper bound', `${formatWorldRuleNumber(lower)} – ${formatWorldRuleNumber(upper)}`),
      ], { tone: pass ? 'pass' : 'reject', textZh: pass ? '实际刑罚落在 A 到 B 的区间内。' : '实际刑罚不在 A 到 B 的区间内。', textEn: pass ? 'The proposed punishment lies within the A-to-B interval.' : 'The proposed punishment lies outside the A-to-B interval.' });
    }
    case 'hateScore': {
      const n = numbers(values, ['behavior', 'love']);
      const weights = numberList(values.weights, 0);
      const adultPunishments = numberList(values.adultPunishments, 0);
      const childPunishments = numberList(values.childPunishments, 0);
      if (!n || !weights || !adultPunishments || !childPunishments || weights.length !== adultPunishments.length || weights.length !== childPunishments.length) return invalidResult();
      const adultMean = weightedMean(adultPunishments, weights);
      const childMean = weightedMean(childPunishments, weights);
      if (adultMean === null || childMean === null) return invalidResult();
      const hate = adultMean - childMean;
      const total = n.behavior + n.love - hate;
      return makeResult([
        metric('对成人期望惩罚的加权均值', 'Weighted mean for adult', adultMean),
        metric('对 6 岁儿童期望惩罚的加权均值', 'Weighted mean for six-year-old', childMean),
        metric('恨的度量（均值之差）', 'Hate metric (difference)', hate),
        metric('行为分＋爱−恨后的总分', 'Total = behaviour + love − hate', total),
      ], { tone: hate > 0 ? 'reject' : 'neutral', textZh: hate > 0 ? '差值为正：按该度量，对他人的惩罚期望高于对 6 岁儿童。' : '差值不为正：按该度量不显示正向“恨”差值。', textEn: hate > 0 ? 'Positive difference: higher expected punishment for the adult than for the six-year-old.' : 'Difference is non-positive: no positive hate differential under this metric.' });
    }
    case 'victimCap': {
      const n = numbers(values, ['original', 'reference']);
      if (!n || n.original < 0 || n.reference < 0) return invalidResult();
      const actual = Math.min(n.original, n.reference);
      return makeResult([
        metric('实际受罚数值', 'Resulting punishment value', actual),
        metric('被采用的上限来源', 'Binding limit', actual === n.reference ? '受害者参照预期' : '原应受罚', actual === n.reference ? 'Victim reference' : 'Original punishment'),
      ]);
    }
    case 'regulationMonotonic': {
      const n = numbers(values, ['c1', 'u1', 'k1', 'p1', 'c2', 'u2', 'k2', 'p2']);
      if (!n || Object.values(n).some((value) => value < 0)) return invalidResult();
      const anyHigher = n.c2 > n.c1 || n.u2 > n.u1 || n.k2 > n.k1;
      const allSame = n.c2 === n.c1 && n.u2 === n.u1 && n.k2 === n.k1;
      const pass = anyHigher ? n.p2 >= n.p1 : allSame ? Math.abs(n.p2 - n.p1) < 1e-12 : true;
      return makeResult([
        metric('触发的单调性约束', 'Active monotonicity condition', anyHigher ? '至少一项更高：P2 不得低于 P1' : allSame ? '三项全同：P2 必须等于 P1' : '原文未规定额外约束', anyHigher ? 'At least one metric is higher: P2 ≥ P1' : allSame ? 'All three metrics identical: P2 = P1' : 'No extra constraint stated'),
      ], { tone: pass ? 'pass' : 'reject', textZh: pass ? '符合《规定》第二条的惩罚单调性。' : '违反惩罚单调性。', textEn: pass ? 'Satisfies punishment monotonicity.' : 'Violates punishment monotonicity.' });
    }
    case 'regulationStartLine': {
      const n = numbers(values, ['start', 'selfLevel']);
      if (!n || n.start < 0 || n.selfLevel < 0) return invalidResult();
      const pass = n.start <= 6 || n.start > n.selfLevel;
      return makeResult([
        metric('所选启动线', 'Selected starting line', n.start),
        metric('区间判定', 'Interval check', n.start <= 6 ? '① ≤6 岁' : (n.start > n.selfLevel ? '② 高于“你认为的我”' : '不属于两个合法区间'), n.start <= 6 ? '① ≤6' : (n.start > n.selfLevel ? '② above “me as you perceive me”' : 'Outside both intervals')),
      ], { tone: pass ? 'pass' : 'reject', textZh: pass ? '启动线落在允许的两个区间之一。' : '启动线不在允许区间内。', textEn: pass ? 'The starting line lies in one of the two permitted intervals.' : 'The starting line lies outside both permitted intervals.' });
    }
    case 'concentricMonotonic': {
      const list = numberList(values.treatments, 0);
      if (!list || list.length < 2) return invalidResult();
      const valid = list.every((value, index) => index === 0 || value >= list[index - 1] - 1e-12);
      return makeResult([
        metric('输入序列（由远及近）', 'Sequence (far to near)', joinNumbers(list)),
        metric('是否单调不减', 'Non-decreasing', valid ? '是' : '否', valid ? 'Yes' : 'No'),
      ], { tone: valid ? 'pass' : 'reject', textZh: valid ? '沿由远及近的顺序，对待数值单调不减。' : '存在由远及近反而降低的倒挂。', textEn: valid ? 'Treatment is non-decreasing from far to near.' : 'An inversion occurs from far to near.' });
    }
    case 'nyaumaeLaw': {
      const n = numbers(values, ['age']);
      if (!n || n.age < 0 || n.age > 150) return invalidResult();
      const civil = n.age < 6 ? '无民事行为能力' : n.age < 14 ? '限制民事行为能力' : '完全民事行为能力';
      const civilEn = n.age < 6 ? 'No civil capacity' : n.age < 14 ? 'Limited civil capacity' : 'Full civil capacity';
      const threshold = values.victimFault === 'none' ? 6 : values.victimFault === 'negligent' ? 10 : 14;
      const liable = n.age >= threshold;
      const inSchool = values.schooling !== 'neither';
      return makeResult([
        metric('民事行为能力', 'Civil capacity', civil, civilEn),
        metric('本档刑责起始年龄', 'Criminal responsibility threshold for selected victim-fault tier', threshold),
        metric('是否承担本档刑事责任', 'Responsible under selected criminal tier', liable ? '达到年龄门槛' : '未达到年龄门槛', liable ? 'Threshold met' : 'Below threshold'),
        metric('本条童工限制', 'Child-labour rule', inSchool ? '读初中或高中：不能工作' : '不在校：本条未给额外最低工作年龄', inSchool ? 'In middle/high school: cannot work' : 'Not in school: no additional minimum work age stated here'),
        metric('助学贷年龄条件', 'Student-loan age condition', n.age >= 14 ? '满 14 岁，可申请' : '未满 14 岁，尚不可申请', n.age >= 14 ? 'Aged 14+: may apply' : 'Under 14: not yet eligible'),
      ]);
    }
    case 'sixDistricts': {
      const allowances: Record<string, string[]> = {
        S: [],
        A: ['alcohol'],
        B: ['alcohol', 'tobacco', 'cannabis'],
        C: ['alcohol', 'tobacco', 'cannabis', 'opium', 'cocaine'],
        D: ['alcohol', 'tobacco', 'cannabis', 'opium', 'cocaine', 'heroin', 'meth'],
        E: ['alcohol', 'tobacco', 'cannabis', 'opium', 'cocaine', 'heroin', 'meth', 'fentanyl'],
      };
      const district = values.district;
      const item = values.substance;
      if (!allowances[district] || !allowances.E.includes(item)) return invalidResult();
      const allowed = allowances[district].includes(item);
      return makeResult([
        metric('所在区', 'District', district),
        metric('非医疗一般用途是否允许', 'Allowed for non-medical general use', allowed ? '允许' : '不允许', allowed ? 'Allowed' : 'Not allowed'),
      ], { tone: allowed ? 'pass' : 'reject', textZh: allowed ? '属于本区一般准入清单。' : '不在本区一般准入清单：按原文，在不允许的区持有或制造该毒品＝直接死刑。', textEn: allowed ? 'Included in this district’s general allowance list.' : 'Not generally allowed: under the source rule, possession or manufacture of the drug in a district where it is disallowed carries a direct death penalty.' });
    }
    default:
      return invalidResult();
  }
}
