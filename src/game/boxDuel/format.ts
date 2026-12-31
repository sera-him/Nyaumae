import type { Seat } from './engine';
import type { BoxFrame, Seats } from './record';
const usd = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:0,maximumFractionDigits:2});
export const fmt = (amount:number) => usd.format(amount);
export const compact = (amount:number) => amount === 1000000 ? '1M' : amount >= 1000 ? (amount/1000)+'k' : String(amount);
export const seatName = (seats:Seats,i:Seat,en:boolean) => (seats[i] ? 'AI' : en ? 'Player' : '玩家') + ' ' + (i+1);

export function frameText(frame:BoxFrame, en:boolean) {
  const { state:s, move }=frame;
  if (!move || move.type==='next') return s.phase==='result' ? (en?'Match complete':'全局结束') :
    (en?'Round '+s.round+' · Choose one case to keep':'第 '+s.round+' 轮 · 选一只幸运箱留到最后');
  switch(move.type) {
    case 'select': return (en?'Reserved case ':'选定幸运箱 ')+ '#'+move.id;
    case 'open': return '#'+move.id+'  '+(en?'revealed ':'开出 ')+fmt(s.cases[move.id-1].amount);
    case 'offer': return (en?'Banker offers ':'资本家出价 ')+fmt(move.price);
    case 'negotiate': return (en?'Counteroffer ':'参赛者议价 ')+fmt(move.price);
    case 'reject': return en?'Offer declined, keep opening':'拒绝出价，继续开箱';
    case 'decline': return en?'Counter declined, no more counters this round':'议价被拒，本轮不能再议价';
    case 'agree': return (en?'Counter accepted at ':'议价成交 ')+fmt(s.counter);
    case 'accept': return (en?'Sold for ':'接受出价 ')+fmt(s.offer);
  }
}
