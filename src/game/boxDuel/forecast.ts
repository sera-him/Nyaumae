import { createSeededRandom } from '../ai/difficulty';
import { AMOUNTS, cents, money } from './engine';

export interface BoxContext {
  /** Contestant's current cumulative net score minus the banker's, before this round. */
  lead:number;
  remainingRounds:number;
  energy?:number;
}
export interface PriceResult {
  /** Win counts when this round ends at price (or keeps) and later rounds all keep. */
  wins:number;
  draws:number;
  outcomes:number;
  /** Expected change in the contestant's lead, in dollars. */
  delta:number;
  score:number;
}
const continuations:number[][] = [[0]];

// If neither side can force an improvement, either can veto every trade and keep.
// After this round, the next contestant is the other player. For 0..3 future
// rounds we enumerate all possible independent lucky amounts. For longer matches
// a fixed stream of whole trajectories keeps the first decision inexpensive.
function future(rounds:number):number[] {
  if (continuations[rounds]) return continuations[rounds];
  const values:number[] = [];
  if (rounds <= 3) {
    const tail = future(rounds-1);
    for (const amount of AMOUNTS) for (const x of tail) values.push(-cents(amount)-x);
  } else {
    const rng = createSeededRandom(173 + rounds);
    for (let i = 0; i < 8192; i++) {
      let delta = 0;
      for (let j = 0; j < rounds; j++) {
        const amount = AMOUNTS[Math.floor(rng() * AMOUNTS.length)];
        delta += (j % 2 ? 1 : -1) * cents(amount);
      }
      values.push(delta);
    }
  }
  continuations[rounds] = values.sort((a,b) => a - b);
  return continuations[rounds];
}

function lowerBound(list:readonly number[], target:number):number {
  let lo=0, hi=list.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (list[mid] < target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/**
 * Compare selling for p (final lead D + 2p - x) to keeping the hidden x
 * (D + x). Only public amounts enter. A tie is half a point. This evaluates
 * a specific continuation, not a claim about a human's next offer.
 */
export function boxForecast(amounts:readonly number[], context:BoxContext, price?:number):PriceResult {
  if (amounts.length === 0) throw new RangeError('No remaining amounts');
  const later = future(Math.min(7,Math.max(0,Math.trunc(context.remainingRounds))));
  const lead = cents(context.lead);
  const outcomes = later.length * amounts.length;
  let wins=0, draws=0, total=0;
  for (const value of amounts) {
    const diff = price === undefined ? cents(value) : 2*cents(price)-cents(value);
    const need = -lead - diff;
    const tied = lowerBound(later,need);
    const above = later[tied] === need ? lowerBound(later,need + 1) : tied;
    wins += later.length - above;
    draws += above - tied;
    total += diff;
  }
  return { wins,draws,outcomes,delta:total/(100 * amounts.length),score:(wins + draws/2)/outcomes };
}

function analyze(amounts:readonly number[], level:number, context?:BoxContext) {
  const mean = amounts.reduce((s,x) => s + cents(x),0) / (100*amounts.length);
  // Lv4 values the final round exactly. Lv5 also projects later roles and scores.
  const useScore = context && (level >= 5 || context.remainingRounds === 0);
  const keep = useScore ? boxForecast(amounts,context) : undefined;
  const edge = (price:number) => {
    const extra = (price - mean) / Math.max(mean,0.01);
    if (useScore && keep) {
      const sale = boxForecast(amounts,context,price);
      const difference = sale.score - keep.score;
      // Preserve the direction of even a one-draw improvement. Use money for ties.
      if (difference !== 0) return difference;
      return Math.abs(extra) < 1e-12 ? 0 : extra / (4 * keep.outcomes);
    }
    return Math.abs(extra) < 1e-12 ? 0 : extra;
  };
  return { mean, edge };
}

export function planOffer(amounts:readonly number[], stage:number, level:number, context?:BoxContext):number {
  const { mean,edge } = analyze(amounts,level,context);
  const progress = stage / 8;
  const target = (level === 4 ? .78 : .82) + .12*progress - (context?.energy ? .015 : 0);
  // Sample likely acceptance bands, with an explicit no-sale fallback. Even at
  // the final offer the banker can refuse a counter and lose nothing this round.
  const options = [target-.14, target-.08, target-.035, target, target+.04, target+.075, .97, 1];
  let best=0, value=-Infinity;
  for (const ratio of options) {
    const price = Math.floor(mean * Math.min(1,ratio) * 100) / 100;
    const advantage = -edge(price);
    if (advantage < 0) continue;
    const likelihood = 1 / (1 + Math.exp((target - ratio) * 35));
    const utility = (advantage + 1e-12) * likelihood;
    if (utility > value) { best = price; value = utility; }
  }
  // The safe band can be very narrow when a single cent changes the winner.
  // Edge is nondecreasing with price. Search that band instead of defaulting
  // to a token zero bid when all the usual price points would give away a win.
  if (!best && mean > .01) {
    let low = 0, high = Math.floor(mean * 100);
    while (low < high) {
      const mid = Math.ceil((low+high)/2);
      if (edge(mid/100) <= 0) low = mid;
      else high = mid - 1;
    }
    best = low/100;
  }
  return best;
}

export function planCounterResponse(amounts:readonly number[], price:number, level:number, context?:BoxContext):boolean {
  return analyze(amounts,level,context).edge(price) <= 0;
}

export function planContestant(amounts:readonly number[], offer:number, energy:number, stage:number,
  level:number, context?:BoxContext):{action:'accept'} | {action:'reject'} | {action:'negotiate';counter:number} {
  const { mean,edge } = analyze(amounts,level,context);
  const benefit = edge(offer);
  if (benefit > 0 || (benefit === 0 && offer >= mean)) return { action:'accept' };
  const ratio = offer / mean;
  // Save the only counter for a relatively close bid, or use it before the
  // last chance expires. A failed counter forces continued opening.
  if (energy && (ratio >= .86 - .025*stage || stage === 8)) {
    const limit = (level >= 5 ? 1.04 : 1.015) + stage * .0025;
    let counter=0, value=-Infinity;
    for (const factor of [1,1.01,1.025,1.04,1.06,1.1,1.16]) {
      const ask = Math.max(money(offer+.01),Math.ceil(mean * factor * 100) / 100);
      const gain = edge(ask);
      if (gain < 0 || ask > Math.max(...amounts)) continue;
      const likelihood = 1 / (1 + Math.exp((ask / mean - limit) * 65));
      const utility = (gain + 1e-12) * likelihood;
      if (utility > value) { counter = ask; value = utility; }
    }
    if (counter) return { action:'negotiate', counter };
  }
  return { action:'reject' };
}
