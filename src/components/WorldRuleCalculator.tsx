import { useId, useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { WORLD_RULE_CALCULATOR_CONFIG_MAP } from '@/data/worldRuleCalculators';
import { evaluateWorldRule } from '@/lib/worldRuleCalculatorEngine';
import {
  WORLD_RULE_FIELD_ERROR,
  type RuleCalculationResult,
  type RuleValues,
} from '@/lib/worldRuleCalculatorTypes';

interface WorldRuleCalculatorProps {
  calculatorId: string;
  en: boolean;
}

function defaultsFor(calculatorId: string): RuleValues {
  const config = WORLD_RULE_CALCULATOR_CONFIG_MAP[calculatorId];
  if (!config) return {};
  return Object.fromEntries(config.fields.map((field) => [field.key, field.defaultValue]));
}

function invalidResult(): RuleCalculationResult {
  return {
    valid: false,
    metrics: [],
    errorZh: WORLD_RULE_FIELD_ERROR.zh,
    errorEn: WORLD_RULE_FIELD_ERROR.en,
  };
}

export default function WorldRuleCalculator({ calculatorId, en }: WorldRuleCalculatorProps) {
  const config = WORLD_RULE_CALCULATOR_CONFIG_MAP[calculatorId];
  const [values, setValues] = useState<RuleValues>(() => defaultsFor(calculatorId));
  const baseId = useId();

  const numericErrors = useMemo(() => {
    if (!config) return [];
    return config.fields
      .filter((field) => field.type === 'number')
      .filter((field) => {
        const raw = values[field.key] ?? '';
        if (raw.trim() === '') return true;
        const value = Number(raw);
        return !Number.isFinite(value)
          || (field.min !== undefined && value < field.min)
          || (field.max !== undefined && value > field.max);
      })
      .map((field) => field.key);
  }, [config, values]);

  const result = useMemo(() => {
    if (!config || numericErrors.length) return invalidResult();
    try {
      return evaluateWorldRule(calculatorId, values);
    } catch {
      return invalidResult();
    }
  }, [calculatorId, config, numericErrors, values]);

  if (!config) return null;

  const reset = () => setValues(defaultsFor(calculatorId));
  const update = (key: string, value: string) => setValues((current) => ({ ...current, [key]: value }));
  const errorText = en ? result.errorEn : result.errorZh;
  const title = en ? config.titleEn : config.titleZh;

  return (
    <section
      aria-label={title}
      data-calculator-id={calculatorId}
      className="mb-6 border-b border-[#00E5CC]/15 pb-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h4 className="text-base font-semibold text-nc-text">{title}</h4>
          <p className="mt-1 text-sm leading-relaxed text-nc-text-secondary">
            {en ? config.formulaEn : config.formulaZh}
          </p>
        </div>
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-[#00E5CC]/25 px-3 py-2 text-sm text-nc-text transition-colors hover:border-[#00E5CC]/55 hover:text-[#00E5CC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00E5CC]"
        >
          <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
          {en ? 'Restore example' : '恢复示例'}
        </button>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {config.fields.map((field) => {
          const fieldId = `${baseId}-${field.key}`;
          const hintId = `${fieldId}-hint`;
          const errorId = `${fieldId}-error`;
          const fieldInvalid = numericErrors.includes(field.key)
            || (!result.valid && field.type === 'text');
          const hint = en ? field.hintEn : field.hintZh;
          const fieldLabel = en ? field.labelEn : field.labelZh;
          const commonClass = [
            'mt-2 min-h-11 w-full rounded-lg border bg-[var(--aurora-brand-bg)] px-3 py-2',
            'text-base text-nc-text outline-none transition-colors',
            'focus-visible:ring-2 focus-visible:ring-[#00E5CC] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--aurora-brand-bg)]',
            fieldInvalid
              ? 'border-rose-400/70'
              : 'border-[#00E5CC]/20 hover:border-[#00E5CC]/45 focus:border-[#00E5CC]/60',
          ].join(' ');

          return (
            <div key={field.key} className="min-w-0">
              <label htmlFor={fieldId} className="text-sm font-medium text-nc-text">{fieldLabel}</label>
              {field.type === 'select' ? (
                <select
                  id={fieldId}
                  value={values[field.key] ?? field.defaultValue}
                  onChange={(event) => update(field.key, event.target.value)}
                  className={commonClass}
                  data-field-key={field.key}
                  aria-invalid={false}
                >
                  {field.options?.map((item) => (
                    <option key={item.value} value={item.value}>{en ? item.labelEn : item.labelZh}</option>
                  ))}
                </select>
              ) : (
                <input
                  id={fieldId}
                  type={field.type}
                  inputMode={field.type === 'number' ? 'decimal' : 'text'}
                  min={field.min}
                  max={field.max}
                  step={field.step}
                  value={values[field.key] ?? ''}
                  placeholder={en ? field.placeholderEn : field.placeholderZh}
                  onChange={(event) => update(field.key, event.target.value)}
                  aria-invalid={fieldInvalid}
                  aria-describedby={fieldInvalid ? errorId : hint ? hintId : undefined}
                  className={commonClass}
                  data-field-key={field.key}
                />
              )}
              {fieldInvalid && (
                <p id={errorId} className="mt-1 text-sm text-rose-400">
                  {en ? 'Invalid value. Check the allowed range or list format.' : '输入无效，请检查允许范围或列表格式。'}
                </p>
              )}
              {!fieldInvalid && hint && <p id={hintId} className="mt-1 text-sm text-nc-text-muted">{hint}</p>}
              {!fieldInvalid && field.type === 'number' && (
                <p className="sr-only">{en ? 'Range' : '允许范围'} {field.min} – {field.max}</p>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-5" role="status" aria-live="polite" aria-atomic="true" data-result-valid={result.valid}>
        {!result.valid ? (
          <p className="text-sm leading-relaxed text-rose-400">{errorText}</p>
        ) : (
          <>
            {result.status && (
              <p className={`text-base font-semibold leading-relaxed ${result.status.tone === 'pass' ? 'text-emerald-400' : result.status.tone === 'reject' ? 'text-rose-400' : 'text-[#FFD17A]'}`}>
                {en ? result.status.textEn : result.status.textZh}
              </p>
            )}
            {result.metrics.length > 0 && (
              <dl className={`grid gap-3 sm:grid-cols-2 ${result.status ? 'mt-4' : ''}`}>
                {result.metrics.map((item) => (
                  <div key={`${item.labelEn}-${item.labelZh}`} className="min-w-0 rounded-lg bg-white/[0.025] p-3">
                    <dt className="text-xs leading-relaxed text-nc-text-muted">{en ? item.labelEn : item.labelZh}</dt>
                    <dd className="mt-1 break-words font-mono text-base font-semibold text-nc-text">
                      {en ? item.valueEn ?? item.valueZh : item.valueZh}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </>
        )}
      </div>
    </section>
  );
}
