"use client";

import { useTema } from "@/lib/tema";
import { t } from "@/lib/preklad";

// Obrázek košíku: proutěný košík a v něm veselé potraviny. Každý košík si jeden vybere při založení.

export function Tvar({ y }: { y: number }) {
  const { tema } = useTema();
  if (tema === "hrdina") {
    // superhrdinská maska přes oči
    return (
      <g>
        <path
          d={`M-6.6 ${y - 1.1} Q-3.3 ${y - 3.6} 0 ${y - 1.5} Q3.3 ${y - 3.6} 6.6 ${y - 1.1} L6.2 ${y + 1.6} Q3.2 ${y + 0.5} 0 ${y + 1.3} Q-3.2 ${y + 0.5} -6.2 ${y + 1.6}Z`}
          fill="#111"
        />
        <ellipse cx={-2.6} cy={y} rx={1.25} ry={0.95} fill="#fff" />
        <ellipse cx={2.6} cy={y} rx={1.25} ry={0.95} fill="#fff" />
        <path d={`M-1.7 ${y + 2.6} Q0 ${y + 4.1} 1.7 ${y + 2.6}`} stroke="#2a2238" strokeWidth={1} strokeLinecap="round" fill="none" />
      </g>
    );
  }
  return (
    <g>
      <circle cx={-2.4} cy={y} r={1.1} fill="#2a2238" />
      <circle cx={2.4} cy={y} r={1.1} fill="#2a2238" />
      <ellipse cx={-4.4} cy={y + 2} rx={1.3} ry={0.8} fill="#ff7f9e" opacity="0.6" />
      <ellipse cx={4.4} cy={y + 2} rx={1.3} ry={0.8} fill="#ff7f9e" opacity="0.6" />
      <path d={`M-1.5 ${y + 2.2} Q0 ${y + 3.6} 1.5 ${y + 2.2}`} stroke="#2a2238" strokeWidth={0.9} strokeLinecap="round" fill="none" />
    </g>
  );
}

