import { t } from "./preklad";

// Pevné pořadí kategorií, v obchodě se seznam řadí podle něj (PRD 3.2).
export const KATEGORIE = [
  { id: "ovoce_zelenina", nazev: "Ovoce a zelenina", barva: "#5a9e32" },
  { id: "pecivo", nazev: "Pečivo", barva: "#c08a3e" },
  { id: "mlecne", nazev: "Mléčné výrobky a vejce", barva: "#5b9bd5" },
  { id: "maso", nazev: "Maso, ryby a uzeniny", barva: "#b5473a" },
  { id: "syry", nazev: "Sýry a lahůdky", barva: "#e6b422" },
  { id: "trvanlive", nazev: "Trvanlivé", barva: "#9c7a5b" },
  { id: "sladkosti", nazev: "Sladkosti a snacky", barva: "#d9659b" },
  { id: "mrazene", nazev: "Mražené", barva: "#45b5c9" },
  { id: "napoje", nazev: "Nápoje", barva: "#3f7fbf" },
  { id: "drogerie", nazev: "Drogerie a hygiena", barva: "#9474c9" },
  { id: "domacnost", nazev: "Domácnost a úklid", barva: "#4f9488" },
  { id: "lekarna", nazev: "Lékárna", barva: "#e0574f" },
  { id: "ostatni", nazev: "Ostatní", barva: "#a89a8a" },
] as const;

export type KategorieId = (typeof KATEGORIE)[number]["id"];

export function poradiKategorie(id: string): number {
  const i = KATEGORIE.findIndex((k) => k.id === id);
  return i === -1 ? KATEGORIE.length : i;
}

export function barvaKategorie(id: string): string {
  return KATEGORIE.find((k) => k.id === id)?.barva ?? "#a89a8a";
}

export function nazevKategorie(id: string): string {
  return t(KATEGORIE.find((k) => k.id === id)?.nazev ?? "Ostatní");
}
