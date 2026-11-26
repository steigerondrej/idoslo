// Co člověk chce vidět v seznamu (D23). Výchozí je minimum, zbytek si zapne v ⋯ → Co vidět v seznamu.
// Ukládá se jen v tomhle telefonu.

export type Zobrazeni = {
  obrazky: boolean; // emoji u každé věci
  autor: boolean; // postavička toho, kdo věc přidal
  oblibene: boolean; // pás oblíbených pořád nad polem (jinak až po klepnutí na srdíčko)
  lista: boolean; // lišta „Koupeno X z Y“ nad polem (jinak jen sekce na konci seznamu)
};

export const VYCHOZI_ZOBRAZENI: Zobrazeni = { obrazky: true, autor: false, oblibene: false, lista: false };

export const MOZNOSTI_ZOBRAZENI: { klic: keyof Zobrazeni; popis: string }[] = [
  { klic: "obrazky", popis: "Obrázky u věcí" },
  { klic: "autor", popis: "Kdo věc přidal" },
  { klic: "oblibene", popis: "Oblíbené pořád nad polem" },
  { klic: "lista", popis: "Lišta Koupeno nad polem" },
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
