"use client";

import { createContext, useContext } from "react";

// Témata vzhledu. Každý člověk má své (uložené u člena košíku, D22).
export type TemaId = "levandule" | "klid" | "terminal" | "hrdina";

export const TEMATA: { id: TemaId; nazev: string; popis: string }[] = [
  { id: "levandule", nazev: "Levandule", popis: "Veselé barvy a postavičky" },
  { id: "klid", nazev: "Klid", popis: "Černá a bílá, nic navíc" },
  { id: "terminal", nazev: "Terminál", popis: "Zelený kód na černé" },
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
  if (tema === "terminal") {
    const m = { pridano: "PŘIDÁNO", koupeno: "KOUPENO", smazano: "SMAZÁNO", uzavreno: "NÁKUP UZAVŘEN" }[co];
    return `> ${m}: ${nazev.toLowerCase()}`;
  }
  if (tema === "hrdina") {
    const m = { pridano: "ZÁSAH!", koupeno: "KAPOW!", smazano: "PUF!", uzavreno: "MISE SPLNĚNA!" }[co];
    return `${m} ${nazev}`;
  }
  if (tema === "klid") {
    const m = { pridano: "přidáno", koupeno: "koupeno", smazano: "smazáno", uzavreno: "nákup uzavřen" }[co];
    return `${m}: ${nazev.toLowerCase()}.`;
  }
  const m = { pridano: "Přidáno", koupeno: "Koupeno", smazano: "Smazáno", uzavreno: "Nákup uzavřený" }[co];
  return `${m}: ${nazev}`;
}
