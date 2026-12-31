import bank from './papers.json' with { type: 'json' };

export type Question = {
  id: number;
  floor: number;
  tier: number;
  title: string;
  body: string;
  type: string;
  key: string;
  why: string;
  format: string;
  reserve: boolean;
};

export const floors = [
  '小学一年级',
  '小学二年级',
  '小学三年级',
  '小学四年级',
  '小学五年级',
  '小学六年级',
  '初一',
  '初二',
  '初三',
  '高一',
  '高二',
  '高三',
  '大学数学入门',
  '考研数学一',
  '数学专业本科',
  '数学研究生',
  '数学家挑战',
  '终馆 · 二十四维',
];
// This dictionary describes input conventions only, never solution methods.
export const syntax: Record<string, string> = {
  sq2: '每行写「平方 w a b」，表示 w(ax + by)²。可写多行，w 为正数。',
  sq3: '「下界 q」申报数值。「平方 w a b c」表示 w(ax + by + cz)²，可重复，w 为正数。「取等 x y z」申报向量。按此顺序分行写。',
  sphere: '第一行「根 r₁ … rₙ」表示首一多项式的有理根，重根重复写，最多 12 项。第二行写「界 N」。',
  dual: '第一行「极值 q」。第二行「多项式 c₀ c₁ … cₘ」，按 t 的升幂输入各项系数，包含中间的零项。第三行「合并 阶号=权重 …」。各阶权重须非负，未写的按零处理。系统核验提交的上界证书。',
};
export const book: Question[] = bank.map((item, id) => ({
  ...item,
  id,
  type: item.type ?? 'rat',
  reserve: item.reserve ?? false,
  format: syntax[item.type ?? 'rat'] ?? item.format ?? '',
}));

export const catalog = book.filter((item) => !item.reserve);

function alt(floor: number, tier: number, title: string, body: string, key: string, why: string) {
  book.push({ id: book.length, floor, tier, title, body, key, why, type: 'rat', format: '', reserve: true });
}
for (let k = 0; k < 7; k++) {
  alt(
    1,
    0,
    '书架一角',
    '架上有 ' + (7 + k) + ' 本书，你放回 5 本，又借出 3 本。现在有几本？',
    String(9 + k),
    '先加 5，再减 3。',
  );
  alt(
    2,
    1,
    '借阅袋',
    '有 ' + (32 + 5 * k) + ' 张书签。每袋装 5 张，最多能装满几袋？',
    String(6 + k),
    '先留下 2 张，其余每 5 张装成一袋。',
  );
  alt(
    3,
    0,
    '书签的四边',
    '长方形书签长 ' + (9 + k) + ' 厘米，宽 4 厘米。周长是多少厘米？',
    String(26 + 2 * k),
    '两条长边加两条短边，周长为 ' + (26 + 2 * k) + ' 厘米。',
  );
  alt(
    4,
    1,
    '装运',
    '书库共有 ' + (135 + 18 * k) + ' 本书，每箱至多放 18 本，全装下至少要几个箱子？',
    String(8 + k),
    '装满 ' + (7 + k) + ' 箱，还剩 9 本，再添一箱。',
  );
  alt(
    5,
    0,
    '文具店',
    '墨水每瓶 3.5 元，买 ' + (4 + k) + ' 瓶，用 50 元付款，找回多少元？',
    String(50 - 3.5 * (4 + k)),
    '从 50 元中减去单价与瓶数的乘积。',
  );
  alt(
    6,
    1,
    '修补旧书',
    '你修完一批书的 3/8 后还剩 ' + (25 + k * 5) + ' 本，这批书共有几本？',
    String(40 + 8 * k),
    '余下的书占总数的 5/8，余数乘 8 再除以 5。',
  );
  alt(
    7,
    0,
    '另一张借书卡',
    '解方程 4(x − 2) = 3x + ' + (k + 1) + '。',
    String(9 + k),
    '展开后移项即得 x = 8 + ' + (k + 1) + '。',
  );
  alt(
    8,
    1,
    '书架上的梯子',
    '一把长 ' + (5 * k + 10) + ' 米的梯子斜靠竖直墙壁，梯脚离墙 ' + (3 * k + 6) + ' 米。梯顶离地多少米？',
    String(4 * k + 8),
    '梯长的平方减去水平距离的平方，开正平方根。',
  );
  alt(
    9,
    0,
    '另一扇窗',
    '半径为 ' + (5 * k + 10) + ' 的圆中，一条弦到圆心的距离为 ' + (3 * k + 6) + '，求弦长。',
    String(8 * k + 16),
    '圆心到弦的垂线平分弦。由勾股定理求半弦长，再乘 2。',
  );
  alt(
    10,
    1,
    '门锁的第二行',
    '若 log₂(x + 1) − log₂(x − 1) = ' + (k + 1) + '，求 x。',
    String(2 ** (k + 1) + 1) + '/' + String(2 ** (k + 1) - 1),
    '令 a = 2 的 ' + (k + 1) + ' 次方。由 (x + 1)/(x − 1) = a 得 x = (a + 1)/(a − 1)。',
  );
  alt(
    11,
    0,
    '一排空座',
    '一排 ' + (k + 7) + ' 个座位中选两个不相邻的位置，不计顺序，有多少种选法？',
    String(((k + 6) * (k + 5)) / 2),
    '从所有二元组合中减去相邻的座位对。',
  );
  alt(
    12,
    1,
    '阅览证的编号',
    '从 1 至 ' + (2 * k + 8) + ' 这 ' + (2 * k + 8) + ' 个整数里均匀抽两个不同的数，和为奇数的概率为多少？',
    k + 4 + '/' + (2 * k + 7),
    '取出第一个数后，剩余 ' + (2 * k + 7) + ' 个数里有 ' + (k + 4) + ' 个奇偶性相反。',
  );
  alt(
    13,
    0,
    '封底积分',
    '求 ∫₀¹ x<sup>' + (k + 2) + '</sup> (1 − x) dx。',
    '1/' + (k + 3) * (k + 4),
    '逐项积分得到 1/' + (k + 3) + ' − 1/' + (k + 4) + '。',
  );
}
