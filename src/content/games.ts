/**
 * 游戏目录的唯一数据源。
 *
 * 以前这份目录在三个地方各存了一份：`src/pages/Playground.tsx` 的中文 `games`、
 * 同文件的英文 `EN_GAMES`，以及开放世界 `src/game/openWorld/atlas.ts` 的
 * `GAMES` / `SCRATCH_GAMES`。现在统一在这里维护：
 *   - 普通网站「游戏实验场」从 GAME_CATALOG 派生（组件仍在 Playground 内按 id 绑定）
 *   - 开放世界的街机实体由 `npm run content:build` 生成的实体表提供
 *   - 统一内容数据源 registry 也从这里读取游戏记录
 *
 * 改这里之后运行 `npm run content:build`，开放世界与目录会自动同步。
 */

export type GameCategory = 'games' | 'scratch';

export interface LocalizedText {
  zh: string;
  en: string;
}

export interface GameCatalogEntry {
  id: string;
  category: GameCategory;
  name: LocalizedText;
  desc: LocalizedText;
  icon: string;
  color: string;
  /** Scratch 作品在第三方平台的 id。 */
  scratchId?: number;
  sessionNote?: LocalizedText;
  /** 外部作品入口：存在时详情页展示跳转卡片，并在开放世界之外单独列出。 */
  externalUrl?: string;
  externalNote?: LocalizedText;
  cover?: string;
  coverAlt?: LocalizedText;
}

