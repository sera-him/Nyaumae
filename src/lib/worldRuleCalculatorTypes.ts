export type RuleFieldType = 'number' | 'select' | 'text';
export type RuleValues = Record<string, string>;

export interface RuleFieldOption {
  value: string;
  labelZh: string;
  labelEn: string;
}

export interface RuleField {
  key: string;
  type: RuleFieldType;
  labelZh: string;
  labelEn: string;
  defaultValue: string;
  min?: number;
  max?: number;
  step?: number;
  placeholderZh?: string;
  placeholderEn?: string;
  hintZh?: string;
  hintEn?: string;
  options?: RuleFieldOption[];
}

export interface RuleMetric {
  labelZh: string;
  labelEn: string;
  valueZh: string;
  valueEn?: string;
}

export interface RuleStatus {
  tone: 'pass' | 'reject' | 'neutral';
  textZh: string;
  textEn: string;
}

export interface RuleCalculationResult {
  valid: boolean;
  metrics: RuleMetric[];
  status?: RuleStatus;
  errorZh?: string;
  errorEn?: string;
}

export interface WorldRuleCalculatorConfig {
  id: string;
  titleZh: string;
  titleEn: string;
  formulaZh: string;
  formulaEn: string;
  fields: RuleField[];
  resetZh?: string;
  resetEn?: string;
}

export const WORLD_RULE_FIELD_ERROR = {
  zh: '请检查所有输入：数值须非空、为有限数字且在指定范围内，列表格式与长度也须符合要求。',
  en: 'Check all inputs: numbers must be non-empty, finite and within range, and lists must have the required format and lengths.',
};
