// Source-reviewed data only. Keep editable author records separate from runtime.
import type { Focus, XYZ } from './types';
import {marketShops2Targets} from './marketShops2Targets';
import {marketCornerFeatures} from './marketCornerTargets';
import {parseStreetTargets} from './targetData';

const A = (n: number) => 'wg2a-' + String(n).padStart(4, '0');
const B = (n: number) => 'wg2b-' + String(n).padStart(4, '0');
const focus = (id: string, at: XYZ, stand: [number, number], eye: XYZ, action?: string): Focus =>
  ({ id, at, stand, eye, action });

/** One independent point on the actual model for each reviewed scene.
 * Stands are in the public aisle, even when a detail is high on an awning.
 */
export const marketFeatures: Focus[] = [
  focus(B(47), [-1.768, 1.054, 0.484], [-0.4, 1.85], [-0.68, 1.64, 2.38], '看摊主称菜'),
  focus(A(28), [-3.63, 0.86, 3.39], [-2.18, 3.69], [-1.93, 1.36, 4.1]),
  focus(A(128), [3.38, 2.94, 4.08], [2.23, 5.45], [2.91, 2.74, 5.63]),
  focus(A(667), [3.64, 1.87, 5.25], [2.31, 6.5], [3.3, 1.95, 6.33]),
  focus(A(2078), [1.14, 2.032, 2.425], [0.09, 2.7], [0.13, 1.69, 3.54], '切换摊灯'),
  focus(A(2117), [-2.636, 0.798, -5.448], [-1.56, -5], [-1.95, 1, -5.02]),
  focus(A(2128), [2.79, 1.83, 2.52], [2.65, 3.93], [1.91, 1.81, 3.53]),
  focus(A(2528), [-2.843, 0.322, -4.344], [-1.9, -4.09], [-2.33, 0.75, -4.25]),
  focus(A(2778), [3.442, 1.569, 7.81], [2.62, 7.91], [3, 1.645, 7.93]),
  focus(B(324), [4.02, 1.58, -2.13], [3.07, -2.31], [2.99, 1.61, -2.12], '读一张留言'),
  focus(B(1061), [-1.45, 1.31, 0.092], [-0.57, 0.89], [-1.03, 1.42, 0.35]),
  focus(A(363), [-1.952, 3.805, 8.27], [-1.47, 9.36], [-1.29, 3.53, 8.94]),
  focus(A(1956), [3.08, 0.417, 10.2], [2.24, 11.35], [2.82, 0.65, 10.92]),
  focus(A(2153), [3.017, 2.385, 6.09], [1.74, 6.16], [2.34, 2.97, 6.88]),
  focus(A(2306), [-4.17, 1.58, -10.27], [-3.04, -9.81], [-2.92, 1.63, -9.99]),
  focus(A(2462), [-3.697, 1.951, 6.861], [-2.37, 7.15], [-2.6, 1.94, 7.47]),
  focus(A(2501), [-3.05, 1.08, -6.72], [-1.68, -6.81], [-2.25, 1.29, -6.75]),
  focus(A(2502), [-3.64, 1.22, 7.014], [-2.62, 6.69], [-2.42, 1.4, 6.75]),
  focus(A(2559), [-3.78, 0.47, -11.18], [-3.33, -10.12], [-3.04, 0.88, -10.58]),
];

export const restoredMarketFeatures:Focus[]=[
  focus(B(1486),[.45,.115,4.47],[.45,5.5],[.536,.483,4.747]),
  focus(B(243),[-3.949,1.81,-.727],[-2.88,-.72],[-2.96,1.65,-.48],'轻掀竹帘'),
  focus(B(1491),[-3.91,1.58,-1.482],[-2.88,-1.48],[-3.16,1.77,-1.41],'提拉竹帘'),
  focus(B(1495),[3.53,.978,-6.252],[2.28,-6.13],[2.72,1.35,-6.01],'轻提竹筛'),
  focus(B(1745),[3.49,1.09,-6.48],[2.28,-6.48],[2.87,1.29,-6.37]),
  focus(B(172),[-4.133,1.58,1.379],[-2.91,1.38],[-3.24,1.58,1.38],'读一张顾客留言'),
  focus(A(53),[-1.20,.124,9.28],[-1.20,10.55],[-1.15,.54,9.84]),
  focus(A(561),[4.811,.125,9.28],[4.9,10.9],[4.84,.54,9.86]),
  focus(A(13),[-3.05,.122,6.92],[-1.80,6.92],[-2.45,.65,6.9]),
];
export default parseStreetTargets([...marketFeatures,...restoredMarketFeatures,...marketCornerFeatures,...marketShops2Targets,{"id":"wg2a-0172","at":[-6.23573,1.51645,7.55683],"stand":[-3.937,7.6],"eye":[-3.935,1.827,7.6],"reach":2.35}]);
