import { useState } from 'react';
import { useLocale } from '@/hooks/useLocale';
import { WORLD_RULE_CALCULATOR_CONFIGS as rules } from '@/data/worldRuleCalculators';
import WorldRuleCalculator from '@/components/WorldRuleCalculator';

export default function RuleLab() {
  const en = useLocale() === 'en';
  const [id, select] = useState(rules[0].id);
  return (
    <div className="mx-auto max-w-3xl p-4">
      <label className="block text-sm">
        {en ? 'Choose a rule' : '选择试算规则'}
        <select className="mt-2 block w-full rounded-xl border border-slate-500 bg-slate-900 p-3 text-white"
          value={id} onChange={event => select(event.target.value)}>
          {rules.map(rule => <option key={rule.id} value={rule.id}>{en ? rule.titleEn : rule.titleZh}</option>)}
        </select>
      </label>
      <WorldRuleCalculator key={id} calculatorId={id} en={en} />
    </div>
  );
}
