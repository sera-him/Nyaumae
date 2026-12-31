import type { Block, Focus, XYZ } from './types';

/** Exterior coordinates in the same metre grid as the Blender street. */
type Spot = [x: number, z: number];
const a = (index: number) => 'wg2a-' + String(index).padStart(4, '0');
const b = (index: number) => 'wg2b-' + String(index).padStart(4, '0');
const exterior = (id: string, at: XYZ, stand: Spot, eye: XYZ, action?: string): Focus =>
  ({ id, at, stand, eye, action });

const here = (side: number, [x, y, z]: XYZ): XYZ => [side * (4.35 - z), 0.398 + y, 6.7 + side * x];
const inShop = (side: number, id: string, at: XYZ, stand: Spot, eye: XYZ, action?: string): Focus =>
  exterior(id, here(side, at), [side * (4.35 - stand[1]), 6.7 + side * stand[0]], here(side, eye), action);
const west = (id: number, at: XYZ, stand: Spot, eye: XYZ) => inShop(-1, a(id), at, stand, eye);
const east = (id: number, at: XYZ, stand: Spot, eye: XYZ) => inShop(1, a(id), at, stand, eye);
const roomBlock = (side: number, x: number, z: number, w: number, d: number): Block =>
  [side * (4.35 - z), 6.7 + side * x, d, w];

function shell(side: number): Block[] {
  return [
    // The old façades continue beyond the two open shops.
    [9.61 * side, -3.85, 10.68, 16.84],
    [11.45 * side, 6.7, 7.12, 4.28],
    roomBlock(side, -2, -1.792, 0.232, 3.86),
    roomBlock(side, 2, -1.792, 0.232, 3.86),
    roomBlock(side, -1.808, -0.12, 0.512, 0.542),
    roomBlock(side, 0.861, 0.025, 2.37, 0.194),
  ];
}

export const shopBlocks: Block[] = [
  ...shell(-1), ...shell(1),
  // Row of mirrors, two chairs, and the basin. The door is deliberately clear.
  roomBlock(-1, 0, -3.309, 3.13, 0.572),
  roomBlock(-1, -0.818, -2.286, 0.704, 0.908),
  roomBlock(-1, 0.818, -2.286, 0.704, 0.908),
  roomBlock(-1, 1.535, -0.851, 0.65, 0.969),
  // The full depth of the washing machines, ironing board and hanging coats.
  roomBlock(1, 0, -3.155, 2.59, 0.78),
  roomBlock(1, -1.525, -2.032, 0.479, 1.31),
  roomBlock(1, -1.59, -1.045, 0.461, 0.446),
  roomBlock(1, 1.485, -1.544, 0.619, 2.359),
  roomBlock(1, 0.651, -0.199, 1.738, 0.361),
  // Street-side shelf of woven sieves.
  [3.69,-5.877,0.646,1.755],
];

export function shopInterior(x: number, z: number) {
  return Math.abs(x) >= 4.25 && Math.abs(x) < 7.97 && Math.abs(z - 6.7) < 1.99;
}

