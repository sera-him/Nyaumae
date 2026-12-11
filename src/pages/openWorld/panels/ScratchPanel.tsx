import { useEffect, useRef, useState } from 'react';
import { CircleHelp, LoaderCircle, RotateCcw } from 'lucide-react';
import { SCRATCH_GAMES } from '@/game/openWorld/atlas';
import { useLocale } from '@/hooks/useLocale';

const DESKTOP_WIDTH = 1200;
const DESKTOP_HEIGHT = 650;
const scratchUrl = (id: number) => `https://www.haohaodada.com/new/Scratch3/index.html?id=${id}`;

export default function ScratchPanel({ scratchId }: { scratchId: string }) {
  const en = useLocale() === 'en';
  const meta = SCRATCH_GAMES.find((game) => game.id === scratchId);
  const hostRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<number>(0);
  const [scale, setScale] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [status, setStatus] = useState<'loading' | 'ready' | 'timeout' | 'offline'>(() => (
    typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'loading'
  ));

  const source = meta ? scratchUrl(meta.scratchId) : '';

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    const update = () => {
      const width = host.getBoundingClientRect().width;
      setScale(Math.min(1, Math.max(0.2, width / DESKTOP_WIDTH)));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(host);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    window.clearTimeout(timeoutRef.current);
    if (!source || !navigator.onLine) return undefined;
    timeoutRef.current = window.setTimeout(() => setStatus('timeout'), 15_000);
    return () => window.clearTimeout(timeoutRef.current);
  }, [reloadKey, source]);

  if (!meta) {
    return <p className="ow-panel-loading"><span>{en ? 'This machine is missing.' : '找不到这台机体。'}</span></p>;
  }

  const frameSrc = `${source}${source.includes('?') ? '&' : '?'}reload=${reloadKey}`;
  const failed = status === 'timeout' || status === 'offline';

  return (
    <div className="ow-scratch">
      <p className="ow-game-meta">
        <span style={{ color: meta.color }}>{meta.icon}</span>
        {en ? 'A Scratch mini-game by Case Accomplishment Apple, embedded right inside the world.' : '案达成苹果创作的 Scratch 小游戏，直接在世界内嵌入运行。'}
      </p>
      <div ref={hostRef} className="ow-scratch-host" style={{ height: `${DESKTOP_HEIGHT * scale}px` }}>
        {status === 'loading' && (
          <div className="ow-scratch-state">
            <LoaderCircle className="ow-spin" size={26} />
            <span>{en ? 'Loading the Scratch project…' : '正在加载 Scratch 项目…'}</span>
          </div>
        )}
        {failed && (
          <div className="ow-scratch-state">
            <CircleHelp size={26} />
            <span>{status === 'offline'
              ? (en ? 'Scratch cannot open while offline.' : '离线时无法打开 Scratch。')
              : (en ? 'Scratch took too long to load.' : 'Scratch 加载时间过长。')}</span>
            <button onClick={() => { setStatus(navigator.onLine ? 'loading' : 'offline'); setReloadKey((key) => key + 1); }}>
              <RotateCcw size={14} />{en ? 'Retry' : '重试'}
            </button>
          </div>
        )}
        <iframe
          key={reloadKey}
          src={frameSrc}
          title={meta.name[en ? 'en' : 'zh']}
          width={DESKTOP_WIDTH}
          height={DESKTOP_HEIGHT}
          style={{ transform: `scale(${scale})`, transformOrigin: 'top left', opacity: status === 'ready' ? 1 : 0 }}
          onLoad={() => { window.clearTimeout(timeoutRef.current); setStatus('ready'); }}
          allow="fullscreen"
        />
      </div>
    </div>
  );
}
