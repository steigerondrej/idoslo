"use client";

// Nativní appka z App Storu (D43): stejný kód jako web, jen pár míst se chová jinak.
import { Capacitor } from "@capacitor/core";

export const WEB_ADRESA = "https://idoslo.vercel.app";

export function jeNativni(): boolean {
  return process.env.NEXT_PUBLIC_NATIVE === "1" || Capacitor.isNativePlatform();
}
