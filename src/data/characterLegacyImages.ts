export interface LegacyCharacterImage {
  src: string;
  captionZh: string;
  captionEn: string;
  note: string;
}

const LEGACY_CHARACTER_IMAGES: Record<string, LegacyCharacterImage[]> = {
  alice: [
    {
      src: '/characters/alice.jpg',
      captionZh: '早期猫娘公主设定图：异瞳、猫耳猫尾、魔法棒与沙滩猫咪。',
      captionEn: 'Early cat-princess concept art: heterochromia, cat ears and tail, wand and beach cats.',
      note: '与 characters.ts 简介（异瞳猫娘、手持玩具魔法棒、常与猫咪在沙滩玩耍）逐项吻合；文件名与角色 id alice 一致。',
    },
  ],
  amiya: [
    {
      src: '/characters/amiya.jpg',
      captionZh: '早期绘画主题设定图：画笔、调色盘与沾满颜料的牛仔外套。',
      captionEn: 'Early painting-themed concept art: brushes, palette and a paint-splattered jacket.',
      note: '文件名对应 amiya（米娅），简介明确“爱好绘画”；旧角色档案曾统一收敛到单张主图而撤下。',
    },
  ],
  lila: [
    {
      src: '/characters/lila.jpg',
      captionZh: '早期杯子意象设定图：暗色毛衣与恐龙图案马克杯。',
      captionEn: 'Early mug-motif concept art: muted sweater and dinosaur-print mug.',
      note: '文件名对应 lila（Līlā），简介强调“杯子必须在那个位置、必须是那个杯子”。',
    },
  ],
  mia: [
    {
      src: '/characters/mia.jpg',
      captionZh: '早期钢琴主题设定图：三角钢琴与星夜音符元素。',
      captionEn: 'Early piano-themed concept art: grand piano and musical staves.',
      note: '文件名对应 mia（Mia），简介明确“喜欢绘画和音乐，经常弹奏钢琴”。',
    },
  ],
  miacubic: [
    {
      src: '/characters/miacubic.jpg',
      captionZh: '早期阅读设定图：水手服与《Dimension Theory》书本。',
      captionEn: 'Early reading concept art: sailor uniform and a copy of Dimension Theory.',
      note: '文件名对应 miacubic（mia³），简介为永恒 14 岁学生、研究模型与底层架构。',
    },
  ],
  miia: [
    {
      src: '/characters/miia.jpeg',
      captionZh: '“Pretest Passed” 学习主题插画（水彩版）：猫咪发夹、双辫、笔记本电脑与算法笔记。',
      captionEn: 'Pretest Passed study illustration (watercolor): cat clips, braids, laptop and algorithm notes.',
      note: '画面角色特征（猫发夹与双辫）及 Codeforces 算法题笔记与咪呀简介“挑战 Codeforces 高难度算法题”吻合。',
    },
    {
      src: '/characters/miia.jpg',
      captionZh: '“Pretest Passed” 学习主题插画（卡通风）：公式草稿、数学笔记与测试结果屏幕。',
      captionEn: 'Pretest Passed study illustration (chibi style): formula sheets, math notes and result screen.',
      note: '同为咪呀算法/数学主题插画；原文件扩展名为 .jpg，实际编码为 PNG，浏览器与图片流水线均可正常解码。',
    },
  ],
  miya: [
    {
      src: '/characters/miya.jpg',
      captionZh: '早期职场设定图：深色西装与全息数据屏。',
      captionEn: 'Early professional concept art: dark suit and holographic data screens.',
      note: '文件名对应 miya（米雅），简介为“德澜思拓公司的年轻领导者，沉稳干练”。',
    },
  ],
};

export function getCharacterLegacyImages(id: string): LegacyCharacterImage[] {
  return LEGACY_CHARACTER_IMAGES[id] ?? [];
}

export function legacyCharacterImageCount(): number {
  return Object.values(LEGACY_CHARACTER_IMAGES).reduce((sum, list) => sum + list.length, 0);
}
