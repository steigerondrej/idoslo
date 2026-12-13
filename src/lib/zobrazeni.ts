// Co člověk chce vidět v seznamu (D23). Volby pro režim V obchodě zrušené s režimem (D51). Výchozí je minimum, zbytek si zapne v ⋯ → Co vidět.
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
};

export const VYCHOZI_ZOBRAZENI: Zobrazeni = {
  vzhled: "radky",
  obrazky: true,
  autor: false,
  oblibene: false,
  lista: false,
};

export type PrepinacZobrazeni = Exclude<keyof Zobrazeni, "vzhled">;

export const MOZNOSTI_ZOBRAZENI: { klic: PrepinacZobrazeni; popis: string }[] = [
  { klic: "obrazky", popis: "Obrázky u věcí" },
  { klic: "autor", popis: "Kdo věc přidal" },
  { klic: "oblibene", popis: "Oblíbené pořád nad polem" },
  { klic: "lista", popis: "Lišta Koupeno nad polem" },
];

const KLIC = "idoslo-zobrazeni";

export function nactiZobrazeni(): Zobrazeni {
  try {
    const ulozene = JSON.parse(localStorage.getItem(KLIC) ?? "{}") as Partial<Zobrazeni>;
    const z = { ...VYCHOZI_ZOBRAZENI };
    for (const k of Object.keys(VYCHOZI_ZOBRAZENI) as (keyof Zobrazeni)[]) if (k in ulozene) Object.assign(z, { [k]: ulozene[k] });
    return z;
  } catch {
    return VYCHOZI_ZOBRAZENI;
  }
}

export function ulozZobrazeni(z: Zobrazeni) {
  try {
    localStorage.setItem(KLIC, JSON.stringify(z));
  } catch {}
}
