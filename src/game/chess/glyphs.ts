import type { PieceType } from './types';

// 棋子上的单字简称。完整名称、规则与棋谱代号沿用原始棋子表。
export const shortNames: Record<PieceType, string> = {
  Q: '后', B: '教', E: '象', L: '英', A: '线', W: '巫', IW: '反', Y: '缅', J: '骑',
  Z: '骷', IZ: '骨', S: '舰', O: '鸵', G: '娘',
  K: '王', R: '车', P: '兵', C: '炮', M: '鼠', T: '猫', RB: '兔', H: '鲸', N: '马', U: '宇', X: '箭',
};
