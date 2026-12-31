import { memo } from 'react';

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
      <svg
        className="portrait"
        viewBox="0 0 270 164"
        role="img"
        aria-label="暖灯下，FEMME 坐在桌子对面，手中握着钢笔，面前摊开一本书。"
      >
        <defs>
          <radialGradient id="fml-halo">
            <stop stopColor="#fce39b" />
            <stop offset=".74" stopColor="#ce9a58" />
            <stop offset="1" stopColor="#99794b" />
          </radialGradient>
          <linearGradient id="fml-hair" x2="0.75" y2="1">
            <stop stopColor="#593b43" />
            <stop offset=".5" stopColor="#322631" />
            <stop offset=".98" stopColor="#221d2a" />
          </linearGradient>
          <linearGradient id="fml-face" x2="0" y2="1">
            <stop stopColor="#d39271" />
            <stop offset=".6" stopColor="#f6d2ab" />
            <stop offset="1" stopColor="#ffdfbb" />
          </linearGradient>
          <linearGradient id="fml-vest" x2=".75" y2=".5">
            <stop stopColor="#417066" />
            <stop offset="1" stopColor="#17433e" />
          </linearGradient>
        </defs>
        <path d="M66 138V90a69 69 0 1 1 138 0v48" stroke="#876441" strokeWidth="5" fill="url(#fml-halo)" />
        <g stroke="#ffe2a3" fill="none" opacity=".68">
          <path d="M71 136V90a64 64 0 0 1 128 0v46M62 134V90a73 73 0 1 1 146 0v44M135 18v86M70 91h130M80 52l55 39 55-39M94 39l41 52 41-52" />
          <circle cx="135" cy="90" r="51" />
        </g>
        <path
          d="M99 78C98 48 107 31 134 31c30 0 40 20 39 51-2 32 27 35 34 52H68c5-23 30-25 31-56"
          fill="url(#fml-hair)"
          stroke="#3b2426"
        />
        <path
          d="M109 85Q108 117 78 122M161 81q-2 31 22 40M166 63q5 49 25 54"
          fill="none"
          stroke="#885a50"
          opacity=".8"
        />
        <path d="M123 89v13l-19 9 27 25 33-24-18-11-1-13" fill="#dd9274" stroke="#8c5746" />
        <path d="M67 143q10-38 42-38l19-5 7 14 11-14 23 7q24 5 30 36" fill="#f2dfbd" stroke="#774638" />
        <path d="M103 104l14-4 18 22 17-22 13 4 8 39H95Z" fill="url(#fml-vest)" stroke="#302932" />
        <path d="M112 102l23 26 23-26" fill="none" stroke="#d8ad64" strokeWidth="1.4" />
        <path d="M122 96l13 16-14 3-9-13zM147 96l-12 16 14 3 9-13z" fill="#fff0cc" stroke="#c59f73" />
        <path d="M135 110q-16-8-12 4t12 0q16 9 12-3t-12-1" fill="#a24d41" stroke="#632e31" />
        <path d="M135 109l4 4-4 4-4-4z" fill="#f4c675" />
        <path d="M107 73Q97 67 103 81q2 5 8 4m50-11q12-7 5 7-2 5-6 4" fill="#e7b38e" stroke="#864d44" />
        <path
          d="M106 63Q111 40 135 42q31 0 28 27l-3 12c-4 11-18 20-25 20s-22-10-25-20Z"
          fill="url(#fml-face)"
          stroke="#a46551"
        />
        <path
          d="M101 76q-7-31 18-42c19-9 49-3 53 26l-3 20q-13-10-18-28 0 9 6 14-14-4-23-17 0 8 6 14-7-3-11-10-8 13-20 17l7-11z"
          fill="url(#fml-hair)"
        />
        <g fill="none" stroke="#a2715c" strokeWidth="1.2">
          <path d="M103 57q6-19 27-20M110 54q4-11 16-14M147 36q14 4 19 18M129 46q-1 9-13 18M148 45q0 7 4 12" />
        </g>
        <path d="M166 55l-3 8-7 3 7 2 2 7 2-7 6-3-6-2zM158 49l-1 4-4 1 4 1 1 4 1-4 4-1-4-1z" fill="#ffda84" />
        <g stroke="#52313a" fill="none" strokeLinecap="round">
          <path d="M115 68q6-3 12 0M143 68q6-3 12 0" />
          <path d="M114 73q4 1 7 0 5-1 8 2M141 75q5-4 10-2l5-1" strokeWidth="1.8" />
        </g>
        <g fill="#22534d">
          <ellipse cx="123" cy="76" rx="3.3" ry="4" />
          <ellipse cx="147" cy="76" rx="3.3" ry="4" />
        </g>
        <g fill="#fff6d1">
          <circle cx="124" cy="75" r="1.1" />
          <circle cx="148" cy="75" r="1.1" />
        </g>
        <path
          d="M109 72l3 1m0 0q10-4 20 0c1 13-19 14-20 0m20 1q3-2 6 0m0-1q11-4 20 0c-1 13-20 13-20 0m20 0 4-2"
          stroke="#976544"
          fill="none"
        />
        <path d="M134 81l-1 3 2 1m-5 4q5 3 10-1" stroke="#ac5e56" strokeLinecap="round" fill="none" />
        <path d="M107 84v7m57-8v8" stroke="#ce9e55" />
        <g fill="#fce49a">
          <circle cx="107" cy="92" r="2" />
          <circle cx="164" cy="92" r="2" />
        </g>
        <path
          d="M71 129q-18 20 16 18l13-4-7-14ZM191 124q22 22-1 23l-18-4 2-12Z"
          fill="#f4deb6"
          stroke="#a27051"
        />
        <path
          d="M73 143l2-6q30-10 60 2 23-11 60-3l11 13-64 6-9 3-11-3-60-6z"
          fill="#593035"
          stroke="#e6b96d"
          strokeWidth="1.5"
        />
        <path d="M66 146l11-14q34-7 58 5 27-12 57-5l11 14-60 6-8 2-9-2z" fill="#f0d69d" stroke="#ad8055" />
        <path
          d="M72 143l8-14q29-5 55 8 23-13 55-8l9 14q-41-2-64 10-26-11-63-10"
          fill="#fff0ca"
          stroke="#bd9360"
        />
        <path
          d="M135 137v15m-54-18q30-2 48 7m-49-4q27-3 49 8m12-3q15-8 45-9m-44 12q21-8 48-8"
          stroke="#cbab7e"
          fill="none"
        />
        <path
          d="M88 129q6-11 16-9l9 7 1 5-5 1-5-5-8 9-8-1zM172 136q-12-3-15 2l-5 4 11-2 14 1 3-7-8-2z"
          fill="#f1be95"
          stroke="#ab6950"
        />
        <path d="M92 105l21 29" stroke="#273330" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M91 102l3 5m15 22 6 8" stroke="#fdd374" strokeWidth="2" />
        <path d="M95 126q0-7 6-4l5 4" stroke="#efbc97" strokeWidth="4" strokeLinecap="round" fill="none" />
        <g fill="#f2cf89">
          <path d="M52 60l2 7 6 2-6 2-2 7-2-7-6-2 6-2zM217 79l2 6 5 2-5 2-2 6-2-6-5-2 5-2z" />
          <circle cx="63" cy="106" r="1.6" />
          <circle cx="224" cy="50" r="1.6" />
          <circle cx="202" cy="33" r="1.2" />
        </g>
      </svg>
    </>
  );
});
