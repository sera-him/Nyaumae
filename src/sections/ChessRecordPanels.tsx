// ============================================================
// 复合象棋 — 棋盘编辑面板 + 棋谱面板
// ============================================================
import { ChessPieceIcon } from './ChessPieceIcon';
import { ChessDisplay } from './chessDisplay';
import { useContext, useState } from 'react';
import { L } from '@/lib/translations/manual';
import { pieceTierColorMap } from '@/lib/highlightUtils';
import { confirmAction } from '@/lib/confirmAction';
import { useChessStore } from '@/stores/chessStore';
import type { PieceType, Player } from '@/game/chess/types';
import { ALL_PIECE_TYPES, CHEESE_TYPES } from '@/game/chess/types';
import { NOTATION_HELP, recordLines } from '@/game/chess/record';
import { recordErrorText } from './chessRecordText';

const btnBase = 'px-2 py-1 rounded-lg text-[11px] font-mono font-bold transition-all border';
const btnIdle = 'bg-nc-bg-tertiary text-nc-text-secondary border-nc-violet/10 hover:border-nc-violet/30';
const btnOn = 'bg-nc-violet/25 text-nc-violet border-nc-violet/50';

// ============================================================
// 编辑面板
// ============================================================

export function ChessEditPanel() {
  const {
    editCell, editError, setEditCell, clearBoardEdit, applyConsoleText, clearEditError, setEditMode,
  } = useChessStore();
  const [side, setSide] = useState<Player>('white');
  const [command, setCommand] = useState('');

  const icons = useContext(ChessDisplay) === 'icons';
  const sideLabel = (code: string) => (side === 'white' ? code : code.toLowerCase());
  const sideColor = (code: string) => pieceTierColorMap[sideLabel(code)] || 'text-nc-text';

  const submit = () => {
    const text = command.trim();
    if (!text) return;
    applyConsoleText(text);
    setCommand('');
  };

  return (
    <div className="rounded-xl border border-nc-gold/30 bg-nc-gold/5 p-3 sm:p-4 space-y-3">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="text-xs text-nc-text-secondary leading-relaxed">
          <span className="font-semibold text-nc-gold">{L('编辑模式')}</span>
          <span className="ml-2">{L('点击格子放置画笔内容；棋钟已暂停，编辑可撤销、不消耗回合')}</span>
        </div>
        <button
          onClick={() => setEditMode(false)}
          className="px-3 py-1 rounded-lg text-xs font-bold bg-nc-gold/20 text-nc-gold border border-nc-gold/40 hover:bg-nc-gold/30 transition-all"
        >
          {L('完成编辑')}
        </button>
      </div>

      {/* 阵营 */}
      <div className="flex items-center gap-2 flex-wrap text-xs">
        <span className="text-nc-text-muted">{L('画笔阵营')}</span>
        <button
          onClick={() => setSide('white')}
          className={`px-2 py-0.5 rounded ${side === 'white' ? 'bg-nc-cyan/20 text-nc-cyan border border-nc-cyan/40' : 'bg-nc-bg-tertiary text-nc-text-secondary border border-transparent'}`}
        >
          {L('白方（大写）')}
        </button>
        <button
          onClick={() => setSide('black')}
          className={`px-2 py-0.5 rounded ${side === 'black' ? 'bg-nc-rose/20 text-nc-rose border border-nc-rose/40' : 'bg-nc-bg-tertiary text-nc-text-secondary border border-transparent'}`}
        >
          {L('黑方（小写）')}
        </button>
        <span className="text-nc-text-muted">·</span>
        <span className="text-nc-text-muted">{L('当前画笔')}</span>
        <span className={`font-mono font-bold ${editCell && typeof editCell !== 'string' ? (pieceTierColorMap[sideLabel(editCell.type)] || 'text-nc-text') : editCell ? 'text-nc-gold' : 'text-nc-text-muted'}`}>
          {editCell === null ? L('擦除') : typeof editCell === 'string' ? (editCell === 'poison' ? 'D' : editCell) : sideLabel(editCell.type)}
        </span>
      </div>

      {/* 调色板 */}
      <div className="flex flex-wrap gap-1">
        <button
          onClick={() => setEditCell(null)}
          className={`${btnBase} ${editCell === null ? 'bg-red-500/20 text-red-400 border-red-500/40' : btnIdle}`}
          title={L('擦除该格')}
        >
          ✕ {L('擦除')}
        </button>
        {ALL_PIECE_TYPES.map(code => (
          <button
            key={code}
            onClick={() => setEditCell({ type: code as PieceType, owner: side })}
            className={`${btnBase} ${sideColor(code)} ${editCell && typeof editCell !== 'string' && editCell.type === code && editCell.owner === side ? btnOn : btnIdle}`}
          >
            {icons && <ChessPieceIcon type={code} side={side} size={23} />}
            {sideLabel(code)}
          </button>
        ))}
        <button
          onClick={() => setEditCell('poison')}
          className={`${btnBase} text-red-400 ${editCell === 'poison' ? btnOn : btnIdle}`}
        >
          D
        </button>
        {CHEESE_TYPES.map(code => (
          <button
            key={code}
            onClick={() => setEditCell(code)}
            className={`${btnBase} ${pieceTierColorMap[code] || 'text-nc-text'} ${editCell === code ? btnOn : btnIdle}`}
          >
            {code}
          </button>
        ))}
      </div>

      {/* 指令台 */}
      <div className="space-y-1.5">
        <div className="text-[11px] text-nc-text-muted">
          {L('指令台：输入')} <code className="text-nc-text-secondary">【INC L11 R】【DEC C4 C】</code> {L('等指令，可一次输入多条；也接受走子 / 技能指令')}
        </div>
        <div className="flex gap-2">
          <input
            value={command}
            onChange={e => { setCommand(e.target.value); clearEditError(); }}
            onKeyDown={e => { if (e.key === 'Enter') submit(); }}
            placeholder="【INC L11 R】【DEC C4 C】"
            spellCheck={false}
            aria-label={L('棋谱指令输入')}
            className="flex-1 min-w-0 px-3 py-1.5 rounded-lg text-xs font-mono bg-nc-bg-tertiary text-nc-text border border-nc-violet/10 focus:border-nc-gold/50 outline-none"
          />
          <button
            onClick={submit}
            disabled={!command.trim()}
            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-nc-gold/20 text-nc-gold border border-nc-gold/40 hover:bg-nc-gold/30 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
          >
            {L('执行')}
          </button>
        </div>
        {editError && (
          <div className="text-[11px] text-red-400" role="alert">
            {recordErrorText(editError)}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <button
          onClick={() => {
            if (confirmAction({ title: L('清空整个棋盘？'), consequence: L('所有棋子、毒药与奶酪都会被移除，可撤销。') })) clearBoardEdit();
          }}
          className="px-3 py-1 rounded-lg text-xs font-medium bg-nc-bg-tertiary text-nc-text-secondary border border-nc-violet/10 hover:border-rose-400/40 hover:text-rose-400 transition-all"
        >
          {L('清空棋盘')}
        </button>
        <span className="text-[11px] text-nc-text-muted">
          {L('坐标：列 A–L 从左到右，行 1–12 从上到下（A1 为黑方左上角）')}
        </span>
      </div>
    </div>
  );
}

// ============================================================
// 棋谱面板
// ============================================================

export function ChessRecordPanel() {
  const {
    gameState, recordOpen, setRecordOpen, replayError, replayApplied,
    replayText, clearReplayError,
  } = useChessStore();
  const [replayTextValue, setReplayTextValue] = useState('');
  const [copied, setCopied] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  if (!recordOpen) return null;
  const lines = recordLines(gameState.history);

  const copy = async () => {
    const text = lines.map(l => `${l.index}. ${l.text}`).join('\n');
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // 剪贴板不可用时静默忽略，用户仍可手动选取文本
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="rounded-xl border border-nc-cyan/30 bg-nc-cyan/5 p-3 sm:p-4 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="text-xs text-nc-text-secondary">
          <span className="font-semibold text-nc-cyan">{L('棋谱')}</span>
          <span className="ml-2 text-nc-text-muted">{L('每一步与每一次编辑自动记入；撤销会同步移除末行')}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowHelp(v => !v)}
            className="px-2 py-0.5 rounded text-[11px] bg-nc-bg-tertiary text-nc-text-secondary border border-nc-violet/10 hover:border-nc-cyan/40 transition-all"
          >
            {showHelp ? L('收起说明') : L('记法说明')}
          </button>
          <button
            onClick={copy}
            disabled={lines.length === 0}
            className="px-2 py-0.5 rounded text-[11px] bg-nc-bg-tertiary text-nc-text-secondary border border-nc-violet/10 hover:border-nc-cyan/40 disabled:opacity-40 transition-all"
          >
            {copied ? L('已复制') : L('复制')}
          </button>
          <button
            onClick={() => setRecordOpen(false)}
            className="px-2 py-0.5 rounded text-[11px] bg-nc-bg-tertiary text-nc-text-muted hover:text-nc-text border border-nc-violet/10 transition-all"
          >
            {L('关闭')}
          </button>
        </div>
      </div>

      {showHelp && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-[11px]">
          <div className="text-nc-text-muted sm:col-span-2">
            {L('棋子码：大写白方、小写黑方；D 毒药；CY/CO/CB/CP/CK/CM 奶酪。坐标：列 A–L，行 1–12。')}
          </div>
          {NOTATION_HELP.map(item => (
            <div key={item.code} className="flex gap-2">
              <code className="font-mono text-nc-cyan whitespace-nowrap">【{item.code}】</code>
              <span className="text-nc-text-secondary">{L(item.zh)}</span>
            </div>
          ))}
        </div>
      )}

      <div className="rounded-lg bg-nc-bg-tertiary/60 border border-nc-violet/10 p-2 max-h-56 overflow-y-auto">
        {lines.length === 0 ? (
          <div className="text-xs text-nc-text-muted">{L('暂无记录，走子或编辑后自动记入棋谱')}</div>
        ) : (
          <ol className="space-y-0.5">
            {lines.map(line => (
              <li key={line.index} className="flex gap-2 text-xs leading-relaxed">
                <span className="font-mono text-nc-text-muted w-8 text-right shrink-0">{line.index}.</span>
                <span className={`font-mono ${line.isEdit ? 'text-nc-gold' : 'text-nc-text'}`}>{line.text}</span>
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className="space-y-1.5">
        <div className="text-[11px] text-nc-text-muted">{L('回放：粘贴一份棋谱，从初始局面按顺序重新执行')}</div>
        <textarea
          value={replayTextValue}
          onChange={e => { setReplayTextValue(e.target.value); clearReplayError(); }}
          rows={3}
          spellCheck={false}
          aria-label={L('粘贴棋谱回放')}
          placeholder="1. 【MOV E2 E4】"
          className="w-full px-3 py-2 rounded-lg text-xs font-mono bg-nc-bg-tertiary text-nc-text border border-nc-violet/10 focus:border-nc-cyan/50 outline-none resize-y"
        />
        <div className="flex items-center gap-3 flex-wrap">
          <button
            onClick={() => replayText(replayTextValue)}
            disabled={!replayTextValue.trim()}
            className="px-3 py-1 rounded-lg text-xs font-bold bg-nc-cyan/20 text-nc-cyan border border-nc-cyan/40 hover:bg-nc-cyan/30 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
          >
            {L('从初始局面回放')}
          </button>
          {replayError && (
            <span className="text-[11px] text-red-400" role="alert">
              {L('回放停在第')} {replayError.line} {L('条')}：{recordErrorText(replayError)}
            </span>
          )}
          {!replayError && replayApplied !== null && (
            <span className="text-[11px] text-nc-text-muted">{L('回放完成，共执行')} {replayApplied} {L('条')}</span>
          )}
        </div>
      </div>
    </div>
  );
}
