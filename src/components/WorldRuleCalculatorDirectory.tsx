import { Calculator } from 'lucide-react';
import { WORLD_RULE_CALCULATOR_CONFIG_MAP } from '@/data/worldRuleCalculators';
import { WORLD_RULE_CALCULATOR_PLACEMENTS } from '@/data/worldRuleCalculatorPlacements';

interface WorldRuleCalculatorDirectoryProps {
  en: boolean;
}

export default function WorldRuleCalculatorDirectory({ en }: WorldRuleCalculatorDirectoryProps) {
  const openCard = (cardId: string) => {
    const card = document.getElementById(cardId);
    if (!card) return;
    const toggle = card.querySelector<HTMLButtonElement>('button[aria-expanded]');
    if (toggle?.getAttribute('aria-expanded') === 'false') toggle.click();
    window.requestAnimationFrame(() => {
      card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  return (
    <details className="mb-8 rounded-2xl border border-[#00E5CC]/20 bg-[var(--aurora-brand-bg-raised)] p-4 sm:p-5">
      <summary className="min-h-11 cursor-pointer list-none text-sm font-semibold text-nc-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00E5CC]">
        <span className="inline-flex min-h-11 flex-wrap items-center gap-2">
          <Calculator className="h-4 w-4 text-[#00E5CC]" aria-hidden="true" />
          {en
            ? 'All interactive rule calculators (35 new + 10σ = 36 modules)'
            : '全部交互式规则计算器（35 个新增＋10σ，共 36 个模块）'}
          <span className="text-xs font-normal text-nc-text-muted">
            {en ? 'Click to open and jump to a card' : '点击展开目录并自动展开目标卡'}
          </span>
        </span>
      </summary>
      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {WORLD_RULE_CALCULATOR_PLACEMENTS.map((placement) => (
          <div key={placement.cardId} className="space-y-1.5">
            {placement.calculatorIds.map((id) => {
              const config = WORLD_RULE_CALCULATOR_CONFIG_MAP[id];
              if (!config) return null;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => openCard(placement.cardId)}
                  className="min-h-11 w-full cursor-pointer rounded-lg border border-[#00E5CC]/15 bg-[var(--aurora-brand-bg)] px-3 py-2 text-left text-sm leading-snug text-nc-text-secondary transition-colors hover:border-[#00E5CC]/45 hover:text-[#00E5CC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00E5CC]"
                >
                  {en ? config.titleEn : config.titleZh}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </details>
  );
}
