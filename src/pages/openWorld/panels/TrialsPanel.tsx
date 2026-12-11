import { Flag, Lock, Play, Sparkles } from 'lucide-react';
import { TRIAL_COURSES, trialBlocker } from '@/game/openWorld/trials';
import type { TrialRecord, UpgradeId } from '@/game/openWorld/types';
import { useLocale } from '@/hooks/useLocale';

interface TrialsPanelProps {
  upgrades: UpgradeId[];
  records: Record<string, TrialRecord>;
  onStart: (id: string) => void;
  onClose: () => void;
}

const MEDAL_LABEL: Record<string, { zh: string; en: string }> = {
  gold: { zh: '金牌', en: 'Gold' },
  silver: { zh: '银牌', en: 'Silver' },
  bronze: { zh: '铜牌', en: 'Bronze' },
  none: { zh: '完赛', en: 'Finished' },
};

export default function TrialsPanel({ upgrades, records, onStart, onClose }: TrialsPanelProps) {
  const en = useLocale() === 'en';
  const owned = new Set(upgrades);

  return (
    <div className="ow-panel-backdrop" onMouseDown={onClose}>
      <section
        className="ow-panel ow-trials"
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={en ? 'Time trials' : '竞速赛道'}
      >
        <header className="ow-panel-head">
          <div className="ow-panel-title">
            <p className="ow-eyebrow">TIME TRIALS / {TRIAL_COURSES.length} COURSES</p>
            <h2>{en ? 'Time trials' : '竞速赛道'}</h2>
          </div>
          <div className="ow-panel-actions">
            <button className="ow-icon-button" onClick={onClose} aria-label={en ? 'Close' : '关闭'}>×</button>
          </div>
        </header>
        <div className="ow-panel-body">
          <p className="ow-shop-lead">
            {en
              ? 'Pass every gate in order. A medal pays out once — beat your own medal and you are paid the difference. Press X to abandon a run.'
              : '按顺序穿过每一道光门。奖牌只发一次，刷新自己的奖牌会补发差额。途中按 X 可以放弃本轮。'}
          </p>
          <div className="ow-shop-list">
            {TRIAL_COURSES.map((course) => {
              const blocker = trialBlocker(course, owned);
              const record = records[course.id];
              return (
                <article key={course.id} className={`ow-shop-item ${blocker ? 'is-locked' : 'is-ready'} ow-trial-item`}>
                  <div>
                    <h3><Flag size={13} />{course.name[en ? 'en' : 'zh']}</h3>
                    <p>{course.blurb[en ? 'en' : 'zh']}</p>
                    <div className="ow-trial-par">
                      <span className="is-gold">{en ? 'Gold' : '金'} ≤ {course.par.gold}s</span>
                      <span className="is-silver">{en ? 'Silver' : '银'} ≤ {course.par.silver}s</span>
                      <span className="is-bronze">{en ? 'Bronze' : '铜'} ≤ {course.par.bronze}s</span>
                      <span>{course.gates.length} {en ? 'gates' : '道门'} · {course.length} m</span>
                    </div>
                    {record && (
                      <div className="ow-trial-best">
                        <b>{MEDAL_LABEL[record.medal][en ? 'en' : 'zh']}</b>
                        <span>{record.time.toFixed(1)}s</span>
                        {record.medal !== 'none' && <em><Sparkles size={11} />{course.reward[record.medal]}</em>}
                      </div>
                    )}
                  </div>
                  <button className="ow-shop-buy" disabled={Boolean(blocker)} onClick={() => onStart(course.id)}>
                    {blocker ? <><Lock size={13} />{blocker[en ? 'en' : 'zh']}</> : <><Play size={13} />{en ? 'Start' : '开跑'}</>}
                  </button>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
