"use client";

import { TEMATA, type TemaId } from "@/lib/tema";

// Výběr vzhledu: každá karta je malý náhled tématu (barvy se berou přímo z tématu).
export default function VyberTematu({
  vybrane,
  onVyber,
  bezNadpisu = false,
}: {
  vybrane: TemaId;
  onVyber: (t: TemaId) => void;
  bezNadpisu?: boolean;
}) {
  return (
    <div className="mt-4">
      {!bezNadpisu && (
        <>
          <p className="text-sm font-bold">Vyber si vzhled</p>
          <p className="text-xs text-tlumena">Jen pro tebe, ostatní v košíku můžou mít jiný.</p>
        </>
      )}
      <div className="mt-2 grid grid-cols-3 gap-2">
        {TEMATA.map((t) => (
          <button
            key={t.id}
            type="button"
            data-tema={t.id}
            aria-pressed={vybrane === t.id}
            onClick={() => onVyber(t.id)}
            className={`relative overflow-hidden rounded-2xl bg-pozadi p-2.5 text-left font-sans text-inkoust transition-transform active:scale-[0.97] ${
              vybrane === t.id ? "outline-3 outline-offset-2 outline-akcent" : "outline-1 outline-linka"
            }`}
          >
            <span className="flex items-center gap-1.5 rounded-xl bg-povrch px-2 py-1.5 ring-1 ring-linka">
              <span className="ikona-emoji text-base leading-none">🥛</span>
              <span className="h-1.5 flex-1 rounded-full bg-linka" />
              <span className="ml-auto h-3.5 w-3.5 shrink-0 rounded-full bg-akcent" />
            </span>
            <span className="nadpis-tecka mt-2 block truncate text-sm font-extrabold">{t.nazev}</span>
            <span className="block text-[11px] leading-tight text-tlumena">{t.popis}</span>
            {vybrane === t.id && (
              <span className="tlacitko absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-akcent text-[10px] font-bold text-na-akcentu">
                ✓
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
