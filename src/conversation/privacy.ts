import type { AiConfig, AiConfigExport } from './types.ts';

/**
 * Header names carrying secret semantics. A name is filtered when it contains
 * any of these substrings (case-insensitive), so custom headers like
 * `X-API-Key`, `X-Auth-Token` or `App-Secret` are removed too.
 */
const SECRET_HEADER_PATTERN = /(key|token|secret|auth|password|credential|cookie|signature)/i;

function isSecretHeaderName(name: string): boolean {
  return SECRET_HEADER_PATTERN.test(name);
}

// Embeddings reuse the chat credentials, so both destinations must match.
export function sameModelEndpoint(a: AiConfig, b: AiConfig): boolean {
  return a.provider === b.provider && a.baseUrl === b.baseUrl && a.embeddingBaseUrl === b.embeddingBaseUrl;
}

export function hasModelCredentials(config: AiConfig): boolean {
  return Boolean(config.apiKey) || Object.keys(config.headers).some(isSecretHeaderName);
}

/** Only credentials already held for this destination may survive a restore. */
export function withLocalCredentials(next: AiConfig, current: AiConfig): AiConfig {
  const same = sameModelEndpoint(next, current);
  const headers = filterHeaders(next.headers);
  if (same) {
    for (const [name, value] of Object.entries(current.headers)) {
      if (isSecretHeaderName(name)) headers[name] = value;
    }
  }
  return { ...next, apiKey: same ? current.apiKey : undefined, headers };
}

export function maskSecret(secret?: string): string {
  if (!secret) return '';
  if (secret.length <= 8) return '••••••••';
  return `${secret.slice(0, 3)}${'•'.repeat(Math.min(12, Math.max(4, secret.length - 7)))}${secret.slice(-4)}`;
}

export function exportSafeAiConfig(config: AiConfig): AiConfigExport {
  return {
    enabled: config.enabled,
    provider: config.provider,
    providerLabel: config.providerLabel,
    baseUrl: config.baseUrl,
    model: config.model,
    temperature: config.temperature,
    maxTokens: config.maxTokens,
    contextWindow: config.contextWindow,
    stream: config.stream,
    timeoutMs: config.timeoutMs,
    retry: config.retry,
    headers: Object.fromEntries(Object.entries(config.headers).filter(([key]) => !isSecretHeaderName(key))),
    hasApiKey: Boolean(config.apiKey),
    semanticSearch: config.semanticSearch,
    embeddingModel: config.embeddingModel,
    embeddingBaseUrl: config.embeddingBaseUrl,
    updatedAt: config.updatedAt,
  };
}

export function sanitizeImportedConfig(value: unknown, current: AiConfig): AiConfig {
  if (!value || typeof value !== 'object') throw new Error('配置文件格式无效。');
  const candidate = value as Partial<AiConfig>;
  return withLocalCredentials({
    ...current,
    enabled: typeof candidate.enabled === 'boolean' ? candidate.enabled : current.enabled,
    provider: candidate.provider === 'local' || candidate.provider === 'browser' ? candidate.provider : 'openai-compatible',
    providerLabel: typeof candidate.providerLabel === 'string' ? candidate.providerLabel : current.providerLabel,
    baseUrl: typeof candidate.baseUrl === 'string' ? candidate.baseUrl : current.baseUrl,
    model: typeof candidate.model === 'string' ? candidate.model : current.model,
    temperature: typeof candidate.temperature === 'number' ? Math.min(2, Math.max(0, candidate.temperature)) : current.temperature,
    maxTokens: typeof candidate.maxTokens === 'number' ? Math.max(1, Math.round(candidate.maxTokens)) : current.maxTokens,
    contextWindow: typeof candidate.contextWindow === 'number' ? Math.max(256, Math.round(candidate.contextWindow)) : current.contextWindow,
    stream: typeof candidate.stream === 'boolean' ? candidate.stream : current.stream,
    timeoutMs: typeof candidate.timeoutMs === 'number' ? Math.max(1000, Math.round(candidate.timeoutMs)) : current.timeoutMs,
    retry: typeof candidate.retry === 'number' ? Math.min(3, Math.max(0, Math.round(candidate.retry))) : current.retry,
    headers: typeof candidate.headers === 'object' && candidate.headers !== null
      ? candidate.headers
      : current.headers,
    semanticSearch: typeof candidate.semanticSearch === 'boolean' ? candidate.semanticSearch : current.semanticSearch,
    embeddingModel: typeof candidate.embeddingModel === 'string' ? candidate.embeddingModel : current.embeddingModel,
    embeddingBaseUrl: typeof candidate.embeddingBaseUrl === 'string' ? candidate.embeddingBaseUrl : current.embeddingBaseUrl,
    updatedAt: new Date().toISOString(),
  }, current);
}

