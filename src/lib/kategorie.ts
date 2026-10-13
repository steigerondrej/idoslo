// Pevné pořadí kategorií, v obchodě se seznam řadí podle něj (PRD 3.2).
export const KATEGORIE = [
  { id: "ovoce_zelenina", nazev: "Ovoce a zelenina" },
  { id: "pecivo", nazev: "Pečivo" },
  { id: "mlecne", nazev: "Mléčné výrobky a vejce" },
  { id: "maso", nazev: "Maso, ryby a uzeniny" },
  { id: "syry", nazev: "Sýry a lahůdky" },
  { id: "trvanlive", nazev: "Trvanlivé" },
  { id: "sladkosti", nazev: "Sladkosti a snacky" },
  { id: "mrazene", nazev: "Mražené" },
  { id: "napoje", nazev: "Nápoje" },
  { id: "drogerie", nazev: "Drogerie a hygiena" },
  { id: "domacnost", nazev: "Domácnost a úklid" },
  { id: "lekarna", nazev: "Lékárna" },
  { id: "ostatni", nazev: "Ostatní" },
] as const;

export type KategorieId = (typeof KATEGORIE)[number]["id"];

export function poradiKategorie(id: string): number {
  const i = KATEGORIE.findIndex((k) => k.id === id);
  return i === -1 ? KATEGORIE.length : i;
}

export function nazevKategorie(id: string): string {
  return KATEGORIE.find((k) => k.id === id)?.nazev ?? "Ostatní";
}
