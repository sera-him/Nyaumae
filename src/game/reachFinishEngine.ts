export type ReachFinishZone =
  | 'income'
  | 'market'
  | 'recruit'
  | 'guardian'
  | 'camp'
  | 'river'
  | 'south-path'
  | 'old-grove'
  | 'clearing';

export type ReachFinishDirection = 'up' | 'down' | 'left' | 'right';
export type ReachFinishWork = 'delivery' | 'mutual-aid' | 'hunt' | 'gather';
export type ReachFinishUpgrade = 'work' | 'combat' | 'potion';
export type ReachFinishCombatAction = 'attack' | 'guard' | 'skill' | 'potion' | 'retreat';
export type ReachFinishPhase = 'explore' | 'combat' | 'won';
export type ReachFinishEnding = 'guardian' | 'path' | null;
export type ReachFinishBossIntent = 'crush' | 'sweep' | 'execute';

export interface ReachFinishBoss {
  hp: number;
  turn: number;
}

export interface ReachFinishState {
  version: 1;
  zone: ReachFinishZone;
  phase: ReachFinishPhase;
  ending: ReachFinishEnding;
  turn: number;
  money: number;
  totalEarned: number;
  workLevel: number;
  combatLevel: number;
  companions: number;
  wood: number;
  potions: number;
  playerHp: number;
  focus: number;
  gatherRemaining: number;
  gatherCooldown: number;
  riverWoodCollected: boolean;
  groveWoodCollected: boolean;
  bridgeRepaired: boolean;
  bossDefeated: boolean;
  boss: ReachFinishBoss;
  stoneMarks: number[];
  log: string[];
  combatLog: string[];
}

export interface ReachFinishZoneInfo {
  id: ReachFinishZone;
  name: string;
  subtitle: string;
  description: string;
}

export const REACH_FINISH_BOSS_MAX_HP = 1600;
export const REACH_FINISH_MAX_WORK_LEVEL = 3;
export const REACH_FINISH_MAX_COMBAT_LEVEL = 8;
export const REACH_FINISH_MAX_COMPANIONS = 3;
export const REACH_FINISH_MAX_POTIONS = 5;
export const REACH_FINISH_STORAGE_KEY = 'nyaumae:reach-finish-save:v1';

// Only the spoiler-free public summary joins the site-wide search corpus. The
// engine's exploration logs and ending copy deliberately stay inside the game.
export const REACH_FINISH_PUBLIC_SEARCH_TEXT = '九个区域 策略探索 赚钱升级 荣誉等级 战斗训练 同行者 断桥 木材 回合制 守门者 自动存档';
export const REACH_FINISH_PUBLIC_SEARCH_TEXT_EN = 'Nine areas strategic exploration earnings upgrades honor combat training companions bridge wood turn-based gatekeeper auto-save';

export const REACH_FINISH_ZONES: Record<ReachFinishZone, ReachFinishZoneInfo> = {
  income: {
    id: 'income', name: '劳作区', subtitle: 'WORK / 收入与采集',
    description: '四种工作分布在广场四角。狩猎会消耗生命，采集之间需要留出间隔。',
  },
  market: {
    id: 'market', name: '集市', subtitle: 'MARKET / 装备与训练',
    description: '把工作收入换成效率、战斗训练与补给。高阶训练还要求相应的荣誉等级。',
  },
  recruit: {
    id: 'recruit', name: '渡口驿站', subtitle: 'COMPANIONS / 拉人同行',
    description: '可以邀请最多三位同行者。他们会增加生命上限，并在战斗中一同进攻。',
  },
  guardian: {
    id: 'guardian', name: '终点关隘', subtitle: 'GATEKEEPER / 极度危险',
    description: '守门者守在这里。它的攻击有明显前兆，但即使充分准备，正面战斗仍然十分艰难。',
  },
  camp: {
    id: 'camp', name: '营地', subtitle: 'CAMP / 出发与休整',
    description: '一张行军床、一盏灯，以及通往不同方向的道路。休整会恢复全部生命。',
  },
  river: {
    id: 'river', name: '断桥河岸', subtitle: 'RIVER / 木材与断桥',
    description: '河岸附近能打捞一些木材。修复断桥需要四份木材，对岸还留有补给。',
  },
  'south-path': {
    id: 'south-path', name: '南侧小径', subtitle: 'SOUTH PATH / 树影深处',
    description: '路在这里变得狭窄，脚步声很快消失在树影里。小径似乎还没有完全走到尽头。',
  },
  'old-grove': {
    id: 'old-grove', name: '旧林道', subtitle: 'OLD GROVE / 散落木料',
    description: '杂草间散落着一份木料，数量不足以单独修好断桥。更远处偶尔传来水声。',
  },
  clearing: {
    id: 'clearing', name: '林间空地', subtitle: 'CLEARING / 无关胜负',
    description: '这里只有几块翻起的石头和一张摇晃的小桌。可以暂时忘掉终点，随便玩一会儿。',
  },
};

