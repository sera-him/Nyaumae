import { Award, Check, Sparkles } from 'lucide-react';
import { ACHIEVEMENTS, achievementRatio } from '@/game/openWorld/achievements';
import type { AchievementStats } from '@/game/openWorld/achievements';
import { useLocale } from '@/hooks/useLocale';

interface AchievementsPanelProps {
  stats: AchievementStats;
  unlocked: string[];
  onClose: () => void;
}

export default function AchievementsPanel({ stats, unlocked, onClose }: AchievementsPanelProps) {
  const en = useLocale() === 'en';
  const owned = new Set(unlocked);

  return (
    <div className="ow-panel-backdrop" onMouseDown={onClose}>
      <section
        className="ow-panel ow-achievements"
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={en ? 'Achievements' : '成就'}
      >
        <header className="ow-panel-head">
          <div className="ow-panel-title">
            <p className="ow-eyebrow">ACHIEVEMENTS / {unlocked.length} OF {ACHIEVEMENTS.length}</p>
            <h2>{en ? 'Achievements' : '成就'}</h2>
          </div>
          <div className="ow-panel-actions">
            <button className="ow-icon-button" onClick={onClose} aria-label={en ? 'Close' : '关闭'}>×</button>
          </div>
        </header>
        <div className="ow-panel-body">
          <p className="ow-shop-lead">
            {en
              ? 'Every achievement pays out stardust the moment it unlocks. Progress is read live from your journey.'
              : '每项成就解锁的当场就发放星尘。进度直接读取你当前的旅程数据。'}
          </p>
          <div className="ow-achievement-list">
            {ACHIEVEMENTS.map((item) => {
              const done = owned.has(item.id);
              const ratio = done ? 1 : achievementRatio(item, stats);
              const value = Math.min(item.target, item.progress(stats));
              return (
                <article key={item.id} className={`ow-achievement ${done ? 'is-owned' : ''}`}>
                  <div className="ow-achievement-icon">{done ? <Check size={14} /> : <Award size={14} />}</div>
                  <div className="ow-achievement-main">
                    <h3>{item.name[en ? 'en' : 'zh']}</h3>
                    <p>{item.note[en ? 'en' : 'zh']}</p>
                    <div className="ow-bar ow-achievement-bar"><i style={{ width: `${ratio * 100}%` }} /></div>
                  </div>
                  <div className="ow-achievement-side">
                    <span className="ow-achievement-reward"><Sparkles size={12} />{item.reward}</span>
                    <small>{done ? (en ? 'Unlocked' : '已解锁') : `${value} / ${item.target}`}</small>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
