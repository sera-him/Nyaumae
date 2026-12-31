/**
 * 本地场景预览的外观蓝图（纯数据，无 three 依赖，可单测）。
 *
 * 仅为名称与形态匹配的物体展开部件，其余显示为候选标记。
 */

import reviewedShapes from '@/content/generated/reviewedBlueprints.json' with { type: 'json' };
import type { LocalBlueprint, LocalSceneEntry } from './types';

export type LocalShape = 'box' | 'cylinder' | 'cone' | 'sphere' | 'torus';

export interface LocalPartSpec {
  shape: LocalShape;
  /**
   * box: [宽, 高, 深]；cylinder / cone: [顶半径, 底半径, 高]；
   * sphere: [半径]；torus: [半径, 管半径]。
   */
  size: number[];
  offset: [number, number, number];
  rotation?: [number, number, number];
  /** 固定色；accent 部件改用区域色。 */
  color?: number;
  accent?: boolean;
}

const MARKER: LocalPartSpec[] = [
  { shape: 'cylinder', size: [0.16, 0.22, 0.9], offset: [0, 0.45, 0], color: 0x3d4670 },
  { shape: 'sphere', size: [0.16], offset: [0, 1.0, 0], accent: true },
];

const DETAILED: Record<LocalBlueprint, LocalPartSpec[]> = {
  bench: [
    { shape: 'box', size: [2.2, 0.16, 0.62], offset: [0, 0.62, 0], color: 0x6b5a48 },
    { shape: 'box', size: [2.2, 0.5, 0.1], offset: [0, 0.95, -0.28], color: 0x6b5a48 },
    { shape: 'box', size: [0.14, 0.6, 0.56], offset: [-0.95, 0.3, 0], color: 0x3a3f5c },
    { shape: 'box', size: [0.14, 0.6, 0.56], offset: [0.95, 0.3, 0], color: 0x3a3f5c },
    { shape: 'box', size: [2.0, 0.05, 0.08], offset: [0, 0.72, 0.3], accent: true },
  ],
  crate: [
    { shape: 'box', size: [1.1, 0.9, 1.1], offset: [0, 0.45, 0], color: 0x7a6248 },
    { shape: 'box', size: [0.8, 0.62, 0.8], offset: [0.1, 1.21, -0.05], color: 0x8a7156 },
    { shape: 'box', size: [1.16, 0.08, 1.16], offset: [0, 0.9, 0], accent: true },
  ],
  switch: [
    { shape: 'cylinder', size: [0.34, 0.42, 0.2], offset: [0, 0.1, 0], color: 0x30375a },
    { shape: 'box', size: [0.5, 1.15, 0.34], offset: [0, 0.78, 0], color: 0x4b5379 },
    { shape: 'box', size: [0.24, 0.24, 0.1], offset: [0, 1.1, 0.2], accent: true },
    { shape: 'box', size: [0.1, 0.42, 0.08], offset: [0.16, 0.85, 0.2], rotation: [0, 0, 0.5], accent: true },
  ],
  sign: [
    { shape: 'cylinder', size: [0.07, 0.09, 1.5], offset: [0, 0.75, 0], color: 0x3a3f5c },
    { shape: 'box', size: [1.3, 0.82, 0.1], offset: [0, 1.85, 0], color: 0x4c5478 },
    { shape: 'box', size: [1.14, 0.66, 0.04], offset: [0, 1.85, 0.08], accent: true },
  ],
  gangway: [
    { shape: 'box', size: [1.3, 0.12, 4.2], offset: [0, 0.5, 0], color: 0x6f6552 },
    { shape: 'box', size: [0.08, 0.8, 4.2], offset: [-0.62, 0.9, 0], color: 0x3a3f5c },
    { shape: 'box', size: [0.08, 0.8, 4.2], offset: [0.62, 0.9, 0], color: 0x3a3f5c },
    { shape: 'box', size: [1.34, 0.05, 0.12], offset: [0, 0.58, 2.0], accent: true },
  ],
  canopy: [
    { shape: 'cylinder', size: [0.1, 0.12, 2.5], offset: [-1.2, 1.25, 0], color: 0x3a3f5c },
    { shape: 'cylinder', size: [0.1, 0.12, 2.5], offset: [1.2, 1.25, 0], color: 0x3a3f5c },
    { shape: 'box', size: [3.0, 0.1, 2.2], offset: [0, 2.55, 0], rotation: [0.12, 0, 0], accent: true },
    { shape: 'box', size: [2.6, 0.08, 1.8], offset: [0, 2.46, 0], color: 0x4c5478 },
  ],
  lamp: [
    { shape: 'cylinder', size: [0.2, 0.28, 0.24], offset: [0, 0.12, 0], color: 0x30375a },
    { shape: 'cylinder', size: [0.07, 0.09, 3.2], offset: [0, 1.8, 0], color: 0x4b5379 },
    { shape: 'sphere', size: [0.3], offset: [0, 3.5, 0], accent: true },
    { shape: 'torus', size: [0.44, 0.04], offset: [0, 3.5, 0], rotation: [Math.PI / 2, 0, 0], accent: true },
  ],
  vessel: [
    { shape: 'box', size: [1.5, 0.7, 3.6], offset: [0, 0.35, 0], color: 0x59483a },
    { shape: 'box', size: [1.2, 0.9, 1.2], offset: [0, 1.15, -0.8], color: 0x4c5478 },
    { shape: 'cylinder', size: [0.07, 0.09, 2.4], offset: [0, 1.9, 0.6], color: 0x3a3f5c },
    { shape: 'box', size: [1.54, 0.06, 3.64], offset: [0, 0.72, 0], accent: true },
  ],
  net: [
    { shape: 'cylinder', size: [0.06, 0.08, 1.4], offset: [-0.9, 0.7, 0], color: 0x3a3f5c },
    { shape: 'cylinder', size: [0.06, 0.08, 1.4], offset: [0.9, 0.7, 0], color: 0x3a3f5c },
    // Keep the space between the strands open so the player can see through.
    ...Array.from({ length: 9 }, (_, i): LocalPartSpec => ({
      shape: 'box', size: [0.024, 1.08, 0.024], offset: [(i - 4) * 0.18, 0.81, 0], color: 0x7da5a1,
    })),
    ...Array.from({ length: 7 }, (_, i): LocalPartSpec => ({
      shape: 'box', size: [1.8, 0.024, 0.024], offset: [0, 0.27 + i * 0.18, 0], color: 0x7da5a1,
    })),
  ],
  marker: MARKER,
};