const EDGES: Record<ReachFinishZone, Partial<Record<ReachFinishDirection, ReachFinishZone>>> = {
  income: { right: 'market' },
  market: { left: 'income', down: 'camp' },
  recruit: { down: 'river' },
  guardian: { right: 'camp', down: 'south-path' },
  camp: { up: 'market', left: 'guardian', right: 'river', down: 'old-grove' },
  river: { up: 'recruit', left: 'camp', down: 'clearing' },
  'south-path': { up: 'guardian', right: 'old-grove' },
  'old-grove': { up: 'camp', left: 'south-path' },
  clearing: { up: 'river' },
};

const HONOR_THRESHOLDS = [0, 120, 300, 600, 1000, 1500, 2200, 3000];
const ZONE_IDS = Object.keys(REACH_FINISH_ZONES) as ReachFinishZone[];
const DIRECTION_LABELS: Record<ReachFinishDirection, string> = { up: '上', down: '下', left: '左', right: '右' };

function clampInteger(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, Math.round(Number.isFinite(value) ? value : minimum)));
}

function appendLog(log: string[], message: string): string[] {
  return [...log, message].slice(-40);
}

function advanceClock(state: ReachFinishState, amount = 1): Pick<ReachFinishState, 'turn' | 'gatherCooldown'> {
  return {
    turn: state.turn + amount,
    gatherCooldown: Math.max(0, state.gatherCooldown - amount),
  };
}

export function getHonorLevel(state: Pick<ReachFinishState, 'totalEarned'>): number {
  let level = 1;
  for (let index = 1; index < HONOR_THRESHOLDS.length; index += 1) {
    if (state.totalEarned >= HONOR_THRESHOLDS[index]) level = index + 1;
  }
  return level;
}

export function getMaxPlayerHp(state: Pick<ReachFinishState, 'combatLevel' | 'companions'>): number {
  return 100 + state.combatLevel * 24 + state.companions * 15;
}

export function getPlayerAttack(state: Pick<ReachFinishState, 'combatLevel' | 'companions'>): number {
  return 30 + state.combatLevel * 26 + state.companions * 22;
}

export function getWorkReward(state: Pick<ReachFinishState, 'workLevel'>, work: ReachFinishWork): number {
  const base = { delivery: 55, 'mutual-aid': 85, hunt: 110, gather: 40 }[work];
  return base * (state.workLevel + 1);
}

export function getRecruitCost(state: Pick<ReachFinishState, 'companions'>): number {
  return 180 + state.companions * 120;
}

export function getUpgradeCost(state: ReachFinishState, upgrade: ReachFinishUpgrade): number {
  if (upgrade === 'work') return 160 * (state.workLevel + 1);
  if (upgrade === 'combat') return 140 * state.combatLevel;
  return 90;
}

