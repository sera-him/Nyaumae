/** Isolated W23P candidate controller. Integrator composes with existing parking
 * controller so old wg2b-0043, its exact text and canopy shelter remain untouched.
 * This is a physical scene animation, not a new narrative claim or interaction menu.
 */
import {AnimationMixer,LoopRepeat} from 'three';
export const repairBlocks=Object.freeze([[4.20,-3.20,1.34,2.70],[5.25,-3.775,.96,1.20]]);
export function mountParkingRepair(root, oldController){
  const owner=root.getObjectByName('W23P_CandidateParkingRepair');
  if(!owner)throw new Error('Missing real repair scene owner');
  const clips=(root.animations??[]).filter(x=>x.name==='W23P_RepairRoutine');
  if(clips.length!==1)throw new Error('Repair scene requires one real animated clip, not fallback');
  const clip=clips[0],mixer=new AnimationMixer(root),action=mixer.clipAction(clip).setLoop(LoopRepeat,Infinity).play();
  let disposed=false;
  return {
    ...oldController,
    update(frame){
      if(disposed)return;
      oldController?.update?.(frame);
      mixer.update(Math.min(.1,Math.max(0,frame.dt)));
    },
    act(id){
      if(disposed)return;
      if(id==='wg2b-0029')return '维修师傅：先比量尺寸，再看看螺帽松不松。工具放回车斗就好。';
      return oldController?.act?.(id);
    },
    label(id){
      if(disposed)return;
      if(id==='wg2b-0029')return '搭话';
      return oldController?.label?.(id);
    },
    dispose(){
      if(disposed)return;disposed=true;
      action.stop();mixer.stopAllAction();mixer.uncacheClip(clip);mixer.uncacheRoot(root);
      oldController?.dispose?.();
    }
  };
}
