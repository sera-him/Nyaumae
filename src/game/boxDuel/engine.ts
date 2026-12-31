import { createSeededRandom } from '../ai/difficulty';

export const AMOUNTS = [0.01, 1, 5, 10, 25, 50, 75, 100, 200, 300, 400, 500, 750, 1000, 5000, 10000, 25000, 50000, 75000, 100000, 200000, 300000, 400000, 500000, 750000, 1000000] as const;
export const OFFER_NODES = [6, 11, 15, 18, 20, 21, 22, 23, 24] as const;
export const STAGES = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'] as const;

export type Seat = 0 | 1;
export type BoxPhase = 'select' | 'opening' | 'offer' | 'decide' | 'capDecide' | 'end' | 'result';
export type BoxMove =
  | { type:'select' | 'open'; id:number }
  | { type:'offer' | 'negotiate'; price:number }
  | { type:'accept' | 'reject' | 'agree' | 'decline' | 'next' };
export interface BoxCase { id:number; amount:number; opened:boolean; isPlayer:boolean }
export interface BoxRound {
  round:number;
  con:Seat;
  type:'accept' | 'agree' | 'keep';
  actual:number;
  gains:readonly [number,number];
  lucky:number;
}
export interface BoxMatch {
  readonly round:number;
  readonly rounds:number;
  readonly scores:readonly [number,number];
  readonly phase:BoxPhase;
  readonly cases:readonly BoxCase[];
  readonly opened:number;
  readonly energy:0|1;
  readonly offer:number;
  readonly counter:number;
  readonly history:readonly BoxRound[];
}

// All balances and comparisons cross the settlement boundary in integer cents.
export const cents = (value:number) => Math.round(value * 100);
export const money = (value:number) => cents(value) / 100;
export const validPrice = (v:number) => Number.isFinite(v) && v >= 0 &&
  Number.isSafeInteger(cents(v) * 32) && money(v) === v;

export const contestant = (game:BoxMatch):Seat => game.round % 2 === 1 ? 0 : 1;
export const otherSeat = (seat:Seat):Seat => seat === 0 ? 1 : 0;
export function actingSeat(game:BoxMatch):Seat | null {
  if (game.phase === 'result' || game.phase === 'end') return null;
  return game.phase === 'offer' || game.phase === 'capDecide' ? otherSeat(contestant(game)) : contestant(game);
}

function deal(seed:number, round:number):BoxCase[] {
  // A new stream per round. Earlier deals and bot decisions cannot alter future deals.
  const random = createSeededRandom((seed ^ Math.imul(0x9e3779b1, round)) >>> 0);
  const values = [...AMOUNTS];
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values.map((amount,i) => ({ id:i + 1, amount, opened:false, isPlayer:false }));
}

export function startBox(seed:number, rounds=4):BoxMatch {
  if (![2,4,6,8].includes(rounds)) throw new RangeError('Expected 2, 4, 6 or 8 rounds');
  return { round:1, rounds, phase:'select', cases:deal(seed,1), scores:[0,0], energy:1, opened:0,
    offer:0, counter:0, history:[] };
}

export function remainingAmounts(game:BoxMatch):number[] {
  // Subtract only revealed values. Never read the mapping of a still closed case.
  const seen = new Set(game.cases.filter(b => b.opened).map(b => b.amount));
  return AMOUNTS.filter(value => !seen.has(value));
}

export function stageOf(opened:number):number {
  return OFFER_NODES.findIndex(count => count === opened);
}

export interface BoxView {
  phase:BoxPhase;
  available:number[];
  amounts:number[];
  remainingRounds:number;
  lead:number;
  energy:number;
  stage:number;
  offer:number;
  counter:number;
}

export function publicView(game:BoxMatch):BoxView {
  const con = contestant(game);
  return {
    phase:game.phase, available:game.cases.filter(c => !c.opened && !c.isPlayer).map(c => c.id),
    amounts:remainingAmounts(game), remainingRounds:game.rounds - game.round,
    lead:money(game.scores[con] - game.scores[otherSeat(con)]),
    energy:game.energy, stage:stageOf(game.opened), offer:game.offer, counter:game.counter,
  };
}

function settle(s:BoxMatch, type:BoxRound['type']):BoxMatch {
  const lucky = s.cases.find(c => c.isPlayer);
  if (!lucky) throw new Error('Missing lucky case');
  const actual = lucky.amount;
  const price = type === 'keep' ? actual : type === 'accept' ? s.offer : s.counter;
  const con = contestant(s);
  const delta = (cents(actual) - cents(price)) / 100;
  const gains: [number,number] = con === 0 ? [price,delta] : [delta,price];
  const scores:[number,number] = [
    (cents(s.scores[0]) + cents(gains[0])) / 100, (cents(s.scores[1]) + cents(gains[1])) / 100,
  ];
  return { ...s, phase:'end', scores, history:[...s.history, { type, con, round:s.round, actual, lucky:lucky.id, gains }] };
}

/** Pure, phase-checked transition. Invalid input retains identity and consumes nothing. */
export function playBox(s:BoxMatch, move:BoxMove, seed:number):BoxMatch {
  switch (move.type) {
    case 'select':
    case 'open': {
      const select = move.type === 'select';
      if (s.phase !== (select ? 'select' : 'opening')) return s;
      const box = s.cases[move.id - 1];
      if (!box || box.id !== move.id || box.opened || box.isPlayer) return s;
      const cases = s.cases.slice();
      cases[move.id - 1] = { ...box, opened:!select, isPlayer:select };
      if (select) return { ...s, cases, phase:'opening' };
      const opened = s.opened + 1;
      const next:BoxMatch = { ...s, cases, opened, phase:stageOf(opened) >= 0 ? 'offer' : 'opening' };
      return opened === 25 ? settle(next,'keep') : next;
    }
    case 'offer':
      if (s.phase !== 'offer' || !validPrice(move.price)) return s;
      return { ...s, phase:'decide', offer:move.price };
    case 'negotiate':
      if (s.phase !== 'decide' || !s.energy || !validPrice(move.price) || move.price < s.offer) return s;
      return { ...s, phase:'capDecide', energy:0, counter:move.price };
    case 'accept': return s.phase === 'decide' ? settle(s,move.type) : s;
    case 'agree': return s.phase === 'capDecide' ? settle(s,move.type) : s;
    case 'reject':
    case 'decline':
      return s.phase === (move.type === 'reject' ? 'decide' : 'capDecide')
        ? { ...s, phase:'opening', offer:0, counter:0 } : s;
    case 'next':
      if (s.phase !== 'end') return s;
      if (s.round === s.rounds) return { ...s, phase:'result' };
      return { ...s, round:s.round + 1, phase:'select', cases:deal(seed,s.round + 1),
        opened:0, energy:1, offer:0, counter:0 };
  }
}