export function getUpgradeBlockReason(state: ReachFinishState, upgrade: ReachFinishUpgrade): string | null {
  if (state.zone !== 'market' || state.phase !== 'explore') return '当前不在集市';
  if (upgrade === 'work' && state.workLevel >= REACH_FINISH_MAX_WORK_LEVEL) return '效率已满级';
  if (upgrade === 'combat' && state.combatLevel >= REACH_FINISH_MAX_COMBAT_LEVEL) return '训练已满级';
  if (upgrade === 'potion' && state.potions >= REACH_FINISH_MAX_POTIONS) return '补给已满';
  if (upgrade === 'combat' && getHonorLevel(state) < state.combatLevel + 1) return `需要荣誉 ${state.combatLevel +1} 级`;
  if (state.money < getUpgradeCost(state, upgrade)) return '金钱不足';
  return null;
}

export function createInitialReachFinishState(): ReachFinishState {
  const base = {
    version: 1 as const,
    zone: 'camp' as const,
    phase: 'explore' as const,
    ending: null,
    turn: 0,
    money: 80,
    totalEarned: 0,
    workLevel: 0,
    combatLevel: 1,
    companions: 0,
    wood: 0,
    potions: 1,
    focus: 0,
    gatherRemaining: 3,
    gatherCooldown: 0,
    riverWoodCollected: false,
    groveWoodCollected: false,
    bridgeRepaired: false,
    bossDefeated: false,
    boss: { hp: REACH_FINISH_BOSS_MAX_HP, turn: 0 },
    stoneMarks: [],
    log: ['你在营地醒来。今天的目标很简单：到达终点。'],
    combatLog: [],
  };
  return { ...base, playerHp: getMaxPlayerHp(base) };
}

export function availableReachFinishDirections(zone: ReachFinishZone): ReachFinishDirection[] {
  return (Object.keys(EDGES[zone]) as ReachFinishDirection[]).filter((direction) => EDGES[zone][direction]);
}

export function moveReachFinish(state: ReachFinishState, direction: ReachFinishDirection): ReachFinishState {
  if (state.phase !== 'explore') return state;
  const destination = EDGES[state.zone][direction];
  if (!destination) return state;
  return {
    ...state,
    ...advanceClock(state),
    zone: destination,
    log: appendLog(state.log, `你向${DIRECTION_LABELS[direction]}前行，来到${REACH_FINISH_ZONES[destination].name}。`),
  };
}

export function performReachFinishWork(state: ReachFinishState, work: ReachFinishWork): ReachFinishState {
  if (state.zone !== 'income' || state.phase !== 'explore') return state;
  if (work === 'gather' && (state.gatherRemaining <= 0 || state.gatherCooldown > 0)) return state;
  if (work === 'hunt' && state.playerHp <= 15) return state;
  const reward = getWorkReward(state, work);
  const hpCost = work === 'hunt' ? 12 : 0;
  const next = {
    ...state,
    ...advanceClock(state),
    money: state.money + reward,
    totalEarned: state.totalEarned + reward,
    playerHp: Math.max(1, state.playerHp - hpCost),
    wood: state.wood + (work === 'gather' ? 1 : 0),
    gatherRemaining: state.gatherRemaining - (work === 'gather' ? 1 : 0),
    gatherCooldown: work === 'gather' ? 2 : Math.max(0, state.gatherCooldown - 1),
  };
  const labels: Record<ReachFinishWork, string> = { delivery: '送完一轮外卖', 'mutual-aid': '完成一次拉人互助', hunt: '完成一次狩猎', gather: '完成一次采集' };
  const extras = work === 'gather' ? '，得到 1 份木材' : work === 'hunt' ? '，生命 −12' : '';
  return { ...next, log: appendLog(state.log, `${labels[work]}，收入 +${reward}${extras}。`) };
}

export function buyReachFinishUpgrade(state: ReachFinishState, upgrade: ReachFinishUpgrade): ReachFinishState {
  if (getUpgradeBlockReason(state, upgrade)) return state;
  const cost = getUpgradeCost(state, upgrade);
  const next = {
    ...state,
    ...advanceClock(state),
    money: state.money - cost,
    workLevel: upgrade === 'work' ? state.workLevel + 1 : state.workLevel,
    combatLevel: upgrade === 'combat' ? state.combatLevel + 1 : state.combatLevel,
    potions: upgrade === 'potion' ? state.potions + 1 : state.potions,
  };
  const maxHp = getMaxPlayerHp(next);
  const playerHp = upgrade === 'combat' ? Math.min(maxHp, state.playerHp + 24) : Math.min(maxHp, state.playerHp);
  const message = upgrade === 'work'
    ? `工作效率提升到 ${next.workLevel + 1} 级。`
    : upgrade === 'combat'
      ? `战斗训练提升到 ${next.combatLevel} 级，生命上限提高。`
      : '购入一份战斗补给。';
  return { ...next, playerHp, log: appendLog(state.log, `${message} 金钱 −${cost}。`) };
}

