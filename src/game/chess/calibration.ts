// Generated from self-play with scripts/chess-lab/fit.py and prey.py. See docs/chess-lab.md.
// Midgame exchange units and the slope toward a crowded board. One pawn = 100.
import type { PieceType } from './types';

export const values: Record<PieceType, readonly [number, number]> = {
  Q: [739, 16],
  R: [315, 46],
  B: [197, 6],
  N: [160, 20],
  P: [100, 0],
  T: [70, 2],
  Y: [95, 2],
  M: [1466, -352],
  RB: [1578, -352],
  E: [125, 0],
  L: [156, 17],
  A: [150, 10],
  C: [200, 16],
  W: [135, 4],
  Z: [53, 7],
  IW: [135, 4],
  IZ: [53, 7],
  J: [212, 25],
  H: [682, -61],
  X: [66, 1],
  O: [564, 16],
  K: [0, 0], G: [105, 0], U: [145, 0], S: [1320, 0],
};

export const activityWeights = {
  immediate: 0.488,
  latent: 0,
  check: 43.431,
  mobility: 0,
  pairs: 0,
} as const;