export const localDetails: Focus[] = [
  // Crossing, kerb, and drainage rather than samples on plinths.
  exterior(a(1), [1.983, 0.001, 12.325], [1.45, 13.28], [1.41, 0.88, 12.92]),
  exterior(a(3), [3.041, 0.022, 10.625], [1.93, 10.93], [2.71, 0.68, 11.104]),
  exterior(a(5), [-5.862, 1.713, 9.16], [-4.97, 10.56], [-4.34, 2.31, 11.746]),
  exterior(a(12), [-3.884, 2.454, 8.578], [-3.76, 9.664], [-3.437, 2.58, 9.512]),
  exterior(a(13), [-3.411, 0.016, 10.08], [-2.655, 10.915], [-3.034, 0.409, 10.604]),
  exterior(a(14), [-1.343, 0.003, 11.49], [-0.865, 12.491], [0.024, 1.998, 12.956]),
  exterior(a(52), [5.627, 0.17, 9.376], [5.24, 10.391], [5.201, 0.887, 9.976]),
  exterior(a(53), [1.814, 0.124, 9.252], [1.187, 9.981], [1.553, 0.591, 9.684]),
  exterior(a(561), [-4.514, 0.134, 9.282], [-4.412, 10.09], [-4.183, 0.632, 9.731]),
  exterior(a(155), [0.436, 0.135, 5.354], [0.993, 5.916], [0.804, 0.508, 5.66]),
  exterior(a(260), [2.271, 0.092, 9.879], [1.836, 10.688], [2.006, 0.366, 10.191]),
  // Provenance review B, WG2b batch 030. Worn strokes have no assigned reading.
  exterior(b(1486), [0.45, 0.115, 4.47], [0.024, 4.825], [0.536, 0.483, 4.747]),

  // Fixtures each have a separate physical surface and viewing position.
  exterior(a(55), [-3.976, 6.077, 1.366], [-3.023, 1.933], [-2.95, 6.228, 1.77]),
  exterior(a(109), [-4.065, 2.036, 4.844], [-2.943, 4.867], [-3.594, 2.057, 4.743]),
  exterior(a(110), [-3.86, 0.251, 7.687], [-3.168, 7.75], [-3.425, 0.617, 7.717]),
  exterior(a(203), [3.964, 6.08, 3.753], [2.804, 4.196], [1.041, 6.892, 5.403]),
  exterior(a(215), [4.216, 1.101, -10.238], [2.95, -10.029], [2.47, 1.347, -10.438]),
  exterior(a(251), [-3.018, 0.612, 8.407], [-2.371, 8.881], [-2.912, 0.693, 8.745]),
  exterior(a(256), [4.263, 0.482, 4.853], [3.147, 4.36], [3.519, 0.852, 4.46]),
  exterior(a(257), [4.107, 0.332, -8.844], [3.093, -8.687], [3.436, 0.697, -8.741]),
  exterior(a(305), [3.922, 6.107, -4.652], [2.79, -4.29], [2.998, 6.034, -4.52]),
  exterior(a(354), [-4.22, 1.655, 8.547], [-3.258, 9.173], [-3.642, 1.636, 8.694]),
  exterior(a(2053), [3.778, 0.246, 5.093], [2.865, 4.922], [3.45, 0.49, 4.938]),
  exterior(a(2412), [3.761, 2.222, 6.452], [2.974, 6.17], [3.181, 1.751, 6.61]),
  exterior(a(2424), [-3.577, 1.238, -6.102], [-1.698, -6.011], [-2.644, 1.735, -6.271]),
  exterior(a(66), [-1.874, 1.114, -0.409], [-0.317, -0.996], [-0.98, 1.47, -0.618]),
  exterior(b(172), [-4.128, 1.671, 1.378], [-3.119, 1.624], [-3.442, 1.672, 1.397], '阅读留言'),
  exterior(b(524), [-4.146, 1.24, 1.38], [-3.212, 1.531], [-3.64, 1.335, 1.489]),

  // These three records were broadly bucketed as "home". Their original
  // scene fields explicitly specify a shop doorway, a shop wall and a stall.
  exterior(b(1491), [-3.912, 1.588, -1.492], [-3.175, -1.312], [-3.179, 1.773, -1.597], '拉起竹帘'),
  inShop(-1, b(1494), [1.721, 1.31, -2.299], [0.916, -1.614], [1.189, 1.412, -2.282], '提起钥匙串'),
  exterior(b(1495), [3.564, 0.953, -6.247], [2.682, -6.203], [2.664, 1.05, -6.393], '拿起竹筛'),

  // Salon. Individual bristles, clips, wet ceramic, cloth and tools remain distinct.
  { ...west(520, [-0.818, 0.535, -2.236], [-0.78, -1.353], [-0.284, 1.372, -1.082]),
    seat: here(-1, [-0.818, 0.56, -2.236]) },
  west(625, [1.502, 0.843, -0.866], [0.468, -0.818], [0.605, 1.253, -0.692]),
  west(724, [-0.785, 1.011, -3.269], [-0.105, -2.302], [-0.673, 1.232, -2.866]),
  west(924, [-1.739, 1.602, -1.411], [-0.964, -1.176], [-1.206, 1.703, -1.254]),
  west(1224, [-1.59, 1.198, -1.172], [-0.718, -1.243], [-1.089, 1.268, -1.053]),
  west(1274, [-1.711, 0.974, -2.295], [-1.449, -1.495], [-1.283, 1.16, -2.274]),
  west(2517, [-1.74, 1.541, -1.575], [-0.864, -1.383], [-1.392, 1.59, -1.491]),
  west(2567, [0.964, 1.001, -3.186], [0, -2.532], [1.102, 1.31, -2.842]),
  west(2617, [-1.693, 1.512, -1.11], [-0.746, -1.101], [-1.194, 1.51, -1.053]),
  west(2667, [0.683, 0.972, -3.178], [0.013, -2.476], [0.636, 1.221, -2.962]),
  west(2717, [-1.137, 0.786, -2.214], [-1.029, -1.408], [-1.313, 1.036, -1.864]),
  west(2771, [1.137, 0.78, -2.23], [0.745, -1.449], [1.387, 1.08, -1.935]),

  // Laundry. The line of clips and the external claim tag are independent.
  east(72, [0.019, 0.435, -2.741], [-0.163, -1.724], [-0.65, 1.307, -1.39]),
  east(173, [1.42, 1.504, -0.839], [0.401, -0.998], [0.477, 1.394, -0.999]),
  east(2320, [1.679, 2.005, -1.67], [0.591, -1.548], [0.979, 2.046, -1.58]),
  east(2370, [1.478, 1.931, -2.241], [0.316, -2.108], [0.619, 1.864, -2.271]),
  east(2420, [-1.709, 1.072, -1.038], [-0.561, -1.16], [-0.916, 1.143, -1.223]),
  east(2524, [-1.54, 0.991, -2.269], [-0.607, -2.11], [-1.07, 1.347, -2.27]),
  east(2574, [-1.53, 0.937, -1.933], [-0.432, -1.765], [-0.47, 1.396, -1.777]),
  east(2624, [0.334, 2.015, -0.188], [0.197, -1.21], [0.487, 1.829, -1.138]),
  east(2674, [-1.752, 1.487, -2.141], [-0.427, -2.077], [-1.128, 1.519, -2.051]),
  east(2724, [0.682, 1.811, -0.198], [0.542, -1.112], [0.711, 1.784, -0.769]),
];

