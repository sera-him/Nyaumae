export interface ContentLink {
  title: string;
  href: string;
  description: string;
}

export type StoryLayer = 'current' | 'independent' | 'personal' | 'long-form' | 'side-story';

export interface StoryEditorialEntry {
  storyId: string;
  summary: string;
  lengthLabel: string;
  layer: StoryLayer;
  layerLabel: string;
  prerequisite: string;
  contentNote?: string;
  source: string;
  characterIds: string[];
  related: ContentLink[];
}

/**
 * 中文编辑层：只组织已有作品与档案，不改写小说正文。
 * related 中的“主题延伸”不是剧情续篇；characterIds 是人工确认的出场记录。
 */
export const storyEditorial: Record<string, StoryEditorialEntry> = {
  'mia-world': {
    storyId: 'mia-world',
    summary: '米雅、米娅、Mia、咪呀与 mia³ 五位不同个体在星界馆相遇。三个日常片段让人物关系在对话与相处中逐渐显现。',
    lengthLabel: '3 章 · 群像短篇',
    layer: 'current',
    layerLabel: '现阶段群像',
    prerequisite: '可直接阅读；名字相近时可先查看名称消歧。',
    source: '主故事目录 · M/I/As\' World',
    characterIds: ['miya', 'amiya', 'mia', 'miia', 'miacubic'],
    related: [
      { title: '咪呀角色档案', href: '/characters/miia', description: '从群像进入咪呀的现阶段档案与人物导读。' },
      { title: '咪呀的世界', href: '/miia/world', description: '阅读角色私稿；这些文本不等同于群体故事中的已发生事件。' },
      { title: '世界编年史', href: '/world/timeline', description: '查看星界馆相遇与 M/I/A 家族在时间线上的位置。' },
    ],
  },
  'fox-penguin': {
    storyId: 'fox-penguin',
    summary: '红狐狸与白企鹅从一次意外相遇成为朋友，并尝试让彩虹泡泡水既能被大家分享，也能持续制作。',
    lengthLabel: '9 章 · 独立童话',
    layer: 'independent',
    layerLabel: '独立童话',
    prerequisite: '无前置阅读要求。',
    source: '主故事目录 · 狐狸与企鹅的彩虹泡泡海',
    characterIds: [],
    related: [
      { title: '镇海炼化录', href: '/stories/zhenhai-refining', description: '继续阅读一篇用幻想语言组织现实知识的独立作品。' },
      { title: '星尘之子', href: '/stories/star-child', description: '进入另一种独立科学幻想；不是本篇剧情续篇。' },
      { title: 'AGI 应许之地', href: '/stories/agi-land', description: '主题延伸：从分享资源转向由 AGI 托底的社会设想。' },
    ],
  },
  'zhenhai-refining': {
    storyId: 'zhenhai-refining',
    summary: '原油炼化被改写为炼器宗门的完整流程：从入料、分馏到调和、质检与出厂，用修行叙事组织行业知识。',
    lengthLabel: '8 章 · 行业寓言',
    layer: 'independent',
    layerLabel: '独立行业寓言',
    prerequisite: '无前置阅读要求；不需要先懂炼化术语。',
    source: '主故事目录 · 镇海炼化录',
    characterIds: [],
    related: [
      { title: '星尘之子', href: '/stories/star-child', description: '另一篇以幻想叙事承载科学设想的作品。' },
      { title: '狐狸与企鹅的彩虹泡泡海', href: '/stories/fox-penguin', description: '回到篇幅相近、语言更轻盈的独立童话。' },
      { title: '规则与平行设想', href: '/world/settings', description: '了解本站如何区分世界规则、假说与不同地区的平行推演。' },
    ],
  },
  'agi-land': {
    storyId: 'agi-land',
    summary: '从物质与能力保障、行为纯粹化、感知私有化，逐层抵达由无数私人游乐场构成的集合。这是一份角色愿景，不是已经实施的世界制度。',
    lengthLabel: '1 章 · 设定短文',
    layer: 'personal',
    layerLabel: '角色愿景',
    prerequisite: '无前置阅读要求；读后可对照咪呀档案与私人文本。',
    contentNote: '包含对竞争、伤害、感知隔离与自我刺激活动的抽象讨论。',
    source: '主故事目录 · AGI 应许之地',
    characterIds: ['miia'],
    related: [
      { title: '咪呀角色档案', href: '/characters/miia', description: '查看她的现阶段目标、内在矛盾与已确认关系。' },
      { title: '咪呀的世界 · 文本 1', href: '/miia/world', description: '对照她对秩序、学习压力与自由状态的描述；这不是唯一解释。' },
      { title: '组织机构 · 哲华学校', href: '/world/organizations', description: '了解科照真学院、冯·诺伊曼班与 AGI 意识研究方向。' },
    ],
  },
  'star-child': {
    storyId: 'star-child',
    summary: '从恒星表面的硅基生命写起，逐层搭建硅基与碳基生命共生的“恒温层”，用第一人称展开另一种生命起源的想象。',
    lengthLabel: '1 章 · 科学幻想',
    layer: 'independent',
    layerLabel: '独立科学幻想',
    prerequisite: '无前置阅读要求。',
    source: '主故事目录 · 星尘之子',
    characterIds: [],
    related: [
      { title: '镇海炼化录', href: '/stories/zhenhai-refining', description: '继续阅读幻想叙事与科学知识结合的另一种写法。' },
      { title: '狐狸与企鹅的彩虹泡泡海', href: '/stories/fox-penguin', description: '转向一篇完整、轻盈的独立童话。' },
      { title: '规则与平行设想', href: '/world/settings', description: '区分独立科学想象与本站其他世界规则。' },
    ],
  },
  'little-girl-in-giant-country': {
    storyId: 'little-girl-in-giant-country',
    summary: '小满、小谷、小禾、喵呜等人物在大人国展开多线经历。三卷合订，适合希望持续跟随人物关系与成长的读者。',
    lengthLabel: '120 章 · 三卷长篇',
    layer: 'long-form',
    layerLabel: '大人国篇 · 长篇',
    prerequisite: '可直接阅读；出场人物较多，可配合角色档案查找。',
    source: '主故事目录与中文长篇正文 · 大人国的小女孩',
    characterIds: ['xiaoman', 'xiaogu', 'xiaohe', 'miaowu', 'xiulan', 'zhouji', 'delivery-rider', 'miia'],
    related: [
      { title: '小满角色档案', href: '/characters/xiaoman', description: '查看长篇主角的档案、关联人物与出场记录。' },
      { title: '小谷角色档案', href: '/characters/xiaogu', description: '从另一位核心人物继续检索大人国篇。' },
      { title: '喵呜角色档案', href: '/characters/miaowu', description: '查看喵呜的档案与人物关系。' },
    ],
  },
  'delan-succession': {
    storyId: 'delan-succession',
    summary: '围绕德澜思拓即位前的一次遇刺事件，呈现米雅、赵召、顾慎、何征等人的不同处境与选择。',
    lengthLabel: '5 章 · 德澜思拓外传',
    layer: 'side-story',
    layerLabel: '德澜思拓外传',
    prerequisite: '可先读世界概览与组织机构，也可以直接阅读。',
    contentNote: '含遇刺、命案与死亡描写。',
    source: '主故事目录 · 德澜思拓继位事件',
    characterIds: ['miya', 'amiya', 'zhaozhao'],
    related: [
      { title: '米雅角色档案', href: '/characters/miya', description: '查看米雅的德澜思拓背景与人物关联。' },
      { title: '赵召角色档案', href: '/characters/zhaozhao', description: '继续追踪赵召、哲华学校与科照真学院的线索。' },
      { title: '组织机构', href: '/world/organizations', description: '回到德澜思拓、哲华学校与因派等组织设定。' },
    ],
  },
};

