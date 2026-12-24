export interface VeilDecisionCalculation {
  support: number | null;
  sigma: number | null;
  supportError: boolean;
  sigmaError: boolean;
  threshold: number | null;
  margin: number | null;
  passes: boolean;
  valid: boolean;
}

function parsePercentagePointInput(raw: string): number | null {
  if (raw.trim() === '') return null;
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 && value <= 100 ? value : null;
}

/**
 * All inputs and outputs use percentage points, not fractions.
 * The proposal passes only when support is strictly greater than 50 + 10σ.
 */
export function calculateVeilDecision(
  supportInput: string,
  sigmaInput: string,
): VeilDecisionCalculation {
  const support = parsePercentagePointInput(supportInput);
  const sigma = parsePercentagePointInput(sigmaInput);
  const supportError = support === null;
  const sigmaError = sigma === null;

  if (support === null || sigma === null) {
    return {
      support,
      sigma,
      supportError,
      sigmaError,
      threshold: null,
      margin: null,
      passes: false,
      valid: false,
    };
  }

  const threshold = 50 + 10 * sigma;
  const margin = support - threshold;
  return {
    support,
    sigma,
    supportError,
    sigmaError,
    threshold,
    margin,
    passes: support > threshold,
    valid: true,
  };
}

export function formatVeilNumber(value: number): string {
  return String(Number(value.toFixed(6)));
}