export const POTRAVINY = {
  rajce: (
    <>
      <circle cx="0" cy="22" r="9" fill="#e8503a" />
      <ellipse cx="-4" cy="18" rx="2.5" ry="1.6" fill="#fff" opacity="0.3" />
      <path d="M0 11.5 l2 3 3.5 -1 -2 3 1.5 3 -5 -2 -5 2 1.5 -3 -2 -3 3.5 1z" fill="#4e9a3e" />
      <Tvar y={22} />
    </>
  ),
  mleko: (
    <>
      <path d="M-6 12 L-4 7 L4 7 L6 12Z" fill="#f1eefb" stroke="#d9d3ee" strokeWidth="0.8" />
      <rect x="1.2" y="4.5" width="3" height="2.6" rx="0.6" className="fill-akcent" />
      <rect x="-6" y="12" width="12" height="22" rx="1.5" fill="#fff" stroke="#d9d3ee" strokeWidth="0.8" />
      <rect x="-6" y="23" width="12" height="5" className="fill-akcent" />
      <Tvar y={17} />
    </>
  ),
  chleba: (
    <>
      <path d="M-10 34 V22 C-10 12 10 12 10 22 V34Z" fill="#e0a458" />
      <path d="M-6 16.5 q2 -2 4 0 M2 16.5 q2 -2 4 0" stroke="#b97a36" strokeWidth="1" strokeLinecap="round" fill="none" />
      <Tvar y={23} />
    </>
  ),
  mrkev: (
    <>
      <path d="M0 11 C-3 4 -6 4 -6 6 C-4 7 -2 8 -1 11Z" fill="#5ba84a" />
      <path d="M0 11 C0 3 3 2 4 4 C2 6 1 8 1 11Z" fill="#6cbf57" />
      <path d="M-5 34 C-6 26 -5 14 0 11 C5 14 6 26 5 34Z" fill="#f28c38" />
      <path d="M-4 27 h2.5 M2 30 h2.5" stroke="#d9722a" strokeWidth="0.9" strokeLinecap="round" />
      <Tvar y={19} />
    </>
  ),
  avokado: (
    <>
      <ellipse cx="0" cy="22" rx="8" ry="11" fill="#4e8b3a" />
      <ellipse cx="0" cy="22.5" rx="6" ry="9" fill="#cfe38a" />
      <circle cx="0" cy="26.5" r="3.4" fill="#9a6a3e" />
      <Tvar y={17} />
    </>
  ),
  banan: (
    // Na výšku (2026-12-13): naležato byl moc tenký a oči nebyly vidět
    <>
      <path d="M-4.5 8 L-5.6 4.4" stroke="#7a5a2a" strokeWidth="1.8" strokeLinecap="round" />
      <path
        d="M-2.5 6.8 C11 9 13.5 24 1.5 33.6 C0 34.4 -1.4 33.7 -0.8 32.4 C-2 25 -4 15 -7.6 10.2 C-6.4 8.4 -4.6 6.6 -2.5 6.8 Z"
        fill="#f7d046"
        stroke="#d9a93a"
        strokeWidth="0.8"
      />
      <path d="M6.5 13.5 C9 18 9 25 4.5 30" stroke="#e8b730" strokeWidth="0.9" strokeLinecap="round" fill="none" />
      <path d="M-1 33.2 l0.6 1.4" stroke="#7a5a2a" strokeWidth="1.2" strokeLinecap="round" />
      <g transform="translate(2.6 0)">
        <Tvar y={19} />
      </g>
    </>
  ),
  pivo: (
    // Půllitr s pěnou (2026-12-13, Ondřejovo přání)
    <g transform="translate(-1.6 0)">
      <path d="M6 17.5 h3.2 a3.3 3.3 0 0 1 3.3 3.3 v4.4 a3.3 3.3 0 0 1 -3.3 3.3 H6" fill="none" stroke="#cfc6e6" strokeWidth="2.6" />
      <rect x="-8" y="13" width="14" height="21" rx="2.2" fill="#f3b23a" stroke="#cfc6e6" strokeWidth="1.2" />
      <rect x="-6.2" y="16" width="1.6" height="15" rx="0.8" fill="#fff" opacity="0.35" />
      <g fill="#fff8ea">
        <circle cx="0.5" cy="31" r="0.6" opacity="0.7" />
        <circle cx="3" cy="28" r="0.5" opacity="0.7" />
        <circle cx="-2.5" cy="29.5" r="0.45" opacity="0.7" />
      </g>
      <g fill="#fffdf7" stroke="#efe6d4" strokeWidth="0.5">
        <circle cx="-5.6" cy="12.6" r="3.2" />
        <circle cx="-1.2" cy="10.8" r="3.8" />
        <circle cx="3.6" cy="12" r="3.4" />
      </g>
      <rect x="-8.2" y="12.4" width="14.4" height="3" fill="#fffdf7" />
      <path d="M5.8 14.6 q0.9 2.4 0 3.6 q-0.9 -1.2 0 -3.6Z" fill="#fffdf7" />
      <g transform="translate(-1 0)">
        <Tvar y={22} />
      </g>
    </g>
  ),
  jablko: (
    <>
      <path d="M0 14 l1 -4" stroke="#7a4a2a" strokeWidth="1.4" strokeLinecap="round" />
      <ellipse cx="3.6" cy="11" rx="3" ry="1.5" transform="rotate(-25 3.6 11)" fill="#5ba84a" />
      <path d="M0 15 C-4 12 -10 14 -10 22 C-10 29 -5 33 0 31 C5 33 10 29 10 22 C10 14 4 12 0 15Z" fill="#8cc63f" />
      <ellipse cx="-4.5" cy="18.5" rx="2.2" ry="1.4" fill="#fff" opacity="0.3" />
      <Tvar y={22} />
    </>
  ),
  syr: (
    <>
      <path d="M-10 33 L-10 20 L10 13 L10 33Z" fill="#f5c842" />
      <path d="M-10 20 L10 13" stroke="#e0ab2a" strokeWidth="0.8" />
      <circle cx="-5.5" cy="28.5" r="1.8" fill="#e0ab2a" />
      <circle cx="6" cy="19" r="1.4" fill="#e0ab2a" />
      <circle cx="5" cy="29" r="1.2" fill="#e0ab2a" />
      <Tvar y={23} />
    </>
  ),
  vejce: (
    <>
      <ellipse cx="0" cy="21" rx="7" ry="10" fill="#fffaf0" stroke="#eadfcd" strokeWidth="0.8" />
      <Tvar y={21} />
    </>
  ),
  brokolice: (
    <>
      <rect x="-3" y="21" width="6" height="13" rx="1.5" fill="#9bc76a" />
      <circle cx="-5.5" cy="18" r="6" fill="#4f9a3c" />
      <circle cx="5.5" cy="18" r="6" fill="#4f9a3c" />
      <circle cx="0" cy="12.5" r="6.5" fill="#5aab45" />
      <Tvar y={16} />
    </>
  ),
  jahoda: (
    <>
      <path d="M0 32 C-9 25 -10 16 -6 13 C-3 11 0 13 0 13 C0 13 3 11 6 13 C10 16 9 25 0 32Z" fill="#e8434e" />
      <path d="M-5.5 13 L0 9 L5.5 13 L0 15.5Z" fill="#4e9a3e" />
      <g fill="#ffd166">
        <ellipse cx="-5" cy="24" rx="0.6" ry="0.9" />
        <ellipse cx="5" cy="24" rx="0.6" ry="0.9" />
        <ellipse cx="0" cy="28" rx="0.6" ry="0.9" />
      </g>
      <Tvar y={19.5} />
    </>
  ),
} as const;

