import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { useNavigate } from 'react-router';
import { ArrowLeft, Award, BookOpen, Check, Compass, Flag, Gamepad2, Map, Pause, Play, RotateCcw, Search, Settings2, Sparkles, Volume2, VolumeX, X } from 'lucide-react';
import { startOpenWorld, stopOpenWorld } from '@/game/openWorld/boot';
import type { OpenWorldGame } from '@/game/openWorld/game';
import { ENTITIES, ENTITIES_BY_ZONE, ENTITY_BY_ID, TOTAL_ENTITIES, ZONES, ZONE_BY_ID } from '@/game/openWorld/atlas';
import { ACHIEVEMENT_BY_ID } from '@/game/openWorld/achievements';
import { PLAY_CONFIG } from '@/game/openWorld/config';
import { FLOW_MAX, flowTier } from '@/game/openWorld/flow';
import { DIFFICULTIES } from '@/game/openWorld/progression';
import { TRIAL_BY_ID } from '@/game/openWorld/trials';
import type { Difficulty, ProjectedLabel, UpgradeId, WorldSnapshot, ZoneId } from '@/game/openWorld/types';
import { useLocale } from '@/hooks/useLocale';
import WorldPanel from './openWorld/WorldPanel';
import AchievementsPanel from './openWorld/panels/AchievementsPanel';
import ShopPanel from './openWorld/panels/ShopPanel';
import TrialsPanel from './openWorld/panels/TrialsPanel';
import './OpenWorld.css';

function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remaining = Math.floor(seconds % 60);
  return `${String(minutes).padStart(2, '0')}:${String(remaining).padStart(2, '0')}`;
}

/** Writes the floating name labels straight to the DOM — no React re-render per frame. */
function paintLabels(host: HTMLDivElement | null, labels: ProjectedLabel[], en: boolean): void {
  if (!host) return;
  const nodes = host.children;
  for (let index = 0; index < labels.length; index += 1) {
    const label = labels[index];
    let node = nodes[index] as HTMLElement | undefined;
    if (!node) {
      node = document.createElement('div');
      node.className = 'ow-label';
      node.appendChild(document.createElement('b'));
      host.appendChild(node);
    }
    node.style.display = '';
    node.style.left = `${(label.x * 100).toFixed(2)}%`;
    node.style.top = `${(label.y * 100).toFixed(2)}%`;
    node.style.setProperty('--label-color', label.color);
    node.dataset.kind = label.kind;
    node.classList.toggle('is-active', label.active);
    node.classList.toggle('is-visited', label.visited);
    node.classList.toggle('is-revealed', label.revealed);
    const title = node.firstElementChild as HTMLElement;
    const text = en ? label.textEn : label.text;
    if (title.textContent !== text) title.textContent = text;
  }
  for (let index = labels.length; index < nodes.length; index += 1) {
    (nodes[index] as HTMLElement).style.display = 'none';
  }
}

/** One atlas row: lit-up destinations can be opened from here, the rest need a walk or a warp. */
function EntryRow({ entity, en, visited, onTravel, onOpen }: {
  entity: (typeof ENTITIES)[number];
  en: boolean;
  visited: boolean;
  onTravel: (id: string) => void;
  onOpen: (id: string) => void;
}) {
  return (
    <div className="ow-map-entry">
      <button className={`ow-map-entry-name ${visited ? 'is-visited' : ''}`} onClick={() => onTravel(entity.id)}>
        {visited && <Check size={12} />}
        <span>{entity.label[en ? 'en' : 'zh']}</span>
      </button>
      {visited ? (
        <button className="ow-map-entry-open" onClick={() => onOpen(entity.id)}>{en ? 'Open' : '打开'}</button>
      ) : (
        <button className="ow-map-entry-open is-warp" onClick={() => onTravel(entity.id)}>
          {en ? 'Warp' : '跃迁'} {PLAY_CONFIG.warpCost}
        </button>
      )}
    </div>
  );
}

