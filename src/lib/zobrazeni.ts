// Co člověk chce vidět v seznamu a při nákupu (D23). Výchozí je minimum, zbytek si zapne v ⋯ → Co vidět.
// Ukládá se jen v tomhle telefonu.

export type VzhledSeznamu = "radky" | "karty" | "dlazdice";

export const VZHLEDY_SEZNAMU: { id: VzhledSeznamu; nazev: string; popis: string }[] = [
  { id: "radky", nazev: "Řádky", popis: "Klasický seznam" },
  { id: "karty", nazev: "Kartičky", popis: "Každá věc zvlášť" },
  { id: "dlazdice", nazev: "Dlaždice", popis: "Velké obrázky na ťukání" },
];

export type Zobrazeni = {
  vzhled: VzhledSeznamu; // jak vypadá seznam (D29)
  obrazky: boolean; // emoji u každé věci
  autor: boolean; // postavička toho, kdo věc přidal
  oblibene: boolean; // pás oblíbených pořád nad polem (jinak až po klepnutí na srdíčko)
  lista: boolean; // lišta „Koupeno X z Y“ nad polem (jinak jen sekce na konci seznamu)
  nakupPocitadlo: boolean; // v režimu nákupu „2 z 14“ nahoře (jinak jen pruh a číslo na košíku)
  nakupTecky: boolean; // v režimu nákupu barevná tečka kategorie na dlaždici
};

export const VYCHOZI_ZOBRAZENI: Zobrazeni = {
  vzhled: "radky",
  obrazky: true,
  autor: false,
  oblibene: false,
  lista: false,
  nakupPocitadlo: false,
  nakupTecky: false,
};

export type PrepinacZobrazeni = Exclude<keyof Zobrazeni, "vzhled">;

export const MOZNOSTI_ZOBRAZENI: { klic: PrepinacZobrazeni; popis: string; kde: "Seznam" | "Nákup" }[] = [
  { klic: "obrazky", popis: "Obrázky u věcí", kde: "Seznam" },
  { klic: "autor", popis: "Kdo věc přidal", kde: "Seznam" },
  { klic: "oblibene", popis: "Oblíbené pořád nad polem", kde: "Seznam" },
  { klic: "lista", popis: "Lišta Koupeno nad polem", kde: "Seznam" },
  { klic: "nakupPocitadlo", popis: "Počítadlo „2 z 14“ nahoře", kde: "Nákup" },
  { klic: "nakupTecky", popis: "Barvy kategorií na dlaždicích", kde: "Nákup" },
];

const KLIC = "idoslo-zobrazeni";

export function nactiZobrazeni(): Zobrazeni {
  try {
    return { ...VYCHOZI_ZOBRAZENI, ...JSON.parse(localStorage.getItem(KLIC) ?? "{}") };
  } catch {
    return VYCHOZI_ZOBRAZENI;
  }
}

export function ulozZobrazeni(z: Zobrazeni) {
  try {
    localStorage.setItem(KLIC, JSON.stringify(z));
  } catch {}
}
