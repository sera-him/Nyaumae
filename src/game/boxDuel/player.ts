import { chooseCapitalistCounterDecision, chooseCapitalistOffer, chooseCaseIndex, chooseContestantAction } from './ai';
import type { BoxMove, BoxView } from './engine';

// The block with positions has no amounts. The block with amounts has no positions.
// The adapter also keeps older, independently testable difficulty APIs usable.
export function boxBot(view:BoxView, level:number, random:()=>number):BoxMove {
  const pool = view.amounts.map(amount => ({ amount, opened:false, isPlayer:false }));
  const { stage, energy, offer, counter, lead, remainingRounds } = view;
  const context = { lead,remainingRounds,energy };
  switch (view.phase) {
    case 'select':
    case 'opening': {
      const indexes = view.available.map(() => ({ opened:false, isPlayer:false }));
      const idx = chooseCaseIndex(indexes, level, random);
      if (idx < 0) throw new Error('No selectable cases');
      return { type:view.phase === 'select' ? 'select':'open', id:view.available[idx] };
    }
    case 'offer':
      return { type:'offer', price:chooseCapitalistOffer(pool,stage,level,random,context) };
    case 'decide': {
      const move = chooseContestantAction(offer,pool,energy,stage,level,random,context);
      return move.action === 'negotiate' ? { type:'negotiate',price:move.counter } : { type:move.action };
    }
    case 'capDecide':
      return { type:chooseCapitalistCounterDecision(counter,pool,stage,level,random,context) ? 'agree':'decline' };
    case 'end':
      return { type:'next' };
    case 'result':
      throw new Error('Match complete');
  }
}
