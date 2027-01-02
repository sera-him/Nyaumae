import { memo } from 'react';
import reader from './reader.svg?no-inline';

export const ReadingRoom = memo(function ReadingRoom() {
  return (
    <>
      <svg className="wall" aria-hidden="true">
        <defs>
          <pattern id="fml-spines" patternUnits="userSpaceOnUse" width="127" height="62">
            <path fill="#0c2827" d="M0 0h127v62H0z" />
            <path fill="#684133" d="M3 15h9v39H3zM37 7h11v47H37zM78 10h6v44H78zM112 22h11v32h-11z" />
            <path fill="#3b5852" d="M13 11h7v43h-7zM23 19h10v35H23zM50 12h8v42h-8zM94 7h15v47H94z" />
            <path fill="#826640" d="M60 19h8v35h-8zM69 24h6v30h-6zM85 16h7v38h-7z" />
            <path
              d="M4 20h7m-7 2h7m4-4h4m0 29h-5m11-18h6M38 12h9m-9 4h9m-9 28h9m-9 3h9m5-24h4m6 1h5m4 7h3m23-18h10m-10 2h10m-10 31h10m6 1h9"
              stroke="#d4a96a"
              opacity=".6"
            />
            <path fill="#2c1f1d" d="M0 54h127v8H0z" />
            <path d="M0 54h127" stroke="#96673e" strokeWidth="2" />
          </pattern>
          <linearGradient id="fml-shade" x2="0" y2="1">
            <stop stopColor="#0d2322" stopOpacity=".7" />
            <stop offset="1" stopColor="#193b34" stopOpacity=".28" />
          </linearGradient>
        </defs>
        <rect width="100%" height="100%" fill="url(#fml-spines)" />
        <rect width="100%" height="100%" fill="url(#fml-shade)" />
        <rect y="85%" width="100%" height="16%" fill="#76503a" />
        <line stroke="#cea56b" y1="85%" y2="85%" x1="0" x2="100%" />
      </svg>
      <img
        className="portrait"
        src={reader}
        alt="暖灯下，FEMME 坐在桌子对面，手中握着钢笔，面前摊开一本书。"
      />
    </>
  );
});