export const LOCAL_BLUEPRINTS: LocalBlueprint[] = [
  'bench', 'crate', 'switch', 'sign', 'gangway', 'canopy', 'lamp', 'vessel', 'net', 'marker',
];

/**
 * 部件清单。`detailed` 为 false 时一律退化成标记桩，
 * 保证「候选细节」不会盖过主世界既有实体。
 */
export function partsForBlueprint(kind: LocalBlueprint, detailed: boolean): LocalPartSpec[] {
  if (!detailed) return MARKER;
  return DETAILED[kind] ?? MARKER;
}

/** 细化几何的碰撞半径（仅用于就近交互判定，不写入主世界 colliders）。 */
export function radiusForBlueprint(kind: LocalBlueprint, detailed: boolean): number {
  if (!detailed) return 0.35;
  switch (kind) {
    case 'gangway': return 1.6;
    case 'vessel': return 1.5;
    case 'canopy': return 1.5;
    case 'bench': return 1.1;
    case 'crate': return 0.8;
    case 'lamp': return 0.5;
    case 'sign': return 0.7;
    case 'switch': return 0.55;
    case 'net': return 1.0;
    default: return 0.4;
  }
}

/** 标签锚点高度，供就近交互提示使用。 */
export function heightForBlueprint(kind: LocalBlueprint, detailed: boolean): number {
  if (!detailed) return 1.2;
  switch (kind) {
    case 'lamp': return 3.9;
    case 'canopy': return 2.8;
    case 'sign': return 2.4;
    case 'vessel': return 2.6;
    case 'gangway': return 1.5;
    default: return 1.6;
  }
}

// 原始分类有时把船上的物品也归作船。展示时按物体本身选形状，保留原始记录。
export function displayBlueprint(entry: LocalSceneEntry): LocalBlueprint {
  if (!entry.batch1) {
    const kind = (reviewedShapes as Record<string, string>)[entry.id] as LocalBlueprint;
    return LOCAL_BLUEPRINTS.includes(kind) ? kind : 'marker';
  }
  const name = entry.name;
  if (/长椅|长凳|条凳|台凳/.test(name)) return 'bench';
  if (/路灯|灯柱|照明灯|航标照明/.test(name)) return 'lamp';
  if (/渔网堆|晾网架/.test(name)) return 'net';
  if (/候工棚|遮阳棚|雨棚/.test(name)) return 'canopy';
  if (/栈桥|泊位平台|卸货滑道/.test(name)) return 'gangway';
  if (/泡沫箱|木箱|货箱|周转箱/.test(name)) return 'crate';
  if (/指示牌|路牌|告示牌|标志牌|站牌|标识牌/.test(name)) return 'sign';
  if (/开关箱|控制开关/.test(name)) return 'switch';
  if (/^(小型)?(渔船|渡船|木船|快艇)$/.test(name)) return 'vessel';
  return 'marker';
}
