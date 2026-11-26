"use client";

import { useEffect, useState } from "react";
import { useTema } from "@/lib/tema";
import { t } from "@/lib/preklad";

// Kreslené potraviny jako postavičky na úvodní obrazovce. Čisté SVG, žádné obrázky ke stažení.
// Při zobrazení postupně naskočí, pak se pohupují a mrkají; na ťuknutí poskočí.

function Oblicej({
  x,
  y,
  s = 1,
  mrk = 0,
  hrdina = false,
  robot = false,
}: {
  x: number;
  y: number;
  s?: number;
  mrk?: number;
  hrdina?: boolean;
  robot?: boolean;
}) {
  const o = 7 * s; // vzdálenost očí od středu
  const usmev = (
    <path
      d={`M${x - 4 * s} ${y + 6 * s} Q${x} ${y + 11 * s} ${x + 4 * s} ${y + 6 * s}`}
      stroke="#2a2238"
      strokeWidth={1.8 * s}
      strokeLinecap="round"
      fill="none"
    />
  );
  if (robot) {
    // robotí hledí se svítícíma očima
    return (
      <g>
        <rect x={x - o - 7 * s} y={y - 5 * s} width={2 * o + 14 * s} height={10 * s} rx={4 * s} fill="#1d2433" stroke="#111" strokeWidth={1.5} />
        <circle cx={x - o} cy={y} r={2.6 * s} fill="#6ff3ff" />
        <circle cx={x + o} cy={y} r={2.6 * s} fill="#6ff3ff" />
        {usmev}
      </g>
    );
  }
  if (hrdina) {
    // superhrdinská maska přes oči
    return (
      <g>
        <path
          d={`M${x - o - 6 * s} ${y - 1 * s} Q${x - o} ${y - 6.5 * s} ${x} ${y - 2.5 * s} Q${x + o} ${y - 6.5 * s} ${x + o + 6 * s} ${y - 1 * s} L${x + o + 5 * s} ${y + 3.5 * s} Q${x + o} ${y + 1.5 * s} ${x} ${y + 2.5 * s} Q${x - o} ${y + 1.5 * s} ${x - o - 5 * s} ${y + 3.5 * s}Z`}
          fill="#111"
        />
        <g className="mrkani" style={{ animationDelay: `${mrk}s` }}>
          <ellipse cx={x - o} cy={y} rx={2.8 * s} ry={2.2 * s} fill="#fff" />
          <ellipse cx={x + o} cy={y} rx={2.8 * s} ry={2.2 * s} fill="#fff" />
          <circle cx={x - o + 0.6 * s} cy={y} r={1.1 * s} fill="#111" />
          <circle cx={x + o + 0.6 * s} cy={y} r={1.1 * s} fill="#111" />
        </g>
        {usmev}
      </g>
    );
  }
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
      {usmev}
    </g>
  );
}

// Postavičky naskočí jen při prvním zobrazení na stránce; při dalším (třeba další krok úvodu)
// už stojí na místě a jen se pohupují. Nic nemizí a neobjevuje se znovu (D28).
let naskoceno = false;

// Střed nohou každé postavičky (v jednotkách obrázku 360 × 200): odtud se odrážejí a pohupují.
const STRED_X = [44, 110, 180, 252, 322];

