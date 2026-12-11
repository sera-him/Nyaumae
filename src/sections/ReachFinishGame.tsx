import { useEffect, useState, type ReactNode } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  BedDouble,
  Check,
  CircleHelp,
  Coins,
  Flag,
  FlaskConical,
  Footprints,
  Heart,
  Leaf,
  LogOut,
  RotateCcw,
  Shield,
  ShieldAlert,
  Sparkles,
  Store,
  Swords,
  Trees,
  UserPlus,
  Users,
  Wrench,
  Zap,
} from 'lucide-react';
import { readJsonStorage, writeJsonStorage } from '@/lib/browserStorage';
import {
  applyReachFinishCombatAction,
  availableReachFinishDirections,
  buyReachFinishUpgrade,
  collectReachFinishAreaResource,
  continueAlongReachFinishPath,
  createInitialReachFinishState,
  getHonorLevel,
  getMaxPlayerHp,
  getPlayerAttack,
  getRecruitCost,
  getReachFinishBossDamage,
  getReachFinishBossIntent,
  getUpgradeBlockReason,
  getUpgradeCost,
  getWorkReward,
  moveReachFinish,
  normalizeReachFinishState,
  performReachFinishWork,
  playReachFinishStone,
  REACH_FINISH_BOSS_MAX_HP,
  REACH_FINISH_MAX_COMBAT_LEVEL,
  REACH_FINISH_MAX_COMPANIONS,
  REACH_FINISH_MAX_POTIONS,
  REACH_FINISH_MAX_WORK_LEVEL,
  REACH_FINISH_STORAGE_KEY,
  REACH_FINISH_ZONES,
  recruitReachFinishCompanion,
  repairReachFinishBridge,
  restAtReachFinishCamp,
  startReachFinishBossCombat,
  type ReachFinishCombatAction,
  type ReachFinishDirection,
  type ReachFinishState,
  type ReachFinishUpgrade,
  type ReachFinishWork,
} from '@/game/reachFinishEngine';
import './ReachFinishGame.css';

const DIRECTIONS = [
  { id: 'up' as const, label: '向上', icon: <ArrowUp /> },
  { id: 'left' as const, label: '向左', icon: <ArrowLeft /> },
  { id: 'right' as const, label: '向右', icon: <ArrowRight /> },
  { id: 'down' as const, label: '向下', icon: <ArrowDown /> },
];

const INTENT_COPY = {
  crush: { name: '压制重击', description: '高伤害单体攻击' },
  sweep: { name: '横扫', description: '相对稳定的中等伤害' },
  execute: { name: '处决蓄势', description: '最危险的一击，守势尤为重要' },
};

function loadGame(): ReachFinishState {
  return normalizeReachFinishState(readJsonStorage<unknown>(REACH_FINISH_STORAGE_KEY, null).value);
}

function Meter({ value, max, tone = 'green' }: { value: number; max: number; tone?: 'green' | 'red' | 'gold' }) {
  const percent = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return <div className={`rf-meter rf-meter-${tone}`} role="meter" aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}><span style={{ width: `${percent}%` }} /></div>;
}

function ActionButton({
  icon,
  title,
  description,
  onClick,
  disabled = false,
  tone = 'default',
}: {
  icon: ReactNode;
  title: string;
  description: string;
  onClick: () => void;
  disabled?: boolean;
  tone?: 'default' | 'danger' | 'accent';
}) {
  return <button type="button" className={`rf-action rf-action-${tone}`} onClick={onClick} disabled={disabled}>
    <span className="rf-action-icon">{icon}</span>
    <span><strong>{title}</strong><small>{description}</small></span>
  </button>;
}

