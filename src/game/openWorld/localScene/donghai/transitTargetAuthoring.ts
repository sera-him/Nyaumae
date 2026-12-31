import {transitB5Signs} from './transitB5Authoring';
import {transitB4Signs} from './transitB4Authoring';
import {transitB2Signs} from './transitB2Authoring';
import {transitBSigns} from './transitBSignAuthoring';
// Authoring-only source: retained to generate the runtime payload and Blender inspection cameras.
// No game renderer may import these arrays; only the generator and independent acceptance tests.
import {transitSpecial,transitDetails} from './transitAnchorAuthoring';
import {transitTraces} from './transitTraces';
import {parseStreetTargets} from './targetData';
export default parseStreetTargets([...transitSpecial,...transitDetails,...transitTraces,...transitBSigns,...transitB2Signs,...transitB4Signs,...transitB5Signs,{"id":"wg2b-1245","at":[2.62,1.78,-2.108],"stand":[2.362,-1.193],"eye":[2.62,1.78,-1.58],"reach":1.5},{"id":"wg2a-0303","at":[-12.62483,2.45467,-0.497],"stand":[-12.625,0.25],"eye":[-12.62493,1.96887,-0.0488],"reach":1.6}]);