export const readingRoutes: Array<{
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  steps: ContentLink[];
}> = [
  {
    id: 'story',
    eyebrow: 'ROUTE 01 / STORY',
    title: '我想先读故事',
    description: '从独立、完整的短篇开始，再逐步进入核心人物与世界设定。',
    steps: [
      { title: '狐狸与企鹅的彩虹泡泡海', href: '/stories/fox-penguin', description: '9 章独立童话，无前置要求。' },
      { title: 'AGI 应许之地', href: '/stories/agi-land', description: '1 章角色愿景，理解本站如何讨论 AGI。' },
      { title: "M/I/As' World", href: '/stories/mia-world', description: '3 章群像，开始辨认 M/I/A 家族的不同个体。' },
    ],
  },
  {
    id: 'character',
    eyebrow: 'ROUTE 02 / CHARACTER',
    title: '我想先认识角色',
    description: '先理解一个人的目标与矛盾，再进入她写下的文本和数学语言。',
    steps: [
      { title: '咪呀角色档案', href: '/characters/miia', description: '现阶段档案、人物导读与已确认关系。' },
      { title: '咪呀的世界 · 文本 1', href: '/miia/world', description: '秩序、学习压力与自由状态下的启动困难。' },
      { title: '咪呀的数学笔记', href: '/miia/math', description: '从函数、无穷与分类进入她的数学表达。' },
    ],
  },
  {
    id: 'world',
    eyebrow: 'ROUTE 03 / WORLD',
    title: '我想先理解世界',
    description: '先建立组织与时间框架，再查制度；平行设想和未来线稍后阅读。',
    steps: [
      { title: '世界概览', href: '/world/overview', description: '先了解世界规模、核心区域与基本问题。' },
      { title: '组织机构', href: '/world/organizations', description: '认识科照真学院、德澜思拓、因派与《心界》。' },
      { title: '世界编年史', href: '/world/timeline', description: '把故事、组织、现阶段档案与未来线放到时间轴上。' },
    ],
  },
];

