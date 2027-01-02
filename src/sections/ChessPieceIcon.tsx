import { materialTier, palette, tierDots } from '@/game/chess/tier';
import { memo } from 'react';
import { type PieceType, type Player } from '@/game/chess/types';

// Original silhouettes on a 32 × 32 engraving grid. The second path cuts details into the die.
// Keep features broad enough for the twelve files to fit on a phone.
type Die = [silhouette: string, inlay?: string];
const dies: Record<PieceType, Die> = {
  K: ['M14 1h4v3h4v3h-4v5c8-7 16 1 9 9l-3 4H8l-3-4c-7-8 1-16 9-9V7h-4V4h4zM7 27h18v3H7z',
    'M16 14l4 4-4 5-4-5z'],
  Q: ['M3 11l7 6 6-12 6 12 7-6-5 13H8zM7 26h18v3H7zM1 8a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M13 4a3 3 0 1 0 6 0 3 3 0 1 0-6 0M26 8a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0',
    'M16 14l2.8 5-2.8 3-2.8-3z'],
  R: ['M5 5h5v5h4V5h4v5h4V5h5v9l-3 3v7H8v-7l-3-3zM5 26h22v4H5z',
    'M14 23v-4a2 2 0 0 1 4 0v4z'],
  B: ['M16 1c2 4 4 4 5 6l-7 8 2 2 7-8c6 8 1 11-3 14h-8C4 18 4 12 16 1M6 27l6-2h8l6 2v3H6z'],
  N: ['M4 18l5-8 3-2 1-6 5 4 3-2c5 5 7 12 6 20H11c0-3 5-6 6-10l-9 8-4-1zM8 26h20v4H8z',
    'M11 12l5-2-2 4h-3zM20 9q6 5 4 13h-3q2-6-1-13'],
  P: ['M10 10a6 6 0 1 1 12 0 6 6 0 0 1-12 0M11 17h10c-2 3 0 6 3 8H8c3-2 5-5 3-8M6 27h20v3H6z'],
  T: ['M4 5l8 5q4-1 8 0l8-5v12c0 7-6 11-12 11S4 24 4 17z',
    'M8 15l6 2q-3 6-6-2m16 0-6 2q3 6 6-2M13 21h6l-3 4z'],
  Y: ['M5 13L4 2l7 6 5-3 5 3 7-6-1 11 4 4-5 1 3 4-7 1-6 7-6-7-7-1 3-4-5-1z',
    'M8 13l6 2-2 3zm16 0-6 2 2 3zM12 20h8l-4 5z'],
  M: ['M4 16C-4 5 10-1 13 10h6c3-11 17-5 9 6l-5 2-4 8q-3 5-6 0l-4-8z',
    'M5 11a2.6 2.6 0 1 0 5.2 0 2.6 2.6 0 1 0-5.2 0M22 11a2.6 2.6 0 1 0 5.2 0 2.6 2.6 0 1 0-5.2 0M10 16h4v3h-3zm12 0h-4v3h3zM13 23h6l-3 3z'],
  RB: ['M10 14C-2-1 14-5 14 13h4C18-5 34-1 22 14c10 9 2 15-6 15S0 23 10 14z',
    'M9 19a2 2 0 1 0 4 0 2 2 0 1 0-4 0m10 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0M13 23h6l-3 3z'],
  E: ['M9 9q7-8 14 0c10-6 11 18 0 13l-4-1v4q0 6-6 4l-3-3 3-2 1 1v-4l-5 1C-2 27-1 3 9 9z',
    'M6 11q-2 6 2 8zm20 0q2 6-2 8zM10 14h4v3h-3zm12 0h-4v3h3z'],
  L: ['M2 7q8-3 13 2v19q-5-5-13-3zm15 2q5-5 13-2v18q-8-2-13 3z',
    'M5 10h7v3H8v2h3v2H8v2h4v3H5zm15 1 7-1v2l-7 1zm0 5 7-1v2l-7 1zm0 5 7-1v2l-7 1z'],
  A: ['M7 2l2 3q-8 7 0 15l-2 3Q-5 12 7 2m18 0-2 3q8 7 0 15l2 3Q37 12 25 2M11 7l2 2q-4 4 0 7l-2 2q-7-5 0-11m10 0-2 2q4 4 0 7l2 2q7-5 0-11M14 15a3 3 0 1 1 4 0l4 14H10z'],
  C: ['M4 18Q0 12 7 10l16-5 4 8-9 5a8 8 0 1 1-14 0M24 4l4-1 3 9-3 1zM19 23l9 3v3H16z',
    'M6 22a5 5 0 1 0 10 0 5 5 0 1 0-10 0M9 22a2 2 0 1 0 4 0 2 2 0 1 0-4 0'],
  W: ['M2 22l7-3L16 4l10-1-7 6 5 10 6 3c-5 7-23 7-28 0',
    'M10 17h12l1 3H9z'],
  IW: ['M30 10l-7 3-7 15-10 1 7-6-5-10-6-3c5-7 23-7 28 0',
    'M22 15H10l-1-3h14z'],
  Z: ['M9 22C-2 18 3 3 16 3s18 15 7 19v6h-4v-4h-2v4h-3v-4h-2v4H9z',
    'M7 14a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0m11 0a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0M16 17l2.5 4h-5z'],
  IZ: ['M8 22C-2 16 7 12 4 4l7 4q5-2 10 0l7-4c-3 8 6 12-4 18l-2 6h-4v-4h-4v4h-4z',
    'M7 12l7 3-2 4-4-1zm18 0-7 3 2 4 4-1zM16 17l3 4h-6z'],
  J: ['M16 2q5 5 12 5c0 13-3 17-12 23C7 24 4 20 4 7q7 0 12-5',
    'M14 8h4v5h5v4h-5v5l-2 3-2-3v-5H9v-4h5z'],
  H: ['M2 14Q4 5 14 10c7 4 6 9 12 3l-4-6q5 0 6 3l3-4q0 17-13 20C9 28 0 23 2 14',
    'M6 14a2 2 0 1 0 4 0 2 2 0 1 0-4 0M4 19q7 3 14 0-7 8-14 0'],
  O: ['M3 18q1-7 11-4l3 2V8c0-7 10-8 10-2l4 3-9 1v9c0 2-3 5-6 5l4 5h-4l-4-5-3 5H5l3-6q-4-1-5-5',
    'M21 6a1.7 1.7 0 1 0 3.4 0 1.7 1.7 0 1 0-3.4 0M6 16l9 3q-6 4-9-3'],
  X: ['M10 20C8 12 11 6 16 1c5 5 8 11 6 19l-6 3zm-2-4-4 5v7l6-5zm16 0 4 5v7l-6-5zM13 25h6l-3 6z',
    'M13 13a3 3 0 1 0 6 0 3 3 0 1 0-6 0'],
  U: ['M4 12c0-13 24-13 24 0h2v8h-3l-4 5H9l-4-5H2v-8zm4 15h16v3H8z',
    'M7 14q0-6 9-6t9 6q0 7-9 7t-9-7m3 1h3l2-4h-3z'],
  S: ['M16 1l5 11 5-6 4 16-9 3-1-5-4 10-4-10-1 5-9-3L6 6l5 6z',
    'M16 9l3 6-3 5-3-5zM6 13l4 6H6zm20 0-4 6h4z'],
  G: ['M3 16L5 4l7 6q4-2 8 0l7-6 2 12-2 11-6-3-5 5-5-5-6 3z',
    'M7 16l5 2 4-5 4 5 5-2q0 7-9 10-9-3-9-10M10 19h3v3h-3zm9 0h3v3h-3z'],
};

