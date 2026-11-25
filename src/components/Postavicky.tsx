"use client";

import { useState } from "react";

// Kreslené potraviny jako postavičky na úvodní obrazovce. Čisté SVG, žádné obrázky ke stažení.
// Při zobrazení postupně naskočí, pak se pohupují a mrkají; na ťuknutí poskočí.

function Oblicej({ x, y, s = 1, mrk = 0 }: { x: number; y: number; s?: number; mrk?: number }) {
  const o = 7 * s; // vzdálenost očí od středu
  return (
    <g>
      <g className="mrkani" style={{ animationDelay: `${mrk}s` }}>
        <ellipse cx={x - o} cy={y} rx={2.6 * s} ry={3.2 * s} fill="#2a2238" />
        <ellipse cx={x + o} cy={y} rx={2.6 * s} ry={3.2 * s} fill="#2a2238" />
        <circle cx={x - o + 0.9 * s} cy={y - 1.2 * s} r={0.9 * s} fill="#fff" />
        <circle cx={x + o + 0.9 * s} cy={y - 1.2 * s} r={0.9 * s} fill="#fff" />
      </g>
      <ellipse cx={x - o - 5 * s} cy={y + 6 * s} rx={3.2 * s} ry={2 * s} fill="#ff7f9e" opacity="0.55" />
      <ellipse cx={x + o + 5 * s} cy={y + 6 * s} rx={3.2 * s} ry={2 * s} fill="#ff7f9e" opacity="0.55" />
      <path
        d={`M${x - 4 * s} ${y + 6 * s} Q${x} ${y + 11 * s} ${x + 4 * s} ${y + 6 * s}`}
        stroke="#2a2238"
        strokeWidth={1.8 * s}
        strokeLinecap="round"
        fill="none"
      />
    </g>
  );
}

function Hup({
  children,
  i,
  skace,
  onTuk,
}: {
  children: React.ReactNode;
  i: number;
  skace: boolean;
  onTuk: () => void;
}) {
  // Naskočení postupně zleva, pak nekonečné pohupování posunuté pro každou postavičku.
  const naskok = 0.15 + i * 0.13;
  return (
    <g
      className={skace ? "postavicka-skok" : "postavicka"}
      style={skace ? undefined : { animationDelay: `${naskok}s, ${naskok + 0.8 + i * 0.35}s` }}
      onPointerDown={onTuk}
      cursor="pointer"
    >
      {children}
    </g>
  );
}

export default function Postavicky({ className = "" }: { className?: string }) {
  const [skace, setSkace] = useState<number | null>(null);
  const tuk = (i: number) => () => {
    setSkace(i);
    setTimeout(() => setSkace((s) => (s === i ? null : s)), 650);
  };
  const h = (i: number) => ({ i, skace: skace === i, onTuk: tuk(i) });

  return (
    <svg viewBox="0 0 360 200" className={className} role="img" aria-label="Kreslené potraviny: mrkev, rajče, mléko, chleba a avokádo">
      {/* podklad */}
      <path
        d="M20 150 C10 95 60 40 130 48 C175 20 250 25 290 55 C345 70 360 120 340 160 C320 196 60 200 20 150Z"
        className="fill-akcent-svetle podklad-vstup"
      />
      {/* stíny */}
      <g fill="#2a2238" opacity="0.07">
        <ellipse cx="44" cy="178" rx="18" ry="4" />
        <ellipse cx="110" cy="178" rx="28" ry="5" />
        <ellipse cx="180" cy="178" rx="30" ry="5" />
        <ellipse cx="252" cy="178" rx="31" ry="5" />
        <ellipse cx="322" cy="178" rx="24" ry="5" />
      </g>

      {/* mrkev */}
      <Hup {...h(0)}>
        <path d="M44 88 C38 72 30 70 28 74 C34 76 38 82 41 90Z" fill="#5ba84a" />
        <path d="M44 88 C44 68 50 62 54 64 C50 70 48 80 47 90Z" fill="#6cbf57" />
        <path d="M44 88 C50 74 58 72 62 76 C55 79 50 84 47 91Z" fill="#5ba84a" />
        <path d="M44 176 C38 160 25 114 27 100 C29 86 59 86 61 100 C63 114 50 160 44 176Z" fill="#f28c38" />
        <path d="M31 128 h7 M50 140 h7 M35 152 h6" stroke="#d9722a" strokeWidth="2" strokeLinecap="round" />
        <Oblicej x={44} y={108} s={0.85} mrk={1.2} />
      </Hup>

      {/* rajče */}
      <Hup {...h(1)}>
        <circle cx="110" cy="142" r="34" fill="#e8503a" />
        <ellipse cx="97" cy="128" rx="9" ry="6" fill="#fff" opacity="0.28" />
        <path d="M110 104 L114 112 L124 110 L117 117 L120 125 L110 120 L100 125 L103 117 L96 110 L106 112Z" fill="#4e9a3e" />
        <path d="M110 104 L111 96" stroke="#4e9a3e" strokeWidth="3" strokeLinecap="round" />
        <Oblicej x={110} y={142} mrk={3.1} />
      </Hup>

      {/* mléko */}
      <Hup {...h(2)}>
        <path d="M156 88 L163 66 L197 66 L204 88Z" fill="#f1eefb" stroke="#d9d3ee" strokeWidth="2" strokeLinejoin="round" />
        <rect x="184" y="56" width="10" height="10" rx="2" className="fill-akcent" />
        <rect x="156" y="88" width="48" height="88" rx="6" fill="#ffffff" stroke="#d9d3ee" strokeWidth="2" />
        <rect x="156" y="132" width="48" height="24" className="fill-akcent" />
        <path d="M180 137 C176 143 175 146 177 148 C179 150 181 150 183 148 C185 146 184 143 180 137Z" fill="#fff" />
        <Oblicej x={180} y={106} s={0.9} mrk={2.2} />
      </Hup>

      {/* chleba */}
      <Hup {...h(3)}>
        <path d="M222 176 L222 128 C222 98 282 98 282 128 L282 176Z" fill="#e0a458" />
        <path d="M226 128 C226 106 278 106 278 128" fill="none" stroke="#f0c58a" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
        <path d="M236 112 q5 -5 10 0 M250 108 q5 -5 10 0 M264 112 q5 -5 10 0" stroke="#b97a36" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        <Oblicej x={252} y={142} mrk={4.0} />
      </Hup>

      {/* avokádo */}
      <Hup {...h(4)}>
        <path d="M322 94 C301 94 296 120 296 142 C296 162 307 176 322 176 C337 176 348 162 348 142 C348 120 343 94 322 94Z" fill="#4e8b3a" />
        <path d="M322 101 C306 101 302 122 302 142 C302 159 311 170 322 170 C333 170 342 159 342 142 C342 122 338 101 322 101Z" fill="#cfe38a" />
        <circle cx="322" cy="153" r="11" fill="#9a6a3e" />
        <circle cx="318" cy="149" r="3" fill="#fff" opacity="0.3" />
        <Oblicej x={322} y={124} s={0.8} mrk={0.6} />
      </Hup>
    </svg>
  );
}