function Hup({
  children,
  i,
  skoku,
  naskok,
  vyska,
  onTuk,
}: {
  children: React.ReactNode;
  i: number;
  skoku: number;
  naskok: boolean;
  vyska: number;
  onTuk: () => void;
}) {
  // Tři vrstvy nad sebou: naskočení (jednou) → pohupování (pořád) → skok po ťuknutí.
  // Každá postavička je vlastní vrstva, telefon ji posouvá grafickým čipem, takže pohyb je plynulý.
  const puvod = `${((STRED_X[i] / 360) * 100).toFixed(1)}% ${((176 / vyska) * 100).toFixed(1)}%`;
  const vrstva = "pointer-events-none absolute inset-0 will-change-transform";
  return (
    <div className={`${vrstva} ${naskok ? "postava-naskok" : ""}`} style={{ transformOrigin: puvod, animationDelay: `${0.15 + i * 0.13}s` }}>
      <div className={`${vrstva} postava-hup`} style={{ transformOrigin: puvod, animationDelay: `${-i * 0.55}s` }}>
        <div key={skoku} className={`${vrstva} ${skoku ? "postava-skok" : ""}`} style={{ transformOrigin: puvod }}>
          <svg viewBox={`0 0 360 ${vyska}`} className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
            <g onPointerDown={onTuk} style={{ pointerEvents: "visiblePainted", cursor: "pointer" }}>
              {children}
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
}

export default function Postavicky({ className = "" }: { className?: string }) {
  const [skoky, setSkoky] = useState([0, 0, 0, 0, 0]);
  const [naskok] = useState(() => !naskoceno);
  useEffect(() => {
    naskoceno = true;
  }, []);
  const tuk = (i: number) => () => setSkoky((s) => s.map((n, j) => (j === i ? n + 1 : n)));
  const { tema } = useTema();
  const hrdina = tema === "hrdina";
  const vyska = hrdina ? 222 : 200;
  const h = (i: number) => ({ i, skoku: skoky[i], naskok, vyska, onTuk: tuk(i) });
  const O = { stroke: "#111", strokeWidth: 2, strokeLinejoin: "round" as const };

  return (
    <div
      className={`kresba relative select-none ${className}`}
      style={{ aspectRatio: `360 / ${vyska}` }}
      role="img"
      aria-label={
        hrdina
          ? t("Komiksoví hrdinové: Kapitán Mrkev, Silné Rajče, Mléko Robot, Chleba Blesk a Avokádová Strážkyně")
          : t("Kreslené potraviny: mrkev, rajče, mléko, chleba a avokádo")
      }
    >
      {/* podklad, stíny a jména hrdinů: jeden nehybný obrázek pod postavičkami */}
      <svg viewBox={`0 0 360 ${vyska}`} className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
      {/* podklad: obláček, u hrdinů komiksový výbuch */}
      {hrdina ? (
        <polygon points={VYBUCH} className={`fill-akcent-svetle ${naskok ? "podklad-vstup" : ""}`} stroke="#111" strokeWidth="3" strokeLinejoin="round" />
      ) : (
        <path
          d="M20 150 C10 95 60 40 130 48 C175 20 250 25 290 55 C345 70 360 120 340 160 C320 196 60 200 20 150Z"
          className={`fill-akcent-svetle ${naskok ? "podklad-vstup" : ""}`}
        />
      )}
      {/* stíny */}
      <g fill="#2a2238" opacity="0.07">
        <ellipse cx="44" cy="178" rx="18" ry="4" />
        <ellipse cx="110" cy="178" rx="28" ry="5" />
        <ellipse cx="180" cy="178" rx="30" ry="5" />
        <ellipse cx="252" cy="178" rx="31" ry="5" />
        <ellipse cx="322" cy="178" rx="24" ry="5" />
      </g>
      {/* jména hrdinů */}
      {hrdina && (
        <g
          fontFamily="var(--font-bangers)"
          fontSize="10"
          textAnchor="middle"
          fill="#111"
          stroke="#fff3d1"
          strokeWidth="3"
          paintOrder="stroke"
          letterSpacing="0.3"
        >
          <text x="40" y="216">{t("KPT. MRKEV")}</text>
          <text x="110" y="216">{t("SILNÉ RAJČE")}</text>
          <text x="180" y="216">{t("MLÉKO ROBOT")}</text>
          <text x="252" y="216">{t("CHLEBA BLESK")}</text>
          <text x="324" y="216">{t("STRÁŽKYNĚ")}</text>
        </g>
      )}
      </svg>

      {/* mrkev */}
      <Hup {...h(0)}>
        {hrdina && <path d="M30 100 Q44 94 58 100 L70 170 Q44 180 18 170 Z" fill="#1f5fbf" {...O} />}
        <path d="M44 88 C38 72 30 70 28 74 C34 76 38 82 41 90Z" fill="#5ba84a" />
        <path d="M44 88 C44 68 50 62 54 64 C50 70 48 80 47 90Z" fill="#6cbf57" />
        <path d="M44 88 C50 74 58 72 62 76 C55 79 50 84 47 91Z" fill="#5ba84a" />
        <path d="M44 176 C38 160 25 114 27 100 C29 86 59 86 61 100 C63 114 50 160 44 176Z" fill="#f28c38" />
        <path d="M31 128 h7 M50 140 h7 M35 152 h6" stroke="#d9722a" strokeWidth="2" strokeLinecap="round" />
        <Oblicej x={44} y={108} s={0.85} mrk={1.2} hrdina={hrdina} />
        {hrdina && (
          <g>
            <circle cx="44" cy="134" r="8" fill="#ffd23f" {...O} />
            <text x="44" y="138.5" textAnchor="middle" fontSize="12" fontWeight="900" fill="#e23636" fontFamily="var(--font-bangers)">M</text>
          </g>
        )}
      </Hup>

      {/* rajče */}
      <Hup {...h(1)}>
        {hrdina && (
          <g fill="#e8503a" {...O}>
            <path d="M80 140 Q66 134 66 116 L74 114 Q76 128 86 132Z" />
            <circle cx="69" cy="111" r="7" />
            <path d="M140 140 Q154 134 154 116 L146 114 Q144 128 134 132Z" />
            <circle cx="151" cy="111" r="7" />
          </g>
        )}
        <circle cx="110" cy="142" r="34" fill="#e8503a" {...(hrdina ? O : {})} />
        <ellipse cx="97" cy="128" rx="9" ry="6" fill="#fff" opacity="0.28" />
        <path d="M110 104 L114 112 L124 110 L117 117 L120 125 L110 120 L100 125 L103 117 L96 110 L106 112Z" fill="#4e9a3e" />
        <path d="M110 104 L111 96" stroke="#4e9a3e" strokeWidth="3" strokeLinecap="round" />
        <Oblicej x={110} y={142} mrk={3.1} hrdina={hrdina} />
        {hrdina && (
          <g>
            <rect x="82" y="160" width="56" height="7" fill="#ffd23f" {...O} />
            <rect x="104" y="158" width="12" height="11" rx="2" fill="#ffd23f" {...O} />
          </g>
        )}
      </Hup>

      {/* mléko */}
      <Hup {...h(2)}>
        {hrdina && (
          <g>
            <path d="M189 56 L189 44" stroke="#111" strokeWidth="2.5" />
            <circle cx="189" cy="42" r="4" fill="#e23636" {...O} />
            <path d="M162 176 L168 196 L174 176Z M186 176 L192 196 L198 176Z" fill="#ff9f1c" {...O} />
            <path d="M165 176 L168 188 L171 176Z M189 176 L192 188 L195 176Z" fill="#ffd23f" />
          </g>
        )}
        <path d="M156 88 L163 66 L197 66 L204 88Z" fill="#f1eefb" stroke="#d9d3ee" strokeWidth="2" strokeLinejoin="round" />
        <rect x="184" y="56" width="10" height="10" rx="2" className="fill-akcent" />
        <rect x="156" y="88" width="48" height="88" rx="6" fill="#ffffff" stroke="#d9d3ee" strokeWidth="2" />
        <rect x="156" y="132" width="48" height="24" className="fill-akcent" />
        <path d="M180 137 C176 143 175 146 177 148 C179 150 181 150 183 148 C185 146 184 143 180 137Z" fill="#fff" />
        <Oblicej x={180} y={106} s={0.9} mrk={2.2} robot={hrdina} />
      </Hup>

      {/* chleba */}
      <Hup {...h(3)}>
        {hrdina && <path d="M214 120 h-16 M216 136 h-22 M214 152 h-16" stroke="#111" strokeWidth="2.5" strokeLinecap="round" />}
        <path d="M222 176 L222 128 C222 98 282 98 282 128 L282 176Z" fill="#e0a458" {...(hrdina ? O : {})} />
        <path d="M226 128 C226 106 278 106 278 128" fill="none" stroke="#f0c58a" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
        <path d="M236 112 q5 -5 10 0 M250 108 q5 -5 10 0 M264 112 q5 -5 10 0" stroke="#b97a36" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        <Oblicej x={252} y={142} mrk={4.0} hrdina={hrdina} />
        {hrdina && <polygon points="256,152 244,166 252,166 246,178 262,160 254,160 260,152" fill="#ffd23f" {...O} />}
      </Hup>

      {/* avokádo */}
      <Hup {...h(4)}>
        <path d="M322 94 C301 94 296 120 296 142 C296 162 307 176 322 176 C337 176 348 162 348 142 C348 120 343 94 322 94Z" fill="#4e8b3a" />
        <path d="M322 101 C306 101 302 122 302 142 C302 159 311 170 322 170 C333 170 342 159 342 142 C342 122 338 101 322 101Z" fill="#cfe38a" />
        <circle cx="322" cy="153" r="11" fill="#9a6a3e" />
        <circle cx="318" cy="149" r="3" fill="#fff" opacity="0.3" />
        <Oblicej x={322} y={124} s={0.8} mrk={0.6} hrdina={hrdina} />
        {hrdina && (
          <g>
            <path d="M302 110 Q322 102 342 110 L341 116 Q322 109 303 116Z" fill="#e23636" {...O} />
            <polygon points="322,140 336,148 336,164 322,172 308,164 308,148" fill="#1f5fbf" {...O} />
            <polygon points="322,147 329,151 329,161 322,165 315,161 315,151" fill="#ffd23f" />
          </g>
        )}
      </Hup>

    </div>
  );
}

// Komiksový výbuch za hrdiny (cípy kolem středu)
const VYBUCH = Array.from({ length: 32 }, (_, i) => {
  const uhel = (i / 32) * Math.PI * 2;
  const r = i % 2 === 0 ? 1 : 0.8;
  return `${(180 + Math.cos(uhel) * 172 * r).toFixed(1)},${(118 + Math.sin(uhel) * 96 * r).toFixed(1)}`;
}).join(" ");
