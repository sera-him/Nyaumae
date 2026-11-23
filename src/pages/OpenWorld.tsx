import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { useNavigate } from 'react-router';
import { ArrowLeft, ArrowRight, BookOpen, Check, Compass, Gamepad2, Heart, Map, Pause, Play, RotateCcw, Settings2, Shield, Sparkles, Volume2, VolumeX, X, Zap } from 'lucide-react';
import { startOpenWorld, stopOpenWorld } from '@/game/openWorld/boot';
import type { OpenWorldGame } from '@/game/openWorld/game';
import { DISTRICTS, DISTRICT_BY_ID } from '@/game/openWorld/content';
import type { GameSnapshot } from '@/game/openWorld/types';
import './OpenWorld.css';

function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remaining = Math.floor(seconds % 60);
  return `${String(minutes).padStart(2, '0')}:${String(remaining).padStart(2, '0')}`;
}

export default function OpenWorld() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<OpenWorldGame | null>(null);
  const navigate = useNavigate();
  const [snapshot, setSnapshot] = useState<GameSnapshot | null>(null);
  const [error, setError] = useState('');
  const [stick, setStick] = useState({ x: 0, y: 0 });
  const stickPointer = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      gameRef.current = startOpenWorld(canvas, {
        onSnapshot: setSnapshot,
        onNavigate: (route) => navigate(route),
      });
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : '当前浏览器无法建立三维世界';
      queueMicrotask(() => {
        if (canvasRef.current === canvas) setError(message);
      });
    }
    return () => {
      stopOpenWorld();
      gameRef.current = null;
    };
  }, [navigate]);

  const phase = snapshot?.phase ?? 'title';
  const currentDistrict = snapshot?.currentDistrict === 'hub' || !snapshot ? null : DISTRICT_BY_ID[snapshot.currentDistrict];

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

  return (
    <div className="open-world-page" data-game-state={phase}>
      <canvas ref={canvasRef} id="game-canvas" className="open-world-canvas" aria-label="Neural Connection 三维开放世界" />
      <div className="open-world-vignette" aria-hidden="true" />
      <div className="open-world-grain" aria-hidden="true" />

      {error && (
        <section className="ow-modal ow-error" role="alert">
          <Compass size={34} />
          <p className="ow-eyebrow">RENDERER OFFLINE</p>
          <h1>暂时无法进入三维世界</h1>
          <p>{error}</p>
          <button className="ow-button ow-primary" onClick={() => navigate('/')}><ArrowLeft size={17} />返回原网页</button>
        </section>
      )}

      {!error && phase === 'title' && (
        <div className="ow-title-screen">
          <header className="ow-title-brand"><span className="ow-brand-mark">N</span><span>NEURAL CONNECTION<small>AURORA ATLAS / OPEN WORLD</small></span></header>
          <main className="ow-title-copy">
            <p className="ow-eyebrow"><span /> AN ENTIRE WEBSITE, REIMAGINED</p>
            <h1>让每一次连接，<br /><em>成为一座世界。</em></h1>
            <p className="ow-title-lead">穿越星界馆与八个内容区域，收集散落的记忆碎片，净化噪声，重新点亮中央神经核心。</p>
            <div className="ow-title-actions">
              {snapshot?.hasSave && <button className="ow-button ow-primary ow-large" onClick={() => gameRef.current?.continueSaved()}><Play size={19} fill="currentColor" />继续旅程<span>读取本机进度</span></button>}
              <button className={`ow-button ow-large ${snapshot?.hasSave ? 'ow-secondary' : 'ow-primary'}`} onClick={() => gameRef.current?.startNew()}><Sparkles size={19} />{snapshot?.hasSave ? '新的旅程' : '进入开放世界'}<span>{snapshot?.hasSave ? '覆盖当前进度' : '按 Space 也可以开始'}</span></button>
            </div>
            <div className="ow-title-controls"><span><b>WASD</b> 移动</span><span><b>右键拖动</b> 视角</span><span><b>Space</b> 脉冲</span><span><b>Shift</b> 冲刺</span><span><b>E</b> 互动</span></div>
          </main>
          <aside className="ow-title-worlds">
            <p>08 DESTINATIONS / ONE CONNECTED WORLD</p>
            <div>{DISTRICTS.map((district, index) => <span key={district.id} style={{ '--district': district.cssColor } as React.CSSProperties}><b>{String(index + 1).padStart(2, '0')}</b>{district.label}</span>)}</div>
          </aside>
          <button className="ow-title-back" onClick={() => navigate('/')}><ArrowLeft size={16} />返回传统网页</button>
          <div className="ow-title-foot">PROCEDURAL 3D WORLD · LOCAL SAVE · SYNTHESIZED AUDIO</div>
        </div>
      )}

      {!error && snapshot && (phase === 'playing' || phase === 'paused') && (
        <div className="ow-hud">
          <div className="ow-hud-top-left">
            <div className="ow-hud-brand"><span className="ow-brand-mark">N</span><div><b>NEURAL CONNECTION</b><small>{currentDistrict ? currentDistrict.caption : 'AURORA ATLAS / CENTRAL HUB'}</small></div></div>
            <div className="ow-location"><Compass size={15} /><span>{currentDistrict?.label ?? '星界馆 · 中央枢纽'}</span></div>
          </div>
          <div className="ow-objective"><small>NEURAL RESTORATION</small><b>同步区域信标 <em>{snapshot.synced}</em> / 8</b><div>{DISTRICTS.map((district) => <span key={district.id} className={snapshot.districts.find((item) => item.id === district.id)?.synced ? 'active' : ''} style={{ '--district': district.cssColor } as React.CSSProperties} />)}</div></div>
          <div className="ow-hud-actions">
            <button onClick={() => gameRef.current?.toggleMute()} aria-label={snapshot.muted ? '开启声音' : '静音'}>{snapshot.muted ? <VolumeX /> : <Volume2 />}</button>
            <button onClick={() => gameRef.current?.setQuality(snapshot.quality === 'high' ? 'low' : 'high')} aria-label="切换画质" title={`当前${snapshot.quality === 'high' ? '高' : '低'}画质`}><Settings2 /></button>
            <button onClick={() => gameRef.current?.toggleMap()} aria-label="打开星图"><Map /></button>
            <button onClick={() => gameRef.current?.pause()} aria-label="暂停游戏"><Pause /></button>
          </div>

          <div className="ow-minimap" aria-label="区域小地图">
            <div className="ow-minimap-ring" />
            {DISTRICTS.map((district) => {
              const progress = snapshot.districts.find((item) => item.id === district.id);
              return <span key={district.id} className={`ow-map-district ${progress?.synced ? 'synced' : ''}`} style={{ left: `${50 + district.x / 2.2}%`, top: `${50 + district.z / 2.2}%`, '--district': district.cssColor } as React.CSSProperties} title={district.label} />;
            })}
            <span className="ow-map-player" style={{ left: `${50 + snapshot.playerX / 2.2}%`, top: `${50 + snapshot.playerZ / 2.2}%`, transform: `translate(-50%,-50%) rotate(${-snapshot.yaw}rad)` }} />
          </div>

          <div className="ow-vitals">
            <div className="ow-vital-heading"><Heart size={15} /><span>稳定度</span><b>{Math.ceil(snapshot.health)} / {snapshot.maxHealth}</b></div>
            <div className="ow-bar ow-health"><i style={{ width: `${Math.max(0, snapshot.health / snapshot.maxHealth * 100)}%` }} /></div>
            <div className="ow-vital-heading"><Zap size={15} /><span>共鸣能量</span><b>{Math.floor(snapshot.energy)}</b></div>
            <div className="ow-bar ow-energy"><i style={{ width: `${snapshot.energy}%` }} /></div>
            <div className="ow-resources"><span><Sparkles size={14} />灵感 <b>{snapshot.inspiration}</b></span><span>碎片 <b>{snapshot.collected}/{snapshot.totalShards}</b></span><span>{formatTime(snapshot.elapsed)}</span></div>
          </div>

          <div className="ow-controls-hint"><span>WASD 移动</span><span>Space 脉冲</span><span>Shift 冲刺</span><span>E 互动</span><span>M 星图</span></div>
          {snapshot.prompt && <div className="ow-interaction"><span>{snapshot.prompt.startsWith('E ') ? 'E' : '✦'}</span><b>{snapshot.prompt.replace(/^E\s*/, '')}</b></div>}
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
            <div className="ow-touch-actions"><button onPointerDown={() => gameRef.current?.action('pulse')}>脉冲</button><button onPointerDown={() => gameRef.current?.action('dash')}>冲刺</button><button onPointerDown={() => gameRef.current?.action('interact')}>互动</button></div>
          </div>
        </div>
      )}

      {!error && snapshot?.mapOpen && phase === 'playing' && (
        <div className="ow-overlay ow-map-overlay">
          <section className="ow-map-panel">
            <header><div><p className="ow-eyebrow">AURORA ATLAS / LIVE NAVIGATION</p><h2>神经星图</h2><span>点击已同步区域可快速抵达；所有原网页入口始终开放。</span></div><button className="ow-icon-button" onClick={() => gameRef.current?.toggleMap()} aria-label="关闭星图"><X /></button></header>
            <div className="ow-map-grid">
              {DISTRICTS.map((district, index) => {
                const progress = snapshot.districts.find((item) => item.id === district.id)!;
                return <article key={district.id} className={`ow-map-card ${progress.synced ? 'synced' : ''}`} style={{ '--district': district.cssColor } as React.CSSProperties}>
                  <div className="ow-map-card-top"><span>{String(index + 1).padStart(2, '0')} / {district.caption.split(' / ')[0]}</span>{progress.synced ? <Check size={17} /> : <Compass size={17} />}</div>
                  <h3>{district.label}</h3><p>{district.description}</p>
                  <div className="ow-map-progress"><span>碎片 {progress.collected}/3</span><span>{progress.synced ? '信标已同步' : `噪声 ${progress.enemies}`}</span></div>
                  <div className="ow-map-card-actions"><button disabled={!progress.synced} onClick={() => gameRef.current?.teleport(district.id)}>{progress.synced ? '快速抵达' : '尚未同步'}<ArrowRight size={14} /></button><button onClick={() => navigate(district.route)}>原页面<BookOpen size={14} /></button></div>
                </article>;
              })}
            </div>
            <footer><span><i className="ow-legend-player" />你的位置</span><span><i className="ow-legend-synced" />已同步区域</span><b>M / Esc 关闭星图</b></footer>
          </section>
        </div>
      )}

      {!error && snapshot && phase === 'paused' && (
        <div className="ow-overlay">
          <section className="ow-modal ow-pause-modal">
            <p className="ow-eyebrow">CONNECTION SUSPENDED</p><h2>旅程已暂停</h2><p>世界和噪声都已冻结，进度已保存到本机浏览器。</p>
            <div className="ow-pause-stats"><span>已同步 <b>{snapshot.synced}/8</b></span><span>碎片 <b>{snapshot.collected}/24</b></span><span>旅程 <b>{formatTime(snapshot.elapsed)}</b></span></div>
            <button className="ow-button ow-primary" onClick={() => gameRef.current?.resume()}><Play size={17} />继续探索</button>
            <button className="ow-button ow-secondary" onClick={() => gameRef.current?.restartCheckpoint()}><RotateCcw size={17} />从星界馆检查点恢复</button>
            <div className="ow-settings-row"><button onClick={() => gameRef.current?.toggleMute()}>{snapshot.muted ? <VolumeX /> : <Volume2 />}{snapshot.muted ? '开启声音' : '静音'}</button><button onClick={() => gameRef.current?.setQuality(snapshot.quality === 'high' ? 'low' : 'high')}><Settings2 />{snapshot.quality === 'high' ? '切换流畅画质' : '切换精细画质'}</button></div>
            <button className="ow-text-button" onClick={() => navigate('/')}><ArrowLeft size={15} />保存并返回传统网页</button>
          </section>
        </div>
      )}

      {!error && snapshot && phase === 'victory' && (
        <div className="ow-overlay ow-victory-overlay">
          <section className="ow-modal ow-result-modal">
            <div className="ow-result-icon"><Sparkles /></div><p className="ow-eyebrow">NEURAL CORE RESTORED</p><h2>世界，再次连接。</h2><p>八座信标共同点亮星界馆。故事、角色、知识与游戏不再是孤立页面，而是你亲自修复的完整宇宙。</p>
            <div className="ow-result-stats"><div><small>修复用时</small><b>{formatTime(snapshot.elapsed)}</b></div><div><small>记忆碎片</small><b>{snapshot.collected} / 24</b></div><div><small>最佳记录</small><b>{snapshot.bestTime ? formatTime(snapshot.bestTime) : '—'}</b></div></div>
            <button className="ow-button ow-primary" onClick={() => gameRef.current?.continueAfterVictory()}><Compass size={17} />继续自由探索</button>
            <button className="ow-button ow-secondary" onClick={() => gameRef.current?.startNew()}><RotateCcw size={17} />开始新的旅程</button>
            <button className="ow-text-button" onClick={() => navigate('/')}><ArrowLeft size={15} />带着进度返回网页</button>
          </section>
        </div>
      )}

      {!error && snapshot && phase === 'gameover' && (
        <div className="ow-overlay ow-gameover-overlay">
          <section className="ow-modal ow-result-modal">
            <div className="ow-result-icon danger"><Shield /></div><p className="ow-eyebrow">SIGNAL LOST</p><h2>连接暂时中断</h2><p>噪声击散了你的稳定形态，但已同步区域、收集碎片和净化进度仍然保留。</p>
            <div className="ow-result-stats"><div><small>已同步</small><b>{snapshot.synced} / 8</b></div><div><small>已收集</small><b>{snapshot.collected} / 24</b></div><div><small>灵感</small><b>{snapshot.inspiration}</b></div></div>
            <button className="ow-button ow-primary" onClick={() => gameRef.current?.restartCheckpoint()}><RotateCcw size={17} />从检查点重试</button>
            <button className="ow-button ow-secondary" onClick={() => gameRef.current?.returnToTitle()}><ArrowLeft size={17} />返回旅程封面</button>
          </section>
        </div>
      )}

      {!snapshot && !error && <div className="ow-loading"><Gamepad2 /><span>正在编织星界馆与八个区域…</span></div>}
    </div>
  );
}