export const GAME_CATALOG: GameCatalogEntry[] = [
  {
    id: 'cat-machine', category: 'games', icon: '🐾', color: '#f8796f',
    name: { zh: '猫咪机', en: 'Cat Machine' },
    desc: {
      zh: '九只猫、三层工位与两步决策。换位、连锁、天赋、突发事件和模块升级，一晚八班刚刚好。',
      en: 'Nine cats, three stations, two moves per shift. Swap, chain, traits, surprise events and module upgrades — eight shifts a night.',
    },
    sessionNote: { zh: '自动保存到本机', en: 'Auto-saved on this device' },
  },
  {
    id: 'city-builder', category: 'games', icon: '🏙️', color: '#4ea8de',
    name: { zh: '建设城市', en: 'City Builder' },
    desc: {
      zh: '十二种属性就是十二种资源。与默认3个AI实时建设、交换、应对事件，在竞争中完成跨城项目。',
      en: 'Twelve attributes are twelve resources. Build, trade and respond to events in real time with 3 AI cities and finish cross-city projects.',
    },
    sessionNote: { zh: '当前局仅在本页保留', en: 'This session stays on this page' },
  },
  {
    id: 'stellar', category: 'games', icon: '✦', color: '#00e5cc',
    name: { zh: '星际战线 Stellar', en: 'Stellar Frontline' },
    desc: {
      zh: '俯视角实时射击与十武器即时切换。识别弱点，连续正确切枪，点燃 Stellar Flow。',
      en: 'Top-down real-time shooter with instant 10-weapon switching. Spot weak points, keep switching correctly and ignite Stellar Flow.',
    },
    sessionNote: { zh: '支持本机存档', en: 'Local save supported' },
  },
  {
    id: 'compound-chess', category: 'games', icon: '♝', color: '#7c3aed',
    name: { zh: '复合象棋', en: 'Compound Chess' },
    desc: {
      zh: '传统象棋与多种机制的融合变体，包含召唤单位、升变、中毒与奶酪等原创玩法。',
      en: 'A fusion variant of traditional chess with summoned units, promotions, poison and cheese.',
    },
  },
  {
    id: 'doomsday-chess', category: 'games', icon: '♚', color: '#f97316',
    name: { zh: '末日象棋：国王进化！', en: 'Doomsday Chess: King Evolution!' },
    desc: {
      zh: '《末日象棋》系列新作，国王迎来进化。外部作品，点击前往小红书原帖查看。',
      en: 'A new entry in the Doomsday Chess series — the king evolves. An external work; open the original Xiaohongshu post to take a look.',
    },
    externalUrl: 'https://xhslink.com/o/1MCIf31flSI',
    externalNote: { zh: '外部作品 · 小红书', en: 'External work · Xiaohongshu' },
  },
  {
    id: 'box-battle', category: 'games', icon: '💼', color: '#e9c46a',
    name: { zh: '箱子对决', en: 'Briefcase Showdown' },
    desc: {
      zh: '26个箱子、两种角色——参赛者与资本家的资本博弈。Deal or No Deal 式心理战。',
      en: '26 briefcases, two roles — contestant vs. banker. Deal or No Deal style mind game.',
    },
  },
  {
    id: 'super-24', category: 'games', icon: '🔢', color: '#00d4ff',
    name: { zh: '超级24点', en: 'Super 24' },
    desc: {
      zh: '用给定的数字构造表达式，使结果逼近目标值。支持 √ ! ^ 等高级运算。',
      en: 'Build expressions from given numbers to hit a target. Supports advanced ops like √ ! ^.',
    },
  },
  {
    id: 'skill-tic-tac-toe', category: 'games', icon: '✦', color: '#06b6d4',
    name: { zh: '技能井字棋', en: 'Skill Tic-Tac-Toe' },
    desc: {
      zh: '"每个棋子都有独特技能"的井字棋变体。包含突进、击退、封印、替身等多种技能。',
      en: 'A tic-tac-toe variant where every piece has its own skill: dash, knockback, seal, decoy and more.',
    },
  },
  {
    id: 'hell-maze-vi', category: 'games', icon: '🔥', color: '#dc2626',
    name: { zh: '地狱迷宫·VI', en: 'Hell Maze VI' },
    desc: {
      zh: '六边形蜂窝迷宫，全盲。只有左/前/右三键、三条布尔反馈。玩家什么也看不见。',
      en: 'A fully blind hexagonal honeycomb maze. Only left/forward/right keys and three boolean feedbacks. You see nothing.',
    },
  },
  {
    id: 'cunning-rabbit', category: 'games', icon: '🐰', color: '#ec4899',
    name: { zh: '狡兔三窟', en: 'Sly Rabbit' },
    desc: {
      zh: 'n×n 草原，n 个猞猁活动区。每行每列每区恰好 k 个兔子洞。逻辑推理找出全部。',
      en: 'An n×n meadow with n lynx patrol zones. Exactly k burrows per row, column and zone. Deduce them all.',
    },
  },
  {
    id: 'fractal-echo', category: 'games', icon: '❋', color: '#10b981',
    name: { zh: '递归回响', en: 'Fractal Echo' },
    desc: {
      zh: '3×3 同坐标广播的递归棋盘：每一步在所有已存在的子盘同一坐标落子，8/16/32/64 步可选。行动方按 Thue–Morse 序列分配，蓝橙严格对半，单人同时执两方；开局可撒入敌对双方的地形子。占住根盘 5 票即胜。',
      en: 'A recursive 3×3 board tree: every action broadcasts to the same coordinate in all existing sub-boards, over 8/16/32/64 actions. Sides are assigned by the Thue–Morse schedule so blue and orange stay exactly even — one player drives both. Seed hostile opening terrain. Holding 5 of the 9 root votes wins.',
    },
  },
  {
    id: 'neural-echo', category: 'games', icon: '✦', color: '#2dd4bf',
    name: { zh: '神经回响', en: 'Neural Echo' },
    desc: {
      zh: '分支生长与剪枝的双人策略对战。安排三叉生长、克隆对手节奏，在连续平面上争夺神经网络。',
      en: 'Two-player branching growth and pruning. Schedule three-way growth, clone the opponent\'s rhythm and fight over a neural network.',
    },
  },
  {
    id: 'neural-clash', category: 'games', icon: '🧠', color: '#06b6d4',
    name: { zh: '神经交锋', en: 'Neural Clash' },
    desc: {
      zh: '100节点·666突触的大图博弈。神经核控场、强化突触主攻，脉冲自动结算。',
      en: 'A big-graph game of 100 nodes and 666 synapses. Nuclear core for control, reinforced synapses to attack, pulses auto-resolve.',
    },
  },
  {
    id: 'cat-mouse', category: 'games', icon: '🐱', color: '#9d7df6',
    name: { zh: '猫鼠迷踪', en: 'Cat & Mouse Chase' },
    desc: {
      zh: '回合制的信息推理对决，猫与老鼠在连续平面上同速。猫看不见老鼠、只看得见诱饵，用有限次真实气味强行揭穿；老鼠靠偏置诱饵把猫的推断点带偏，用疾跑把距离撑开。终局按最后距离判定，复盘可回看每一回合猫的推断。',
      en: 'Turn-based deduction on a continuous plane where cat and mouse move at the same speed. The cat never sees the mouse, only the bait, and can spend limited real scents to unmask it; the mouse offsets the bait to drag the cat\'s inference away and sprints to hold the distance open. The last turn is decided by distance, and the replay shows where the cat aimed every round.',
    },
  },
  {
    id: 'giant-catch', category: 'games', icon: '👆', color: '#f0a4c0',
    name: { zh: '大人国抓小人', en: 'Giant Catch' },
    desc: {
      zh: '停车场石灰格子上的非对称追逐。喵呜用冲刺甩开小满的指尖，小满每两回合郑重地伸一次手指。双阵营可玩。',
      en: 'Asymmetric chase on a parking-lot grid. Meowmeow dashes away from Xiao Man\'s fingertip; she solemnly reaches once every two turns. Both sides playable.',
    },
    sessionNote: { zh: '当前局仅在本页保留', en: 'This session stays on this page' },
  },
  {
    id: 'reach-finish', category: 'games', icon: '🏁', color: '#73e2b2',
    name: { zh: '到达终点', en: 'Reach the Finish' },
    desc: {
      zh: '赚钱升级、拉人同行，在九个区域中行动并设法到达终点。守门者非常难打。',
      en: 'Earn, upgrade and recruit companions across nine areas. The gatekeeper is extremely difficult to defeat.',
    },
    sessionNote: { zh: '自动保存到本机', en: 'Auto-saved on this device' },
    cover: '/media/games/reach-finish-cover.webp',
    coverAlt: {
      zh: '一名很小的旅人站在关闭的巨大关隘前，远处是终点旗帜的微光',
      en: 'A tiny traveler before a closed gate, with the faint light of the finish flag far away',
    },
  },

  {
    id: 'femme-library', category: 'games', icon: '📚', color: '#58cbb2',
    name: { zh: '卷王女神的图书馆', en: 'The Library of the Study Goddess' },
    desc: {
      zh: '坐到卷王对面，挑战十八层数学题。先看扣分，再盲选试卷。答对不扣分，答错重扣。卷王点亮三盏灯后，下轮加试。',
      en: 'Face a study goddess across 18 floors of math. Check the stakes, pick a sealed paper and play your cards. Correct answers cost nothing. Questions are in Chinese.',
    },
    sessionNote: { zh: '当前局仅在本页保留', en: 'This session stays on this page' },
  },

  /* ─── Scratch 作品 ─── */

  {
    id: 'dont-touch-cat-2', category: 'scratch', icon: '🐈', color: '#f59e0b', scratchId: 301511,
    name: { zh: '别碰另一只猫和边缘2', en: 'Don\'t Touch the Other Cat & Edge 2' },
    desc: { zh: '案达成苹果创作的 Scratch 小游戏', en: 'A Scratch mini-game by Case Accomplishment Apple' },
  },
  {
    id: 'knife-vs-archer', category: 'scratch', icon: '🗡️', color: '#dc2626', scratchId: 563324,
    name: { zh: 'Knife V.S Archer', en: 'Knife V.S Archer' },
    desc: { zh: '案达成苹果创作的 Scratch 小游戏', en: 'A Scratch mini-game by Case Accomplishment Apple' },
  },
  {
    id: 'royal-chess', category: 'scratch', icon: '👑', color: '#7c3aed', scratchId: 626638,
    name: { zh: '皇家战棋', en: 'Royal Chess' },
    desc: { zh: '案达成苹果创作的 Scratch 小游戏', en: 'A Scratch mini-game by Case Accomplishment Apple' },
  },
  {
    id: 'number-klotski', category: 'scratch', icon: '#️⃣', color: '#06b6d4', scratchId: 660671,
    name: { zh: '数字华容道', en: 'Number Klotski' },
    desc: { zh: '案达成苹果创作的 Scratch 小游戏', en: 'A Scratch mini-game by Case Accomplishment Apple' },
  },
  {
    id: 'super-brain', category: 'scratch', icon: '🧠', color: '#8b5cf6', scratchId: 678882,
    name: { zh: '最强大脑', en: 'Super Brain' },
    desc: { zh: '案达成苹果创作的 Scratch 小游戏', en: 'A Scratch mini-game by Case Accomplishment Apple' },
  },
  {
    id: 'red-vs-blue', category: 'scratch', icon: '🔴', color: '#ef4444', scratchId: 743213,
    name: { zh: '红蓝之战(毒圈模式)', en: 'Red vs Blue (Toxic Zone)' },
    desc: { zh: '案达成苹果创作的 Scratch 小游戏', en: 'A Scratch mini-game by Case Accomplishment Apple' },
  },
  {
    id: 'kitten-world-1', category: 'scratch', icon: '🐱', color: '#f97316', scratchId: 1430192,
    name: { zh: '小猫闯天下1', en: 'Kitten\'s Big World 1' },
    desc: { zh: '案达成苹果创作的 Scratch 小游戏', en: 'A Scratch mini-game by Case Accomplishment Apple' },
  },
  {
    id: 'welcome-to-1v1', category: 'scratch', icon: '⚔️', color: '#10b981', scratchId: 1551975,
    name: { zh: 'welcome to 1v1', en: 'welcome to 1v1' },
    desc: { zh: '案达成苹果创作的 Scratch 小游戏', en: 'A Scratch mini-game by Case Accomplishment Apple' },
  },
  {
    id: 'cat-mouse-38', category: 'scratch', icon: '🐭', color: '#ec4899', scratchId: 1696466,
    name: { zh: '猫捉老鼠38', en: 'Cat & Mouse 38' },
    desc: { zh: '案达成苹果创作的 Scratch 小游戏', en: 'A Scratch mini-game by Case Accomplishment Apple' },
  },
  {
    id: 'honeycomb-maze', category: 'scratch', icon: '🐝', color: '#f59e0b', scratchId: 1783262,
    name: { zh: '蜂巢迷宫', en: 'Honeycomb Maze' },
    desc: { zh: '案达成苹果创作的 Scratch 小游戏', en: 'A Scratch mini-game by Case Accomplishment Apple' },
  },
  {
    id: 'reinforcement-simulator', category: 'scratch', icon: '⚡', color: '#f59e0b', scratchId: 1896461,
    name: { zh: '强化模拟器', en: 'Reinforcement Simulator' },
    desc: { zh: '案达成苹果创作的 Scratch 小游戏', en: 'A Scratch mini-game by Case Accomplishment Apple' },
  },
];

export const PLAYABLE_GAMES = GAME_CATALOG.filter((entry) => entry.category === 'games');
export const SCRATCH_GAMES = GAME_CATALOG.filter((entry) => entry.category === 'scratch');
