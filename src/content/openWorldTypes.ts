/**
 * 开放世界数据接口（v1）。
 *
 * 这是「统一内容数据源」与「开放世界渲染引擎」之间的唯一契约：
 * 内容层按这个结构生成数据（见 scripts/build-content.mjs），
 * 渲染引擎（src/game/openWorld/atlas.ts 及之后的渲染层）只读这份数据，
 * 不再直接 import 任何内容模块。
 *
 * 修改内容后运行 `npm run content:build`，生成的
 * `src/content/generated/openWorldDataset.ts` 会同步更新。
 */

import type { EntityKind, Localized, PanelSpec, ZoneId } from '@/game/openWorld/types';

export const OPEN_WORLD_DATA_VERSION = 1;

/** 区域定义：坐标（angle / x / z）由渲染层的布局算法根据 radius 计算，不在数据里。 */
export interface OpenWorldZoneSeed {
  id: ZoneId;
  label: Localized;
  caption: string;
  description: Localized;
  /** 对应的普通网站页面。 */
  route: string;
  color: number;
  cssColor: string;
  radius: number;
}

/** 一个可交互实体：角色 NPC、书碑、街机、对话舱、终端入口等。 */
export interface OpenWorldEntitySeed {
  id: string;
  kind: EntityKind;
  label: Localized;
  caption: string;
  hint: Localized;
  /** 对应的真实页面，面板里作为「打开原页面」的次级操作。 */
  route?: string;
  panel: PanelSpec;
}

export interface OpenWorldDataset {
  version: number;
  zones: OpenWorldZoneSeed[];
  seeds: Record<ZoneId, OpenWorldEntitySeed[]>;
}