export default function OpenWorld() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<OpenWorldGame | null>(null);
  const navigate = useNavigate();
  const locale = useLocale();
  const en = locale === 'en';
  const enRef = useRef(en);
  enRef.current = en;

  const [snapshot, setSnapshot] = useState<WorldSnapshot | null>(null);
  const [panelId, setPanelId] = useState<string | null>(null);
  const [shopOpen, setShopOpen] = useState(false);
  const [trialsOpen, setTrialsOpen] = useState(false);
  const [achievementsOpen, setAchievementsOpen] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [stick, setStick] = useState({ x: 0, y: 0 });
  const stickPointer = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      gameRef.current = startOpenWorld(canvas, {
        onSnapshot: setSnapshot,
        onLabels: (labels) => paintLabels(labelsRef.current, labels, enRef.current),
        onOpenEntity: (id) => setPanelId(id),
      });
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : (enRef.current ? 'This browser cannot build the 3D world.' : '当前浏览器无法建立三维世界');
      queueMicrotask(() => {
        if (canvasRef.current === canvas) setError(message);
      });
    }
    return () => {
      stopOpenWorld();
      gameRef.current = null;
    };
  }, []);

  const phase = snapshot?.phase ?? 'title';
  const zone = snapshot ? ZONE_BY_ID[snapshot.zone] : null;
  const target = snapshot?.targetId ? ENTITY_BY_ID[snapshot.targetId] : null;
  const panelEntity = panelId ? ENTITY_BY_ID[panelId] : null;
  const difficulty = snapshot?.difficulty ?? 'standard';

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return null;
    return ENTITIES.filter((entity) => (
      entity.label.zh.toLowerCase().includes(needle)
      || entity.label.en.toLowerCase().includes(needle)
      || entity.caption.toLowerCase().includes(needle)
    ));
  }, [query]);

  const updateStick = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (stickPointer.current !== event.pointerId) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    const distance = Math.max(1, Math.hypot(dx, dy));
    const scale = Math.min(1, 42 / distance);
    const x = dx * scale;
    const y = dy * scale;
    setStick({ x, y });
    gameRef.current?.setVirtualMove(x / 42, -y / 42);
  };

  const stopStick = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (stickPointer.current !== event.pointerId) return;
    stickPointer.current = null;
    setStick({ x: 0, y: 0 });
    gameRef.current?.setVirtualMove(0, 0);
  };

  const closePanel = () => {
    gameRef.current?.closePanel();
    setPanelId(null);
  };

  /** Opening from the atlas or a directory only works for destinations already lit up. */
  const openEntity = (id: string) => {
    if (!gameRef.current?.remoteOpen(id)) {
      gameRef.current?.travelTo(id);
    }
  };

  const travel = (id: string) => {
    gameRef.current?.travelTo(id);
    setPanelId(null);
  };

  const travelZone = (id: ZoneId) => {
    gameRef.current?.travelToZone(id);
    setPanelId(null);
  };

  const setDifficulty = (value: Difficulty) => {
    gameRef.current?.setDifficulty(value);
  };

  const buyUpgrade = (id: UpgradeId) => {
    gameRef.current?.buyUpgrade(id);
  };

  const startTrial = (id: string) => {
    setTrialsOpen(false);
    gameRef.current?.startTrial(id);
  };

  const trialCourse = snapshot?.trial ? TRIAL_BY_ID[snapshot.trial.courseId] : null;
  const bannerAchievement = snapshot?.achievementBanner ? ACHIEVEMENT_BY_ID[snapshot.achievementBanner] : null;

  const difficultyPicker = (
    <div className="ow-difficulty" role="radiogroup" aria-label={en ? 'Difficulty' : '难度'}>
      {DIFFICULTIES.map((item) => (
        <button
          key={item.id}
          role="radio"
          aria-checked={difficulty === item.id}
          className={difficulty === item.id ? 'is-active' : ''}
          onClick={() => setDifficulty(item.id)}
        >
          <b>{item.name[en ? 'en' : 'zh']}</b>
          <span>{item.note[en ? 'en' : 'zh']}</span>
        </button>
      ))}
    </div>
  );

  return (
    <div className="open-world-page" data-game-state={phase}>
      <canvas ref={canvasRef} id="game-canvas" className="open-world-canvas" aria-label={en ? 'Nyaumæ open world' : 'Nyaumæ 三维开放世界'} />
      <div ref={labelsRef} className="ow-labels" aria-hidden="true" />
      <div className="open-world-vignette" aria-hidden="true" />
      <div className="open-world-grain" aria-hidden="true" />

      {error && (
        <section className="ow-modal ow-error" role="alert">
          <Compass size={34} />
          <p className="ow-eyebrow">RENDERER OFFLINE</p>
          <h1>{en ? 'The 3D world is unavailable' : '暂时无法进入三维世界'}</h1>
          <p>{error}</p>
          <button className="ow-button ow-primary" onClick={() => navigate('/')}><ArrowLeft size={17} />{en ? 'Back to the site' : '返回原网页'}</button>
        </section>
      )}

      {!error && phase === 'title' && (
        <div className="ow-title-screen">
          <header className="ow-title-brand"><span className="ow-brand-mark">N</span><span>NEURAL CONNECTION<small>AURORA ATLAS / OPEN WORLD</small></span></header>
          <main className="ow-title-copy">
            <p className="ow-eyebrow"><span /> THE WHOLE SITE, WALKABLE</p>
            <h1>{en ? <>Every page,<br /><em>as one world.</em></> : <>让整座网站，<br /><em>成为一座世界。</em></>}</h1>
            <p className="ow-title-lead">
              {en
                ? `Stories, characters, world canon, maths, games and the AI rooms all stand here as places you can walk up to. ${TOTAL_ENTITIES} destinations — read, play and talk without ever leaving the world.`
                : `故事、角色、世界观、数学、游戏与 AI 聊天舱，全部立在这里等你走近。${TOTAL_ENTITIES} 个去处，在世界里直接读、直接玩、直接聊。`}
            </p>
            <div className="ow-title-actions">
              {snapshot?.hasSave && (
                <button className="ow-button ow-primary ow-large" onClick={() => gameRef.current?.continueSaved()}>
                  <Play size={19} fill="currentColor" />{en ? 'Continue' : '继续旅程'}<span>{en ? 'LOCAL SAVE' : '读取本机进度'}</span>
                </button>
              )}
              <button className={`ow-button ow-large ${snapshot?.hasSave ? 'ow-secondary' : 'ow-primary'}`} onClick={() => gameRef.current?.startNew()}>
                <Sparkles size={19} />{snapshot?.hasSave ? (en ? 'New journey' : '新的旅程') : (en ? 'Enter the world' : '进入开放世界')}
                <span>{snapshot?.hasSave ? (en ? 'OVERWRITES SAVE' : '覆盖当前进度') : (en ? 'SPACE ALSO STARTS' : '按 Space 也可以开始')}</span>
              </button>
            </div>
            {difficultyPicker}
            <div className="ow-title-controls">
              <span><b>WASD</b>{en ? 'move' : '移动'}</span>
              <span><b>{en ? 'Right drag' : '右键拖动'}</b>{en ? 'look' : '视角'}</span>
              <span><b>Space</b>{en ? 'jump' : '跳跃'}</span>
              <span><b>E</b>{en ? 'open' : '打开'}</span>
              <span><b>Shift</b>{en ? 'dash' : '冲刺'}</span>
              <span><b>M</b>{en ? 'atlas' : '星图'}</span>
            </div>
          </main>
          <aside className="ow-title-worlds">
            <p>{`0${ZONES.length} DESTINATIONS / ONE CONNECTED WORLD`}</p>
            <div>{ZONES.map((item, index) => <span key={item.id} style={{ '--district': item.cssColor } as React.CSSProperties}><b>{String(index + 1).padStart(2, '0')}</b>{item.label[en ? 'en' : 'zh']}</span>)}</div>
          </aside>
          <button className="ow-title-back" onClick={() => navigate('/')}><ArrowLeft size={16} />{en ? 'Back to the classic site' : '返回传统网页'}</button>
          <div className="ow-title-foot">PROCEDURAL 3D WORLD · LOCAL SAVE · SYNTHESIZED AUDIO</div>
        </div>
      )}

      {!error && snapshot && (phase === 'playing' || phase === 'paused') && (
        <div className="ow-hud">
          <div className="ow-hud-top-left">
            <div className="ow-hud-brand"><span className="ow-brand-mark">N</span><div><b>NEURAL CONNECTION</b><small>{zone ? zone.caption : 'AURORA ATLAS / CENTRAL HUB'}</small></div></div>
            <div className="ow-location"><Compass size={15} /><span>{zone ? zone.label[en ? 'en' : 'zh'] : (en ? 'Aurora Atlas · Central Hub' : '星界馆 · 中央枢纽')}</span></div>
          </div>

          <div className="ow-objective">
            <small>EXPLORATION</small>
            <b>{en ? 'Lit up' : '已点亮'} <em>{snapshot.visited}</em> / {snapshot.total}</b>
            <div>{ZONES.map((item) => {
              const progress = snapshot.zones[item.id];
              const done = progress.total > 0 && progress.visited >= progress.total;
              return <span key={item.id} className={done ? 'active' : progress.visited > 0 ? 'partial' : ''} style={{ '--district': item.cssColor } as React.CSSProperties} />;
            })}</div>
          </div>

          <div className="ow-hud-actions">
            <button className="ow-wallet" onClick={() => setShopOpen(true)} aria-label={en ? 'Open the stardust workshop' : '打开星尘工坊'}>
              <Sparkles size={15} /><b>{snapshot.stardust}</b><span>{en ? 'Workshop' : '工坊'}</span>
            </button>
            <button onClick={() => setTrialsOpen(true)} aria-label={en ? 'Open time trials' : '打开竞速赛道'} title={en ? 'Time trials' : '竞速赛道'}><Flag /></button>
            <button onClick={() => setAchievementsOpen(true)} aria-label={en ? 'Open achievements' : '打开成就'} title={en ? 'Achievements' : '成就'}><Award /></button>
            <button onClick={() => gameRef.current?.toggleMute()} aria-label={snapshot.muted ? (en ? 'Unmute' : '开启声音') : (en ? 'Mute' : '静音')}>{snapshot.muted ? <VolumeX /> : <Volume2 />}</button>
            <button onClick={() => gameRef.current?.setQuality(snapshot.quality === 'high' ? 'low' : 'high')} aria-label={en ? 'Toggle quality' : '切换画质'} title={snapshot.quality === 'high' ? (en ? 'High quality' : '高画质') : (en ? 'Smooth quality' : '流畅画质')}><Settings2 /></button>
            <button onClick={() => gameRef.current?.toggleMap()} aria-label={en ? 'Open the atlas' : '打开星图'}><Map /></button>
            <button onClick={() => gameRef.current?.pause()} aria-label={en ? 'Pause' : '暂停'}><Pause /></button>
          </div>

          {snapshot.commission && !panelEntity && (
            <div className="ow-commission">
              <header>
                <span className="ow-commission-tag">{en ? 'COMMISSION' : '委托'} · {snapshot.commission.category[en ? 'en' : 'zh']}</span>
                <button onClick={() => gameRef.current?.rerollCommission()}>{en ? 'Another' : '换一个'}</button>
              </header>
              <p>{snapshot.commission.clue[en ? 'en' : 'zh']}</p>
              <footer>
                <span><Sparkles size={12} />{snapshot.commission.reward}{en ? ' stardust' : ' 星尘'}</span>
                {snapshot.streak > 0 && <em>{en ? `streak ×${snapshot.streak}` : `连击 ×${snapshot.streak}`}</em>}
                {snapshot.difficulty !== 'relaxed' && <i>{en ? 'a wrong guess breaks the streak' : '认错会断连击'}</i>}
              </footer>
            </div>
          )}

          {snapshot.meteor && snapshot.meteorBearing !== null && !panelEntity && (
            <div className="ow-meteor">
              <span className="ow-meteor-arrow" style={{ transform: `rotate(${snapshot.meteorBearing}rad)` }}>▲</span>
              <div>
                <b>{en ? 'Meteor' : '流星'}</b>
                <span>{Math.round(snapshot.meteorDistance ?? 0)} m · {Math.max(0, Math.ceil(snapshot.meteor.remaining))}s</span>
              </div>
              <div className="ow-bar ow-meteor-bar"><i style={{ width: `${Math.max(0, snapshot.meteor.remaining / snapshot.meteor.duration * 100)}%` }} /></div>
            </div>
          )}

          <div className="ow-minimap" aria-label={en ? 'Zone minimap' : '区域小地图'}>
            <div className="ow-minimap-ring" />
            {ZONES.filter((item) => item.id !== 'hub').map((item) => {
              const progress = snapshot.zones[item.id];
              const done = progress.total > 0 && progress.visited >= progress.total;
              return <span key={item.id} className={`ow-map-district ${done ? 'synced' : ''}`} style={{ left: `${50 + item.x / 3.4}%`, top: `${50 + item.z / 3.4}%`, '--district': item.cssColor } as React.CSSProperties} title={item.label[en ? 'en' : 'zh']} />;
            })}
            {snapshot.meteor && (
              <span className="ow-map-meteor" style={{ left: `${50 + snapshot.meteor.x / 3.4}%`, top: `${50 + snapshot.meteor.z / 3.4}%` }} />
            )}
            <span className="ow-map-player" style={{ left: `${50 + snapshot.playerX / 3.4}%`, top: `${50 + snapshot.playerZ / 3.4}%`, transform: `translate(-50%,-50%) rotate(${-snapshot.yaw}rad)` }} />
          </div>

          <div className="ow-vitals">
            <div className="ow-vital-heading"><Sparkles size={15} /><span>{en ? 'Explored' : '探索进度'}</span><b>{Math.round(snapshot.visited / Math.max(1, snapshot.total) * 100)}%</b></div>
            <div className="ow-bar ow-energy"><i style={{ width: `${snapshot.visited / Math.max(1, snapshot.total) * 100}%` }} /></div>
            <div className={`ow-vital-heading ow-flow-heading tier-${flowTier(snapshot.flow)}`}>
              <Sparkles size={15} /><span>{en ? 'Flow' : '心流'}</span>
              <b>×{snapshot.flowMultiplier.toFixed(2)}</b>
            </div>
            <div className="ow-bar ow-flow"><i style={{ width: `${snapshot.flow / FLOW_MAX * 100}%` }} /></div>
            <div className="ow-resources">
              <span>{en ? 'Destinations' : '去处'} <b>{snapshot.visited}/{snapshot.total}</b></span>
              <span>{en ? 'Shards' : '星屑'} <b>{snapshot.shards}/{snapshot.shardsTotal}</b></span>
              <span>{en ? 'Solved' : '委托'} <b>{snapshot.solved}</b></span>
              <span>{formatTime(snapshot.elapsed)}</span>
            </div>
            {snapshot.scanUnlocked && (
              <button className="ow-scan-button" onClick={() => gameRef.current?.triggerScan()} disabled={snapshot.scanCooldown > 0}>
                {snapshot.scanCooldown > 0 ? `${en ? 'Scan' : '扫描'} ${Math.ceil(snapshot.scanCooldown)}s` : (en ? 'Scan (F)' : '扫描 (F)')}
              </button>
            )}
          </div>

          <div className="ow-controls-hint">
            <span>WASD {en ? 'move' : '移动'}</span>
            <span>Space {en ? 'jump' : '跳跃'}</span>
            <span>E {en ? 'open' : '打开'}</span>
            <span>Shift {en ? 'dash' : '冲刺'}</span>
            <span>M {en ? 'atlas' : '星图'}</span>
          </div>

          {target && !panelEntity && (
            <button className="ow-interaction" onClick={() => gameRef.current?.openEntity(target.id)}>
              <span>E</span>
              <b>{target.label[en ? 'en' : 'zh']}</b>
            </button>
          )}
          {snapshot.trial && trialCourse && !panelEntity && (
            <div className="ow-trial-hud">
              <div className="ow-trial-hud-top">
                <b><Flag size={12} />{trialCourse.name[en ? 'en' : 'zh']}</b>
                <span>{snapshot.trial.gate} / {snapshot.trial.gates}</span>
                <em>{snapshot.trial.elapsed.toFixed(1)}s</em>
              </div>
              <div className="ow-trial-hud-par">
                <span className={snapshot.trial.elapsed <= trialCourse.par.gold ? 'is-gold' : 'is-spent'}>≤{trialCourse.par.gold}s</span>
                <span className={snapshot.trial.elapsed <= trialCourse.par.silver ? 'is-silver' : 'is-spent'}>≤{trialCourse.par.silver}s</span>
                <span className={snapshot.trial.elapsed <= trialCourse.par.bronze ? 'is-bronze' : 'is-spent'}>≤{trialCourse.par.bronze}s</span>
                <button onClick={() => gameRef.current?.abortTrial()}>{en ? 'Quit (X)' : '放弃 (X)'}</button>
              </div>
            </div>
          )}

          {bannerAchievement && (
            <button className="ow-achievement-banner" onClick={() => gameRef.current?.dismissAchievement()}>
              <Award size={18} />
              <div>
                <small>{en ? 'ACHIEVEMENT UNLOCKED' : '成就解锁'}</small>
                <b>{bannerAchievement.name[en ? 'en' : 'zh']}</b>
              </div>
              <span><Sparkles size={12} />{bannerAchievement.reward}</span>
            </button>
          )}

          {snapshot.notification && <div key={snapshot.notificationKey} className="ow-notification" aria-live="polite"><Sparkles size={16} />{snapshot.notification}</div>}

          <div className="ow-touch-controls">
            <div
              className="ow-joystick"
              onPointerDown={(event) => {
                stickPointer.current = event.pointerId;
                event.currentTarget.setPointerCapture(event.pointerId);
                updateStick(event);
              }}
              onPointerMove={updateStick}
              onPointerUp={stopStick}
              onPointerCancel={stopStick}
            ><span style={{ transform: `translate(${stick.x}px,${stick.y}px)` }} /></div>
            <div className="ow-touch-actions">
              <button onPointerDown={() => { if (target) gameRef.current?.openEntity(target.id); }}>{en ? 'Open' : '打开'}</button>
              <button onPointerDown={() => gameRef.current?.pressJump()}>{en ? 'Jump' : '跳'}</button>
              <button onPointerDown={() => gameRef.current?.setVirtualMove(0, 1)}>{en ? 'Dash' : '前进'}</button>
            </div>
          </div>
        </div>
      )}

      {!error && snapshot?.mapOpen && phase === 'playing' && (
        <div className="ow-overlay ow-map-overlay">
          <section className="ow-map-panel">
            <header>
              <div>
                <p className="ow-eyebrow">AURORA ATLAS / LIVE NAVIGATION</p>
                <h2>{en ? 'Site atlas' : '全站星图'}</h2>
                <span>{en ? 'Lit-up destinations can be opened from here. Anything else has to be walked to — or reached with stardust.' : '已点亮的去处可以直接打开；其余的要么自己走过去，要么花星尘跃迁。'}</span>
              </div>
              <button className="ow-icon-button" onClick={() => gameRef.current?.toggleMap()} aria-label={en ? 'Close the atlas' : '关闭星图'}><X /></button>
            </header>

            <div className="ow-map-search">
              <Search size={15} />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={en ? 'Search every destination…' : '搜索全站去处…'}
                aria-label={en ? 'Search destinations' : '搜索去处'}
              />
              {query && <button onClick={() => setQuery('')} aria-label={en ? 'Clear' : '清除'}><X size={14} /></button>}
            </div>

            {filtered ? (
              <div className="ow-map-grid">
                <article className="ow-map-card" style={{ '--district': '#79f7e7' } as React.CSSProperties}>
                  <div className="ow-map-card-top"><span>{`${filtered.length} ${en ? 'RESULTS' : '个结果'}`}</span></div>
                  <div className="ow-map-list">
                    {filtered.map((entity) => (
                      <EntryRow
                        key={entity.id}
                        entity={entity}
                        en={en}
                        visited={gameRef.current?.isVisited(entity.id) ?? false}
                        onTravel={travel}
                        onOpen={openEntity}
                      />
                    ))}
                    {filtered.length === 0 && <p className="ow-map-empty">{en ? 'Nothing matches that.' : '没有匹配的去处。'}</p>}
                  </div>
                </article>
              </div>
            ) : (
              <div className="ow-map-grid">
                {ZONES.map((item, index) => {
                  const progress = snapshot.zones[item.id];
                  return (
                    <article key={item.id} className="ow-map-card" style={{ '--district': item.cssColor } as React.CSSProperties}>
                      <div className="ow-map-card-top">
                        <span>{`${String(index + 1).padStart(2, '0')} / ${item.caption.split(' / ')[0]}`}</span>
                        <em>{progress.visited}/{progress.total}</em>
                      </div>
                      <h3>{item.label[en ? 'en' : 'zh']}</h3>
                      <p>{item.description[en ? 'en' : 'zh']}</p>
                      <div className="ow-map-list">
                        {ENTITIES_BY_ZONE[item.id].map((entity) => (
                          <EntryRow
                            key={entity.id}
                            entity={entity}
                            en={en}
                            visited={gameRef.current?.isVisited(entity.id) ?? false}
                            onTravel={travel}
                            onOpen={openEntity}
                          />
                        ))}
                      </div>
                      <div className="ow-map-card-actions">
                        <button onClick={() => travelZone(item.id)}>{en ? 'Travel here' : '抵达区域'}</button>
                        <button onClick={() => navigate(item.route)}>{en ? 'Original page' : '原页面'}<BookOpen size={14} /></button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
            <footer><span><i className="ow-legend-player" />{en ? 'You' : '你的位置'}</span><b>M / Esc {en ? 'close' : '关闭星图'}</b></footer>
          </section>
        </div>
      )}

      {!error && snapshot && phase === 'paused' && (
        <div className="ow-overlay">
          <section className="ow-modal ow-pause-modal">
            <p className="ow-eyebrow">CONNECTION SUSPENDED</p>
            <h2>{en ? 'Journey paused' : '旅程已暂停'}</h2>
            <p>{en ? 'Progress is saved in this browser.' : '进度已保存到本机浏览器。'}</p>
            <div className="ow-pause-stats">
              <span>{en ? 'Lit up' : '已点亮'} <b>{snapshot.visited}/{snapshot.total}</b></span>
              <span>{en ? 'Shards' : '星屑'} <b>{snapshot.shards}/{snapshot.shardsTotal}</b></span>
              <span>{en ? 'Solved' : '委托'} <b>{snapshot.solved}</b></span>
              <span>{en ? 'Time' : '旅程'} <b>{formatTime(snapshot.elapsed)}</b></span>
            </div>
            {difficultyPicker}
            <button className="ow-button ow-primary" onClick={() => gameRef.current?.resume()}><Play size={17} />{en ? 'Keep exploring' : '继续探索'}</button>
            <button className="ow-button ow-secondary" onClick={() => gameRef.current?.returnToTitle()}><RotateCcw size={17} />{en ? 'Back to the cover' : '回到旅程封面'}</button>
            <div className="ow-settings-row">
              <button onClick={() => gameRef.current?.toggleMute()}>{snapshot.muted ? <VolumeX /> : <Volume2 />}{snapshot.muted ? (en ? 'Unmute' : '开启声音') : (en ? 'Mute' : '静音')}</button>
              <button onClick={() => gameRef.current?.setQuality(snapshot.quality === 'high' ? 'low' : 'high')}><Settings2 />{snapshot.quality === 'high' ? (en ? 'Smooth quality' : '切换流畅画质') : (en ? 'Fine quality' : '切换精细画质')}</button>
            </div>
            <button className="ow-text-button" onClick={() => navigate('/')}><ArrowLeft size={15} />{en ? 'Save and return to the site' : '保存并返回传统网页'}</button>
          </section>
        </div>
      )}

      {!error && panelEntity && (
        <WorldPanel
          entity={panelEntity}
          onClose={closePanel}
          onOpen={openEntity}
          onTravel={travel}
        />
      )}

      {!error && shopOpen && snapshot && (
        <ShopPanel
          stardust={snapshot.stardust}
          upgrades={snapshot.upgrades}
          onBuy={buyUpgrade}
          onClose={() => setShopOpen(false)}
        />
      )}

      {!error && trialsOpen && snapshot && (
        <TrialsPanel
          upgrades={snapshot.upgrades}
          records={snapshot.trialRecords}
          onStart={startTrial}
          onClose={() => setTrialsOpen(false)}
        />
      )}

      {!error && achievementsOpen && snapshot && (
        <AchievementsPanel
          stats={snapshot.stats}
          unlocked={snapshot.achievements}
          onClose={() => setAchievementsOpen(false)}
        />
      )}

      {!snapshot && !error && <div className="ow-loading"><Gamepad2 /><span>{en ? 'Weaving the world…' : '正在编织整座世界…'}</span></div>}
    </div>
  );
}