function filterHeaders(headers: Record<string, unknown>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(headers)
      .filter(([key, value]) => !isSecretHeaderName(key) && typeof value === 'string')
      .map(([key, value]) => [key, String(value)]),
  );
}

/**
 * Redacts secrets and direct identifiers that may leak through error messages
 * and downstream responses.
 *
 * Deliberately NOT redacted (boundary, kept intact to avoid false positives):
 * - Timestamps: ISO dates/times (`2026-11-22T10:30:00.000Z`), Unix seconds
 *   (`1732243200`) or millisecond epochs (`1732243200123`).
 * - Plain record/message ids: `msg_abc123`, `char-a`, short alphanumeric ids.
 * - Prices: `¥199.5`, `$1,200`, `199元` and other ordinary short numbers.
 * Numeric patterns below use digit boundaries (`(?<!\d)` / `(?!\d)`) so they
 * do not match inside longer digit runs.
 */
export function redactSensitiveText(value: string): string {
  return value
    .replace(/(authorization\s*:\s*bearer\s+)[^\s,;}]+/gi, '$1[redacted]')
    .replace(/((?:api[-_ ]?key|access[-_ ]?key[-_ ]?id|secret[-_ ]?key|access[-_ ]?secret|token|secret|password)\s*[:=]\s*)[^\s,;}]+/gi, '$1[redacted]')
    .replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, '[redacted-jwt]')
    .replace(/\b(?:AKIA|LTAI|AKID)[A-Za-z0-9]{12,}\b/g, '[redacted-key]')
    .replace(/\bsk-[A-Za-z0-9_-]{8,}\b/g, '[redacted-key]')
    .replace(/\bAIza[A-Za-z0-9_-]{12,}\b/g, '[redacted-key]')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[redacted-email]')
    .replace(/(?<!\d)\+86[-\s]?1[3-9]\d{9}(?!\d)/g, '[redacted-phone]')
    .replace(/(?<!\d)1[3-9]\d{9}(?!\d)/g, '[redacted-phone]')
    .replace(/(?<!\d)\d{17}[\dXx](?!\d)/g, '[redacted-id]')
    .replace(/(?<!\d)(?:25[0-5]|2[0-4]\d|1\d\d|\d{1,2})(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|\d{1,2})){3}(?!\d)/g, '[redacted-ip]');
}

export function validateAiConfig(config: AiConfig): string[] {
  const errors: string[] = [];
  if (!config.enabled) return errors;
  if (!config.model.trim()) errors.push('请填写模型名称。');
  if (config.provider !== 'browser' && !config.baseUrl.trim()) errors.push('请填写 API 地址。');
  if (config.provider === 'openai-compatible' && !config.apiKey?.trim()) {
    errors.push('请填写 API Key；密钥只会保存在当前浏览器。');
  }
  if (config.provider === 'local' && !/^https?:\/\//i.test(config.baseUrl)) {
    errors.push('本地服务地址需要以 http:// 或 https:// 开头。');
  }
  if (config.provider === 'browser' && !config.model.trim()) {
    errors.push('请选择要下载到浏览器的模型。');
  }
  return errors;
}

export function safeErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  return redactSensitiveText(message).slice(0, 500);
}