export function recruitReachFinishCompanion(state: ReachFinishState): ReachFinishState {
  const cost = getRecruitCost(state);
  if (state.zone !== 'recruit' || state.phase !== 'explore' || state.companions >= REACH_FINISH_MAX_COMPANIONS || state.money < cost) return state;
  const companions = state.companions + 1;
  const next = { ...state, ...advanceClock(state), money: state.money - cost, companions };
  return {
    ...next,
    playerHp: Math.min(getMaxPlayerHp(next), state.playerHp + 15),
    log: appendLog(state.log, `一位同行者加入了队伍。金钱 −${cost}，战斗与生命上限得到提升。`),
  };
}

export function restAtReachFinishCamp(state: ReachFinishState): ReachFinishState {
  if (state.zone !== 'camp' || state.phase !== 'explore') return state;
  return {
    ...state,
    ...advanceClock(state, 3),
    playerHp: getMaxPlayerHp(state),
    log: appendLog(state.log, '你在营地完成休整，生命恢复到上限。'),
  };
}

export function collectReachFinishAreaResource(state: ReachFinishState): ReachFinishState {
  if (state.phase !== 'explore') return state;
  if (state.zone === 'river' && !state.riverWoodCollected) {
    return { ...state, ...advanceClock(state), riverWoodCollected: true, wood: state.wood + 2, log: appendLog(state.log, '你从河岸打捞到 2 份木材。') };
  }
  if (state.zone === 'old-grove' && !state.groveWoodCollected) {
    return { ...state, ...advanceClock(state), groveWoodCollected: true, wood: state.wood + 1, log: appendLog(state.log, '你在旧林道拾到 1 份木材。') };
  }
  return state;
}

export function repairReachFinishBridge(state: ReachFinishState): ReachFinishState {
  if (state.zone !== 'river' || state.phase !== 'explore' || state.bridgeRepaired || state.wood < 4) return state;
  return {
    ...state,
    ...advanceClock(state),
    wood: state.wood - 4,
    bridgeRepaired: true,
    money: state.money + 250,
    potions: Math.min(REACH_FINISH_MAX_POTIONS, state.potions + 1),
    log: appendLog(state.log, '断桥修好了。你取回对岸补给：金钱 +250，战斗补给 +1。'),
  };
}

export function playReachFinishStone(state: ReachFinishState, choice: number): ReachFinishState {
  if (state.zone !== 'clearing' || state.phase !== 'explore' || ![0, 1, 2].includes(choice)) return state;
  const mark = (state.turn + choice * 2) % 3;
  const stoneMarks = state.stoneMarks.includes(mark) ? state.stoneMarks : [...state.stoneMarks, mark].sort();
  const messages = ['石子下面是一只画得很认真的小乌龟。', '石子下面只有另一颗更小的石子。', '石子下面刻着一句：今天也可以不着急。'];
  return { ...state, ...advanceClock(state), stoneMarks, log: appendLog(state.log, messages[mark]) };
}

export function startReachFinishBossCombat(state: ReachFinishState): ReachFinishState {
  if (state.zone !== 'guardian' || state.phase !== 'explore') return state;
  return {
    ...state,
    phase: 'combat',
    focus: 3,
    boss: { hp: REACH_FINISH_BOSS_MAX_HP, turn: 0 },
    combatLog: ['守门者封住关隘。你已有 3 点专注，可以先读取它的动作再决定出手。'],
  };
}

export function getReachFinishBossIntent(turn: number): ReachFinishBossIntent {
  return (['crush', 'sweep', 'execute'] as const)[turn % 3];
}

