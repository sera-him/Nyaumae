import type {
  RuleField,
  RuleFieldOption,
  WorldRuleCalculatorConfig,
} from '@/lib/worldRuleCalculatorTypes';

const option = (value: string, labelZh: string, labelEn: string): RuleFieldOption => ({ value, labelZh, labelEn });
const yesNo = [option('yes', '是', 'Yes'), option('no', '否', 'No')];

function num(
  key: string,
  labelZh: string,
  labelEn: string,
  defaultValue: string,
  min = 0,
  max = 1_000_000_000,
  step?: number,
): RuleField {
  return { key, type: 'number', labelZh, labelEn, defaultValue, min, max, step };
}

function select(key: string, labelZh: string, labelEn: string, defaultValue: string, options: RuleFieldOption[]): RuleField {
  return { key, type: 'select', labelZh, labelEn, defaultValue, options };
}

function list(
  key: string,
  labelZh: string,
  labelEn: string,
  defaultValue: string,
  hintZh = '多个数字用逗号、空格或换行分隔。',
  hintEn = 'Separate numbers with commas, spaces or new lines.',
): RuleField {
  return { key, type: 'text', labelZh, labelEn, defaultValue, hintZh, hintEn };
}

function config(
  id: string,
  titleZh: string,
  titleEn: string,
  formulaZh: string,
  formulaEn: string,
  fields: RuleField[],
): WorldRuleCalculatorConfig {
  return { id, titleZh, titleEn, formulaZh, formulaEn, fields };
}

