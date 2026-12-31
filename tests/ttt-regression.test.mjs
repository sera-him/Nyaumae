import { test } from 'node:test';
import assert from 'node:assert/strict';

// 概率三子棋（skill-tic-tac-toe）回归测试。
// 覆盖：P0-1 透支满层死锁、P2-6 无合法行动兜底、TTT-03 文案、
// TTT-04 Buy Rod 费用门槛、TTT-11 Rolling Thunder 取整、TTT-12 概率同源。
import { Skill as SkillEnum } from '../src/game/ttt3/types.ts';
import {
  createInitialState,
  startOfTurn,
  placePiece,
  endTurn,
  applySkill,
  buyProfession,
  canUseSkill,
  getMaxOverdraft,
  getSkillCost,
  getRodCost,
  handleGridRewriteKey,
  computeFinalProb,
  computeDisplayProb,
  findStallReason,
} from '../src/game/ttt3/engine.ts';
import { aiDecideAction, getLegalMoves } from '../src/game/ttt3/ai.ts';

const TURN_ENDING_SKILLS = [
  SkillEnum.SP_SIPHON,
  SkillEnum.SKIP_PROTOCOL,
  SkillEnum.CAPACITOR,
];

function pieceCount(board) {
  return board.filter((c) => c !== 0).length;
}

/** 模拟双方 AI 对局，返回终局状态、动作数与是否软锁及原因 */
function simulate(levelO, levelX, maxActions = 400) {
  let state = createInitialState(levelO, levelX);
  state.phase = 'playing';
  state = startOfTurn(state, 0);

  let lastSignature = '';
  let sameCount = 0;

  for (let i = 0; i < maxActions; i++) {
    if (state.phase !== 'playing') {
      return { state, actions: i, stalled: null };
    }
    const cp = state.currentPlayer;
    const level = cp === 0 ? state.controllerO : state.controllerX;
    const action = aiDecideAction(state, cp, level);

    if (action.type === 'buy_prof' && action.prof !== undefined) {
      const r = buyProfession(state, cp, action.prof, action.snatch);
      state = r.state;
    } else if (action.type === 'skill' && action.skill !== undefined) {
      const r = applySkill(state, action.skill, cp, action.params);
      state = r.state;
      if (r.success && TURN_ENDING_SKILLS.includes(action.skill)) {
        state = endTurn(state);
      }
    } else if (action.type === 'key') {
      const key = handleGridRewriteKey(state, cp, action.key);
      state = key.state;
      if (key.canPlace) {
        const r = placePiece(state, cp, key.physicalPos);
        state = r.gamblerRetry ? r.state : endTurn(r.state);
      }
    } else if (action.type === 'pass') {
      state = endTurn(state);
    } else if (action.type === 'move' && action.move >= 0) {
      const r = placePiece(state, cp, action.move);
      state = r.state;
      if (r.gamblerRetry) {
        // 赌徒重试：回合不结束，重新选格
      } else {
        state = endTurn(state);
      }
    } else {
      // 无合法行动：必须能给出可见原因，而不是无限空转
      return { state, actions: i, stalled: findStallReason(state) ?? 'no-legal-action' };
    }

    const sig = JSON.stringify({
      b: state.board, sp: state.sp, od: state.overdraft,
      t: state.turnCount, p: state.currentPlayer,
    });
    if (sig === lastSignature) {
      sameCount += 1;
      if (sameCount >= 15) {
        return { state, actions: i, stalled: 'stuck-no-progress' };
      }
    } else {
      sameCount = 0;
      lastSignature = sig;
    }
  }
  return { state, actions: maxActions, stalled: null };
}

// ============================================================
// P0-1：透支达到上限后 canUseSkill 必须判不可用
// （旧代码 canUseSkill 不校验上限，本用例在旧代码上会失败）
// ============================================================
test('P0-1: 透支满层后 Overdraft 不可用，applySkill 也拒绝', () => {
  const state = createInitialState();
  const maxOd = getMaxOverdraft(state, 0);
  assert.equal(maxOd, Math.round(state.maxSp[0] / 6));

  state.overdraft[0] = maxOd;
  const check = canUseSkill(state, SkillEnum.OVERDRAFT, 0);
  assert.equal(check.ok, false);
  assert.match(check.reason ?? '', /最大透支/);

  const result = applySkill(state, SkillEnum.OVERDRAFT, 0);
  assert.equal(result.success, false);
  assert.match(result.log, /最大透支/);

  // 未满层时仍可用（费用为 -3，不校验 SP）
  const below = createInitialState();
  below.overdraft[0] = maxOd - 1;
  assert.equal(canUseSkill(below, SkillEnum.OVERDRAFT, 0).ok, true);
});

// ============================================================
// P0-1：AI Lv2 / Lv3 双方对局在有限步内推进，不再死锁
// ============================================================
for (const [o, x, label] of [[2, 2, 'Lv2 vs Lv2'], [3, 3, 'Lv3 vs Lv3']]) {
  test(`P0-1: AI ${label} 对局有限步推进、无空转死锁`, () => {
    const result = simulate(o, x);
    assert.notEqual(result.stalled, 'stuck-no-progress', '局面连续 15 次无变化（死锁）');
    // 真机死锁特征：回合停在 0、棋盘零棋子。这里要求至少有推进。
    const progressed =
      result.state.phase !== 'playing' ||
      result.state.turnCount > 0 ||
      pieceCount(result.state.board) > 0;
    assert.ok(progressed, '回合数与棋盘均无推进');
    if (result.stalled) {
      // 合法的无行动终局：必须有可见原因，不得是静默空转
      assert.ok(typeof result.stalled === 'string' && result.stalled.length > 0);
    }
  });
}

