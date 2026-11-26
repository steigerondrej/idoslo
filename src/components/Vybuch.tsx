"use client";

import { useEffect, useState } from "react";
import { aktualniJazyk } from "@/lib/preklad";

// Komiksový výbuch „KAPOW!“ přes obrazovku (téma Superhrdina). Spouští se událostí idoslo-vybuch.
const SLOVA = () =>
  aktualniJazyk() === "en" ? ["KAPOW!", "BOOM!", "POW!", "BAM!", "WHAM!", "ZAP!"] : ["KAPOW!", "BUM!", "PRÁSK!", "ZÁSAH!", "WHAM!", "BAF!"];

const CIPY = Array.from({ length: 24 }, (_, i) => {
  const uhel = (i / 24) * Math.PI * 2;
  const r = i % 2 === 0 ? 1 : 0.62;
  return `${(100 + Math.cos(uhel) * 96 * r).toFixed(1)},${(70 + Math.sin(uhel) * 66 * r).toFixed(1)}`;
}).join(" ");

export function vybuchnout() {
  window.dispatchEvent(new CustomEvent("idoslo-vybuch"));
}

export default function Vybuch() {
  const [vybuchy, setVybuchy] = useState<{ id: number; slovo: string; x: number; y: number }[]>([]);

  useEffect(() => {
    let id = 0;
    function novy() {
      const v = {
        id: ++id,
        slovo: (() => { const s = SLOVA(); return s[Math.floor(Math.random() * s.length)]; })(),
        x: 35 + Math.random() * 30,
        y: 32 + Math.random() * 20,
      };
      setVybuchy((s) => [...s, v]);
      setTimeout(() => setVybuchy((s) => s.filter((x) => x.id !== v.id)), 950);
    }
    window.addEventListener("idoslo-vybuch", novy);
    return () => window.removeEventListener("idoslo-vybuch", novy);
  }, []);

  return (
    <>
      {vybuchy.map((v) => (
        <div key={v.id} className="vybuch pointer-events-none fixed z-[70] w-56" style={{ left: `${v.x}%`, top: `${v.y}%` }} aria-hidden>
          <svg viewBox="0 0 200 140" className="w-full drop-shadow-[4px_4px_0_#111]">
            <polygon points={CIPY} fill="#ffd23f" stroke="#111" strokeWidth="4" strokeLinejoin="round" />
            <text
              x="100"
              y="83"
              textAnchor="middle"
              fontFamily="var(--font-bangers)"
              fontSize="40"
              fill="#e23636"
              stroke="#111"
              strokeWidth="1.5"
              transform="rotate(-6 100 70)"
            >
              {v.slovo}
            </text>
          </svg>
        </div>
      ))}
    </>
  );
}
