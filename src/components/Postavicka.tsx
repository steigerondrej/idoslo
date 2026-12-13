import { POTRAVINY, type Potravina } from "./KosikIkona";
import { t } from "@/lib/preklad";

// Osobní postavička člena košíku (místo písmene). Stejné kreslené potraviny jako v košících.

export const POSTAVICKY: { id: Potravina; nazev: string }[] = [
  { id: "mrkev", nazev: "Mrkev" },
  { id: "rajce", nazev: "Rajče" },
  { id: "avokado", nazev: "Avokádo" },
  { id: "jahoda", nazev: "Jahoda" },
  { id: "banan", nazev: "Banán" },
  { id: "jablko", nazev: "Jablko" },
  { id: "brokolice", nazev: "Brokolice" },
  { id: "syr", nazev: "Sýr" },
  { id: "vejce", nazev: "Vejce" },
  { id: "chleba", nazev: "Chleba" },
  { id: "mleko", nazev: "Mléko" },
  { id: "pivo", nazev: "Pivo" },
];

// První postavička, kterou v košíku ještě nikdo nemá.
export function volnaPostavicka(obsazene: (string | null | undefined)[]): Potravina {
  return (POSTAVICKY.find((p) => !obsazene.includes(p.id)) ?? POSTAVICKY[0]).id;
}

export default function Postavicka({
  id,
  iniciala,
  className = "",
}: {
  id: string | null | undefined;
  iniciala?: string;
  className?: string;
}) {
  const p = POSTAVICKY.find((x) => x.id === id);
  if (!p) {
    // Starší členové bez postavičky: písmeno v kroužku.
    return (
      <span className={`flex items-center justify-center rounded-full bg-akcent-svetle font-bold text-akcent ${className}`}>
        {iniciala ?? "?"}
      </span>
    );
  }
  return (
    <span className={`flex items-center justify-center rounded-full bg-akcent-svetle ${className}`}>
      <svg viewBox="-17 2 34 34" className="kresba h-[88%] w-[88%]" role="img" aria-label={t(p.nazev)}>
        {POTRAVINY[p.id]}
      </svg>
    </span>
  );
}

export function VyberPostavicky({
  vybrana,
  onVyber,
  velke = false,
}: {
  vybrana: string;
  onVyber: (id: string) => void;
  velke?: boolean; // samostatný krok při zakládání: mřížka velkých postaviček bez nadpisu
}) {
  if (velke)
    return (
      <div className="mt-3 grid grid-cols-4 gap-2">
        {POSTAVICKY.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-label={t(p.nazev)}
            aria-pressed={vybrana === p.id}
            onClick={() => onVyber(p.id)}
            className={`flex aspect-square items-center justify-center rounded-2xl transition-all ${vybrana === p.id ? "bg-akcent-svetle ring-2 ring-akcent" : "bg-povrch-2 active:scale-95"}`}
          >
            <Postavicka id={p.id} className="h-14 w-14" />
          </button>
        ))}
      </div>
    );
  return (
    <div className="mt-4">
      <p className="text-sm font-bold">{t("Vyber si postavičku")}</p>
      <div className="-mx-1 mt-2 flex gap-2 overflow-x-auto px-1 pb-1">
        {POSTAVICKY.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-label={t(p.nazev)}
            aria-pressed={vybrana === p.id}
            onClick={() => onVyber(p.id)}
            className={`shrink-0 rounded-full p-0.5 transition-all ${vybrana === p.id ? "ring-2 ring-akcent" : "active:scale-95"}`}
          >
            <Postavicka id={p.id} className="h-12 w-12" />
          </button>
        ))}
      </div>
    </div>
  );
}
