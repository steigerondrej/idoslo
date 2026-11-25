import { POTRAVINY, type Potravina } from "./KosikIkona";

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
      <svg viewBox="-17 2 34 34" className="h-[88%] w-[88%]" role="img" aria-label={p.nazev}>
        {POTRAVINY[p.id]}
      </svg>
    </span>
  );
}
