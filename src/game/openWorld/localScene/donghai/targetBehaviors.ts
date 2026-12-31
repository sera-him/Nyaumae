import type {Group,Object3D} from 'three';
import type {Focus,StreetFrame,TargetBehavior,XYZ} from './types';

type GripState={node:Object3D;config:Extract<TargetBehavior,{kind:'spring-grip'|'fixed-grip'}>;action:string;base:number;age:number;held:boolean};
/** Data-driven, bounded presets. No script strings, arbitrary property access or eval.
 * Use only explicitly reviewed existing scene nodes, each of which must really exist.
 * The chosen ring alone rebounds; fixed support bars never receive a transform. */
export function authoredGripActions(root:Group,targets:readonly Focus[]){
  const map=new Map<string,GripState>();
  for(const focus of targets){
    if(focus.behavior?.kind!=='spring-grip'&&focus.behavior?.kind!=='fixed-grip')continue;
    const node=root.getObjectByName(focus.behavior.node);
    if(!node)throw Error('Missing authored behavior pivot '+focus.id+' '+focus.behavior.node);
    if(!focus.action||focus.seat)throw Error('Invalid authored grip action '+focus.id);
    map.set(focus.id,{node,config:focus.behavior,action:focus.action,base:node.rotation.z,age:3,held:false});
  }
  return {
    update({dt,time,wind,focus}:Pick<StreetFrame,'dt'|'time'|'wind'|'focus'>){
      for(const [id,state] of map){
        if(state.config.kind==='spring-grip'){
          const age=state.age=Math.min(6,state.age+dt);
          const rebound=Math.exp(-age*2.62)*Math.sin(10*age);
          state.node.rotation.z=state.base+(.009+wind*.006)*Math.sin(time*1.65+state.config.phase*.33)+rebound*.322;
        }else if(focus!==id){state.held=false;}
      }
    },
    act(id:string){
      const s=map.get(id);if(!s)return undefined;
      if(s.config.kind==='spring-grip'){s.age=0;return '握住后松手，这只原吊环轻轻回摆。';}
      s.held=!s.held;return s.held?s.config.heldNote:s.config.releaseNote;
    },
    label(id:string){
      const s=map.get(id);if(!s||s.config.kind!=='fixed-grip')return undefined;
      return s.held?s.config.releaseAction:s.action;
    },
    dispose(){
      for(const s of map.values())if(s.config.kind==='spring-grip')s.node.rotation.z=s.base;
      map.clear();
    },
  };
}

/** Bounded data-defined placement paths. A local candidate demonstration, not saved inventory.
 * Each visible object moves along a physical route; no clone/teleport into another scene. */
export function authoredPlacementActions(root:Group,targets:readonly Focus[]){
  type Placement=Extract<TargetBehavior,{kind:'place-prop'}>;
  const entries=new Map<string,{node:Object3D;config:Placement;action:string;original:XYZ;visible:boolean;position:number;placed:boolean}>();
  for(const t of targets){
    if(t.behavior?.kind!=='place-prop')continue;
    const node=root.getObjectByName(t.behavior.node);if(!node||!t.action)throw Error('Missing physical placement node '+t.id);
    entries.set(t.id,{node,config:t.behavior,action:t.action,original:node.position.toArray() as XYZ,visible:node.visible,position:0,placed:false});
    node.position.set(...t.behavior.route[0]);node.visible=false;
  }
  return{
    update(dt:number){
      for(const s of entries.values()){
        s.position=Math.max(0,Math.min(1,s.position+dt/s.config.duration*(s.placed?1:-1)));
        const segment=s.position<.5?0:1,t=s.position*2-segment,e=t*t*(3-2*t),a=s.config.route[segment],b=s.config.route[segment+1];
        s.node.position.set(...a.map((x,i)=>x+(b[i]-x)*e) as XYZ);
        s.node.visible=s.position>0||s.placed;
      }
    },
    label(id:string){const s=entries.get(id);return s?s.placed?s.config.removeAction:s.action:undefined;},
    act(id:string){const s=entries.get(id);if(!s)return undefined;s.placed=!s.placed;return s.placed?s.config.placedNote:s.config.removedNote;},
    dispose(){for(const s of entries.values()){s.node.position.set(...s.original);s.node.visible=s.visible;}entries.clear();},
  };
}
