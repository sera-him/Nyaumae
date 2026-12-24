/**
 * 统一内容数据源的公共模型（Schema v1）。
 *
 * 所有进入「统一内容数据源」的内容，不管是角色、故事、时间线、组织、咪呀文本
 * 还是游戏目录，都会被适配成同一种 ContentRecord，供普通网站、全站搜索、
 * 开放世界数据接口等下游统一消费。
 *
 * 新增一种内容类型时：在 ContentKind 里加类型，在 registry.ts 里加适配器，
 * 然后运行 `npm run content:build` 重新生成下游产物。
 */

export type ContentLocale = 'zh' | 'en';

export const CONTENT_SCHEMA_VERSION = 1;

export type ContentKind =
  | 'character'
  | 'story'
  | 'timeline'
  | 'organization'
  | 'miia-text'
  | 'game';

/**
 * 正史定位。渲染器、搜索摘要与 NPC 台词都应读取这个字段，
 * 不能把「争议」「思想实验」当作已生效的正史展示。
 */
export type CanonStatus = 'canon' | 'disputed' | 'experimental' | 'unconfirmed';

export interface ContentRecord {
  /** 全局唯一 id，格式为 `<kind>:<sourceId>`，跨语言一致。 */
  id: string;
  kind: ContentKind;
  locale: ContentLocale;
  title: string;
  /** 卡片 / 搜索摘要用的一句话简介。 */
  summary: string;
  /** 用于搜索与词频的正文（可为空字符串）。 */
  body: string;
  /** 对应的普通网站页面路径。 */
  route: string;
  tags: string[];
  canonStatus: CanonStatus;
  /** 内容源文件（相对仓库根目录），方便追溯「这句话出自哪里」。 */
  source: string;
}

export const CONTENT_LOCALES: readonly ContentLocale[] = ['zh', 'en'];
export const CONTENT_KINDS: readonly ContentKind[] = [
  'character',
  'story',
  'timeline',
  'organization',
  'miia-text',
  'game',
];
export const CANON_STATUSES: readonly CanonStatus[] = ['canon', 'disputed', 'experimental', 'unconfirmed'];

export function contentId(kind: ContentKind, sourceId: string): string {
  return `${kind}:${sourceId}`;
}

/** 校验一批记录，返回所有问题的中文描述；空数组表示通过。 */
export function validateContentRecords(records: readonly ContentRecord[]): string[] {
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const [index, record] of records.entries()) {
    const where = record.id || `#${index}`;
    if (!record.id || !/^[a-z-]+:[^\s]+$/u.test(record.id)) {
      errors.push(`${where}: id 必须形如 <kind>:<sourceId>`);
    }
    if (!CONTENT_KINDS.includes(record.kind)) errors.push(`${where}: 未知内容类型 ${String(record.kind)}`);
    if (!CONTENT_LOCALES.includes(record.locale)) errors.push(`${where}: 未知语言 ${String(record.locale)}`);
    if (!record.title || !record.title.trim()) errors.push(`${where}: 缺少 title`);
    if (typeof record.summary !== 'string') errors.push(`${where}: summary 必须是字符串`);
    if (typeof record.body !== 'string') errors.push(`${where}: body 必须是字符串`);
    if (!record.route || !record.route.startsWith('/')) errors.push(`${where}: route 必须以 / 开头`);
    if (!Array.isArray(record.tags)) errors.push(`${where}: tags 必须是数组`);
    if (!CANON_STATUSES.includes(record.canonStatus)) {
      errors.push(`${where}: 未知正史状态 ${String(record.canonStatus)}`);
    }
    if (!record.source || !/^src\//u.test(record.source)) errors.push(`${where}: source 必须指向 src/ 下的源文件`);
    const key = `${record.locale}|${record.id}`;
    if (seen.has(key)) errors.push(`${where}: 同一语言下 id 重复`);
    seen.add(key);
  }
  return errors;
}