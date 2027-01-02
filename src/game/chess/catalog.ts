import { ENGLISH_VULNERABLE, type PieceType } from './types';
import { materialTier, palette, tierName } from './tier';

// Keep search, the grade table and highlighted names on the same definitions.
const entries = [
  ['S','星舰','Starship',0],
  ['U','太空人','Astronaut',0],
  ['G','猫娘','Catgirl',0],
  ['K','王','King',1],
  ['M','老鼠','Mouse',1],
  ['RB','兔子','Rabbit',0],
  ['Q','后','Queen',1],
  ['H','巨鲸','Whale',1],
  ['O','鸵鸟','Ostrich',0],
  ['J','圣骑士','Paladin',1],
  ['R','车','Rook',2],
  ['C','大炮','Cannon',2],
  ['A','天线','Antenna',2],
  ['W','女巫','Witch',2],
  ['IW','反女巫','Anti-Witch',0],
  ['L','英语','English',2],
  ['B','教','Bishop',2],
  ['N','马','Knight',2],
  ['Y','缅因猫','Maine Coon',1],
  ['T','猫','Cat',3],
  ['E','象','Elephant',3],
  ['X','火箭','Rocket',0],
  ['P','兵','Pawn',6],
  ['Z','骷髅兵','Skeleton',0],
  ['IZ','反骷髅兵','Anti-Skeleton',0],
] as const satisfies readonly (readonly [PieceType,string,string,number])[];

export const valueCatalog = entries.map(([type,name,english,count])=>({
  type, name, english, count, star:ENGLISH_VULNERABLE.includes(type),
}));
function localize(en:boolean) {
  return valueCatalog.map(({type,name,english,count,star})=>({
    letter:type, name:en?english:name, count,
    tier:tierName(materialTier(type),en)+(star?'*':''),
  }));
}
export const chessPieceTiers = localize(false);
export const chessPieceTiersEn = localize(true);

export const pieceClasses: Record<string,string> = {};
for (const {type,name} of valueCatalog) {
  const color = palette[materialTier(type).color].text;
  pieceClasses[name] = color;
  for (let mask=0;mask < (1<<type.length);mask++) {
    const key = Array.from(type,(c,i)=>mask&(1<<i)?c.toLowerCase():c).join('');
    pieceClasses[key] = color;
  }
}
pieceClasses['炮'] = pieceClasses.C;