// ============================================================
// TTT-11：Rolling Thunder 费用在 r=1..12 与面板公式逐值相等
// 公式：max(1, 25 + n(n+1)/2 - r - ⌊r²/42⌋)，⌊r²/42⌋ 先单独取整
// ============================================================
test('TTT-11: Rolling Thunder 费用 r=1..12 与面板公式一致', () => {
  for (let r = 1; r <= 12; r++) {
    const state = createInitialState();
    state.turnCount = r;
    state.thunderLastTurn = [0, 0]; // r = turnCount - lastTurn = r
    const n = state.thunderUses[0];
    const expected = Math.max(
      1,
      Math.floor(25 + (n * (n + 1)) / 2 - r - Math.floor((r * r) / 42)),
    );
    const actual = getSkillCost(state, SkillEnum.ROLLING_THUNDER, 0);
    assert.equal(actual, expected, `r=${r} 费用不一致`);
  }
});

// ============================================================
// TTT-12：显示概率与最终判定概率同源（含透支 -3%/层扣减）
// ============================================================
test('TTT-12: 非诱饵格显示概率 == computeFinalProb（透支 0..6 层）', () => {
  for (let od = 0; od <= 6; od++) {
    const state = createInitialState();
    state.overdraft[0] = od;
    for (let pos = 0; pos < 9; pos++) {
      const expected = computeFinalProb(state, 0, pos);
      const display = computeDisplayProb(state, 0, pos);
      assert.equal(display, expected, `od=${od} pos=${pos} 显示概率与判定概率不一致`);
    }
  }
});

test('TTT-12: 显示概率确实包含透支扣减（随层数下降）', () => {
  const state = createInitialState();
  state.overdraft[0] = 0;
  const before = Array.from({ length: 9 }, (_, pos) => computeDisplayProb(state, 0, pos));
  state.overdraft[0] = 3;
  for (let pos = 0; pos < 9; pos++) {
    assert.ok(
      computeDisplayProb(state, 0, pos) <= before[pos] + 1e-9,
      `pos=${pos} 透支 3 层后概率未下降`,
    );
  }
});

// ============================================================
// TTT-04：SP 不足时 Buy Lightning Rod 不可用（canUseSkill 口径）
// ============================================================
test('TTT-04: SP 不足时 Buy Rod 判不可用，费用按 qty=1 基线', () => {
  const state = createInitialState();
  state.sp[0] = 0;
  assert.equal(canUseSkill(state, SkillEnum.BUY_ROD, 0).ok, false);

  const baseline = getSkillCost(state, SkillEnum.BUY_ROD, 0);
  assert.equal(baseline, getRodCost(1));
  assert.ok(baseline > 0);

  const rich = createInitialState();
  rich.sp[0] = rich.maxSp[0];
  assert.equal(canUseSkill(rich, SkillEnum.BUY_ROD, 0).ok, true);
});

// ============================================================
// P2-6：满盘且双方 SP 不足以清盘 → findStallReason 给出可见原因；
// SP 充足可施放 Rolling Thunder 时不报软锁。不自创平局规则。
// ============================================================
test('P2-6: 满盘且双方无力清盘时返回无合法行动原因', () => {
  const stalled = createInitialState();
  stalled.phase = 'playing';
  stalled.board = [1, 2, 1, 2, 1, 2, 1, 2, 1];
  stalled.sp = [0, 0];
  stalled.turnCount = 1;
  stalled.thunderLastTurn = [0, 0];
  const reason = findStallReason(stalled);
  assert.ok(reason && reason.length > 0);
  assert.match(reason, /无合法行动|无空格/);

  // 满盘但 SP 充足，可放 Rolling Thunder 清盘 → 不算软锁
  const alive = createInitialState();
  alive.phase = 'playing';
  alive.board = [1, 2, 1, 2, 1, 2, 1, 2, 1];
  alive.sp = [alive.maxSp[0], alive.maxSp[1]];
  alive.turnCount = 1;
  alive.thunderLastTurn = [0, 0];
  assert.equal(findStallReason(alive), null);
});

// ============================================================
// TTT-03：Probability Surge 日志为“本回合”，不是“下回合”
// ============================================================
test('TTT-03: Surge 日志文案为本回合生效', () => {
  const state = createInitialState();
  state.sp[0] = 30;
  const result = applySkill(state, SkillEnum.PROB_SURGE, 0);
  assert.equal(result.success, true);
  assert.match(result.log, /本回合/);
  assert.doesNotMatch(result.log, /下回合/);
});

//  sanity：getLegalMoves 初始状态返回 9 个空格
test('sanity: 初始棋盘有 9 个合法落子格', () => {
  const state = createInitialState();
  assert.equal(getLegalMoves(state, 0).length, 9);
});
