import { describeInitialBoard, measureInitialBoard } from './chessBoardText';

export interface ChessPiece {
  letter: string;
  name: string;
  move: string;
  eat: string;
  notes?: string;
}

export const chessPieces: ChessPiece[] = [
  { letter: 'K', name: '王', move: '8 方向各 1 格', eat: '8 方向各 1 格', notes: '关键棋子，被将死则负' },
  { letter: 'Q', name: '后', move: '直线/斜线任意格', eat: '直线/斜线任意格', notes: '可在移动前变为鸵鸟 O' },
  { letter: 'R', name: '车', move: '横竖任意格', eat: '横竖任意格' },
  { letter: 'B', name: '教', move: '斜线任意格', eat: '斜线任意格' },
  { letter: 'N', name: '马', move: '走"日"', eat: '走"日"', notes: '可跳子' },
  { letter: 'P', name: '兵', move: '仅前 1 格；初始可 2 格', eat: '斜前 1 格', notes: '到对方底线可升变' },
  { letter: 'T', name: '猫', move: '5×5 范围任意走', eat: '仅能吃老鼠，不能吃兔子', notes: '不可阻挡' },
  { letter: 'Y', name: '缅因猫', move: '5×5 范围任意走', eat: '仅能吃兔子', notes: '移动后向周围 8 方向发射射线，首敌老鼠恐惧 1 回合；兔子不会被定身' },
  { letter: 'M', name: '老鼠', move: '直线/斜线/马步任意格', eat: '可吃子', notes: '不可越子；踩变形奶酪变为兔子' },
  { letter: 'RB', name: '兔子', move: '与老鼠相同', eat: '与老鼠相同', notes: '踩变形奶酪变回老鼠；中毒层数和效果与老鼠完全一致；猫不能吃，缅因猫能吃但不会定身' },
  { letter: 'E', name: '象', move: '前/左/右各 1 格；初始可 2 格', eat: '斜前 1 格', notes: '到对方底线可升变' },
  { letter: 'L', name: '英语', move: '上下左右 1-2 格，走 2 格时中间需空', eat: '与移动一致', notes: '*棋子进入敌方英语十字1-2格禁区立即被移除（中毒≥4的英语失效）' },
  { letter: 'A', name: '天线', move: '(r±2,c∓1)、(r±2,c±1)、(r,c±2)；或 8 方向 1 格', eat: '跳跃 (r±2,c∓1)/(r±2,c±1)/(r,c±2) 可吃子；8 方向 1 格不可吃子', notes: '仅自身跳跃移动后可丢相邻 1 子到正对面；对面格不存在或被占用时不能丢，棋子不会消失' },
  { letter: 'C', name: '大炮', move: '同车，不可越子', eat: '需"炮架"在自身周围 4 格且在炮与目标之间，吃掉炮架后首子' },
  { letter: 'W', name: '女巫', move: '8 方向 1 格', eat: '不可吃子', notes: '可下毒（8 邻空格放毒药）、可自爆召唤 3 个骷髅兵、可制作奶酪' },
  { letter: 'Z', name: '骷髅兵', move: '前/左/右各 1 格', eat: '可吃子', notes: '到对方底线必须升变为反女巫；新生即到底线也立即升变' },
  { letter: 'IW', name: '反女巫', move: '8 方向 1 格', eat: '不可吃子', notes: '与女巫一样可下毒、献祭和制作奶酪；自爆召唤 3 个反骷髅兵' },
  { letter: 'IZ', name: '反骷髅兵', move: '前/左/右各 1 格', eat: '可吃子', notes: '到己方底线必须升变为女巫；新生即到底线也立即升变' },
  { letter: 'J', name: '圣骑士', move: '走"日"，可跳子', eat: '走"日"', notes: '移动后清除邻 8 格毒药与敌方骷髅/反骷髅和邻 4 格敌方女巫/反女巫' },
  { letter: 'H', name: '巨鲸', move: '上下左右 1 格', eat: '—', notes: '无法移动到棋盘边缘；其他棋子无法移动到巨鲸周围 8 格；自爆、部署、下毒和制酪等生成物也不能落在周围 8 格；移动后移除范围内全部敌方棋子' },
  { letter: 'X', name: '火箭', move: '不可主动移动', eat: '—', notes: '仅升变获得；王可移动到己方火箭上合成太空人 U；任意棋子吃火箭则吃子方一并被移除' },
  { letter: 'U', name: '太空人', move: '9×9 范围任意走', eat: '不可吃子', notes: '关键棋子；太空人+所有非关键棋子可合成星舰 S' },
  { letter: 'S', name: '星舰', move: '9×9 范围任意走', eat: '不可吃关键棋子', notes: '每回合可在范围内空格加 1 枚非关键棋子；关键棋子' },
  { letter: 'O', name: '鸵鸟', move: '直线/斜线任意格', eat: '直线/斜线任意格', notes: '由后 Q 变化而来；不可越子；不可进入敌方任何棋子攻击范围' },
  { letter: 'G', name: '猫娘', move: '5×5 范围内可跳到空格', eat: '可吃相邻敌子，也能在 5×5 范围内捕鼠', notes: '王 + 猫。1–3 层毒保留猫能力，4–6 层只按王走，达到 7 层己方判负。关键棋子，被将死则负。只在己方有鸵鸟 O 时存在：鸵鸟消失即变回王' },
];

