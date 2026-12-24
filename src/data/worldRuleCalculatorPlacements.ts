export interface WorldRuleCalculatorPlacement {
  cardId: string;
  calculatorIds: string[];
}

export const WORLD_RULE_CALCULATOR_PLACEMENTS: WorldRuleCalculatorPlacement[] = [
  { cardId: 'setting-p2r', calculatorIds: ['p2r'] },
  { cardId: 'setting-importance-score', calculatorIds: ['importance'] },
  { cardId: 'setting-external-goodness-test', calculatorIds: ['externalGoodness'] },
  { cardId: 'setting-nyaumae-era', calculatorIds: ['nyaumaeEra'] },
  { cardId: 'setting-sacrifice', calculatorIds: ['sacrificeRisk'] },
  { cardId: 'setting-ark-admission', calculatorIds: ['arkAdmission'] },
  { cardId: 'setting-glove-charter', calculatorIds: ['glove'] },
  { cardId: 'setting-city-asset-reset', calculatorIds: ['cityResetProbability', 'cityResetAllocation'] },
  { cardId: 'setting-citizen-level', calculatorIds: ['citizenUpgrade'] },
  { cardId: 'setting-age-digit-titles', calculatorIds: ['ageDigit'] },
  { cardId: 'setting-elder-system', calculatorIds: ['elderDevelopment'] },
  { cardId: 'setting-fundraising', calculatorIds: ['fundraising'] },
  { cardId: 'setting-db-pcf', calculatorIds: ['dbPcf'] },
  { cardId: 'setting-welfare-double-standard-test', calculatorIds: ['welfareTest'] },
  { cardId: 'setting-tax-rate-mechanism-v1', calculatorIds: ['taxV1'] },
  { cardId: 'setting-self-chosen-age', calculatorIds: ['selfChosenAge'] },
  { cardId: 'setting-age-opt-in', calculatorIds: ['ageOptIn'] },
  { cardId: 'setting-parent-paying-law', calculatorIds: ['parentPaying'] },
  { cardId: 'setting-teacher-voting', calculatorIds: ['teacherVoting'] },
  { cardId: 'setting-school-seat-trading', calculatorIds: ['schoolSeatTrading'] },
  { cardId: 'setting-swing-scheduling', calculatorIds: ['swingLottery', 'swingStride'] },
  { cardId: 'setting-winter-break', calculatorIds: ['winterBreak'] },
  { cardId: 'setting-ai-energy', calculatorIds: ['aiEnergy'] },
  { cardId: 'setting-combat-skill-costs', calculatorIds: ['combat'] },
  { cardId: 'setting-sentencing', calculatorIds: ['sentencingBuyout'] },
  { cardId: 'setting-sentencing-range', calculatorIds: ['sentencingRange'] },
  { cardId: 'setting-hate-score', calculatorIds: ['hateScore'] },
  { cardId: 'setting-victim-capped-penalty', calculatorIds: ['victimCap'] },
  { cardId: 'setting-regulation', calculatorIds: ['regulationMonotonic', 'regulationStartLine'] },
  { cardId: 'setting-concentric-circles', calculatorIds: ['concentricMonotonic'] },
  { cardId: 'setting-nyaumae-law', calculatorIds: ['nyaumaeLaw'] },
  { cardId: 'setting-six-districts', calculatorIds: ['sixDistricts'] },
];
