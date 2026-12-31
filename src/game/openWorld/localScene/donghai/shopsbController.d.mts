import type{Group}from 'three';import type{StreetController,Block}from './types';export function mountCraft(root:Group,blocks:Block[]):Pick<StreetController,'floor'|'update'|'blocked'|'dispose'>;
