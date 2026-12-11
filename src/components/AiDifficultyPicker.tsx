import { L } from '@/lib/translations/manual';
import {
  AI_DIFFICULTIES,
  DEFAULT_AI_DIFFICULTY,
  aiDifficulty,
  normalizeAiDifficulty,
  type AiDifficultyLevel,
} from '@/game/ai/difficulty';

interface AiDifficultyPickerProps {
  readonly value: AiDifficultyLevel;
  readonly onChange: (level: AiDifficultyLevel) => void;
  readonly disabled?: boolean;
  readonly en?: boolean;
  readonly label?: string;
  readonly className?: string;
  readonly showDescription?: boolean;
  readonly showLabel?: boolean;
  readonly compact?: boolean;
}

/**
 * 五档 AI 难度选择器。刻意保持无框架依赖，方便放进各游戏自己的设置条。
 */
export function AiDifficultyPicker({
  value,
  onChange,
  disabled = false,
  en = false,
  label = 'AI 难度',
  className = '',
  showDescription = true,
  showLabel = true,
  compact = false,
}: AiDifficultyPickerProps) {
  const current = aiDifficulty(value);
  const currentLevel = normalizeAiDifficulty(value) || DEFAULT_AI_DIFFICULTY;

  return (
    <div className={className} data-ai-difficulty={currentLevel}>
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-[11px] font-medium text-white/60 select-none">
          {showLabel && (
            <>
              {L(label)}
              <span className="ml-1 text-white/35">{currentLevel}/5</span>
            </>
          )}
        </span>
        <div
          className="flex items-center gap-1 flex-wrap"
          role="group"
          aria-label={L(label)}
        >
          {AI_DIFFICULTIES.map((item) => {
            const active = item.level === currentLevel;
            return (
              <button
                key={item.level}
                type="button"
                disabled={disabled}
                aria-pressed={active}
                onClick={() => onChange(item.level)}
                title={en ? item.descriptionEn : item.description}
                className={`${compact ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1.5 text-[11px]'} rounded-md border font-medium transition-all disabled:opacity-40 disabled:cursor-not-allowed`}
                style={{
                  color: active ? '#0b1020' : 'rgba(255,255,255,.78)',
                  background: active ? item.color : 'rgba(255,255,255,.04)',
                  borderColor: active ? item.color : 'rgba(255,255,255,.14)',
                  boxShadow: active ? `0 0 0 2px ${item.color}33` : 'none',
                }}
              >
                <span className="font-mono mr-1 opacity-70">{item.level}</span>
                {en ? item.nameEn : item.name}
              </button>
            );
          })}
        </div>
      </div>
      {showDescription && (
        <p className="mt-1.5 text-[11px] leading-relaxed text-white/45">
          <span style={{ color: current.color }}>{en ? current.nameEn : current.name}</span>
          {' · '}
          {en ? current.descriptionEn : current.description}
        </p>
      )}
    </div>
  );
}

export default AiDifficultyPicker;
