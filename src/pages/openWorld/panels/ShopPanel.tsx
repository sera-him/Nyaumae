import { Check, Lock, Sparkles } from 'lucide-react';
import { UPGRADES, upgradeBlocker } from '@/game/openWorld/progression';
import type { UpgradeId } from '@/game/openWorld/types';
import { useLocale } from '@/hooks/useLocale';

interface ShopPanelProps {
  stardust: number;
  upgrades: UpgradeId[];
  onBuy: (id: UpgradeId) => void;
  onClose: () => void;
}

export default function ShopPanel({ stardust, upgrades, onBuy, onClose }: ShopPanelProps) {
  const en = useLocale() === 'en';
  const owned = new Set(upgrades);

  return (
    <div className="ow-panel-backdrop" onMouseDown={onClose}>
      <section
        className="ow-panel ow-shop"
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={en ? 'Stardust workshop' : '星尘工坊'}
      >
        <header className="ow-panel-head">
          <div className="ow-panel-title">
            <p className="ow-eyebrow">STARDUST / WORKSHOP</p>
            <h2>{en ? 'Stardust workshop' : '星尘工坊'}</h2>
          </div>
          <div className="ow-panel-actions">
            <span className="ow-shop-balance"><Sparkles size={14} />{stardust}</span>
            <button className="ow-icon-button" onClick={onClose} aria-label={en ? 'Close' : '关闭'}>×</button>
          </div>
        </header>
        <div className="ow-panel-body">
          <p className="ow-shop-lead">
            {en
              ? 'Spend stardust on permanent upgrades. Stardust comes from lighting up destinations, collecting shards, solving commissions and catching meteors.'
              : '用星尘兑换永久能力。星尘来自点亮去处、收集星屑、完成委托与捕获流星。'}
          </p>
          <div className="ow-shop-list">
            {UPGRADES.map((upgrade) => {
              const blocker = upgradeBlocker(owned, stardust, upgrade);
              const isOwned = owned.has(upgrade.id);
              return (
                <article key={upgrade.id} className={`ow-shop-item ${isOwned ? 'is-owned' : blocker ? 'is-locked' : 'is-ready'}`}>
                  <div>
                    <h3>{upgrade.name[en ? 'en' : 'zh']}</h3>
                    <p>{upgrade.effect[en ? 'en' : 'zh']}</p>
                  </div>
                  {isOwned ? (
                    <span className="ow-shop-owned"><Check size={14} />{en ? 'Owned' : '已拥有'}</span>
                  ) : (
                    <button
                      className="ow-shop-buy"
                      disabled={Boolean(blocker)}
                      onClick={() => onBuy(upgrade.id)}
                    >
                      {blocker ? <><Lock size={13} />{blocker[en ? 'en' : 'zh']}</> : <><Sparkles size={13} />{upgrade.cost}</>}
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
