// Rozpoznání toho, co člověk napíše do pole „Co došlo?“ (D24).
// „mléko, rohlíky, máslo“ = 3 položky. „2 mléka“, „mléko 2 l“, „rohlíky 10x“ = název + množství.

import { najdiVKatalogu } from "./katalog";
import { sVelkym } from "./text";

// Čárka dělí položky, ale ne v desetinném čísle („1,5 l“). Dělí i středník a nový řádek.
export function rozdelitVstup(text: string): string[] {
  return text
    .split(/\s*(?:[;\n]|(?<!\d),|,(?!\d))\s*/)
    .map((s) => s.trim())
    .filter(Boolean);
}

const JEDNOTKA = "(x|×|ks|kus[yů]?|kg|g|dkg|l|ml|bal\\.?|balení)";
const CISLO = "(\\d+(?:[.,]\\d+)?)";
const NA_ZACATKU = new RegExp(`^${CISLO}\\s*${JEDNOTKA}?\\s+(.+)$`, "i");
const NA_KONCI = new RegExp(`^(.+?)\\s+${CISLO}\\s*${JEDNOTKA}?$`, "i");

function jednotka(j: string | undefined): string {
  const m = (j ?? "").toLowerCase();
  if (!m || m === "x" || m === "×" || m.startsWith("kus")) return "ks";
  if (m.startsWith("bal")) return "bal.";
  return m;
}

export function rozpoznatPolozku(vstup: string): { nazev: string; mnozstvi: string | null } {
  const text = vstup.trim().replace(/\s+/g, " ");
  let nazev = text;
  let mnozstvi: string | null = null;

  const z = text.match(NA_ZACATKU);
  const k = z ? null : text.match(NA_KONCI);
  if (z) {
    mnozstvi = `${z[1].replace(".", ",")} ${jednotka(z[2])}`;
    nazev = z[3];
  } else if (k) {
    mnozstvi = `${k[2].replace(".", ",")} ${jednotka(k[3])}`;
    nazev = k[1];
  }

  // „2 mléka“ → Mléko: když je u čísla jen tvar slova z katalogu (stejný počet slov), vezme se název z katalogu.
  if (mnozstvi) {
    const zaznam = najdiVKatalogu(nazev);
    if (zaznam && zaznam.nazev.split(" ").length === nazev.split(" ").length) nazev = zaznam.nazev;
  }
  return { nazev: sVelkym(nazev), mnozstvi };
}
