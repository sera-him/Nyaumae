import { useId, useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  calculateVeilDecision,
  formatVeilNumber,
} from '@/lib/veilDecisionCalculator';

interface VeilDecisionCalculatorProps {
  en: boolean;
}

const DEFAULT_SUPPORT = '55';
const DEFAULT_SIGMA = '0.3';

export default function VeilDecisionCalculator({ en }: VeilDecisionCalculatorProps) {
  const [supportInput, setSupportInput] = useState(DEFAULT_SUPPORT);
  const [sigmaInput, setSigmaInput] = useState(DEFAULT_SIGMA);
  const id = useId();
  const supportId = `${id}-support`;
  const sigmaId = `${id}-sigma`;
  const supportErrorId = `${id}-support-error`;
  const sigmaErrorId = `${id}-sigma-error`;
  const result = useMemo(
    () => calculateVeilDecision(supportInput, sigmaInput),
    [supportInput, sigmaInput],
  );

  const text = {
    title: en ? 'Interactive 10σ passage calculator' : '10σ 通过条件计算器',
    description: en
      ? 'Enter percentages as percentage points. The rule uses a strict greater-than comparison.'
      : '所有数值均按百分点输入；通过条件使用严格大于号。',
    support: en ? 'Predicted support P̂ (%)' : '预测支持率 P̂（%）',
    sigma: en ? 'Prediction-error σ (percentage points)' : '预测误差标准差 σ（百分点）',
    range: en ? 'Enter a number from 0 to 100.' : '请输入 0 至 100 之间的有效数字。',
    sigmaHint: en ? 'Example: 0.3 means σ = 0.3%.' : '例如输入 0.3，表示 σ = 0.3%。',
    reset: en ? 'Restore passing example' : '恢复通过示例',
    formula: en ? 'Pass condition: P̂ > 50% + 10σ' : '通过条件：P̂ > 50% + 10σ',
    invalid: en ? 'Enter two valid values to see the result.' : '输入两个有效数值后即可查看判定结果。',
    pass: en ? 'PASS' : '通过',
    reject: en ? 'REJECTED' : '否决',
    threshold: en ? 'Passing threshold' : '通过门槛',
    margin: en ? 'Margin' : '与门槛之差',
    points: en ? 'percentage points' : '个百分点',
    equal: en
      ? 'Support equals the threshold and therefore does not satisfy the strict greater-than condition.'
      : '支持率恰好等于门槛，不满足严格大于条件。',
    impossible: en
      ? 'The threshold exceeds 100%, so no valid support rate can pass.'
      : '门槛已超过 100%，任何有效支持率都无法通过。',
  };

  const reset = () => {
    setSupportInput(DEFAULT_SUPPORT);
    setSigmaInput(DEFAULT_SIGMA);
  };

  const inputClass = (invalid: boolean) => [
    'mt-2 min-h-11 w-full rounded-lg border bg-[var(--aurora-brand-bg)] px-3 py-2',
    'font-mono text-base text-nc-text outline-none transition-colors',
    'focus-visible:ring-2 focus-visible:ring-[#00E5CC] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--aurora-brand-bg)]',
    invalid
      ? 'border-rose-400/70'
      : 'border-[#00E5CC]/20 hover:border-[#00E5CC]/45 focus:border-[#00E5CC]/60',
  ].join(' ');

  let resultText = text.invalid;
  const colon = en ? ': ' : '：';
  const semicolon = en ? '; ' : '；';
  const period = en ? '.' : '。';
  if (result.valid && result.threshold !== null && result.margin !== null) {
    const threshold = formatVeilNumber(result.threshold);
    const margin = formatVeilNumber(Math.abs(result.margin));
    const sentenceEnd = en ? '. ' : '。';
    if (result.threshold > 100) {
      resultText = `${text.reject}${colon}${text.threshold} ${threshold}%${sentenceEnd}${text.impossible}`;
    } else if (Math.abs(result.margin) < 1e-12) {
      resultText = `${text.reject}${colon}${text.threshold} ${threshold}%${sentenceEnd}${text.equal}`;
    } else {
      const status = result.passes ? text.pass : text.reject;
      resultText = `${status}${colon}${text.threshold} ${threshold}%${semicolon}${text.margin} ${result.margin > 0 ? '+' : '−'}${margin} ${text.points}${period}`;
    }
  }

  return (
    <section aria-label={text.title} className="border-b border-[#00E5CC]/15 pb-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h4 className="text-base font-semibold text-nc-text">{text.title}</h4>
          <p className="mt-1 text-sm leading-relaxed text-nc-text-secondary">{text.description}</p>
        </div>
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-[#00E5CC]/25 px-3 py-2 text-sm text-nc-text transition-colors hover:border-[#00E5CC]/55 hover:text-[#00E5CC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00E5CC]"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          {text.reset}
        </button>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={supportId} className="text-sm font-medium text-nc-text">{text.support}</label>
          <input
            id={supportId}
            type="number"
            inputMode="decimal"
            min="0"
            max="100"
            step="0.1"
            value={supportInput}
            onChange={(event) => setSupportInput(event.target.value)}
            aria-invalid={result.supportError}
            aria-describedby={result.supportError ? supportErrorId : undefined}
            className={inputClass(result.supportError)}
          />
          {result.supportError && <p id={supportErrorId} className="mt-1 text-sm text-rose-400">{text.range}</p>}
        </div>
        <div>
          <label htmlFor={sigmaId} className="text-sm font-medium text-nc-text">{text.sigma}</label>
          <input
            id={sigmaId}
            type="number"
            inputMode="decimal"
            min="0"
            max="100"
            step="0.1"
            value={sigmaInput}
            onChange={(event) => setSigmaInput(event.target.value)}
            aria-invalid={result.sigmaError}
            aria-describedby={result.sigmaError ? sigmaErrorId : `${id}-sigma-hint`}
            className={inputClass(result.sigmaError)}
          />
          <p id={result.sigmaError ? sigmaErrorId : `${id}-sigma-hint`} className={`mt-1 text-sm ${result.sigmaError ? 'text-rose-400' : 'text-nc-text-muted'}`}>
            {result.sigmaError ? text.range : text.sigmaHint}
          </p>
        </div>
      </div>

      <div className="mt-5" role="status" aria-live="polite" aria-atomic="true">
        <p className="font-mono text-sm text-nc-text-secondary">{text.formula}</p>
        <p className={`mt-2 text-base font-semibold leading-relaxed ${result.valid ? (result.passes ? 'text-emerald-400' : 'text-rose-400') : 'text-nc-text-secondary'}`}>
          {resultText}
        </p>
      </div>
    </section>
  );
}
