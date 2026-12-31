// Export the exact SVG geometry used by the live board. No browser or image service required.
import { mkdirSync,writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ALL_PIECE_TYPES, CRITICAL_PIECES } from '../../src/game/chess/types.ts';
import { ChessPieceIcon } from '../../src/sections/ChessPieceIcon.tsx';
import { chessPieces } from '../../src/data/chess.ts';
import { exchangeValue } from '../../src/game/chess/evaluation.ts';

const dir=process.argv[2];
if (!dir) throw new Error('icons.mjs OUTPUT_DIRECTORY');
const ns='xmlns="http://www.w3.org/2000/svg"';
const chart=[];
const csv=['编号,名称,密集48子,中盘26子,稀疏4子'];
for (const [index,type] of ALL_PIECE_TYPES.entries()) {
  const name=chessPieces.find(piece=>piece.letter===type)?.name ?? type;
  const critical=CRITICAL_PIECES.includes(type);
  csv.push([type,name,...[48,26,4].map(n=>critical?'关键子':exchangeValue(type,0,n))].join(','));
  const x=22+index%5*236,y=134+Math.floor(index/5)*152;
  chart.push(`<g transform="translate(${x} ${y})"><rect width="219" height="136" rx="15" fill="#122137" stroke="#2d425d"/>`);
  for (const [i,side] of ['white','black'].entries()) {
    const source=renderToStaticMarkup(createElement(ChessPieceIcon,{type,side,size:128}));
    const body=source.slice(source.indexOf('>')+1,-6);
    mkdirSync(join(dir,side),{recursive:true});
    const title=(i?'黑方':'白方')+name;
    writeFileSync(join(dir,side,type+'.svg'),`<svg ${ns} viewBox="0 0 40 40" width="128" height="128" role="img"><title>${title}</title>${body}</svg>\n`);
    chart.push(`<svg viewBox="0 0 40 40" x="${20+94*i}" y="8" width="84" height="84">${body}</svg>`);
  }
  chart.push(`<text x="109" y="119" fill="${critical?'#ffd376':'#e9f5ff'}" text-anchor="middle" font-size="20">${name}  ·  ${type}</text></g>`);
}
writeFileSync(join(dir,'pieces.svg'),`<svg ${ns} width="1208" height="912" viewBox="0 0 1208 912" font-family="Microsoft YaHei, sans-serif"><rect width="1208" height="912" fill="#091325"/>
<text x="24" y="52" fill="#ebf5fb" font-weight="700" font-size="34">复合象棋   /   棋子图谱</text>
<text x="24" y="96" fill="#aec5de" font-size="21">薄荷色为白方，珊瑚色为黑方。金边标记关键子。</text>
<text x="1180" text-anchor="end" y="55" fill="#75e8bd" font-size="26">Nyaumæ</text>
${chart.join('\n')}</svg>\n`);
writeFileSync(join(dir,'exchange.csv'),'\ufeff'+csv.join('\r\n')+'\r\n');
console.log('Wrote',ALL_PIECE_TYPES.length*2,'icons, chart and values');
