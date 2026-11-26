"use client";

// Appka na ploše telefonu (D42). Na iPhonu má appka přidaná na plochu VLASTNÍ úložiště, oddělené
// od Safari (WebKit bug 181849): košík založený v Safari na ploše není. Proto:
// 1) nové lidi posíláme na plochu dřív, než košík založí,
// 2) když už košík v Safari mají, nese adresa (a manifest) kód košíku a kdo jsou, takže appka
//    na ploše po prvním spuštění rovnou nabídne „Pokračovat jako …“.
// Android a počítač sdílí úložiště prohlížeče s nainstalovanou appkou, tam to řešit netřeba.

import { useEffect, useState } from "react";
import { precist, zapsat } from "./uloziste";
import { jeNativni } from "./nativni";

export function jeIOS(): boolean {
  if (typeof navigator === "undefined") return false;
  // iPad se hlásí jako Mac, pozná se podle dotyku.
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

export function jeNaPlose(): boolean {
  if (typeof window === "undefined") return false;
  if (jeNativni()) return true; // appka z App Storu: na ploše je vždycky
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
}

export function jeTelefon(): boolean {
  if (typeof navigator === "undefined") return false;
  return jeIOS() || /Android|Mobile/i.test(navigator.userAgent);
}

// Adresa, kterou si iPhone uloží s ikonou na ploše: kód košíku a člověk, za kterého pokračovat.
// Mění se adresa v Safari i odkaz na manifest (iPhone bere jedno nebo druhé podle verze).
export function nastavitStartAdresu(kod: string | null, jako: string | null) {
  if (typeof window === "undefined" || !jeIOS() || jeNaPlose()) return;
  const p = new URLSearchParams();
  if (kod) p.set("kosik", kod);
  if (jako) p.set("jako", jako);
  const dotaz = p.toString() ? `?${p}` : "";
  window.history.replaceState(window.history.state, "", `/${dotaz}`);
  const odkaz = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
  if (odkaz) odkaz.href = `/manifest.webmanifest${dotaz}`;
}

// Appka na ploše si adresu z ikony pamatuje navždy. Kód z ní se použije jen při prvním spuštění,
// při dalších se otevře normálně (jinak by se pořád vracela do jednoho košíku).
const KLIC_START = "idoslo-start-pouzity";
export function startUzPouzity(dotaz: string): boolean {
  return jeNaPlose() && precist<string | null>(KLIC_START, null) === dotaz;
}
export function oznacitStart(dotaz: string) {
  if (jeNaPlose()) zapsat(KLIC_START, dotaz);
}

// Výzva k instalaci na Androidu a v Chromu na počítači (iPhone ji nemá, tam jen návod).
type VyzvaInstalace = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
let ulozenaVyzva: VyzvaInstalace | null = null;
const cekajici = new Set<() => void>();
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    ulozenaVyzva = e as VyzvaInstalace;
    cekajici.forEach((fn) => fn());
  });
}

export function useInstalace(): { muze: boolean; instalovat: () => Promise<boolean> } {
  const [muze, setMuze] = useState(false);
  useEffect(() => {
    const zmena = () => setMuze(!!ulozenaVyzva);
    const t = setTimeout(zmena, 0);
    cekajici.add(zmena);
    return () => {
      clearTimeout(t);
      cekajici.delete(zmena);
    };
  }, []);
  return {
    muze,
    instalovat: async () => {
      if (!ulozenaVyzva) return false;
      await ulozenaVyzva.prompt();
      const { outcome } = await ulozenaVyzva.userChoice;
      ulozenaVyzva = null;
      setMuze(false);
      return outcome === "accepted";
    },
  };
}
