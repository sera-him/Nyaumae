import type * as THREE from 'three';
import type {Place,Weather} from './travel';

/** All coordinates are local metres, Y up. A camera with yaw = 0 looks north (-Z). */
export type XYZ = [number, number, number];
export type TargetBehavior =
  | {kind:'spring-grip';node:string;phase:number}
  | {kind:'fixed-grip';node:string;releaseAction:string;heldNote:string;releaseNote:string}
  | {kind:'place-prop';node:string;route:[XYZ,XYZ,XYZ];duration:number;removeAction:string;placedNote:string;removedNote:string}
  | {kind:'clip-toggle';node:string;clip:string;mode:'toggle'|'pulse';closeAction:string;openedNote:string;closedNote:string;gate?:{closed:Block[];open:Block[];sweep:Block[]}};
export interface Focus {
  id: string;
  /** A real feature on the model, used for aiming and close inspection. */
  at: XYZ;
  /** Safe foot position for looking at it. Supply for each entry. */
  stand: [x: number, z: number];
  /** Optional close-up camera position. */
  eye?: XYZ;
  /** Local action in addition to inspection. */
  action?: string;
  /** Validated declarative physical action preset; never interpreted as executable source. */
  behavior?:TargetBehavior;
  /** Sitting moves the camera and disables walking until the visitor gets up. */
  seat?: XYZ;
  /** Horizontal interaction distance, default 2.35 m. */
  reach?: number;
}
export type Block = [x: number, z: number, width: number, depth: number, yaw?: number];
/** Trusted local scene extent; only authored code may choose an exception. */
export interface WalkDomain { minX:number; maxX:number; minZ:number; maxZ:number; }
export interface StreetFrame {
  dt: number;
  time: number;
  hour: number; // [0, 24)
  night: number; // 0 day, 1 dark
  rain: number; // 0..1
  /** Actual selected environment weather; old controllers remain independent. */
  weather?:Weather;
  wind: number; // 0..1
  x: number;
  z: number;
  yaw?:number;
  focus: string | null;
  seated: string | null;
  inspecting: boolean;
  low: boolean;
  muted: boolean;
}
export interface StreetController {
  update?(frame: StreetFrame): void;
  /** Return a visitor-facing response or nothing. */
  act?(id: string): string | void;
  label?(id: string): string | undefined;
  /** Fixed physical heading (radians), independent of the direction of approach. */
  seatYaw?(id: string): number | undefined;
  // Additional controls can be used by a specific physical seat without changing existing standing actions.
  seatAllowed?(id:string,seating:boolean):boolean;
  syncPlayer?(x:number,z:number,yaw:number):void;
  seatedAlternateLabel?(id:string):string|undefined;
  seatedAlternateAct?(id:string):string|void;
  alternateLabel?(id:string):string | undefined;
  alternateAct?(id:string):string | void;
  /** A second viewpoint for an action away from the usual inspection point. */
  actionView?(id: string): { at: XYZ; eye: XYZ } | undefined;
  blocked?(x: number, z: number, radius: number): boolean;
  floor?(x: number, z: number): number;
  sheltered?(x: number, z: number): boolean;
  dispose?(): void;
}
export interface Street {
  file: string; // e.g. 'market.glb'
  spawn: [x: number, z: number, yaw: number];
  walkDomain?:WalkDomain;
  targets: Focus[]; // Existing inline districts; externalized districts leave this empty.
  targetFile?: string; // Immutable, versioned data-only JSON relative to the district asset directory.
  /** Supplemental source-reviewed details on their own editable GLB. */
  additionalTargets?: Focus[];
  /** Actual local controls for existing objects; not extra original-design ID registrations. */
  controls?:Array<Focus&{name:string}>;
  /** Candidate physical path between two independently budgeted subdistricts. */
  links?:Array<{id:string;to:Place;arrival:[number,number,number,number?]}>;
  extras?: {file:string;at:XYZ;yaw?:number;targetIds:readonly string[]}[];
  blocks: Block[];
  layoutExternal?:true;
  packMember?:import('./regionPack').RegionMember;
  clipAliases?:Readonly<Record<string,string>>;
  fallback?:{file:string;targetFile:string;extras?:Street['extras'];blocks:Block[];revisions:Record<string,string>};
  /** Root loaded by GLTFLoader. Player and camera use the same coordinates. */
  mount(root: THREE.Group,targets:readonly Focus[],blocks?:Block[]): StreetController;
}
