// Jazyk appky (D33): čeština a angličtina. V kódu zůstávají české texty, funkce t() je v angličtině
// přeloží podle slovníku v texty-en.ts (klíčem je přesně český text). Chybějící překlad = česky.
// Jazyk se bere z telefonu (čeština a slovenština → česky, jinak anglicky), v ⋯ jde přepnout.

import EN from "./texty-en";

export type Jazyk = "cs" | "en";
export const JAZYKY: { id: Jazyk; nazev: string }[] = [
  { id: "cs", nazev: "Čeština" },
  { id: "en", nazev: "English" },
];
export const KLIC_JAZYK = "idoslo-jazyk";

let aktualni: Jazyk = "cs";

export function aktualniJazyk(): Jazyk {
  return aktualni;
}

export function zjistitJazyk(): Jazyk {
  try {
    const ulozeny = localStorage.getItem(KLIC_JAZYK);
    if (ulozeny === "cs" || ulozeny === "en") return ulozeny;
  } catch {}
  const telefon = typeof navigator !== "undefined" ? navigator.languages?.[0] ?? navigator.language ?? "" : "";
  return /^(cs|sk)/i.test(telefon) ? "cs" : "en";
}

// Nastaví jazyk pro celou appku (texty, katalog, data, rozpoznávání množství).
export function pouzitJazyk(j: Jazyk, ulozit = false) {
  aktualni = j;
  if (typeof document !== "undefined") document.documentElement.lang = j;
  if (ulozit) {
    try {
      localStorage.setItem(KLIC_JAZYK, j);
    } catch {}
  }
}

const slovnik = EN as Record<string, string>;

// Přeloží český text; {nazev} a podobné se nahradí hodnotami z p.
export function t(cs: string, p?: Record<string, string | number>): string {
  let s = aktualni === "en" ? (slovnik[cs] ?? cs) : cs;
  if (p) s = s.replace(/\{(\w+)\}/g, (_, k: string) => String(p[k] ?? ""));
  return s;
}

// Množné číslo: tn(3, "věc|věci|věcí") → „věci“, anglicky podle slovníku „item|items“ → „items“.
export function tn(n: number, tvaryCs: string): string {
  if (aktualni === "en") {
    const [jedno, vice] = (slovnik[tvaryCs] ?? tvaryCs).split("|");
    return n === 1 ? jedno : (vice ?? jedno);
  }
  const [jedno, dva, pet] = tvaryCs.split("|");
  return n === 1 ? jedno : n >= 2 && n <= 4 ? dva : pet;
}

// Formát data a času v jazyce appky.
export function locale(): string {
  return aktualni === "en" ? "en-GB" : "cs-CZ";
}
