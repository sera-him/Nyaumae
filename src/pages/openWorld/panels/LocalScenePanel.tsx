import { useEffect } from 'react';
import { harborAction } from '@/game/openWorld/localScene/harbor';
import { useLocale } from '@/hooks/useLocale';
import type { LocalSceneEntry } from '@/game/openWorld/localScene/types';

interface LocalScenePanelProps {
  entry: LocalSceneEntry;
  onClose: () => void;
  active: boolean;
  onUse: () => void;
  onPortConnection?: () => void;
}

function Row({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <div className="ow-local-row">
      <b>{label}</b>
      <span>{value}</span>
    </div>
  );
}

/**
 * 本地场景预览面板。
 *
 * 只展示「候选设定」本身：来源与 canon 标记原样保留，不点亮、不给星尘、
 * 不写存档，也不提供任何目录式跳转——入口只有走到跟前按 E。
 */
export default function LocalScenePanel({ entry, onClose, active, onUse, onPortConnection }: LocalScenePanelProps) {
  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.stopPropagation(); onClose(); }
    };
    window.addEventListener('keydown', close, true);
    return () => window.removeEventListener('keydown', close, true);
  }, [onClose]);
  const action = harborAction(entry.id);
  const en = useLocale() === 'en';
  const labels = {
    gate: en ? ['Raise gate', 'Lower gate'] : ['抬起闸杆', '放下闸杆'],
    light: en ? ['Turn on', 'Turn off'] : ['点亮灯光', '关闭灯光'],
    sit: en ? ['Sit down', 'Stand up'] : ['坐下休息', '起身'],
  };
  return (
    <div className="ow-panel-backdrop" onMouseDown={onClose}>
      <section
        className="ow-panel ow-local-panel"
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={en ? 'Local scene preview' : '本地场景预览'}
      >
        <header className="ow-panel-head">
          <div className="ow-panel-title">
            <p className="ow-eyebrow">LOCAL SCENE PREVIEW / CANDIDATE</p>
            <h2>{entry.name}</h2>
          </div>
          <div className="ow-panel-actions">
            <span className="ow-local-badge">{en ? 'Preview' : '候选场景'}</span>
            <button className="ow-icon-button" onClick={onClose} aria-label={en ? 'Close' : '关闭'}>×</button>
          </div>
        </header>
        <div className="ow-panel-body">
          {action && (
            <button className="ow-button ow-primary" data-harbor-action={action} onClick={onUse}>
              {labels[action][Number(active)]}
            </button>
          )}
          {onPortConnection && <button className="ow-button ow-secondary" data-port-connection onClick={onPortConnection}>{en ? 'Connect to the actual Donghai port (provisional)' : '接驳至东海港原生实景（临时）'}</button>}
          <p className="ow-local-lead">
            {en
              ? 'Explore a possible scene. Visiting it leaves your progress unchanged.'
              : '这里展示的是尚未确定的场景构想。查看这些细节不会改变探索进度。'}
          </p>
          <Row label={en ? 'Theme' : '主题'} value={entry.theme} />
          <Row label={en ? 'Scene' : '所在场景'} value={entry.scene} />
          <Row label={en ? 'Appearance' : '外观 / 材质 / 尺寸'} value={entry.appearance} />
          <Row label={en ? 'Purpose' : '场景作用'} value={entry.purpose} />
        </div>
      </section>
    </div>
  );
}