export default function ReachFinishGame() {
  const [state, setState] = useState<ReachFinishState>(loadGame);
  const zone = REACH_FINISH_ZONES[state.zone];
  const maxHp = getMaxPlayerHp(state);
  const honorLevel = getHonorLevel(state);

  useEffect(() => {
    writeJsonStorage(REACH_FINISH_STORAGE_KEY, state);
  }, [state]);

  useEffect(() => {
    const restart = (event: Event) => {
      if ((event as CustomEvent<{ gameId?: string }>).detail?.gameId === 'reach-finish') {
        const fresh = createInitialReachFinishState();
        // The playground also remounts the game immediately after this event.
        // Persist synchronously so the new mount cannot restore the old save.
        writeJsonStorage(REACH_FINISH_STORAGE_KEY, fresh);
        setState(fresh);
      }
    };
    window.addEventListener('nc-game-restart', restart);
    return () => window.removeEventListener('nc-game-restart', restart);
  }, []);

  const update = (action: (current: ReachFinishState) => ReachFinishState) => setState((current) => action(current));
  const reset = () => setState(createInitialReachFinishState());
  const move = (direction: ReachFinishDirection) => update((current) => moveReachFinish(current, direction));
  const work = (kind: ReachFinishWork) => update((current) => performReachFinishWork(current, kind));
  const upgrade = (kind: ReachFinishUpgrade) => update((current) => buyReachFinishUpgrade(current, kind));
  const combat = (action: ReachFinishCombatAction) => update((current) => applyReachFinishCombatAction(current, action));

  const handleKeys = (event: React.KeyboardEvent<HTMLElement>) => {
    if (state.phase !== 'explore' || event.ctrlKey || event.metaKey || event.altKey) return;
    const direction = DIRECTIONS.find((item) => `Arrow${item.id[0].toUpperCase()}${item.id.slice(1)}` === event.key);
    if (!direction || !availableReachFinishDirections(state.zone).includes(direction.id)) return;
    event.preventDefault();
    move(direction.id);
  };

  const upgradeButton = (kind: ReachFinishUpgrade, title: string, icon: ReactNode, detail: string) => {
    const reason = getUpgradeBlockReason(state, kind);
    const cost = getUpgradeCost(state, kind);
    return <ActionButton icon={icon} title={title} description={reason ? `${detail} · ${reason}` : `${detail} · ${cost} 金钱`} onClick={() => upgrade(kind)} disabled={Boolean(reason)} />;
  };

  const zoneActions = () => {
    switch (state.zone) {
      case 'income':
        return <div className="rf-action-grid rf-work-grid">
          <ActionButton icon={<Footprints />} title="外卖" description={`收入 +${getWorkReward(state, 'delivery')}`} onClick={() => work('delivery')} />
          <ActionButton icon={<Users />} title="拉人互助" description={`收入 +${getWorkReward(state, 'mutual-aid')}`} onClick={() => work('mutual-aid')} />
          <ActionButton icon={<Swords />} title="狩猎" description={`收入 +${getWorkReward(state, 'hunt')} · 生命 −12`} onClick={() => work('hunt')} disabled={state.playerHp <= 15} tone="danger" />
          <ActionButton icon={<Leaf />} title="采集" description={state.gatherRemaining <= 0 ? '本轮采集已经结束' : state.gatherCooldown > 0 ? `还需 ${state.gatherCooldown} 次其他行动` : `剩余 ${state.gatherRemaining} 次 · 收入与木材`} onClick={() => work('gather')} disabled={state.gatherRemaining <= 0 || state.gatherCooldown > 0} />
        </div>;
      case 'market':
        return <div className="rf-action-grid">
          {upgradeButton('work', '升级赚钱效率', <Store />, `当前 ${state.workLevel + 1} / ${REACH_FINISH_MAX_WORK_LEVEL + 1} 级`)}
          {upgradeButton('combat', '进行战斗训练', <Swords />, `当前 ${state.combatLevel} / ${REACH_FINISH_MAX_COMBAT_LEVEL} 级 · 荣誉 ${honorLevel}`)}
          {upgradeButton('potion', '购买战斗补给', <FlaskConical />, `持有 ${state.potions} / ${REACH_FINISH_MAX_POTIONS}`)}
        </div>;
      case 'recruit': {
        const cost = getRecruitCost(state);
        const full = state.companions >= REACH_FINISH_MAX_COMPANIONS;
        return <div className="rf-action-grid">
          <ActionButton icon={<UserPlus />} title="邀请同行者" description={full ? '队伍已满三人' : `${cost} 金钱 · 当前 ${state.companions} / ${REACH_FINISH_MAX_COMPANIONS} 人`} onClick={() => update(recruitReachFinishCompanion)} disabled={full || state.money < cost} />
          <div className="rf-party-panel"><Users /><span><strong>同行者 {state.companions}</strong><small>每人增加 15 点生命上限与 22 点协同攻击</small></span><div>{Array.from({ length: REACH_FINISH_MAX_COMPANIONS }, (_, index) => <i key={index} data-active={index < state.companions} />)}</div></div>
        </div>;
      }
      case 'camp':
        return <ActionButton icon={<BedDouble />} title="休整三个回合" description="恢复全部生命，同时推进采集间隔" onClick={() => update(restAtReachFinishCamp)} tone="accent" />;
      case 'guardian':
        return <div className="rf-guardian-challenge"><ShieldAlert /><div><strong>守门者挡在关隘前</strong><p>它会依次使用压制重击、横扫和处决蓄势。战败不会结束整局，但会损失部分金钱。</p></div><ActionButton icon={<Swords />} title="挑战守门者" description="以当前生命、训练和同行者开始战斗" onClick={() => update(startReachFinishBossCombat)} tone="danger" /></div>;
      case 'river':
        return <div className="rf-action-grid">
          <ActionButton icon={<Trees />} title="打捞木材" description={state.riverWoodCollected ? '这一处已经打捞完毕' : '可获得 2 份木材'} onClick={() => update(collectReachFinishAreaResource)} disabled={state.riverWoodCollected} />
          <ActionButton icon={<Wrench />} title={state.bridgeRepaired ? '断桥已经修好' : '修复断桥'} description={state.bridgeRepaired ? '对岸补给已经取回' : `需要 4 份木材 · 当前 ${state.wood}`} onClick={() => update(repairReachFinishBridge)} disabled={state.bridgeRepaired || state.wood < 4} />
        </div>;
      case 'old-grove':
        return <ActionButton icon={<Trees />} title="拾取散落木料" description={state.groveWoodCollected ? '这里已经没有可拾取的木料' : '可获得 1 份木材'} onClick={() => update(collectReachFinishAreaResource)} disabled={state.groveWoodCollected} />;
      case 'south-path':
        return <ActionButton icon={<Footprints />} title="沿小径继续前行" description="前面的路还没有走完" onClick={() => update(continueAlongReachFinishPath)} tone="accent" />;
      case 'clearing':
        return <div className="rf-stone-game"><p>随便挑一块石头翻开。这里没有奖励，也不会影响胜负。</p><div>{['左边的石头', '中间的石头', '右边的石头'].map((label, index) => <button type="button" key={label} onClick={() => update((current) => playReachFinishStone(current, index))}><Sparkles /><span>{label}</span></button>)}</div><small>已经发现 {state.stoneMarks.length} / 3 种石子下的小东西</small></div>;
      default:
        return null;
    }
  };

  if (state.phase === 'won') {
    return <section className="reach-finish-game rf-ending" aria-labelledby="rf-ending-title">
      <div className="rf-ending-mark"><Flag /></div>
      <p className="rf-kicker">JOURNEY COMPLETE</p>
      <h2 id="rf-ending-title">到达终点</h2>
      <p>{state.ending === 'guardian' ? '守门者已经倒下，你走过了关隘。' : '你沿着小径走到了最后。眼前豁然开朗，这就是终点。'}</p>
      <dl><div><dt>行动回合</dt><dd>{state.turn}</dd></div><div><dt>累计收入</dt><dd>{state.totalEarned}</dd></div><div><dt>同行者</dt><dd>{state.companions}</dd></div><div><dt>守门者</dt><dd>{state.bossDefeated ? '已战胜' : '仍在关隘'}</dd></div></dl>
      <button type="button" className="rf-primary-button" onClick={reset}><RotateCcw />重新开始</button>
    </section>;
  }

  if (state.phase === 'combat') {
    const intent = getReachFinishBossIntent(state.boss.turn);
    const intentCopy = INTENT_COPY[intent];
    const bossDamage = getReachFinishBossDamage(state.boss);
    return <section className="reach-finish-game rf-combat" aria-labelledby="rf-combat-title">
      <header className="rf-combat-header"><div><p className="rf-kicker">GATEKEEPER / TURN {state.boss.turn + 1}</p><h2 id="rf-combat-title">守门者</h2></div><span>生命 {state.boss.hp} / {REACH_FINISH_BOSS_MAX_HP}</span></header>
      <Meter value={state.boss.hp} max={REACH_FINISH_BOSS_MAX_HP} tone="red" />
      <div className="rf-boss-intent" data-intent={intent}><ShieldAlert /><span><small>守门者的下一动作</small><strong>{intentCopy.name} · 预计 {bossDamage} 伤害</strong><p>{intentCopy.description}。你的守势可将本次伤害降低约 72%。</p></span></div>
      <div className="rf-combatants">
        <section><header><span><Heart />你的生命</span><strong>{state.playerHp} / {maxHp}</strong></header><Meter value={state.playerHp} max={maxHp} /><footer><span><Users />同行者 {state.companions}</span><span><FlaskConical />补给 {state.potions}</span></footer></section>
        <section><header><span><Zap />专注</span><strong>{state.focus} / 5</strong></header><Meter value={state.focus} max={5} tone="gold" /><footer><span>攻击 {getPlayerAttack(state)}</span><span>协力一击 {Math.round(getPlayerAttack(state) * 2.15)}</span></footer></section>
      </div>
      <div className="rf-combat-actions">
        <ActionButton icon={<Swords />} title="攻击" description={`造成 ${getPlayerAttack(state)} 伤害 · 专注 +1`} onClick={() => combat('attack')} />
        <ActionButton icon={<Shield />} title="守势" description="本次大幅减伤 · 专注 +2" onClick={() => combat('guard')} />
        <ActionButton icon={<Zap />} title="协力一击" description={`3 专注 · ${Math.round(getPlayerAttack(state) * 2.15)} 伤害`} onClick={() => combat('skill')} disabled={state.focus < 3} tone="accent" />
        <ActionButton icon={<FlaskConical />} title="使用补给" description={`恢复至多 190 生命 · 剩余 ${state.potions}`} onClick={() => combat('potion')} disabled={state.potions <= 0 || state.playerHp >= maxHp} />
        <ActionButton icon={<LogOut />} title="撤回营地" description="保留当前状态，守门者生命重置" onClick={() => combat('retreat')} tone="danger" />
      </div>
      <ol className="rf-combat-log" aria-live="polite">{state.combatLog.slice(-5).reverse().map((entry, index) => <li key={`${state.boss.turn}-${index}`}>{entry}</li>)}</ol>
    </section>;
  }

  return <section className="reach-finish-game" aria-labelledby="rf-zone-title" tabIndex={0} onKeyDown={handleKeys}>
    <header className="rf-status-header">
      <div><p className="rf-kicker">{zone.subtitle}</p><h2 id="rf-zone-title">{zone.name}</h2><p>{zone.description}</p></div>
      <div className="rf-turn"><small>行动回合</small><strong>{state.turn}</strong><span>目标 / 到达终点</span></div>
    </header>

    <div className="rf-resource-bar" aria-label="当前资源">
      <span><Coins />金钱 <strong>{state.money}</strong></span>
      <span><Award />荣誉 <strong>{honorLevel}</strong></span>
      <span><Swords />训练 <strong>{state.combatLevel}</strong></span>
      <span><Users />同行 <strong>{state.companions}</strong></span>
      <span><Trees />木材 <strong>{state.wood}</strong></span>
      <span><FlaskConical />补给 <strong>{state.potions}</strong></span>
    </div>

    <div className="rf-health-row"><span><Heart />生命</span><Meter value={state.playerHp} max={maxHp} /><strong>{state.playerHp} / {maxHp}</strong></div>

    <div className="rf-explore-layout">
      <section className="rf-zone-actions" aria-label={`${zone.name}可执行行动`}>{zoneActions()}</section>
      <aside className="rf-navigation" aria-label="选择前进方向">
        <header><Footprints /><span><strong>选择前进方向</strong><small>也可以使用方向键</small></span></header>
        <div>{DIRECTIONS.map((direction) => {
          const available = availableReachFinishDirections(state.zone).includes(direction.id);
          return <button type="button" key={direction.id} onClick={() => move(direction.id)} disabled={!available} aria-label={direction.label}>{direction.icon}<span>{direction.label}</span></button>;
        })}</div>
      </aside>
    </div>

    <details className="rf-help"><summary><CircleHelp />行动与战斗说明</summary><div><p>移动、工作和大多数区域行动都会推进回合。累计收入提升荣誉等级，高阶战斗训练还需要达到相应荣誉。</p><p>战斗中，攻击与守势会积累专注，协力一击消耗 3 点专注。守门者的下一动作会提前显示；撤退或战败都会使其生命完全恢复。</p></div></details>

    <section className="rf-journal" aria-label="最近行动记录"><header><span>最近行动</span><small><Check />自动保存到本机</small></header><ol aria-live="polite">{state.log.slice(-5).reverse().map((entry, index) => <li key={`${state.turn}-${index}`}>{entry}</li>)}</ol></section>
  </section>;
}
