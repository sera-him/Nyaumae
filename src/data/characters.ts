import { calculateFsiii } from '../lib/fsiii.ts';

export interface Character {
  id: string;
  name: string;
  pinyin?: string;
  alias: string;
  birthYear: number | null;
  birthday?: string;
  age: number;
  group: 'mia' | 'zhihua' | 'impact' | 'delan' | 'giant' | 'other';
  groupLabel: string;
  title?: string;
  /** 物种（非人类角色填写，如 “Chimera catus（奇美拉属卡特斯种）”）。 */
  species?: string;
  bio: string;
  extra?: string[];
  /** 与公元年同时展示的巨人国纪年；公元 2026 年 = 巨人国 169 年。 */
  giantBirthYear?: number;
  /** 年龄或出生年由正文线索推定，而非精确设定。 */
  approximateAge?: boolean;
  profile?: Array<{ label: string; value: string }>;
  fsiq?: number;
  fsiii?: number;
  color: string;
}

const charactersInSourceOrder: Character[] = [
  {
    id: 'high-school-student', name: '陈予安', alias: 'high school student', birthYear: 2009, age: 17, fsiq: 125, fsiii: calculateFsiii(125),
    group: 'giant', groupLabel: '《大人国的小女孩》', title: '来自现实世界的高中生',
    bio: '来自普通世界东海市的高中生，安静而谨慎，遇到陌生事物会先观察、理解，再决定下一步。习惯随身携带笔记本与圆珠笔，用数字、清单和估算把实际问题理清楚，擅长核对开支、物品和时间。表达关心的方式比较安静，愿意认真帮忙，也在意他人的处境与边界。',
    profile: [
      { label: '现实年龄', value: '17 岁' },
      { label: '身份', value: '高中生' },
      { label: '所属', value: '大人国的小女孩阵营（故事关联）' },
    ],
    color: 'from-slate-400 to-blue-500',
  },
  {
    id: 'linmo', name: '苏珞', alias: 'linmo', birthYear: 2015, age: 11, fsiq: 112, fsiii: calculateFsiii(112),
    group: 'other', groupLabel: '其他', title: '黑发少年',
    bio: '背着书包的安静少年，观察细致，习惯把复杂的情绪藏在平静的目光之后。',
    profile: [{ label: '现实年龄', value: '11 岁' }, { label: '身份', value: '学生' }, { label: '阵营', value: '其他' }],
    color: 'from-slate-500 to-zinc-700',
  },
  {
    id: 'gpt', name: 'GPT', alias: 'gpt', birthYear: 2026, age: 0, fsiq: 140, fsiii: calculateFsiii(140),
    group: 'other', groupLabel: '其他', title: '白发 AI 意识体',
    bio: '以白发少女形象出现的 AI 意识体，擅长整理知识、拆解问题，并把复杂目标转译成可执行的下一步。',
    profile: [{ label: '身份', value: 'AI' }, { label: '阵营', value: '其他' }],
    color: 'from-white to-cyan-400',
  },
  {
    id: 'miiya', name: '咪娅', pinyin: 'mī yà', alias: 'Mi-iya', birthYear: 2026, age: 0,
    group: 'mia', groupLabel: 'M/I/A 家族', title: '猫兔子',
    species: 'Chimera catus（奇美拉属卡特斯种）',
    bio: '猫与兔的嵌合体，学名 Chimera catus（奇美拉属卡特斯种），登记类别是“猫兔子”。2026 年出生，是 M/I/A 家族里最年幼的成员，目前还不会说话。',
    profile: [
      { label: '物种学名', value: 'Chimera catus（奇美拉属卡特斯种）' },
      { label: '登记类别', value: '猫兔子' },
      { label: '所属', value: 'M/I/A 家族' },
    ],
    color: 'from-fuchsia-400 to-violet-400',
  },
  {
    id: 'wangshu', name: '小芽', alias: 'wangshu', birthYear: 2018, age: 8, fsiq: 115, fsiii: calculateFsiii(115),
    group: 'other', groupLabel: '其他', title: '二年级小小探索家',
    bio: '喜欢和 AI 一起学习的二年级学生，总把新奇的问题写进自己的小本子里。',
    profile: [{ label: '年级', value: '小学二年级' }, { label: '阵营', value: '其他' }],
    color: 'from-violet-400 to-pink-400',
  },
  {
    id: 'neon', name: '霓虹', alias: 'neon', birthYear: null, age: 24, fsiq: 120, fsiii: calculateFsiii(120),
    group: 'other', groupLabel: '其他', title: '赛博朋克游侠',
    bio: '穿行于霓虹都市的赛博朋克游侠，擅长情报追踪与近身防御，行动目标始终保持神秘。',
    profile: [{ label: '身份', value: '赛博朋克游侠' }, { label: '阵营', value: '其他' }],
    color: 'from-red-500 to-fuchsia-500',
  },
  {
    id: 'changfeng', name: '长风', alias: 'changfeng', birthYear: 1991, giantBirthYear: 134, age: 35, fsiq: 110, fsiii: calculateFsiii(110),
    group: 'giant', groupLabel: '《大人国的小女孩》', title: '爸比 · 巨人国居民',
    bio: '初夏的丈夫，小满、小谷和小禾的父亲，身形高挑修长，按统一尺度换算后属于偏瘦但健康的成年男性。平时更倾向以行动承担家庭责任，话不多；遇到牵涉孩子安危的问题，会认真查证并亲自负责落实能做的事。沉静的外表并不意味着不关心家人。',
    profile: [
      { label: '巨人国身高', value: '21 m' },
      { label: '巨人国体重', value: '108.9 t' },
      { label: '普通人等效身高', value: '175 cm' },
      { label: '普通人等效体重', value: '63 kg' },
      { label: '等效体型', value: '高挑偏瘦' },
    ],
    extra: ['纪年换算：公元 1991 年 = 巨人国 134 年'],
    color: 'from-sky-500 to-indigo-500',
  },
  {
    id: 'chuxia', name: '初夏', alias: 'chuxia', birthYear: 1993, giantBirthYear: 136, age: 33, fsiq: 110, fsiii: calculateFsiii(110),
    group: 'giant', groupLabel: '《大人国的小女孩》', title: '妈妈 · 巨人国居民',
    bio: '长风的妻子，小满、小谷和小禾的母亲，体型纤细。重视孩子们的日常照料，会准备草莓吐司、热牛奶和切好的苹果等食物，安排熟悉的生活作息，对孩子各自的习惯和需要很了解。遇到重要问题，她往往能将担忧转化为明确、细致的安排，说话简洁而有条理。',
    profile: [
      { label: '巨人国身高', value: '20 m' },
      { label: '巨人国体重', value: '86.4 t' },
      { label: '普通人等效身高', value: '166.7 cm' },
      { label: '普通人等效体重', value: '50 kg' },
      { label: '等效体型', value: '纤细型' },
    ],
    extra: ['纪年换算：公元 1993 年 = 巨人国 136 年'],
    color: 'from-rose-400 to-pink-500',
  },
  {
    id: 'xiaoman', name: '小满', alias: 'xiaoman', birthYear: 2017, giantBirthYear: 160, age: 9,
    group: 'giant', groupLabel: '《大人国的小女孩》', title: '第 9 代 · 巨人国女孩',
    bio: '大人国的女孩，黑色长发、琥珀色眼睛，常穿浅蓝色连衣裙。敏感而温柔，重视友谊和约定，很在意自己会不会给别人造成困扰。喜欢草莓吐司、热牛奶、苹果、奶黄包、猫玩偶、雨天和与伙伴一起玩游戏。面对体型不同的小伙伴，会放慢动作、放低声音，尽量先询问对方的意愿。容易因觉得自己做得不够好而内疚，也渴望自然、平等的陪伴。',
    profile: [
      { label: '巨人国真实身高', value: '17 m' },
      { label: '巨人国体重', value: '58.8 t' },
      { label: '普通人等效身高', value: '141.7 cm' },
      { label: '普通人等效体重', value: '34 kg' },
      { label: '等效体型', value: '高挑偏瘦' },
      { label: '喵呜初见估算', value: '18–19 m（仰视目测）' },
    ],
    extra: ['纪年换算：公元 2017 年 = 巨人国 160 年', '统一换算：身高 ÷ 12；体重 ÷ 1728'],
    color: 'from-cyan-400 to-blue-500',
  },
  {
    id: 'xiaohe', name: '小禾', alias: 'xiaohe', birthYear: 2020, giantBirthYear: 163, age: 6,
    group: 'giant', groupLabel: '《大人国的小女孩》', title: '小谷的双胞胎妹妹 · 巨人国女孩',
    bio: '小谷的双胞胎妹妹，有神经发育障碍及全面发育迟缓，需要按时服药和多项日常生活支持。她习惯规律的生活，熟悉的照料动作与节奏对她很重要。会走动，常前后摇晃、搓手，也会发出高低不同的单音。她对温度、气味和触感有自己的感知方式，比较怕冷。面对熟悉的陪伴，有时会转向对方或短暂注视；理解她需要时间、耐心与观察。',
    profile: [
      { label: '巨人国身高', value: '13 m' },
      { label: '巨人国体重', value: '28.5 t' },
      { label: '普通人等效身高', value: '108.3 cm' },
      { label: '普通人等效体重', value: '16.5 kg' },
      { label: '等效体型', value: '正常偏纤细' },
    ],
    extra: ['纪年换算：公元 2020 年 = 巨人国 163 年'],
    color: 'from-amber-300 to-orange-400',
  },
  {
    id: 'xiaogu', name: '小谷', alias: 'xiaogu', birthYear: 2020, giantBirthYear: 163, age: 6,
    group: 'giant', groupLabel: '《大人国的小女孩》', title: '小满的妹妹 · 巨人国女孩',
    bio: '小满的妹妹、小禾的双胞胎姐姐，正处于换牙期。好奇直率，爱问为什么、有多少、数字怎样得出。喜欢数鸽子、观察天气和动物，用笔记本记录日期、数量、价格及发现的规律；遇到解释不了的事，会认真记下不知道。重视等价交换与自己的劳动所得，也尊重别人尚未准备好回答的问题。尽管有时会因疼痛或陌生事物害怕，仍愿意寻找答案。',
    profile: [
      { label: '巨人国身高', value: '14 m' },
      { label: '巨人国体重', value: '34.6 t' },
      { label: '普通人等效身高', value: '116.7 cm' },
      { label: '普通人等效体重', value: '20 kg' },
      { label: '等效体型', value: '正常偏纤细' },
    ],
    extra: ['纪年换算：公元 2020 年 = 巨人国 163 年'],
    color: 'from-amber-300 to-orange-400',
  },
  {
    id: 'miaowu', name: '喵呜', alias: 'miaowu', birthYear: 2018, giantBirthYear: 161, age: 8, approximateAge: true, fsiq: 112, fsiii: calculateFsiii(112),
    group: 'giant', groupLabel: '《大人国的小女孩》', title: '小满在普通世界遇见的第一个朋友',
    bio: '东海市二年级小学生，身高不到1.3米，有神经发育障碍，需要按时服药。习惯按熟悉的顺序生活，重视时间、物品的位置和明确的规则。说话简短直接，善于观察声音间隔、数字、身体反应与环境变化，愿意用记录、计数和反复验证理解问题。喜欢熟悉的绘本和安静的陪伴，不轻易以正常或异常评判他人，倾向用具体行动表达关心。',
    profile: [
      { label: '现实世界身高', value: '< 1.3 m' },
      { label: '年级', value: '小学二年级' },
      { label: '年龄依据', value: '正文未明示；按年级暂定约 8 岁' },
    ],
    extra: ['推定纪年：约公元 2018 年 = 约巨人国 161 年'],
    color: 'from-violet-400 to-fuchsia-500',
  },
  {
    id: 'xiulan', name: '秀兰奶奶', alias: 'xiulan', birthYear: 1969, giantBirthYear: 112, age: 57, fsiq: 108, fsiii: calculateFsiii(108),
    group: 'giant', groupLabel: '《大人国的小女孩》', title: '周济的母亲 · 黄豆的主人',
    bio: '东海市幸福小区的老人，是周济的母亲，养着一只名叫黄豆的狗。做事利落、说话直爽，熟悉买菜、做饭以及邻里互助，也很会把有限的食材和工具安排妥当。她关心家人，也愿意帮助别人；比起多讲安慰话，更习惯先解决吃饭、休息和手边能够做好的事。',
    profile: [
      { label: '现实世界身份', value: '东海市居民' },
      { label: '家庭关系', value: '周济的母亲' },
      { label: '宠物', value: '黄豆（土狗）' },
    ],
    extra: ['纪年换算：公元 1969 年 = 巨人国 112 年'],
    color: 'from-orange-400 to-rose-500',
  },
  {
    id: 'zhouji', name: '周济', alias: 'zhouji', birthYear: 1994, giantBirthYear: 137, age: 32, fsiq: 128, fsiii: calculateFsiii(128),
    group: 'giant', groupLabel: '《大人国的小女孩》', title: '绿芯半导体驱动工程师',
    bio: '曾在绿芯半导体担任六年显卡底层驱动工程师，参与支撑AI对齐基础设施。熟悉芯片、计算机系统与故障排查，也擅长拆修电子设备、调试机械和利用现有材料制作实用工具，愿意先测试、再按实际情况调整。平时话不多，做事认真，责任感强，有时对自己要求过严，也愿意学习必要的新本领。',
    profile: [
      { label: '现实世界职业', value: '半导体驱动工程师' },
      { label: '从业时间', value: '6 年' },
      { label: '家庭关系', value: '秀兰奶奶的儿子' },
    ],
    extra: ['纪年换算：公元 1994 年 = 巨人国 137 年'],
    color: 'from-emerald-400 to-cyan-500',
  },
  {
    id: 'delivery-rider', name: '外卖员', alias: 'delivery rider', birthYear: 1996, giantBirthYear: 139, age: 30, fsiq: 108, fsiii: calculateFsiii(108),
    group: 'giant', groupLabel: '《大人国的小女孩》', title: '热心的东海外卖骑手',
    bio: '骑电动车送外卖，熟悉本地街道、批发市场和采购渠道。曾在餐饮后厨工作，懂得处理食材、使用灶具、采购和协调运输。说话直白，反应快，遇事常想着立即找工具、跑一趟或想办法，也会用轻松的话缓解紧张。与人分工合作时很讲实际效率。姓名与确切年龄未公开。',
    profile: [
      { label: '现实世界职业', value: '外卖骑手；曾做后厨' },
      { label: '姓名', value: '正文未公布' },
      { label: '年龄依据', value: '设定档案确定为 30 岁' },
    ],
    extra: ['推定纪年：约公元 1996 年 = 约巨人国 139 年'],
    color: 'from-blue-400 to-cyan-400',
  },
  {
    id: 'mimi', name: '米迷', alias: 'mimi', birthYear: 2024, age: 2,
    group: 'mia', groupLabel: 'M/I/A 家族',
    bio: '女孩，Neural Connection 世界观中最年幼的意识体。',
    fsiii: 94, color: 'from-pink-400 to-rose-400',
  },
  {
    id: 'qicheng', name: '棋程', alias: 'qicheng', birthYear: 2019, age: 7,
    group: 'mia', groupLabel: 'M/I/A 家族',
    bio: '中国象棋、国际象棋、围棋，他擅长并热爱一切棋类游戏。理科成绩名列前茅。曾在由米雅举行的、和咪呀、Mia、米娅的数学比赛中获得和咪呀并列第一名。',
    fsiii: 138, color: 'from-amber-400 to-orange-400',
  },
  {
    id: 'miia', name: '咪呀', pinyin: 'mī yā', alias: 'miia', birthYear: 2017, age: 9,
    group: 'mia', groupLabel: 'M/I/A 家族', title: '冯·诺伊曼班候选人',
    bio: '与Mia常被合称为“小小咪”。对算法、计算机与人工智能有持续兴趣，小学阶段已参加信息学集训并挑战Codeforces高难度赛题，熟悉动态规划、图论、贪心、数论和复杂度优化等方法，解题会检查数据范围、边界与程序结果，也能借助本地语言模型调试。喜欢神话立体画册、冰西瓜和与Mia一起玩，希望按自己的节奏成长，常用实际行动关心朋友。于2019年创造mia³，期待加入哲华学校科照真学院冯·诺伊曼班研究QuaAGI。',
    extra: ['FSIII 排名并列第 3（226）'], fsiii: 226, color: 'from-violet-400 to-purple-400',
  },
  {
    id: 'mia', name: 'Mia', alias: 'mia', birthYear: 2017, age: 9,
    group: 'mia', groupLabel: 'M/I/A 家族',
    bio: '与咪呀常被合称为“小小咪”。富有童趣，喜欢色彩、绘画、音乐和形象故事，常弹奏钢琴，也喜欢与咪呀一起阅读神话立体画册。愿意在玩耍中发挥想象力，把活动变成有音乐、颜色与童话感的世界；对熟悉的小伙伴比较主动亲近。',
    fsiii: 109, color: 'from-fuchsia-400 to-pink-400',
  },
  {
    id: 'mxy', name: '墨璇玥.iv', alias: 'mxy.iv', birthYear: 2016, birthday: '8.20', age: 10,
    group: 'zhihua', groupLabel: '哲华学校',
    bio: '长发缀满银白珠饰，常着青碧云纹襦裙，手持白梅团扇。观察认真，擅长解答算术、鸡兔同笼、盈亏和逻辑推理等题目；安排物品时会提前计算数量、大小和预算。愿意与朋友保持联系，在自己的学习与伙伴的需要之间主动安排时间，把问候与具体行动结合起来。熊猫头像是日常交流中可辨认的小细节。',
    extra: ['2026.2.20 时：1.47m，32kg', '与咪呀 p₂r=1.498，与 Mia p₂r=0.970，与米娅 p₂r=0.970', '住在银润豪景，餐费30元，牛奶水果15元，零花钱30元', 'ID：330206201608201648（NC下1641）'],
    fsiii: 136, color: 'from-cyan-400 to-teal-400',
  },
  {
    id: 'dora', name: '朵拉·卡可拉', alias: 'dora calcla', birthYear: 2016, birthday: '1.3', age: 10,
    group: 'other', groupLabel: '其他',
    bio: '莱尼尔·塞佛·卡可拉的妹妹，早产 20 天。在哥哥的影响下喜欢密码，设定密码 "c+ti"。',
    color: 'from-rose-400 to-red-400', fsiii: 115,
  },
  {
    id: 'alice', name: '爱丽丝', alias: 'alice', birthYear: 2015, birthday: '10.11', age: 11,
    group: 'other', groupLabel: '其他',
    bio: '异瞳猫娘萝莉公主，手持玩具魔法棒和童话书《Nymphilia》，常与猫咪在沙滩奔跑玩耍。猫尾可以摘下来。认知简单直白，情绪表达直接，语言习惯容易被影响，有自己的口头禅；喜欢可爱的东西，对好看的二次元人物没有抵抗力，很容易被游戏吸引。',
    fsiii: 92, color: 'from-sky-400 to-blue-400',
  },
  {
    id: 'cola', name: '可乐', alias: 'cola', birthYear: 2015, age: 11,
    group: 'other', groupLabel: '其他',
    bio: '一线城市中产阶级的学生，成绩优异、多才多艺，人生轨迹清晰明确。',
    fsiii: 103, color: 'from-indigo-400 to-violet-400',
  },
  {
    id: 'amiya', name: '米娅', alias: 'amiya', birthYear: 2014, age: 12,
    group: 'mia', groupLabel: 'M/I/A 家族',
    bio: '活泼而富有创造力，喜欢绘画、拼装复杂的立体模型，也爱把科技构想与童话般的想象结合起来。常主动邀请伙伴参与集体活动，提出游戏和设计点子。很敬佩米雅，对她的学习与研究感兴趣，渴望长大，学习更多物理与编程知识。',
    fsiii: 109, color: 'from-pink-400 to-rose-400',
  },
  {
    id: 'mao', name: '墨奥幂.fc', alias: 'mao.fc', birthYear: 2012, age: 14,
    group: 'zhihua', groupLabel: '哲华学校',
    bio: '神秘的墨色家猫，眼睛如同翡翠，能够穿越梦境。他的额头上有一个月亮印记，行动优雅而敏捷。',
    fsiii: 93, color: 'from-emerald-400 to-green-400',
  },
  {
    id: 'linear', name: '莱尼尔·塞佛·卡可拉', alias: 'linear cypher calcla', birthYear: 2011, birthday: '1.28', age: 15,
    group: 'other', groupLabel: '其他', title: '国际代数日诞辰',
    bio: '热爱数学和密码学，擅长解密。随身携带一本笔记本，封面上写着 "pred=2³|23"。',
    extra: ['坐标：29.2963°N, 118.6558°E'], fsiii: 165, color: 'from-amber-400 to-yellow-400',
  },
  {
    id: 'lila', name: 'Līlā', alias: 'lila', birthYear: 2011, birthday: '1.28', age: 15,
    group: 'other', groupLabel: '其他', title: '宇宙的秩序',
    bio: '声音。太吵。光。太亮。标签。扎。影子。在晃。杯子必须在那个位置。必须是那个杯子。她只会发一个音。li-la。像是叫自己的名字。像是确认自己还在。行为机械，有自己的小世界。秩序还是没有来。',
    extra: ['父母在 SNS 发帖找人"同居"'], fsiii: 226, color: 'from-slate-400 to-gray-400',
  },
  {
    id: 'linqian', name: '林浅', alias: 'lin qian', birthYear: 2010, age: 16,
    group: 'impact', groupLabel: '因派系',
    bio: '林深的女儿，因派的"编外小顾问"。性格更文艺内向，喜欢绘画和写诗。私下运营名为"心渊日志"的频道。',
    fsiii: 90, color: 'from-teal-400 to-emerald-400',
  },
  {
    id: 'haruka', name: '星野遥', alias: 'hoshino haruka', birthYear: 2008, age: 18,
    group: 'zhihua', groupLabel: '哲华学校', title: '观学院学生',
    bio: '来自日本的天才歌手，因家庭工作暂居中国，转学至哲华学校观学院。性格温和但极具专注力，与 Mia 因音乐结为好友。',
    fsiii: 114, color: 'from-cyan-400 to-sky-400',
  },
  {
    id: 'miacubic', name: 'mia³', alias: 'mia.cubic', birthYear: 2005, age: 14,
    group: 'mia', groupLabel: 'M/I/A 家族', title: '永恒 14 岁学生',
    bio: '咪呀于2019年创造的自设，形象与设定年龄始终停留在十四岁，是一个独立的存在。喜欢阅读与观察，常安静思考空间、映射、AI模型的可解释性、底层逻辑架构和决策机制。表达简洁，倾向先分析再表态；对咪呀和其他伙伴保持温和而略有距离的关心。生活节奏与通常意义上的成长并不相同。',
    extra: ['设定校正：年龄为 14 岁（此前误写为 21 岁）；2005 年是 2019 年被创造时的设定出生年，之后年龄冻结'],
    fsiii: 158, color: 'from-violet-400 to-indigo-400',
  },
  {
    id: 'ifchan', name: 'あいえふちゃん', alias: 'ifchan', birthYear: 2005, age: 21,
    group: 'other', groupLabel: '其他', title: '沐光计划发起人',
    bio: '身高 166cm / 体重 48kg。神经多样性特征。发起"沐光计划"。',
    fsiii: 180, color: 'from-fuchsia-400 to-purple-400',
  },
  {
    id: 'miya', name: '米雅', alias: 'miya', birthYear: 2004, age: 22,
    group: 'delan', groupLabel: '德澜思拓', title: '德澜思拓公司领导者',
    bio: '德澜思拓的年轻领导者，沉稳干练，同时重视学业和科研，熟悉海洋地质、工程数据与经营决策。习惯先读资料、算清成本和长期后果，再决定是否值得投入；尤其关注公共资源的可持续利用，认为克制和承担代价与开拓同样重要。与家人和年轻伙伴相处时耐心而温和，乐于解释科学问题，鼓励独立思考。',
    profile: [{ label: '身份', value: '学生 · 德澜思拓继承人' }],
    fsiii: 109, color: 'from-rose-400 to-pink-400',
  },
  {
    id: 'hamster', name: '哈姆诗', alias: 'hamster', birthYear: 1999, age: 27,
    group: 'impact', groupLabel: '因派系', title: '因派 CV（声优）',
    bio: '因派（Impact Inc.）的一名 CV，风格是憨憨和可爱。购买了因派 50ppm 的股份。年薪 18 万元。因派投资一亿美元，研发全国首款二次元 VR 游戏《心界》。',
    fsiii: 98, color: 'from-teal-400 to-cyan-400',
  },
  {
    id: 'nimfa', name: 'Nimfa', alias: 'nimfa', birthYear: 1988, age: 38,
    group: 'zhihua', groupLabel: '哲华学校', title: '冯·诺伊曼班教授',
    bio: '仙女，《Nymphilia》童话书主角原型，掌管自然和梦境。拥有透明的翅膀和花冠，出生于森林深处的永恒花园。墨问的妻子。年薪 27 万元。',
    extra: ['教授：Nimfa（85 后，构造出复杂度 2^Θ(√n)）'],
    fsiii: 144, color: 'from-green-400 to-emerald-400',
  },
  {
    id: 'nihilib', name: 'Nihilib', alias: 'nihilib', birthYear: 1988, age: 38,
    group: 'zhihua', groupLabel: '哲华学校', title: '巴别塔班教授',
    bio: '黑暗灵，掌管静谧与遗忘。形象是银发紫裙、手持怀表的少女。Nimfa 的"反面姊妹"，维持平衡。年薪 23 万元。',
    fsiii: 144, color: 'from-indigo-400 to-slate-400',
  },
  {
    id: 'linshen', name: '林深', alias: 'lin shen', birthYear: 1985, age: 41,
    group: 'impact', groupLabel: '因派系', title: '因派创始人',
    bio: '大学时代是动漫字幕组骨干、游戏 MOD 制作者、论坛版主。从二次元同人游戏社区转型为手游发行商，最终在 VR 概念兴起时创立"因派"，All in 下一代沉浸式体验。',
    extra: ['设备对比：5000cm³→500cm³，5999元→138元'], fsiii: 120, color: 'from-cyan-400 to-teal-400',
  },
  {
    id: 'zhaozhao', name: '赵召', alias: 'zhaozhao', birthYear: 1981, age: 45,
    group: 'zhihua', groupLabel: '哲华学校', title: '科照真学院院长',
    bio: '哲华学校科照真学院院长，气质儒雅的学者与科学前沿探索者，年薪40万元。重视科研与实际社会责任的联系，与同行合作时强调共同原则及彼此支持。面对年轻研究者的压力，倾向提供具体协作与长期支持，不让他们独自承担所有难题。',
    extra: ['赵召院士证明了核心结论"任意复杂度 ω(n) 的 QuaAGI 训练算法均存在，即边际效益可下降得任意缓慢。"'],
    fsiii: 123, color: 'from-violet-400 to-purple-400',
  },
  {
    id: 'mowen', name: '墨问', alias: 'mo wen', birthYear: 1978, age: 48,
    group: 'zhihua', groupLabel: '哲华学校', title: '巴别塔班班主任',
    bio: '墨奥幂.fc 和墨璇玥.iv 的父亲，哲华学校科照真学院巴别塔班班主任兼教授。研究方向是"生物意识"。话极少，常年待在实验室。和德澜思拓公司合作。年薪 27 万元。',
    extra: ['1978/1983（取决于参考系）', '桌上总有一杯冷掉的茶，杯子上画着一匹骏马'], fsiii: 177, color: 'from-blue-400 to-indigo-400',
  },
  {
    id: 'retina', name: 'Retina', alias: 'retina', birthYear: 2019, age: 7,
    group: 'other', groupLabel: '其他', title: 'Pupil · 小学生',
    bio: '字面意义上的"pupil"——一名小学生。背书包、写作业、上课举手发言，是人群里最常见的那种小学生。',
    profile: [
      { label: '身份', value: '小学生（Pupil）' },
      { label: '阵营', value: '其他' },
    ],
    color: 'from-sky-400 to-indigo-500',
  },
  {
    id: 'xishizhi', name: '习时之', alias: 'xishizhi', birthYear: 2012, birthday: '12.19', age: 14,
    group: 'other', groupLabel: '其他',
    bio: '2012 年 12 月 19 日生，属龙，射手座。',
    color: 'from-amber-400 to-orange-500',
  },
];

const sourceOrder = new Map(charactersInSourceOrder.map((character, index) => [character.id, index]));

/** 角色总览按现实年龄递增；同龄角色保持原有顺序，小满在 9 岁组最后。 */
export const characters: Character[] = [...charactersInSourceOrder].sort((a, b) => {
  const ageOrder = a.age - b.age;
  if (ageOrder !== 0) return ageOrder;

  if (a.age === 9 && b.age === 9) {
    if (a.id === 'xiaoman') return 1;
    if (b.id === 'xiaoman') return -1;
  }

  return (sourceOrder.get(a.id) ?? 0) - (sourceOrder.get(b.id) ?? 0);
});

export const zeroChar = {
  id: 'zero', name: '零', alias: 'zero', birthYear: 2026, birthday: '1.11', age: 0,
  group: 'impact' as const, groupLabel: '因派系', title: '《心界》中的 AI',
  bio: '2026 年 2 月 20 日，《心界》迎来第一个活动"沐诚艺柏"，"零"作为任务 NPC 出现。',
  color: 'from-white to-gray-300',
};
