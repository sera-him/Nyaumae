// Source-reviewed data only. Keep editable author records separate from runtime.
import type { Focus } from './types';
import {parseStreetTargets} from './targetData';

const targets:Focus[]=[{id:'wg2b-0043',at:[-3.25,.14,-7.45],stand:[-3.15,-6.1],
    eye:[-3.2,.85,-6.25],action:'查看遗留物'},
  {"id":"wg2b-0006","at":[4.346775,0.926,-3.556761],"stand":[3.4,-4.8],"eye":[3.665097,1.41488,-4.451893]},
  {"id":"wg2b-0029","at":[5.163463,1.284805,-3.935248],"stand":[4.95,-5.05],"eye":[4.979885,1.560173,-4.893935],"action":"搭话"}];

export default parseStreetTargets(targets);
