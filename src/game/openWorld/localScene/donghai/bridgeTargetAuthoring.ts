// Source-reviewed data only. Keep editable author records separate from runtime.
import type { Focus } from './types';
import {parseStreetTargets} from './targetData';

const targets:Focus[]=[{id:'wg2b-0042',at:[3.56,.22,-1.94],stand:[2.0,-.55],
    eye:[2.55,1.05,-.42],reach:2.85,action:'安静观察'}];
export default parseStreetTargets([...targets,...[{"id":"wg2a-0114","at":[-5.05,1.329706,3.507915],"stand":[-5.05,4.43],"eye":[-5.06,1.44,4.12],"reach":1.17}]]);
