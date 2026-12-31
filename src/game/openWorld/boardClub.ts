import { ENTITY_BY_ID } from './atlas';
import type { WorldEntity } from './types';
import { WORLD_CONFIG } from './config';

export const clubGames = ['compound-chess','skill-tic-tac-toe'] as const;
export type ClubGame = typeof clubGames[number];
export type Invite = {
  host: string;
  game: ClubGame;
  tier: number;
  losses: number;
  returning: boolean;
};
export interface ClubState {
  active: Invite | null;
  // Best level completed against each actual host. The global best controls the reward.
  wins: Partial<Record<ClubGame, Record<string, number>>>;
}
export type ClubAction =
  | { type: 'accept'; game: ClubGame }
  | { type: 'win' | 'loss' | 'claim' | 'cancel' | 'easier'; invite: Invite };
export interface ClubView {
  state: ClubState;
  here: boolean;
  cost: number;
  distance: number;
  bearing: number;
}
export const emptyClub = (): ClubState => ({active:null,wins:{}});
export const venue = (game: ClubGame) => 'playground:'+game;
export const destination = (invite: Invite) => invite.returning ? invite.host : venue(invite.game);
export function isHost(id: string) {
  const entity = ENTITY_BY_ID[id];
  return entity?.kind === 'npc' && entity.panel.type === 'character';
}
const isGame = (id: unknown): id is ClubGame => clubGames.some(g=>g===id && ENTITY_BY_ID[venue(g)]?.panel.type==='game');
export const rank = (state: ClubState, game: ClubGame) => Math.max(0,...Object.values(state.wins[game] ?? {}));
export const nextTier = (state: ClubState, game: ClubGame) => Math.min(3, rank(state,game)+1);
export const award = (state: ClubState, game: ClubGame, tier: number) =>
  tier > rank(state,game) ? [0,12,18,24][tier] ?? 0 : 0;

export function nearby(entity: WorldEntity | undefined, x: number, z: number) {
  return !!entity && Math.hypot(entity.x-x,entity.z-z)-entity.radius < WORLD_CONFIG.interactionRange;
}

export function clubView(state: ClubState, panelId: string | null, x: number, z: number, yaw: number, cost: number): ClubView {
  const target = state.active && ENTITY_BY_ID[destination(state.active)];
  const dx = target ? target.x-x : 0, dz = target ? target.z-z : 0;
  const right = dx*Math.cos(yaw)-dz*Math.sin(yaw);
  const forward = -dx*Math.sin(yaw)-dz*Math.cos(yaw);
  return {state,here:!!panelId && nearby(ENTITY_BY_ID[panelId],x,z),cost,
    distance:Math.hypot(dx,dz),bearing:Math.atan2(right,forward)};
}

// Commands carry the actual invitation object. An old Worker reply or double click
// cannot resolve the next match, even against the same host at the same cabinet.
export function clubTransition(state: ClubState, at: string, action: ClubAction): {next: ClubState; reward:number} | null {
  const current = state.active;
  const change = (active: Invite | null) => ({next:{...state,active},reward:0});
  if (action.type==='accept') {
    if (current || !isHost(at) || !isGame(action.game)) return null;
    return change({host:at,game:action.game,tier:nextTier(state,action.game),losses:0,returning:false});
  }
  if (!current || action.invite !== current) return null;
  const cabinet = venue(current.game);
  if (action.type==='cancel') {
    if (current.returning || (at!==current.host && at!==cabinet)) return null;
    return change(null);
  }
  if (action.type==='claim') {
    if (at!==current.host || !current.returning) return null;
    const {game,host,tier} = current;
    const prior = state.wins[game] ?? {};
    const wins = {...state.wins,[game]:{...prior,[host]:Math.max(tier,prior[host]??0)}};
    return { next:{active:null,wins},reward:award(state,game,tier) };
  }
  if (at!==cabinet || current.returning) return null;
  if (action.type==='easier' && current.losses>0 && current.tier>1) {
    return change({...current,tier:current.tier-1,losses:0});
  }
  if (action.type==='loss') return change({...current,losses:Math.min(999,current.losses+1)});
  if (action.type==='win') return change({...current,returning:true});
  return null;
}

const validTier = (n: unknown): n is number => typeof n==='number' && Number.isInteger(n) && n>=1 && n<=3;
export function restoreClub(raw: unknown, visited: string[]): ClubState {
  const clean = emptyClub();
  if (!raw || typeof raw!=='object') return clean;
  const {active,wins} = raw as Partial<ClubState>;
  for (const game of clubGames) {
    if (!visited.includes(venue(game)) || !isGame(game)) continue;
    const records = wins?.[game];
    if (!records || typeof records!=='object') continue;
    for (const [host,tier] of Object.entries(records)) {
      if (!isHost(host) || !visited.includes(host) || !validTier(tier)) continue;
      (clean.wins[game] ??= {})[host]=tier;
    }
  }
  if (active && isHost(active.host) && visited.includes(active.host) && isGame(active.game) &&
      validTier(active.tier) && active.tier<=nextTier(clean,active.game) && typeof active.returning==='boolean' &&
      (!active.returning || visited.includes(venue(active.game)))) {
    const {host,game,tier,returning,losses} = active;
    clean.active={host,game,tier,returning,losses:Number.isInteger(losses)?Math.max(0,Math.min(999,losses)):0};
  }
  return clean;
}
