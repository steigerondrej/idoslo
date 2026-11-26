"use client";

// Nativní appka z App Storu (D43): stejný kód jako web, jen pár míst se chová jinak.
import { Capacitor } from "@capacitor/core";

export const WEB_ADRESA = "https://idoslo.vercel.app";

export function jeNativni(): boolean {
  return process.env.NEXT_PUBLIC_NATIVE === "1" || Capacitor.isNativePlatform();
}

// Kód košíku z odkazu, kterým se appka otevřela (D45): pozvánka z webu
// (https://idoslo.vercel.app/?kosik=KOD, po napojení odkazů do appky) nebo idoslo://kosik/KOD.
export function kodZOdkazu(adresa: string): string | null {
  try {
    const url = new URL(adresa);
    const zDotazu = url.searchParams.get("kosik") ?? url.searchParams.get("pozvanka");
    if (zDotazu) return zDotazu;
    if (url.protocol === "idoslo:") {
      const casti = `${url.host}${url.pathname}`.split("/").filter(Boolean);
      if (casti[0] === "kosik" && casti[1]) return casti[1];
    }
  } catch {}
  return null;
}
