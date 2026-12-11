// 棋谱 / 编辑错误码 → 可读文案（经 L() 翻译）。与组件分文件，保持面板文件的 Fast Refresh 纯净。
import { L } from '@/lib/translations/manual';
import type { RecordError, RecordErrorCode } from '@/game/chess/record';

const ERROR_TEXT: Record<RecordErrorCode, string> = {
  BAD_COORD: '坐标格式错误（应为 A1–L12）',
  BAD_CELL: '无法识别的棋子代码',
  BAD_OPCODE: '无法识别的操作码',
  BAD_ARGS: '参数数量不对',
  BAD_NUMBER: '中毒层数应为 0–8 的整数',
  BAD_PLAYER: '阵营应为 W 或 B',
  NOT_EMPTY: '该格已有内容，请先 DEC',
  EMPTY_CELL: '该格为空，无法移除',
  MISMATCH: '该格上的棋子与指令不符',
  NO_PIECE: '该格没有棋子，无法设置中毒',
  SAME_CELL: '交换的两格不能相同',
  NO_PIECE_AT: '该格没有棋子',
  NOT_YOUR_PIECE: '该棋子不属于当前走子方',
  ILLEGAL_MOVE: '该走法不合法',
  NEED_PROMO: '到底线必须升变，请追加升变棋子',
  NOT_WITCH: '该格不是女巫/反女巫',
  SKILL_FAILED: '该技能当前无法执行',
  CANNOT_DECRYPT: '当前不满足破译条件',
  NO_ANTENNA: '天线推子不合法',
  WRONG_PIECE: '该格棋子类型不符',
  NOT_PLAYING: '对局已结束，只能使用编辑指令',
};

/** 错误码 → 可读文案，附带出错的参数 */
export function recordErrorText(error: RecordError): string {
  const base = L(ERROR_TEXT[error.code] ?? error.code);
  return error.param ? `${base}：${error.param}` : base;
}
