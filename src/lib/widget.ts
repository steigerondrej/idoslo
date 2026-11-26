"use client";

// Data pro widget na ploše a Siri (D45). Nativní appka po každé změně seznamu uloží jeho shrnutí
// do sdíleného úložiště App Group, odkud ho čte widget (Swift, WidgetKit). Na webu nic nedělá.
import { Preferences } from "@capacitor/preferences";
import { emojiPolozky } from "./katalog";
import { jeNativni } from "./nativni";
import type { Polozka } from "./typy";

// Sdílená skupina appky a widgetu (stejné jméno musí mít App Group v Xcode u obou cílů).
export const APP_GROUP = "group.cz.dipestudio.idoslo";
const KLIC = "idoslo-widget";

let nastaveno = false;
export async function nastavitSdileneUloziste() {
  if (!jeNativni() || nastaveno) return;
  nastaveno = true;
  try {
    await Preferences.configure({ group: APP_GROUP });
  } catch {}
}

export type WidgetData = {
  kosik: string;
  zbyva: number;
  polozky: { nazev: string; mnozstvi: string | null; emoji: string }[];
  aktualizovano: string;
};

let posledni = "";
export function ulozitProWidget(kosik: string, polozky: Polozka[]) {
  if (!jeNativni()) return;
  const chybi = polozky.filter((p) => p.stav === "koupit").sort((a, b) => b.pridano.localeCompare(a.pridano));
  const data: Omit<WidgetData, "aktualizovano"> = {
    kosik,
    zbyva: chybi.length,
    // Velký widget ukáže nejvýš 8 věcí, nejnovější nahoře.
    polozky: chybi.slice(0, 8).map((p) => ({ nazev: p.nazev, mnozstvi: p.mnozstvi ?? null, emoji: emojiPolozky(p.nazev, p.kategorie) })),
  };
  const json = JSON.stringify(data);
  if (json === posledni) return;
  posledni = json;
  Preferences.set({ key: KLIC, value: JSON.stringify({ ...data, aktualizovano: new Date().toISOString() }) }).catch(() => {});
}
