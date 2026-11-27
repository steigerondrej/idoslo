"use client";

import { useSyncExternalStore } from "react";

// Sněžení v appce (D48). Zapnuté jen v zimě, každý si ho může v ⋯ vypnout.
const KLIC = "idoslo-snih";
const UDALOST = "idoslo-snih";

// Zima: od 15. listopadu do konce února.
export function jeZima(datum = new Date()): boolean {
  const mesic = datum.getMonth(); // 0 = leden
  return mesic === 11 || mesic <= 1 || (mesic === 10 && datum.getDate() >= 15);
}

function precist(): boolean {
  try {
    return localStorage.getItem(KLIC) !== "ne";
  } catch {
    return true;
  }
}

export function nastavitSnih(zapnuto: boolean) {
  try {
    localStorage.setItem(KLIC, zapnuto ? "ano" : "ne");
  } catch {}
  window.dispatchEvent(new Event(UDALOST));
}

function odebirat(zmena: () => void) {
  window.addEventListener(UDALOST, zmena);
  window.addEventListener("storage", zmena);
  return () => {
    window.removeEventListener(UDALOST, zmena);
    window.removeEventListener("storage", zmena);
  };
}

// Chce člověk sníh? (Na serveru vždy ne, ať se nic nevykreslí dřív než v telefonu.)
export function useSnihZapnuty(): boolean {
  return useSyncExternalStore(odebirat, precist, () => false);
}
