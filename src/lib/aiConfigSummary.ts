import type { AiConfig } from '@/conversation/types';
import { isSiteBrowserModel, siteModelDisplayName } from '@/conversation/siteModels';

export type AiSetupKind = 'cloud' | 'device' | 'browser';

export interface AiConfigSummary {
  kind: AiSetupKind;
  enabled: boolean;
  model: string;
  hasModel: boolean;
}

/** A display-only summary of saved settings; it never claims a live connection. */
export function summarizeAiConfig(config: Pick<AiConfig, 'enabled' | 'provider' | 'model'>): AiConfigSummary {
  const kind: AiSetupKind = config.provider === 'browser' ? 'browser' : config.provider === 'local' ? 'device' : 'cloud';
  const rawModel = config.model.trim();
  return {
    kind,
    enabled: config.enabled,
    model: rawModel && isSiteBrowserModel(rawModel) ? siteModelDisplayName(rawModel) : rawModel,
    hasModel: Boolean(rawModel),
  };
}