export type Potravina = keyof typeof POTRAVINY;

export const IKONY_KOSIKU: { id: string; nazev: string; obsah: Potravina[] }[] = [
  { id: "kosik-zelenina", nazev: "Mrkev a rajče", obsah: ["mrkev", "rajce"] },
  { id: "kosik-snidane", nazev: "Mléko a chleba", obsah: ["mleko", "chleba"] },
  { id: "kosik-avokado", nazev: "Avokádo a rajče", obsah: ["avokado", "rajce"] },
  { id: "kosik-ovoce", nazev: "Banán a jablko", obsah: ["banan", "jablko"] },
  { id: "kosik-syr", nazev: "Sýr a vejce", obsah: ["syr", "vejce"] },
  { id: "kosik-zdravi", nazev: "Brokolice a mrkev", obsah: ["brokolice", "mrkev"] },
  { id: "kosik-sladky", nazev: "Jahoda a banán", obsah: ["jahoda", "banan"] },
  { id: "kosik-pekarna", nazev: "Chleba a sýr", obsah: ["chleba", "syr"] },
  { id: "kosik-sad", nazev: "Jablko a jahoda", obsah: ["jablko", "jahoda"] },
  { id: "kosik-mix", nazev: "Rajče, mléko a jablko", obsah: ["rajce", "mleko", "jablko"] },
];

export const VYCHOZI_IKONA = IKONY_KOSIKU[0].id;

export default function KosikIkona({ id, className = "" }: { id: string | null | undefined; className?: string }) {
  const ikona = IKONY_KOSIKU.find((i) => i.id === id) ?? IKONY_KOSIKU[0];
  const pozice = ikona.obsah.length === 3 ? [19, 32, 45] : [24, 40];
  const meritko = ikona.obsah.length === 3 ? 0.82 : 1;
  return (
    <svg viewBox="0 0 64 64" className={`kresba ${className}`} role="img" aria-label={t("Košík: {nazev}", { nazev: t(ikona.nazev) })}>
      {/* ucho košíku */}
      <path d="M14 31 C14 4 50 4 50 31" stroke="#b5763b" strokeWidth="3.2" fill="none" strokeLinecap="round" />
      {ikona.obsah.map((p, i) => (
        <g key={i} transform={`translate(${pozice[i]} ${meritko === 1 ? 0 : 5}) scale(${meritko})`}>
          {POTRAVINY[p]}
        </g>
      ))}
      {/* proutěné tělo */}
      <path d="M7 31 H57 L52 55 Q51 59 47 59 H17 Q13 59 12 55 Z" fill="#d39a5c" />
      <path d="M18 34 V57 M26 34 V58 M34 34 V58 M42 34 V58 M50 34 V56" stroke="#b97f45" strokeWidth="1.2" />
      <path d="M9.5 44 H54.5" stroke="#b97f45" strokeWidth="1.2" />
      <rect x="5" y="28" width="54" height="6" rx="3" fill="#b5763b" />
    </svg>
  );
}