export function getReachFinishBossDamage(boss: ReachFinishBoss): number {
  const base = { crush: 132, sweep: 104, execute: 175 }[getReachFinishBossIntent(boss.turn)];
  const phaseBonus = boss.hp <= REACH_FINISH_BOSS_MAX_HP / 2 ? 15 : 0;
  return base + boss.turn * 2 + phaseBonus;
}

function leaveReachFinishCombat(state: ReachFinishState, defeated: boolean): ReachFinishState {
  const maxHp = getMaxPlayerHp(state);
  const money = defeated ? Math.floor(state.money * 0.85) : state.money;
  const message = defeated
    ? `${state.companions > 0 ? '你被同行者送回营地' : '你带着伤返回营地'}，随身金钱损失了 15%。守门者的生命已经完全恢复。`
    : '你撤回营地。守门者的生命已经完全恢复。';
  return {
    ...state,
    ...advanceClock(state),
    zone: 'camp',
    phase: 'explore',
    money,
    playerHp: defeated ? Math.max(1, Math.round(maxHp / 2)) : state.playerHp,
    focus: 0,
    boss: { hp: REACH_FINISH_BOSS_MAX_HP, turn: 0 },
    log: appendLog(state.log, message),
    combatLog: appendLog(state.combatLog, message),
  };
}

export function applyReachFinishCombatAction(state: ReachFinishState, action: ReachFinishCombatAction): ReachFinishState {
  if (state.phase !== 'combat') return state;
  if (action === 'retreat') return leaveReachFinishCombat(state, false);
  if (action === 'skill' && state.focus < 3) return state;
  if (action === 'potion' && (state.potions <= 0 || state.playerHp >= getMaxPlayerHp(state))) return state;

  const attack = getPlayerAttack(state);
  const damage = action === 'attack' ? attack : action === 'skill' ? Math.round(attack * 2.15) : 0;
  const bossHp = Math.max(0, state.boss.hp - damage);
  const focus = Math.min(5, action === 'skill' ? state.focus - 3 : state.focus + (action === 'guard' ? 2 : 1));
  const healedHp = action === 'potion' ? Math.min(getMaxPlayerHp(state), state.playerHp + 190) : state.playerHp;
  const actionMessage = action === 'attack'
    ? `你与同行者发动攻击，造成 ${damage} 点伤害。`
    : action === 'skill'
      ? `你消耗 3 点专注发动协力一击，造成 ${damage} 点伤害。`
      : action === 'guard'
        ? '你保持守势，本次受到的伤害大幅降低，专注 +2。'
        : '你使用战斗补给，恢复至多 190 点生命。';

  if (bossHp <= 0) {
    const message = '守门者倒下了。关隘前方再无阻挡，你终于到达终点。';
    return {
      ...state,
      ...advanceClock(state),
      phase: 'won',
      ending: 'guardian',
      bossDefeated: true,
      boss: { ...state.boss, hp: 0 },
      playerHp: healedHp,
      focus,
      log: appendLog(state.log, message),
      combatLog: appendLog(state.combatLog, `${actionMessage}${message}`),
    };
  }

  const rawDamage = getReachFinishBossDamage({ ...state.boss, hp: bossHp });
  const bossDamage = action === 'guard' ? Math.max(1, Math.round(rawDamage * 0.28)) : rawDamage;
  const playerHp = healedHp - bossDamage;
  const combatMessage = `${actionMessage}守门者反击，造成 ${bossDamage} 点伤害。`;
  if (playerHp <= 0) return leaveReachFinishCombat({ ...state, playerHp: 0, combatLog: appendLog(state.combatLog, combatMessage) }, true);

  return {
    ...state,
    ...advanceClock(state),
    playerHp,
    focus,
    potions: action === 'potion' ? state.potions - 1 : state.potions,
    boss: { hp: bossHp, turn: state.boss.turn + 1 },
    combatLog: appendLog(state.combatLog, combatMessage),
  };
}