export const siteAuthorNote = 'Nyaumæ 是本站作者；Neural Connection 是这里呈现的数字宇宙。';
export const fictionRegionNotice = '角色证件编号中的区域码【06】为虚构设定；与现实编码相似不构成现实地点指向。';

export interface WorldConcept {
  id: string;
  name: string;
  definition: string;
  layerLabel: string;
  source: string;
  href?: string;
}

export const worldConcepts: WorldConcept[] = [
  {
    id: 'neural-connection', name: 'Neural Connection', layerLabel: '世界总览',
    definition: '这里呈现的数字宇宙。现实事件、现实技术与 QuaAGI、《心界》等架空设定共用公元时间轴；Nyaumæ 是作者，不是这一宇宙的同义名称。',
    source: '首页作者说明与世界观总纲', href: '/world/overview',
  },
  {
    id: 'mia-name-disambiguation', name: '米雅／米娅／Mia／咪呀／mia³', layerLabel: '名称消歧',
    definition: '米雅、米娅、Mia、咪呀是四个不同个体；mia³ 是咪呀在 2019 年创造的自设，不是任何一人的另一种译名。',
    source: 'fragments.ts · M/I/A 世界背景', href: '/stories/mia-world',
  },
  {
    id: 'coin-machine', name: '投币机', layerLabel: '世界规则',
    definition: '一种 AGI 训练设想：可以训练任意能力 n 的 AGI，但需要 2^Θ(n) 的算力。它属于世界规则，不是现实已有技术。',
    source: 'worldSettings.ts · 总纲与评判', href: '/world/settings',
  },
  {
    id: 'quaagi', name: 'QuaAGI', layerLabel: '研究方向',
    definition: 'Quantum AGI，量子人工通用智能。赵召的核心结论被表述为：任意复杂度 ω(n) 的 QuaAGI 训练算法均存在，即边际效益可下降得任意缓慢。',
    source: '作者确认 · characters.ts / organizations.ts', href: '/world/organizations',
  },
  {
    id: 'qet', name: 'QET', layerLabel: '选拔制度',
    definition: '包含笔试与实践环节的选拔制度。理论报名上限为 65,536 人、笔试最多通过 256 人、最终录取 16 人；实际报名约 1,000—1,500 人，不能把理论上限写成现实报名规模。',
    source: 'worldview.ts · QET 选拔体系', href: '/world/qet',
  },
  {
    id: 'fsiii', name: 'FSIII', layerLabel: '角色数值',
    definition: 'Full Scale Intrinsic Intelligence Index，由 FSIQ 经站内公式转换的角色排名指标。NCTB 综合探索分不是 FSIQ，也没有使用 FSIII 公式。',
    source: 'MathModelsPage.tsx / NctbPage.tsx', href: '/math/fsiii',
  },
  {
    id: 'prime-focus', name: 'Prime Focus（PF）', layerLabel: '未来线 · 剧透',
    definition: '未来线中的考试辅助软件及其所代表的评价环境。相关资料涉及分数线抬高、成绩差异压缩与“PF＋刷题”范式，应与本站现阶段档案分开阅读。',
    source: 'extraStories.ts · Prime Focus', href: '/world/prime-focus',
  },
  {
    id: 'heart-realm', name: '《心界》', layerLabel: '组织与作品',
    definition: '因派研发的二次元 VR 游戏。组织资料记载其投资一亿美元，并在 2026 年迎来首个活动“沐诚艺柏”。',
    source: 'organizations.ts / timeline.ts', href: '/world/organizations',
  },
  {
    id: 'xinyuan-log', name: '心渊日志', layerLabel: '角色支线',
    definition: '林浅私下运营的频道，用于记录《心界》VRlog，本质上是日记。它不是《心界》官方项目。',
    source: 'worldSettings.ts · 心渊日志', href: '/world/settings',
  },
  {
    id: 'stimming', name: 'stimming', layerLabel: '作品用语',
    definition: '《AGI 应许之地》中描述个体自我刺激活动的用语。作品把解题、背时刻表、涂抹和社交等放入非功利框架；本索引不进一步作医学诊断。',
    source: 'stories.ts · AGI 应许之地', href: '/stories/agi-land',
  },
];

