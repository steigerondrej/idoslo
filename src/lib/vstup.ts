// Rozpoznání toho, co člověk napíše do pole „Co došlo?“ (D24).
// „mléko, rohlíky, máslo“ = 3 položky. „2 mléka“, „mléko 2 l“, „rohlíky 10x“ = název + množství.

import { najdiVKatalogu } from "./katalog";
import { sVelkym } from "./text";
import { aktualniJazyk, t } from "./preklad";

// Čárka dělí položky, ale ne v desetinném čísle („1,5 l“). Dělí i středník a nový řádek.
export function rozdelitVstup(text: string): string[] {
  return text
    .split(/\s*(?:[;\n]|(?<!\d),|,(?!\d))\s*/)
    .map((s) => s.trim())
    .filter(Boolean);
}

const JEDNOTKA =
  "(x|×|ks|kus[yů]?|kg|g|dkg|l|ml|bal\\.?|balení|pcs?|pieces?|lbs?|pounds?|oz|ounces?|packs?|packets?|cans?|bottles?|gal|gallons?)";
const CISLO = "(\\d+(?:[.,]\\d+)?)";
const NA_ZACATKU = new RegExp(`^${CISLO}\\s*${JEDNOTKA}?\\s+(.+)$`, "i");
const NA_KONCI = new RegExp(`^(.+?)\\s+${CISLO}\\s*${JEDNOTKA}?$`, "i");

// Jednotka v jazyce appky: kusy jako „ks“ / „pcs“, balení jako „bal.“ / „pack“ (D33).
function jednotka(j: string | undefined): string {
  const m = (j ?? "").toLowerCase();
  if (!m || m === "x" || m === "×" || m.startsWith("kus") || m.startsWith("pc") || m.startsWith("piece")) return t("ks");
  if (m.startsWith("bal") || m.startsWith("pack")) return t("bal.");
  if (m.startsWith("lb") || m.startsWith("pound")) return "lb";
  if (m.startsWith("ounce")) return "oz";
  if (m.startsWith("gal")) return "gal";
  if (m.startsWith("can")) return "can";
  if (m.startsWith("bottle")) return "bottle";
  return m;
}

// Desetinná čárka česky, tečka anglicky.
const cislo = (c: string) => (aktualniJazyk() === "en" ? c.replace(",", ".") : c.replace(".", ","));

export function rozpoznatPolozku(vstup: string): { nazev: string; mnozstvi: string | null } {
  let text = vstup.trim().replace(/\s+/g, " ");
  // Anglicky „a dozen eggs“ / „dozen eggs“ = 12 kusů.
  text = text.replace(/^(?:a\s+)?dozen\s+/i, "12 ").replace(/^(\d+)\s+dozen\s+/i, (_, n: string) => `${Number(n) * 12} `);
  let nazev = text;
  let mnozstvi: string | null = null;

  const z = text.match(NA_ZACATKU);
  const k = z ? null : text.match(NA_KONCI);
  if (z) {
    mnozstvi = `${cislo(z[1])} ${jednotka(z[2])}`;
    nazev = z[3];
  } else if (k) {
    mnozstvi = `${cislo(k[2])} ${jednotka(k[3])}`;
    nazev = k[1];
  }

  // „2 mléka“ → Mléko: když je u čísla jen tvar slova z katalogu (stejný počet slov), vezme se název z katalogu.
  if (mnozstvi) {
    const zaznam = najdiVKatalogu(nazev);
    if (zaznam && zaznam.nazev.split(" ").length === nazev.split(" ").length) nazev = zaznam.nazev;
  }
  return { nazev: sVelkym(nazev), mnozstvi };
}
