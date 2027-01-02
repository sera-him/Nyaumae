import type { Focus, WalkDomain } from './types';

/** These are candidate locations in the walkable story world, outside the save atlas. */
export const districts = {
  residence: ['梧桐小院','Plane Tree Court'],
  market: ['老街市集','Old Street'],
  shops: ['老街便利店片区（候选）','Old Street Shop Lane (candidate)'],
  shopsb:['老街修补果摊街（候选区）','Old Street Craft Lane (candidate)'],
  shopsc:['老街早点餐饮街（候选区）','Old Street Food Lane (candidate)'],
  transit: ['公交站与车厢','Bus Stop'],
  port: ['渔港与渔具铺','Fishing Harbour'],
  ferry: ['海堤候船平台（候选）','Seawall Ferry Landing (candidate)'],
  campus: ['小学与体育馆','School & Gym'],
  community: ['旧住宅楼道与屋顶','Old Apartments'],
  street: ['幸福巷临街（候选）','Xingfu Lane Street (candidate)'],
  parking: ['旧停车场凉棚','Former Parking Lot'],
  bridge: ['桥洞猫窝','River Bridge'],
} as const;
export type Place = keyof typeof districts;
export type Weather = 'clear' | 'rain' | 'mist';
export interface TripState {
  place: Place;
  loading: boolean;
  failed: boolean;
  targets: Focus[];
  names: Record<string,string>;
  current: Focus | null;
  action?: string;
  alternateAction?: string;
  seated: boolean;
  inspecting: boolean;
  hour: number;
  weather: Weather;
  auto: boolean;
  low: boolean;
  muted: boolean;
  note: string;
  help: boolean;
  visits: number;
}
export type TripListener = (state: TripState | null) => void;

export const bounds = { x:14.6, z:13.6 };
export const bodyRadius = .27;
export const eyeHeight = 1.58;

export function hitsBlock(x:number,z:number,r:number,blocks: readonly (readonly [number,number,number,number,number?])[],domain?:WalkDomain) {
  if(domain ? x<domain.minX||x>domain.maxX||z<domain.minZ||z>domain.maxZ : Math.abs(x)>bounds.x||Math.abs(z)>bounds.z) return true;
  for(const [cx,cz,w,d,yaw=0] of blocks) {
    const u=x-cx, v=z-cz;
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const a=Math.max(0,Math.abs(u*c-v*s)-w*.5);
    const b=Math.max(0,Math.abs(v*c+u*s)-d*.5);
    if (a*a+b*b < r*r) return true;
  }
  return false;
}
export function sunset(hour:number) {
  const altitude=Math.sin((hour-6)*Math.PI/12);
  const v=Math.min(1,Math.max(0,(.125-altitude)/.31));
  return v*v*(3-2*v);
}
export function aimTarget(targets:Focus[],x:number,y:number,z:number,dx:number,dy:number,dz:number) {
  let best:Focus|null=null,bestDot=-Infinity,bestLen=Infinity;
  for (const t of targets) {
    const a=t.at[0]-x,b=t.at[1]-y,c=t.at[2]-z;
    const d=Math.hypot(a,c);
    if (d>(t.reach??2.35)) continue;
    const len=Math.hypot(d,b);
    const dot=(a*dx+b*dy+c*dz)/Math.max(.01,len);
    if(dot<.28)continue;
    // Angular reticle proximity is primary; distance only breaks effectively collinear ties.
    // Exact aimed physical shelf surfaces cannot be stolen by a nearer adjacent item.
    if(dot>bestDot+1e-6||(Math.abs(dot-bestDot)<=1e-6&&len<bestLen)){best=t;bestDot=dot;bestLen=len;}
  }
  return best;
}