export const chessBoardLayout = [
  ['x','x','x','r','c','t','q','k','t','m','c','r'],
  ['x','h','x','a','b','l','y','j','t','a','l','b'],
  ['x','x','x','w','e','n','p','e','p','n','e','w'],
  ['x','p','x','x','p','x','x','p','x','x','p','x'],
  ['x','x','x','x','x','x','x','x','x','x','x','x'],
  ['x','x','x','x','x','x','x','x','x','x','x','x'],
  ['x','x','x','x','x','x','x','x','x','x','x','x'],
  ['x','x','x','x','x','x','x','x','x','x','x','x'],
  ['x','P','x','x','P','x','x','P','x','x','P','x'],
  ['x','x','x','W','E','N','P','E','P','N','E','W'],
  ['x','H','x','A','B','L','Y','J','T','A','L','B'],
  ['x','x','x','R','C','T','Q','K','T','M','C','R'],
];

/**
 * 每方开局各类棋子的数量（按 chessBoardLayout 实际统计，黑白对称）。
 * 没出现在开局里的棋子不在表中（如鸵鸟 O、猫娘 G、反女巫 IW、反骷髅兵 IZ、火箭 X、太空人 U、星舰 S）。
 */
export const chessStartingCounts: Record<string, number> = (() => {
  const counts: Record<string, number> = {};
  for (const row of chessBoardLayout) {
    for (const cell of row) {
      if (cell === 'x') continue;
      const type = cell.toUpperCase();
      counts[type] = (counts[type] || 0) + (cell === type ? 1 : 0);
    }
  }
  return counts;
})();

/** 每方开局棋子总数 */
export const chessStartingTotal: number = Object.values(chessStartingCounts).reduce((a, b) => a + b, 0);

