// Source-reviewed data only. Keep editable author records separate from runtime.
import type { Focus } from './types';
import {parseStreetTargets} from './targetData';

import d from './residenceDTargetAuthoring';
import d2 from './residenceD2TargetAuthoring';
import d4 from './residenceD4TargetAuthoring';
import d17 from './residenceD17TargetAuthoring';

const targets: Focus[] = [
  { id:'wg2b-0139', at:[-4.365,.454,2.35], stand:[-4.32,3.7], eye:[-3.43,1.06,4.11], seat:[-4.37,.47,2.45] },
  { id:'wg2b-0847', at:[4.135,.47,9.3], stand:[4,10.8], eye:[5.42,1.1,10.71], seat:[4.13,.47,9.36] },
  { id:'wg2a-2655', at:[2.68,1.134,.396], stand:[2.67,2.28], eye:[2.18,1.39,2.15] },
  { id:'wg2b-0320', at:[2.46,1.76,.387], stand:[2.12,1.39], eye:[2.342,1.912,.94] },
  { id:'wg2b-0370', at:[2.615,1.168,.453], stand:[2.59,1.02], eye:[2.543,1.226,.703] },
  { id:'wg2b-0420', at:[3.318,.89,.389], stand:[3.32,1.01], eye:[3.426,1.043,.808] },
  { id:'wg2b-0473', at:[7.715,1.918,3.28], stand:[7.61,4.23], eye:[7.64,1.934,3.666] },
  { id:'wg2a-2449', at:[-2.47,.775,-4.84], stand:[-2.415,-3.864], eye:[-2.1,1.241,-3.74], action:'拉动灯绳' },
  { id:'wg2a-2349', at:[-2.277,.712,-4.88], stand:[-2.24,-4.089], eye:[-2.302,.799,-4.554] },
  { id:'wg2a-2399', at:[-2.417,.601,-4.705], stand:[-2.36,-4.01], eye:[-2.28,.868,-4.499] },
  // Original WG2A bedside phone, already present in residence.py / ChargeAndSpectacles. View only.
  { id:'wg2a-0042', at:[-2.212,.622,-4.752], stand:[-2.13,-3.75], eye:[-2.11,.95,-4.34] },
  { id:'wg2a-0041', at:[1.204,.456,-2.401], stand:[1.125,-1.644], eye:[1.253,1.081,-2.121] },
  { id:'wg2a-0095', at:[1.31,.521,-3.699], stand:[-.109,-3.346], eye:[.304,1.27,-2.032], seat:[1.3,.469,-3.652] },
  { id:'wg2a-0099', at:[-4.04,.446,-3.486], stand:[-3.794,-1.44], eye:[-2.124,1.621,-1.546] },
  { id:'wg2a-0145', at:[-5.51,1.361,-1.392], stand:[-3.958,-1.651], eye:[-3.322,1.31,-2.271], action:'拉开窗帘' },
  { id:'wg2a-0193', at:[3.767,.981,-4.832], stand:[3.631,-3.602], eye:[3.506,1.169,-3.731] },
  { id:'wg2a-2405', at:[5.922,1.235,3.33], stand:[5.805,4.08], eye:[6.323,1.473,3.951] },
  { id:'wg2a-2605', at:[-2.808,1.49,.261], stand:[-2.028,1.456], eye:[-2.077,1.611,1.673] },
  { id:'wg2b-0096', at:[2.47,1.677,.404], stand:[2.465,1.142], eye:[2.338,1.738,.895], action:'掀起翻盖' },
  { id:'wg2b-0195', at:[2.61,1.314,.404], stand:[2.52,1.33], eye:[2.69,1.42,.77], action:'轻推搭扣' },
  { id:'wg2b-0495', at:[3.033,1.317,.41], stand:[3.1,1.26], eye:[3.18,1.422,.833], action:'拨动小扣' },
  { id:'wg2b-0470', at:[2.057,1.027,.398], stand:[2.04,1.191], eye:[1.986,1.104,.861], action:'翻看报纸' },
];
export default parseStreetTargets([...targets,...d,...d2,...d4,...d17,{"id":"wg2b-0075","at":[-2.46475,1.43017,0.25581],"stand":[-2.25,1],"eye":[-2.3359,1.52007,0.70232],"reach":1.6},{"id":"wg2b-0171","at":[-10.9376,1.79422,2.72],"stand":[-10.25,2.75],"eye":[-10.52504,1.66569,2.738],"reach":1.6}]);