export const WORLD_RULE_CALCULATOR_CONFIGS: WorldRuleCalculatorConfig[] = [
  config(
    'p2r', '亲缘距离公式计算器', 'Kinship Distance p₂r Calculator',
    'p₂r = −log₂r；仅计算公式，不反推样本亲属关系。', 'p₂r = −log₂r; computes the formula without inferring kinship from samples.',
    [num('r', '公式输入 r', 'Input r', '0.5', 0.000001, 1000000, 0.01)],
  ),
  config(
    'importance', '重要程度最大值试算', 'Importance Maximum Sampler',
    '折算分＝评分 × 存活率权重；重要程度取所有输入折算分的最大值。死者权重可填按年龄估计的存活率，生者填 1，无认知能力者不纳入列表。',
    'Adjusted score = rating × survival weight. Take the maximum. Use estimated survival for deceased raters, 1 for living raters, and omit raters without cognitive capacity.',
    [
      list('scores', '各评分值', 'Ratings', '0.8, 5, 6, 4'),
      list('weights', '对应权重（0～1）', 'Corresponding weights (0–1)', '1, 0.9, 1, 0.5'),
    ],
  ),
  config(
    'externalGoodness', '外部好坏判定器', 'External Goodness Rule Checker',
    '三项好条件全满足才判“好”；否则出现任一负面信号则判“有可能是坏的”；其余情形原文不给确定结论。',
    'Good only when all three positive conditions hold. Otherwise, any negative signal gives “potentially bad”; other combinations have no definite verdict.',
    [
      select('goodPosition', '统治者真实认同且亲身参与', 'Ruler genuinely identifies and personally participates', 'yes', yesNo),
      select('majorityVoluntary', '相关群体多数人完全自愿参与', 'Majority of affected group participates fully voluntarily', 'yes', yesNo),
      select('positive', '结果正向无害', 'Outcome is positive and harmless', 'yes', yesNo),
      select('rulerAvoid', '统治者避之不及', 'Ruler avoids it', 'no', yesNo),
      select('fewOnly', '仅少数人能为', 'Only a small minority can do it', 'no', yesNo),
      select('notVoluntary', '存在非完全自愿', 'Not fully voluntary', 'no', yesNo),
    ],
  ),
  config(
    'nyaumaeEra', 'nyaumæ 纪元换算', 'nyaumæ Era Converter',
    '纪元年龄＝年龄 mod 12。', 'Epoch age = age modulo 12.',
    [num('age', '实际年龄（整数岁）', 'Age in whole years', '25', 0, 100000, 1)],
  ),
  config(
    'sacrificeRisk', '献祭抽签概率池', 'Sacrifice Lottery Risk Pool',
    '入选概率＝入选人数 ÷ 抽签池人数；可分别代入全体池或成人池。',
    'Selection probability = people selected ÷ lottery pool size; use the full or adult pool as appropriate.',
    [
      num('poolSize', '抽签池人数', 'Lottery pool size', '100000000', 1, 1_000_000_000, 1),
      num('selected', '需要选出的人数', 'People to select', '100000000', 0, 1_000_000_000, 1),
    ],
  ),
  config(
    'arkAdmission', '方舟两套准入标准检查器', 'Ark Admission Criteria Checker',
    '标准一：x ≥ 0、y ≥ 0 且 x + y > 0；标准二：概率严格小于 10%。',
    'Criterion 1: x ≥ 0, y ≥ 0 and x + y > 0. Criterion 2: probability strictly below 10%.',
    [
      num('x', '我对对方的好感 x', 'My affinity for them x', '1', -1000000, 1000000, 0.1),
      num('y', '对方对我的好感 y', 'Their affinity for me y', '0', -1000000, 1000000, 0.1),
      num('probability', '被视为完全刑事责任人的概率（%）', 'Probability of full criminal responsibility (%)', '10', 0, 100, 0.1),
    ],
  ),
  config(
    'glove', '《手套宪章》概率代入器', 'Glove Charter Probability Evaluator',
    'h 按给定斜率随 N−N* 线性上升，p = min(1, g + h)。原文未指定 g 与斜率数值，故由用户显式输入。',
    'h rises linearly with N−N* at the supplied slope; p = min(1, g + h). The source does not specify numeric g or slope, so both are explicit inputs.',
    [
      num('g', '差距项 g（0～1）', 'Gap term g (0–1)', '0.2', 0, 1, 0.01),
      num('population', '当前人口 N', 'Population N', '1200000000', 0, 10000000000, 1),
      num('target', '目标人口 N*', 'Target population N*', '1000000000', 0, 10000000000, 1),
      num('slope', 'h 的人均斜率', 'Per-person slope of h', '0.000000001', 0, 1),
    ],
  ),
  config(
    'cityResetProbability', '城市重置概率与等待时间', 'City Reset Probability & Waiting Time',
    '按独立每日抽取计算：年度概率＝1−(1−p)^365，平均间隔＝1/(365p)。',
    'Assuming independent daily draws: annual probability = 1−(1−p)^365; mean interval = 1/(365p).',
    [
      num('dailyPercent', '每日重置概率（%，原设定约 0.02354）', 'Daily reset probability (%, canon ≈ 0.02354)', '0.02354', 0.000001, 100, 0.00001),
      num('years', '观察年数', 'Observation period in years', '11.6', 0, 1000000, 0.1),
    ],
  ),
  config(
    'cityResetAllocation', '城市资产与人口权重核算', 'City Asset & Population Weight Check',
    '财产平分示例＝总资产 ÷ 人口；原文权重分别为 N−M 与 T−M。',
    'Equal asset-share example = total assets ÷ population. The source weights are N−M and T−M.',
    [
      num('assets', '没收资产总额', 'Total confiscated assets', '100000000', 0),
      num('population', '城市总人口 N', 'City population N', '10000', 1, 1000000000, 1),
      num('target', '目标人口 T', 'Target population T', '12000', 0, 1000000000, 1),
      num('childlessAdults', '满 25 岁且无子女者人数 M', 'Childless people aged 25+ M', '3000', 0, 1000000000, 1),
    ],
  ),
  config(
    'citizenUpgrade', '等级公民升级申请检查', 'Citizen Level Upgrade Checker',
    '升级须自愿申请、目标 ≥ 当前级、目标 ≤ 生理年龄，并通过考试（25 级及以上免试）。',
    'An upgrade requires a voluntary request, target ≥ current level, target ≤ biological age, and passing the exam (level 25+ exempt).',
    [
      num('current', '当前永久等级', 'Current permanent level', '6', 6, 1000, 1),
      num('biological', '生理年龄', 'Biological age', '12', 0, 1000, 1),
      num('target', '申请目标等级', 'Requested target level', '12', 0, 1000, 1),
      select('applied', '是否自愿申请', 'Voluntary application submitted', 'yes', yesNo),
      select('passed', '基础知识测试是否通过', 'Passed basic-knowledge exam', 'yes', yesNo),
    ],
  ),
  config(
    'ageDigit', '年龄位数称谓查询', 'Age Bracket & Title Lookup',
    '按原卡给定的 10 个闭合年龄区间匹配称谓。', 'Matches the age against the ten closed intervals in the source card.',
    [num('age', '年龄（0～59048）', 'Age (0–59048)', '27', 0, 59048)],
  ),
  config(
    'elderDevelopment', '长老发育／衰老进程换算', 'Elder Development & Ageing Rate',
    '发育与衰老减慢约 1/6，即按原速的 5/6 推进。', 'Development and ageing slowed by about 1/6 is converted to a 5/6 rate.',
    [
      num('years', '实际经过年数', 'Elapsed calendar years', '60', 0, 1000000, 0.1),
      select('affected', '是否受特殊微生物物质影响', 'Affected by the microbial substance', 'yes', yesNo),
    ],
  ),
  config(
    'fundraising', '认筹判定（两种方式）', 'Fundraising Checker (Two Methods)',
    '方式一「份额合计」：所有申报份额相加，达到 100% 启动，不足取消。方式二「百分比逐档共识」：从 100% 往下逐档扫描，取最大的 p，使申报 ≥ p 的人不少于全体的 p%。',
    'Method 1 (sum): add all declared shares; at 100% the project launches, otherwise it is cancelled. Method 2 (consensus): scan downward from 100% for the largest p such that at least p% of people declared ≥ p%.',
    [
      select('mode', '判定方式', 'Method', 'sum', [
        option('sum', '方式一：份额合计（满 100% 启动）', 'Method 1: sum of shares (launch at 100%)'),
        option('consensus', '方式二：百分比逐档共识', 'Method 2: percentage-by-percentage consensus'),
      ]),
      list('shares', '各申报份额（%）', 'Declared shares (%)', '30, 40, 30.01', '不申报者可不填；每份范围 0～100。', 'Omit non-declarations; each share must be from 0 to 100.'),
    ],
  ),
  config(
    'dbPcf', 'DB-PCF 补贴与抵扣核算', 'DB-PCF Subsidy & Deduction Calculator',
    '补贴 = max(0, (B−S)/B) × min(A, R)；年度抵扣券＝专项税×100%。',
    'Subsidy = max(0, (B−S)/B) × min(A, R); annual voucher = special tax paid × 100%.',
    [
      num('B', '动态平衡工资 B', 'Dynamic balance wage B', '8000', 1),
      num('S', '月均底薪 S', 'Monthly base salary S', '5000', 0),
      num('A', '月均业绩 A', 'Monthly performance A', '4000', 0),
      num('R', '月均房租 R', 'Monthly rent R', '3000', 0),
      num('tax', '当年专项税相关计税基数', 'Annual special-tax amount basis', '1200', 0),
      num('year', '制度实施年份（第几年）', 'Policy year (1, 2, …)', '3', 1, 100, 1),
      select('domesticBrand', '是否国产品牌', 'Domestic brand', 'yes', yesNo),
    ],
  ),
  config(
    'welfareTest', '福利领取不双标两关测试', 'Welfare Double-Standard Test',
    '有效年龄 A = max(0, 年龄−4)。小孩 ≤4 岁时比例公式失效；其余时候须满足 小孩P×小孩A ≤ 大人P×小孩A ≤ 小孩P×大人A，并同时通过立场自洽。死刑请先换算成预期剩余寿命年数。',
    'Effective age A = max(0, age−4). Below/equal age 4 the ratio formula is bypassed. Otherwise childP×childA ≤ adultP×childA ≤ childP×adultA, with position consistency also required. Convert death penalty to expected remaining life years first.',
    [
      num('childAge', '小孩版年龄', 'Child age', '10', 0, 150, 0.1),
      num('adultAge', '大人版年龄', 'Adult age', '30', 0, 150, 0.1),
      num('childP', '主张的小孩版惩罚数值', 'Chosen punishment value for child case', '2', 0, 1000000, 0.1),
      num('adultP', '主张的大人版惩罚数值', 'Chosen punishment value for adult case', '5', 0, 1000000, 0.1),
      select('childDeathStance', '对“小孩死刑”的立场', 'Position on death penalty for a child', 'support', [option('support', '支持', 'Support'), option('oppose', '反对', 'Oppose')]),
      select('adultDeathStance', '对“大人死刑”的立场', 'Position on death penalty for an adult', 'support', [option('support', '支持', 'Support'), option('oppose', '反对', 'Oppose')]),
    ],
  ),
  config(
    'taxV1', '自报税率 V1 均衡试算', 'Self-Reported Tax Rate V1 Simulator',
    '在 0% 与各申报税率组成的候选点中，最大化 t×k(t)。原版 k 为人数；补丁版 k 改为申报 ≥t 者的产出之和。并列最优时展示全部并列点，并按最低税率继续演示。',
    'Maximize t×k(t) at 0% and declared-rate candidates. k is headcount in the original and sum of output among declarations ≥t in the patch. All tied optima are shown; the lowest rate is used for the worked allocation.',
    [
      list('declarations', '各人申报税率（%，0～100）', 'Declared tax rates (%, 0–100)', '40, 50, 20, 0'),
      list('outputs', '对应的个人产出 yᵢ', 'Corresponding personal outputs yᵢ', '100, 80, 40, 0'),
      select('mode', '计算版本', 'Rule version', 'headcount', [option('headcount', '原版：数人数 k(t)', 'Original: headcount k(t)'), option('output', '补丁版：产出之和', 'Patch: sum of output')]),
    ],
  ),
  config(
    'selfChosenAge', '法律年龄自选可达性', 'Self-Chosen Legal Age Reachability',
    '每年只能选择 +0 或 +1：n 年后最高为 当前年龄+n，不能降低。',
    'Only +0 or +1 per year: maximum after n years is current+n; reduction is unavailable.',
    [
      num('current', '当前法律年龄', 'Current legal age', '10', 0, 1000, 1),
      num('years', '经过年数', 'Years elapsed', '3', 0, 1000, 1),
      num('target', '目标法律年龄', 'Target legal age', '13', 0, 2000, 1),
    ],
  ),
  config(
    'ageOptIn', '年龄 Opt-in 分数计算', 'Age Opt-in Score Calculator',
    '分数＝年龄分数＋考试分数；不考试＝负无穷分并固定为婴儿。原文未给各级分数线，因此本模块只算分。',
    'Score = age score + exam score; no exam = −∞ and permanent baby level. Grade cutoffs are not specified, so this module only computes the score.',
    [
      num('age', '年龄分数（直接输入分数口径）', 'Age score (entered on the age-score scale)', '16', 0, 10000, 0.1),
      num('examScore', '考试分数', 'Exam score', '40', 0, 100, 0.1),
      select('tookExam', '是否参加考试', 'Took the exam', 'yes', yesNo),
    ],
  ),
  config(
    'parentPaying', '父母买单法代价分配', 'Parent-Pays Law Cost Allocation',
    '非父母承担 0；一般父母承担自己的＋孩子的（合计两份）；意外情形由致其成为父母者承担两份全部代价。',
    'Non-parents pay zero. Parents generally pay two shares (their own plus the child’s); in accidental cases, the party causing it pays both shares.',
    [
      num('cost', '一人份代价金额', 'Cost amount for one person’s share', '1000', 0, 1000000000),
      select('mode', '情形', 'Case type', 'normal', [option('normal', '一般父母责任', 'Ordinary parental responsibility'), option('accident', '意外成为父母', 'Accidental parental status')]),
    ],
  ),
  config(
    'teacherVoting', '教师年度投票均分', 'Teacher Annual Vote Average',
    '评分范围 −10～+10；不打按 0 计入。最低分且为负者取消全部年终奖。',
    'Scores range from −10 to +10; non-votes count as 0. A teacher with the minimum mean and a negative mean loses the entire bonus.',
    [list('scores', '该教师全部评分（含未投票者记 0）', 'All scores for this teacher (include non-votes as 0)', '-3, -2, 0, 1, 0', '输入范围 −10～+10。', 'Each score must be from −10 to 10.')],
  ),
  config(
    'schoolSeatTrading', '学籍交易 95／5 分账', 'School Seat 95/5 Split',
    '卖方 95%，学校品牌补偿 5%；本模块只分账，不改变争议制度定位。',
    'Seller receives 95% and school brand compensation receives 5%. This only splits the price and does not change the disputed-status note.',
    [num('price', '双边拍卖统一清算价', 'Uniform auction clearing price', '100000', 0)],
  ),
  config(
    'swingLottery', '彩票计划份额分配', 'Lottery Ticket Allocation',
    '期望彩票数＝个人份额 ÷ 总份额 × 彩票总数。', 'Expected tickets = individual share ÷ total share × total tickets.',
    [
      num('tickets', '本轮彩票总数', 'Total lottery tickets this round', '100', 0, 1000000000, 1),
      list('shares', '每人份额', 'Shares of each participant', '1, 2, 1'),
    ],
  ),
  config(
    'swingStride', '步长计划比例核算', 'Stride Proportional Allocation',
    '按原卡“份额大的步子大”方向，将固定总长按份额比例分给各步长。',
    'Following the source’s “larger share, larger stride” direction, scales stride lengths by shares at a fixed total.',
    [
      num('track', '步长总长基准', 'Total stride-length budget', '24', 0.000001),
      list('shares', '每人份额', 'Shares of each participant', '1, 2, 3'),
    ],
  ),
  config(
    'winterBreak', '寒假报告线性比例外推', 'Winter Report Linear Extrapolation',
    '每年级字数基准 × 年级数；仅复现原文 200×6=1200 的玩笑式外推。',
    'Per-grade word baseline × grade number; reproduces only the source’s joking 200×6=1200 extrapolation.',
    [
      num('grade', '假设年级数', 'Hypothetical grade number', '6', 1, 100, 0.5),
      num('base', '一年级基准字数', 'First-grade baseline words', '200', 0, 100000),
    ],
  ),
  config(
    'aiEnergy', 'AI 能耗量级换算', 'AI Energy Scale Converter',
    '按 1 kWh / 12 小时与 860 kcal / 12 小时线性折算设定速率。',
    'Scales the stated rate linearly at 1 kWh / 12 hours and 860 kcal / 12 hours.',
    [num('hours', '运行小时数', 'Operating hours', '12', 0, 1000000, 0.1)],
  ),
  config(
    'combat', '技能对战同步出手判定', 'Combat Skill Simultaneous-Action Resolver',
    '按原卡攻防表与“同时攻击高者胜、反弹则败、被防御则继续、未防御则胜”判定。双方攻击值相同时原文未给规则，会明确提示而不代判。',
    'Uses the original skill table and simultaneous-attack/reflection/defence rules. Equal attack values are flagged as unspecified rather than silently decided.',
    [
      num('energyA', 'A 当前算力', 'A available compute', '10', 0, 10000, 0.1),
      num('energyB', 'B 当前算力', 'B available compute', '10', 0, 10000, 0.1),
      select('actionA', 'A 选择的技能', 'A’s skill', 'laser', [
        option('discharge', '放电（攻击 1／耗 1）', 'Discharge (atk 1 / cost 1)'),
        option('double', '双放电（攻击 2／耗 2）', 'Double discharge (atk 2 / cost 2)'),
        option('high', '高压电（攻击 3／耗 3）', 'High voltage (atk 3 / cost 3)'),
        option('laser', '激光（攻击 4／耗 4）', 'Laser (atk 4 / cost 4)'),
        option('railgun', '电磁炮（攻击 4／耗 6）', 'Railgun (atk 4 / cost 6)'),
        option('virus', '病毒（攻击 5／耗 6）', 'Virus (atk 5 / cost 6)'),
        option('ddos', 'DDOS（攻击 5／耗 8）', 'DDOS (atk 5 / cost 8)'),
        option('coin', '投币（算力 +1）', 'Coin (+1 compute)'),
        option('ground', '接地（耗 0）', 'Ground (cost 0)'),
        option('mirror', '镜子（反弹激光／耗 1）', 'Mirror (reflect laser / cost 1)'),
        option('cage', '笼子（防电磁炮／耗 1）', 'Cage (defend railgun / cost 1)'),
        option('shield', '护罩（耗 3）', 'Shield (cost 3)'),
        option('netshield', '网盾（防病毒／耗 1）', 'Net shield (cost 1)'),
        option('netpolice', '网警（反弹病毒／耗 2）', 'Net police (reflect virus / cost 2)'),
        option('computeshield', '算盾（防病毒/DDOS／耗 3）', 'Compute shield (cost 3)'),
        option('supershield', '超级盾（耗 5）', 'Super shield (cost 5)'),
      ]),
      select('actionB', 'B 选择的技能', 'B’s skill', 'mirror', [
        option('discharge', '放电（攻击 1／耗 1）', 'Discharge (atk 1 / cost 1)'),
        option('double', '双放电（攻击 2／耗 2）', 'Double discharge (atk 2 / cost 2)'),
        option('high', '高压电（攻击 3／耗 3）', 'High voltage (atk 3 / cost 3)'),
        option('laser', '激光（攻击 4／耗 4）', 'Laser (atk 4 / cost 4)'),
        option('railgun', '电磁炮（攻击 4／耗 6）', 'Railgun (atk 4 / cost 6)'),
        option('virus', '病毒（攻击 5／耗 6）', 'Virus (atk 5 / cost 6)'),
        option('ddos', 'DDOS（攻击 5／耗 8）', 'DDOS (atk 5 / cost 8)'),
        option('coin', '投币（算力 +1）', 'Coin (+1 compute)'),
        option('ground', '接地（耗 0）', 'Ground (cost 0)'),
        option('mirror', '镜子（反弹激光／耗 1）', 'Mirror (reflect laser / cost 1)'),
        option('cage', '笼子（防电磁炮／耗 1）', 'Cage (defend railgun / cost 1)'),
        option('shield', '护罩（耗 3）', 'Shield (cost 3)'),
        option('netshield', '网盾（防病毒／耗 1）', 'Net shield (cost 1)'),
        option('netpolice', '网警（反弹病毒／耗 2）', 'Net police (reflect virus / cost 2)'),
        option('computeshield', '算盾（防病毒/DDOS／耗 3）', 'Compute shield (cost 3)'),
        option('supershield', '超级盾（耗 5）', 'Super shield (cost 5)'),
      ]),
    ],
  ),
  config(
    'sentencingBuyout', '轻判赎买与清偿试算', 'Leniency Buyout & Repayment',
    '每免 1 年基础价＝max(0, 实际年收入−低保)；胁迫者加倍。付不起的余额按 4 万／年折算劳动清偿。',
    'Base price per forgiven year = max(0, actual annual income − basic allowance). Coercion doubles it. Unpaid balances convert to labour at 40,000/year.',
    [
      num('income', '立法者实际年收入（含灰色收入）', 'Legislator actual annual income (including grey income)', '100000', 0),
      num('allowance', '低保年标准', 'Annual basic-allowance amount', '20000', 0),
      num('years', '拟减免刑期（年）', 'Prison years to forgive', '2', 0, 10000, 0.1),
      num('available', '本人本次可用资金', 'Legislator’s funds available now', '150000', 0),
      select('coerced', '是否属于投票胁迫', 'Vote coercion involved', 'no', yesNo),
    ],
  ),
  config(
    'sentencingRange', '量刑区间 A–B 检查器', 'Sentencing Interval A–B Checker',
    '实际刑罚 P 须落在 A 到 B 的闭区间内；模块按 min(A,B) 至 max(A,B) 处理区间边界。',
    'Actual punishment P must lie in the closed interval from A to B; bounds are treated as min(A,B) to max(A,B).',
    [
      num('A', '罪犯心中立法者该受之罚 A', 'Criminal’s estimate A', '3', 0, 1000000, 0.1),
      num('B', '立法者心中自己该受之罚 B', 'Legislator’s estimate B', '8', 0, 1000000, 0.1),
      num('proposal', '拟选实际刑罚数值 P', 'Proposed punishment value P', '6', 0, 1000000, 0.1),
    ],
  ),
  config(
    'hateScore', '行为分与恨的加权度量', 'Behaviour Score & Hate Metric',
    '恨＝对成人的期望惩罚加权均值 − 对 6 岁儿童的加权均值；总分＝行为分＋爱−恨。三类列表须等长，频率／权重之和须大于 0。',
    'Hate = weighted mean punishment for the adult − weighted mean for a six-year-old. Total = behaviour + love − hate. Lists must have equal lengths and positive total weight.',
    [
      num('behavior', '行为分', 'Behaviour score', '10', -1000000, 1000000, 0.1),
      num('love', '对我的爱', 'Love for me', '4', -1000000, 1000000, 0.1),
      list('weights', '各罪行出现频率／权重', 'Crime frequencies / weights', '2, 1'),
      list('adultPunishments', '对“我”犯各罪时希望判给的惩罚', 'Punishments desired for me for each crime', '6, 10', '非负数值；如有死刑须先按设定口径数值化，原卡未给额外换算表。', 'Nonnegative values; numerical conversion for death penalty is not separately defined here.'),
      list('childPunishments', '对 6 岁儿童犯同罪时希望判给的惩罚', 'Punishments desired for a six-year-old for the same crimes', '2, 4'),
    ],
  ),
  config(
    'victimCap', '受害者预期封顶惩罚', 'Victim-Capped Punishment',
    'A 实际受罚＝min（原本应受惩罚，受害者参照预期）。所有惩罚值须先按同一量纲数值化。',
    'Actual punishment = min(original punishment, victim’s reference expectation). Enter both in the same numerical unit.',
    [
      num('original', '原本应受惩罚数值', 'Original punishment value', '12', 0, 1000000, 0.1),
      num('reference', '受害者参照预期数值', 'Victim reference value', '8', 0, 1000000, 0.1),
    ],
  ),
  config(
    'regulationMonotonic', '惩罚单调性对照检查', 'Punishment Monotonicity Check',
    '场景 2 相对场景 1：任一项（认知／控制／犯罪）更高时 P2 ≥ P1；三项全同时 P2 = P1。',
    'For scenario 2 versus scenario 1: if any of cognition/control/crime is higher, P2 ≥ P1; if all three are identical, P2 = P1.',
    [
      num('c1', '场景 1 认知值', 'Scenario 1 cognition', '1', 0),
      num('u1', '场景 1 控制值', 'Scenario 1 control', '1', 0),
      num('k1', '场景 1 犯罪值', 'Scenario 1 crime', '1', 0),
      num('p1', '场景 1 惩罚 P1', 'Scenario 1 punishment P1', '5', 0),
      num('c2', '场景 2 认知值', 'Scenario 2 cognition', '2', 0),
      num('u2', '场景 2 控制值', 'Scenario 2 control', '1', 0),
      num('k2', '场景 2 犯罪值', 'Scenario 2 crime', '1', 0),
      num('p2', '场景 2 惩罚 P2', 'Scenario 2 punishment P2', '6', 0),
    ],
  ),
  config(
    'regulationStartLine', '《规定》启动线区间判定', 'Regulation Starting-Line Check',
    '启动线须满足：≤6，或严格高于“你认为的我”的水平。',
    'The starting line must be ≤6 or strictly above “the level of me as you perceive me”.',
    [
      num('start', '主张的启动线数值', 'Proposed starting line', '6', 0, 10000, 0.1),
      num('selfLevel', '“你认为的我”的水平数值', 'Perceived level of “me”', '14', 0, 10000, 0.1),
    ],
  ),
  config(
    'concentricMonotonic', '同心圆层级单调检查', 'Concentric Circles Monotonicity Check',
    '按“由远及近”的顺序输入各层对待值：相邻值须单调不减（后者 ≥ 前者），同级并列自然满足相等。',
    'Enter treatment values from far to near: each value must be at least the preceding one. Equal treatment within one tier also satisfies this.',
    [list('treatments', '由远及近的对待数值', 'Treatment values from far to near', '1, 2, 2, 4')],
  ),
  config(
    'nyaumaeLaw', 'Nyaumae’s Law 年龄规则查询', 'Nyaumae’s Law Age Rules Lookup',
    '民事行为能力分界 6／14；刑责门槛按受害者无过错 6、过失 10、主动过错 14；在校初中／高中不能工作。',
    'Civil capacity thresholds are 6 and 14. Criminal thresholds by victim fault are 6 (none), 10 (negligence), 14 (active fault). Middle/high-school students cannot work.',
    [
      num('age', '行为时年龄', 'Age at the relevant time', '12', 0, 150, 0.1),
      select('victimFault', '受害者过错档位', 'Victim-fault category', 'negligent', [option('none', '完全无过错', 'No fault at all'), option('negligent', '有过失（如走路撞人）', 'Negligence (e.g. bumping into someone)'), option('active', '主动过错（如骂人）', 'Active fault (e.g. insulting)')]),
      select('schooling', '就读阶段', 'Schooling status', 'middle', [option('neither', '非初中／高中', 'Neither middle nor high school'), option('middle', '读初中', 'Middle school'), option('high', '读高中', 'High school')]),
    ],
  ),
  config(
    'sixDistricts', '六区一般准入与持有风险查询', 'Six Districts Substance Permission Lookup',
    '按 S/A/B/C/D/E 累积清单核对非医疗一般用途；医院例外与代谢等待规则不混入一般清单。',
    'Checks the cumulative S/A/B/C/D/E lists for general non-medical use; hospital exceptions and metabolite waiting are separate.',
    [
      select('district', '所在区', 'District', 'A', ['S', 'A', 'B', 'C', 'D', 'E'].map((d) => option(d, `${d} 区`, `District ${d}`))),
      select('substance', '物质', 'Substance', 'alcohol', [
        option('alcohol', '酒', 'Alcohol'),
        option('tobacco', '烟草', 'Tobacco'),
        option('cannabis', '大麻', 'Cannabis'),
        option('opium', '鸦片', 'Opium'),
        option('cocaine', '可卡因', 'Cocaine'),
        option('heroin', '海洛因', 'Heroin'),
        option('meth', '冰毒', 'Methamphetamine'),
        option('fentanyl', '芬太尼', 'Fentanyl'),
      ]),
    ],
  ),
];

export const WORLD_RULE_CALCULATOR_CONFIG_MAP: Record<string, WorldRuleCalculatorConfig> = Object.fromEntries(
  WORLD_RULE_CALCULATOR_CONFIGS.map((item) => [item.id, item]),
);