export const chessSpecialRules = [
  {
    title: '升变规则',
    content: '兵升变：到对方底线，可升变为车/马/后/象/教。\n象升变：到对方底线，可升变为车/马/炮/后/猫/缅因猫/英语/天线/教/老鼠/火箭/鸵鸟/象（不升变，保留为象且横移仍可再升变）/圣骑士。\n骷髅兵 Z 到对方底线立即升为反女巫 IW；反骷髅兵 IZ 到己方底线立即升为女巫 W。自爆或部署等新生 Z/IZ 若出生格已满足条件，也立即升变。',
  },
  {
    title: '猫娘规则',
    content: '后 Q 可在移动前变鸵鸟 O。\n鸵鸟 O：直线/斜线任意格，可吃子、不可越子；不可进入敌方任何棋子攻击范围（猫无攻击范围，不影响）。\n己方有鸵鸟时，王自动变为猫娘 G（王+猫）。猫娘依赖鸵鸟：鸵鸟一旦消失——被吃、中毒移除、进入英语禁区、被巨鲸清场——猫娘立即变回王；鸵鸟出现（后变身、象升变、星舰部署）则王立即变为猫娘。猫娘中毒 1–3 层不影响能力，4–6 层只能按王走，达到 7 层己方立即判负。',
  },
  {
    title: '中毒规则',
    content: '毒药 D：中立单位，任何棋子踏入时移除毒药并使棋子获得 1 次中毒。\n彩色角标中的数字是中毒层数。棋子底色区分阵营，等级色表示当前毒层下的中盘参考价值。\n老鼠 M 与兔子 RB 共用同一中毒阶梯，M↔RB 变形保留全部中毒层数；被吃时的中毒继承规则也相同。',
  },
  {
    title: '奶酪规则',
    content: '当老鼠踏入普通奶酪格时：\n黄奶酪 CY：老鼠减少 1 次中毒\n橙奶酪 CO：老鼠减少 4 次中毒\n蓝奶酪 CB：下回合对手可操纵这只老鼠\n紫奶酪 CP：老鼠增加 2 次中毒\n黑奶酪 CK：老鼠增加 8 次中毒\n变形奶酪 CM：老鼠变兔子 RB，兔子变回老鼠 M；中毒层数原样继承，后续中毒效果与老鼠完全一致。其他棋子（普通奶酪格上的兔子也算）只会踩坏奶酪，没有其他效果。\n女巫制作橙奶酪、黑奶酪或变形奶酪前需要献祭周围 8 格的一个己方 Z/IZ，制作时消耗 1 次献祭次数。',
  },
  {
    title: '破译规则',
    content: '在你的任意一个行动轮次，你场上至少两个天线的移动范围内都必须存在己方火箭，即可进行破译（占用一个行动）。\n流程：第一行动发动破译，对手正常进行第二行动，对手立即进行第四行动，破译者执行第三行动，后续恢复正常。\n逻辑判定：先第三行动，后第四行动。若无法满足则逼和。',
  },
  {
    title: '棋谱与编辑规则',
    content: '坐标：列 A–L 从左到右，行 1–12 从上到下（A1 为黑方左上角）。棋子码：白方大写、黑方小写；D 为毒药；CY/CO/CB/CP/CK/CM 为奶酪。\n编辑棋盘（对局任意时刻可用，不消耗回合，可撤销）：【INC L11 R】在空格放置白方车；【DEC C4 C】移除 C4 上的白方大炮；【CLR】清空棋盘；【STK L11 2】设置中毒层数；【SWP L11 C4】交换两格；【TURN W】设定走子方。\n对局行动自动记入棋谱：【MOV】【CAP】走子/吃子（升变追加目标码）；【TRF 坐标 O】后变鸵鸟、【TRF 坐标 Q】鸵鸟变回后、【TRF 坐标 S】太空人合成星舰；【PSN】下毒、【CHS】制酪、【SAC】献祭、【BOM】女巫自爆；【THR 天线 起点 终点】天线推子；【DEP 星舰 目标 棋子】星舰部署；【CRY W】发动破译。\n整份棋谱可粘贴回放：从初始局面按顺序执行，遇到非法指令停在该行。',
  },
];

// ---- 初始局面文本 ----
// 全文搜索与词频语料读不到字母矩阵，所以这里从 chessBoardLayout 渲染一份
// 逐行文本（见 data/chessBoardText.ts），登记进 fullSearchIndex。
// 不另抄摆法：布局一改，这段文本自动跟着变。
export const chessInitialPositionText: string = (() => {
  const rows = describeInitialBoard(chessBoardLayout, chessPieces, {
    emptyRow: '整行没有棋子',
    rowPrefix: (row) => `第 ${row} 行：`,
    squareSeparator: '、',
    square: ({ side, name, column, row }) => `${column}${row} ${side === 'white' ? '白' : '黑'}${name}`,
  });
  const occupancy = measureInitialBoard(chessBoardLayout);
  const counts = occupancy.perSideCounts;
  const material = counts
    ? chessPieces
        .map((piece) => ({ name: piece.name, count: counts.get(piece.letter.toUpperCase()) ?? 0 }))
        .filter((entry) => entry.count > 0)
        .map((entry) => `${entry.name} ${entry.count}`)
        .join('、')
    : '';
  const total = occupancy.whiteCount + occupancy.blackCount;
  const sideCounts = occupancy.whiteCount === occupancy.blackCount
    ? `双方各 ${occupancy.whiteCount} 枚（合计 ${total} 枚）`
    : `白方 ${occupancy.whiteCount} 枚、黑方 ${occupancy.blackCount} 枚（合计 ${total} 枚）`;
  const lines = [
    '初始局面 初始摆法 初始布局 初始棋盘 开局摆法 开局布局 开局阵容 标准开局 起始局面 摆子图',
    `复合象棋 12×12 棋盘初始局面：黑方占上方第 ${occupancy.blackRows[0]}–${occupancy.blackRows[1]} 行，白方占下方第 ${occupancy.whiteRows[0]}–${occupancy.whiteRows[1]} 行，其余为空行；${sideCounts}，白方先行。`,
    '坐标：列 A–L 从左到右，行 1–12 从上到下，A1 为黑方左上角、L12 为白方右下角；棋子码白方大写、黑方小写。',
    ...rows,
  ];
  if (material) lines.push(`每方开局棋子：${material}`);
  lines.push('开局不在棋盘上的棋子：鸵鸟 O、猫娘 G、火箭 X、太空人 U、星舰 S、反女巫 IW、反骷髅兵 IZ —— 只能通过变身、升变、部署或自爆获得。');
  return lines.join('\n');
})();
