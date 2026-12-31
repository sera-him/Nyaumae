import remaining from './campusE4RemainingAuthoring';
import e4 from './campusE4TargetAuthoring';
import {campusE2Targets} from './campusE2Config';
import {campusReadingTargets} from './campusReadingConfig';
// Source-reviewed data only. Keep editable author records separate from runtime.
import type { Focus } from './types';
import {parseStreetTargets} from './targetData';

const targets:Focus[]=[
    {id:'wg2b-0009',at:[-1.612,1.375,.05],stand:[-1.904,1.443],eye:[-2.719,1.515,2.822],action:'推开教室门'},
    {id:'wg2b-0112',at:[6,1.024,-7.388],stand:[6.237,-5.613],eye:[4.032,1.619,-3.236],seat:[6.235,.451,-6.849],reach:3.3},
    {id:'wg2b-0562',at:[9.61,1.26,-7.439],stand:[9.579,-6.065],eye:[9.302,1.493,-5.211],action:'翻看出场顺序'},
    {id:'wg2b-0060',at:[2.127,.838,-1.111],stand:[2.43,-1.951],eye:[2.479,1.553,-1.742],action:'打开器材柜'},
    {id:'wg2b-0308',at:[-.96,1.512,.195],stand:[-1.19,1.218],eye:[-1.106,1.561,1.017],action:'更换课表'},
    {id:'wg2b-1267',at:[-.912,1.022,.149],stand:[-.966,1.369],eye:[-.899,1.046,.485]},
    {id:'wg2b-0314',at:[-2.049,2.413,.14],stand:[-2.23,1.344],eye:[-1.849,2.411,.996]},
    {id:'wg2b-0010',at:[-5.441,1.575,-5.766],stand:[-5.5,-4.87],eye:[-4.451,1.585,-3.088],reach:3},
    {id:'wg2b-0011',at:[-2.793,.625,-1.314],stand:[-2.25,-1.25],eye:[-2.6,.7,-.8]},
    {id:'wg2b-0163',at:[-.78,.012,9.836],stand:[.523,11.322],eye:[-3.73,2.044,12.767],reach:3.2},
  ];
// Actual candidate lecturer/cleaning assets; author source region remains zhehua-campus.
const e:Focus[]=[{"id":"wg2b-0062","at":[-6.927,0.832,-5.029],"stand":[-6.22,-5.04],"eye":[-6.56,1.34,-4.64],"action":"翻点名册","reach":1.65},{"id":"wg2b-0109","at":[-9.84,0.671,-0.943],"stand":[-9.12,-0.52],"eye":[-8.92,1.21,-0.56],"action":"推开清洁柜门","reach":1.65}];
export default parseStreetTargets([...[...targets,...e],...campusE2Targets,...campusReadingTargets,...e4,...remaining,{"id":"wg2b-0309","at":[-6.9,2.46,0.17],"stand":[-6.9,1.05],"eye":[-6.9,2.31,0.95],"reach":1.6}]);