export function continueAlongReachFinishPath(state: ReachFinishState): ReachFinishState {
  if (state.zone !== 'south-path' || state.phase !== 'explore') return state;
  const message = '你沿着小径走到最后，眼前豁然开朗。你到达了终点。';
  return {
    ...state,
    ...advanceClock(state),
    phase: 'won',
    ending: 'path',
    log: appendLog(state.log, message),
  };
}

const NUMERIC_KEYS = [
  'turn', 'money', 'totalEarned', 'workLevel', 'combatLevel', 'companions', 'wood', 'potions',
  'playerHp', 'focus', 'gatherRemaining', 'gatherCooldown',
] as const;

export function normalizeReachFinishState(value: unknown): ReachFinishState {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return createInitialReachFinishState();
  const candidate = value as Partial<ReachFinishState>;
  if (candidate.version !== 1 || !ZONE_IDS.includes(candidate.zone as ReachFinishZone)) return createInitialReachFinishState();
  if (!['explore', 'combat', 'won'].includes(candidate.phase ?? '')) return createInitialReachFinishState();
  if (![null, 'guardian', 'path'].includes(candidate.ending ?? null)) return createInitialReachFinishState();
  if (NUMERIC_KEYS.some((key) => typeof candidate[key] !== 'number' || !Number.isFinite(candidate[key]))) return createInitialReachFinishState();
  if (!candidate.boss || typeof candidate.boss.hp !== 'number' || typeof candidate.boss.turn !== 'number') return createInitialReachFinishState();
  if (!Number.isFinite(candidate.boss.hp) || !Number.isFinite(candidate.boss.turn)) return createInitialReachFinishState();
  if (!Array.isArray(candidate.log) || !Array.isArray(candidate.combatLog) || !Array.isArray(candidate.stoneMarks)) return createInitialReachFinishState();

  const base = createInitialReachFinishState();
  const normalized: ReachFinishState = {
    ...base,
    ...candidate,
    zone: candidate.zone as ReachFinishZone,
    phase: candidate.phase as ReachFinishPhase,
    ending: candidate.ending ?? null,
    turn: clampInteger(candidate.turn ?? 0, 0, 1_000_000),
    money: clampInteger(candidate.money ?? 0, 0, 1_000_000_000),
    totalEarned: clampInteger(candidate.totalEarned ?? 0, 0, 1_000_000_000),
    workLevel: clampInteger(candidate.workLevel ?? 0, 0, REACH_FINISH_MAX_WORK_LEVEL),
    combatLevel: clampInteger(candidate.combatLevel ?? 1, 1, REACH_FINISH_MAX_COMBAT_LEVEL),
    companions: clampInteger(candidate.companions ?? 0, 0, REACH_FINISH_MAX_COMPANIONS),
    wood: clampInteger(candidate.wood ?? 0, 0, 999),
    potions: clampInteger(candidate.potions ?? 0, 0, REACH_FINISH_MAX_POTIONS),
    focus: clampInteger(candidate.focus ?? 0, 0, 5),
    gatherRemaining: clampInteger(candidate.gatherRemaining ?? 0, 0, 3),
    gatherCooldown: clampInteger(candidate.gatherCooldown ?? 0, 0, 2),
    boss: {
      hp: clampInteger(candidate.boss.hp, 0, REACH_FINISH_BOSS_MAX_HP),
      turn: clampInteger(candidate.boss.turn, 0, 100_000),
    },
    stoneMarks: [...new Set(candidate.stoneMarks.filter((mark): mark is number => typeof mark === 'number' && [0, 1, 2].includes(mark)))],
    log: candidate.log.filter((entry): entry is string => typeof entry === 'string').slice(-40),
    combatLog: candidate.combatLog.filter((entry): entry is string => typeof entry === 'string').slice(-40),
  };
  normalized.playerHp = clampInteger(candidate.playerHp ?? 1, 0, getMaxPlayerHp(normalized));
  if (normalized.phase === 'combat' && (normalized.playerHp <= 0 || normalized.boss.hp <= 0)) return base;
  if (normalized.phase === 'won' && !normalized.ending) return base;
  if (normalized.phase !== 'won' && normalized.ending) return base;
  return normalized;
}