export const ChessPieceIcon = memo(function ChessPieceIcon({
  type, side, size = '100%', center = false, value,
}: { type: PieceType; side: Player; size?: number | string; center?: boolean; value?: number }) {
  const [body, inlay] = dies[type];
  const light = side === 'white';
  const tier = materialTier(type,value);
  const family = palette[tier.color];
  const royal = tier.color === '钻';
  const face = light ? family.face : '#14192c';
  const outline = light ? family.rim : family.bright;
  const ink = light ? family.ink : family.bright;
  const pips = tierDots(tier);
  return <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden="true" focusable="false"
    x={center ? -19 : undefined} y={center ? -19 : undefined} className="chess-die"
    data-type={type} data-side={side} data-tier={tier.label} pointerEvents="none">
    <circle cx="20" cy="21" r="18.5" fill="#060a16" opacity=".8"/>
    <circle cx="20" cy="19.5" r="17.8" fill={face} stroke={outline} strokeWidth={royal?2.45:1.75}/>
    <circle cx="20" cy="19.5" r="16.3" fill="none" stroke={light?'#fff':ink} strokeWidth=".8" opacity={light ? .78 : .27}/>
    <path d="M5 16a15.4 15.4 0 0 1 30 0q-15-9-30 0" fill="#fff" opacity={light ? .37 : .065}/>
    <g transform="translate(6.6 4.65) scale(.84)" fillRule="evenodd">
      <path d={body} fill={ink}/>
      {inlay && <path d={inlay} fill={face}/>}
    </g>
    {royal && <path d="M14.7 35.5l5.3-4 5.3 4-5.3 4z" fill="#ffd376" stroke="#283549" strokeWidth="1.1"/>}
    {tier.color==='辉金' && <path d="M13 33l7 2 7-2-7 5z" fill="#fff3ac" stroke="#854018" strokeWidth="1"/>}
    {pips>0 && <g fill={light?family.ink:family.bright}>
      {Array.from({length:pips},(_,i)=><circle key={i} cx={20+4.4*(i-(pips-1)/2)} cy="33.7" r="1.42"/>)}
    </g>}
  </svg>;
});