export const miiaTextIndex = [
  { id: 1, title: '秩序、学习与逃离', summary: '从学习困扰写到程式与数学提供的明确结构，以及逃离管理后仍未消失的启动困难。' },
  { id: 2, title: '注意力与计划', summary: '区分注意力问题、过度刺激与判断某个计划是否值得执行。' },
  { id: 3, title: '一次离奇的失分', summary: '一次测验中的 17 分如何消失，以及重新发现答案的过程。' },
  { id: 4, title: '想被看见，也想被爱', summary: '在表达不足与渴望被喜爱之间寻找自己的位置。' },
  { id: 5, title: '不是脾气不好', summary: '说明抑制行为所需的努力，以及旁观者的评价为何可能失效。' },
  { id: 6, title: '诊室里的对话', summary: '关于信任、诊疗意愿与现实支持条件的一次问答。' },
  { id: 7, title: '新鲜与习惯', summary: '区分对新事物的兴趣和重新建立固定习惯所需的努力。' },
  { id: 8, title: '跨领域切换', summary: '思考跨领域能力的价值，以及频繁切换理解方式带来的额外成本。' },
  { id: 9, title: '不喜欢看镜头', summary: '记录面对镜头时无法保持自我控制的主观感受。' },
  { id: 10, title: '几个待理解的问题', summary: '把新鲜信息、可预测性、启动困难与述情障碍并列为待理解的问题。' },
] as const;

export interface CharacterEditorialEntry {
  introduction: string;
  motivations: string[];
  tensions: string[];
  reading: ContentLink[];
  future?: Array<{ year: string; title: string; description: string; source: string }>;
}

export const characterEditorial: Record<string, CharacterEditorialEntry> = {
  miia: {
    introduction: '她喜欢有结构、有规则、答案明确的事情。数学和程序设计给她这样的秩序；她也正在理解，为什么外部约束减少之后，“想学习”并不总能自然变成行动。',
    motivations: [
      '期待进入哲华学校科照真学院冯·诺伊曼班，研究 Quantum AGI（QuaAGI，量子人工通用智能）。',
      '她写下的愿望是：“研发人工智能，用顶尖的算法，为大家提供优质服务。”',
      '2019 年创造自设 mia³；现有档案记载 Mia 与咪呀常被合称为“小小咪”。',
    ],
    tensions: [
      '喜欢新事物，但重新形成习惯和面对不可预测的变化需要额外努力。',
      '认可跨领域能力的价值，同时会在频繁切换理解方式时感到困难。',
      '曾经用逃离应对课业；后来管理减少，却仍需重新寻找开始行动的方法。',
    ],
    reading: [
      { title: '文本 1 · 秩序、学习与逃离', href: '/miia/world', description: '先读她对学习经历与内心困境的直接描述。' },
      { title: 'AGI 应许之地', href: '/stories/agi-land', description: '阅读她的社会设想；它是愿景，不是既成制度。' },
      { title: '咪呀的数学笔记', href: '/miia/math', description: '看她如何用自己的语言接近函数、无穷和分类。' },
    ],
    future: [
      { year: '2028', title: '进入冯·诺伊曼班', description: '以 424 分、超过分数线 39 分进入冯班。', source: 'timeline.ts · Prime Focus 时代' },
      { year: '2032', title: 'Damocles', description: '研究出超级智能 Damocles，高考命题规则随之被重写。', source: 'timeline.ts · Damocles 时代' },
    ],
  },
};

export const additionalCharacterAppearances: Record<string, ContentLink[]> = {
  miia: [
    { title: '咪呀的世界', href: '/miia/world', description: '角色私稿 · 10 个文本、愿望与映射区块' },
    { title: '咪呀的数学笔记', href: '/miia/math', description: '数学笔记与范式记录' },
    { title: '咪呀的诗歌碎片', href: '/miia/poems', description: 'Diminutive 等角色短稿' },
    { title: 'Prime Focus', href: '/world/prime-focus', description: '未来线 · 含剧透' },
  ],
  miku: [
    { title: 'Prime Focus', href: '/world/prime-focus', description: '未来线 · 含剧透' },
  ],
  eirene: [
    { title: 'Prime Focus', href: '/world/prime-focus', description: '未来线 · 含剧透' },
  ],
  damocles: [
    { title: 'Prime Focus', href: '/world/prime-focus', description: '未来线 · 含剧透' },
  ],
  linqian: [
    { title: '心渊日志', href: '/world/settings', description: '角色支线 · 《心界》VRlog 日记' },
  ],
  linkmo: [
    { title: '复数域公主梦', href: '/world/settings', description: '角色支线 · 世界设定附录' },
  ],
  quartus: [
    { title: '复数域公主梦', href: '/world/settings', description: '角色支线 · 世界设定附录' },
  ],
};
