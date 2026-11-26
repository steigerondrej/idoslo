"use client";

// Záloha paměti appky v nativní verzi (D43). Webové úložiště uvnitř appky může iOS při nedostatku
// místa smazat, a s ním přihlášení ke košíkům. Proto se všechno, co si appka pamatuje (klíče idoslo-*
// a přihlášení Supabase), průběžně kopíruje do nativního úložiště (Preferences, iOS UserDefaults).
// Když je při spuštění webové úložiště prázdné, obnoví se ze zálohy. Na webu nic nedělá.

import { Preferences } from "@capacitor/preferences";
import { jeNativni } from "./nativni";

const KLIC = "idoslo-zaloha";
const patri = (k: string) => (k.startsWith("idoslo-") && k !== KLIC) || /^sb-.+-auth-token$/.test(k);

function snimek(): Record<string, string> {
  const data: Record<string, string> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && patri(k)) data[k] = localStorage.getItem(k) ?? "";
  }
  return data;
}

export async function obnovitZalohu(): Promise<void> {
  if (!jeNativni()) return;
  try {
    if (Object.keys(snimek()).length > 0) return; // webové úložiště je v pořádku
    const { value } = await Preferences.get({ key: KLIC });
    if (!value) return;
    for (const [k, v] of Object.entries(JSON.parse(value) as Record<string, string>)) localStorage.setItem(k, v);
  } catch {
    // Poškozená záloha: appka začne jako nová, košíky jdou vrátit kódem.
  }
}

let posledni = "";
async function zalohovat() {
  try {
    const json = JSON.stringify(snimek());
    if (json === posledni || json === "{}") return;
    posledni = json;
    await Preferences.set({ key: KLIC, value: json });
  } catch {}
}

// Zálohovat při odchodu z appky a každých 20 s, když se něco změnilo.
export function spustitZalohovani(): () => void {
  if (!jeNativni()) return () => {};
  const priSchovani = () => {
    if (document.visibilityState === "hidden") zalohovat();
  };
  document.addEventListener("visibilitychange", priSchovani);
  const interval = setInterval(zalohovat, 20_000);
  zalohovat();
  return () => {
    document.removeEventListener("visibilitychange", priSchovani);
    clearInterval(interval);
  };
}
