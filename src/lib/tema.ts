"use client";

import { createContext, useContext } from "react";
import { t } from "./preklad";

// Témata vzhledu. Každý člověk má své (uložené u člena košíku, D22).
export type TemaId = "levandule" | "klid" | "hrdina";

export const TEMATA: { id: TemaId; nazev: string; popis: string }[] = [
  { id: "levandule", nazev: "Levandule", popis: "Veselé barvy a postavičky" },
  { id: "klid", nazev: "Klid", popis: "Černá a bílá, nic navíc" },
  { id: "hrdina", nazev: "Superhrdina", popis: "Komiks, KAPOW a hrdinové" },
];

export const KLIC_TEMA = "idoslo-tema";

export function platneTema(t: string | null | undefined): TemaId {
  return TEMATA.some((x) => x.id === t) ? (t as TemaId) : "levandule";
}

// Nastaví téma na celé stránce (atribut na <html>) a zapamatuje ho v telefonu,
// aby se po spuštění neukázal na okamžik jiný vzhled.
export function pouzitTema(t: TemaId) {
  document.documentElement.dataset.tema = t;
  try {
    localStorage.setItem(KLIC_TEMA, t);
  } catch {}
  const barva = getComputedStyle(document.documentElement).getPropertyValue("--pozadi").trim();
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", barva));
}

export const TemaKontext = createContext<{ tema: TemaId; nastavit: (t: TemaId) => void }>({
  tema: "levandule",
  nastavit: () => {},
});

export function useTema() {
  return useContext(TemaKontext);
}

// Texty, které se v tématech liší (hlášky po akcích).
export function hlaska(tema: TemaId, co: "pridano" | "koupeno" | "smazano" | "uzavreno", nazev: string): string {
  if (tema === "hrdina") {
    const m = { pridano: "ZÁSAH!", koupeno: "KAPOW!", smazano: "PUF!", uzavreno: "MISE SPLNĚNA!" }[co];
    return `${t(m)} ${nazev}`;
  }
  if (tema === "klid") {
    const m = { pridano: "přidáno", koupeno: "koupeno", smazano: "smazáno", uzavreno: "nákup uzavřen" }[co];
    return `${t(m)}: ${nazev.toLowerCase()}.`;
  }
  // Výchozí hlas appky (D31): roztomilý, ale jasný.
  if (co === "pridano") return t("Hurá, {nazev} je na seznamu", { nazev });
  if (co === "koupeno") return t("Hop do košíku: {nazev} 🧺", { nazev });
  if (co === "smazano") return t("Pápá, {nazev} 👋", { nazev });
  return t("Nákup hotový, {nazev} doma 🎉", { nazev });
}
