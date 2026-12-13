"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { formatKod } from "@/lib/kosik";
import { jeIOS, jeNaPlose, jeTelefon, nastavitStartAdresu, useInstalace } from "@/lib/plocha";
import { pouzitJazyk, type Jazyk } from "@/lib/preklad";
import App from "./App";
import { KARTY } from "./Navod";
import NavodPlocha from "./NavodPlocha";
import Postavicky from "./Postavicky";
import { Logo, Tlacitko } from "./ui";

// Vstupní brána na adrese / (D42). Nový člověk v prohlížeči uvidí představení appky (landing),
// kdo už košík má nebo appku otevřel z plochy, jde rovnou do appky. O režimu rozhoduje skript
// v <head> ještě před vykreslením (layout.tsx), ať stávající uživatelé landing ani neprobliknou.
// Pozvánka (?kosik=KOD) otevřená v Safari na iPhonu nejdřív pošle na plochu (vlastní úložiště).

type Rezim = "web" | "app" | "pozvanka";
export type StartAppky = "kod" | "novy" | null;

const T = {
  cs: {
    mamKod: "Mám kód",
    h1: "Společný nákupní seznam pro celou domácnost",
    lead: "Co dojde, napíšeš do košíku. Kdo jde nakoupit, má to hned v telefonu. Z obchodu se nosí všechno, pro co se šlo.",
    ctaIos: "Přidat na plochu",
    ctaAndroid: "Nainstalovat appku",
    ctaWeb: "Otevřít appku",
    ctaZaklad: "Začít zdarma",
    prohlizec: "Vyzkoušet hned v prohlížeči",
    kodOdNekoho: "Mám kód od někoho",
    pozn: "Zdarma. Bez registrace, e-mailu a hesla. Stačí jméno.",
    qr: "Nejlíp funguje v telefonu. Naskenuj a otevři.",
    funkce: [
      { karta: 1, h: "Napiš, co došlo", p: "„2 mléka, rohlíky, máslo“ a appka to sama rozdělí, spočítá a zařadí do kategorií." },
      { karta: 6, h: "Celá domácnost v jednom košíku", p: "Pošli odkaz nebo QR kód. Co přidáš doma, tomu, kdo stojí v obchodě, naskočí hned." },
      { karta: 5, h: "A k tomu Úkolníček", p: "Vedle košíku společné úkoly domácnosti: vynést koš, zavolat instalatérovi. Přepneš jedním ťuknutím." },
      { karta: 2, h: "Co kupujete pořád, máte po ruce", p: "Oblíbené a často kupované věci jedním ťuknutím. Žádné vypisování mléka každý týden." },
    ],
    jakH: "Za minutu máte hotovo",
    jak: ["Založ košík a dej mu jméno.", "Pošli odkaz zbytku domácnosti.", "Pište, co došlo, a nakupujte podle seznamu."],
    konecH: "Lednice bude spokojená.",
    soukromi: "Ochrana soukromí",
    provozuje: "Provozuje DIPE Studio",
    ukazkaKosik: "Doma",
    pozvH: "Košík na tebe čeká",
    pozvP: "Nejdřív si iDošlo přidej na plochu. Když ho pak otevřeš z plochy, košík se otevře sám.",
    pozvKod: "Kód košíku, kdyby se neotevřel",
    pozvJak: "Ukázat jak",
    pozvProhlizec: "Pokračovat v prohlížeči",
  },
  en: {
    mamKod: "I have a code",
    h1: "One shopping list for the whole household",
    lead: "When something runs out, add it to the basket. Whoever goes shopping has it on their phone right away. Everything you went for comes home.",
    ctaIos: "Add to Home Screen",
    ctaAndroid: "Install the app",
    ctaWeb: "Open the app",
    ctaZaklad: "Start for free",
    prohlizec: "Try it now in the browser",
    kodOdNekoho: "I have a code from someone",
    pozn: "Free. No sign-up, no email, no password. Just your name.",
    qr: "Works best on your phone. Scan and open.",
    funkce: [
      { karta: 1, h: "Type what ran out", p: "“2 milks, bread, butter” and the app splits it, counts it and sorts it into aisles by itself." },
      { karta: 6, h: "The whole household in one basket", p: "Send a link or a QR code. Add something at home and whoever is at the store sees it instantly." },
      { karta: 5, h: "Plus a shared to-do list", p: "Next to the basket, the household's to-dos: take out the trash, call the plumber. Switch with one tap." },
      { karta: 2, h: "Your regulars, one tap away", p: "Favourites and frequent buys in one tap. No more typing milk every single week." },
    ],
    jakH: "Ready in a minute",
    jak: ["Create a basket and give it a name.", "Send the link to the rest of your household.", "Add what runs out and shop from the list."],
    konecH: "Your fridge will thank you.",
    soukromi: "Privacy",
    provozuje: "Made by DIPE Studio",
    ukazkaKosik: "Home",
    pozvH: "A basket is waiting for you",
    pozvP: "First add iDošlo to your Home Screen. When you open it from there, the basket opens by itself.",
    pozvKod: "Basket code, in case it doesn’t open",
    pozvJak: "Show me how",
    pozvProhlizec: "Continue in the browser",
  },
} satisfies Record<Jazyk, unknown>;

export default function Brana({ jazyk }: { jazyk: Jazyk }) {
  const [rezim, setRezim] = useState<Rezim>("web");
  const [start, setStart] = useState<StartAppky>(null);

  useEffect(() => {
    const r = document.documentElement.dataset.rezim;
    const casovac = setTimeout(() => {
      if (r === "app" || r === "pozvanka") setRezim(r);
    }, 0);
    return () => clearTimeout(casovac);
  }, []);

  function doAppky(s: StartAppky = null) {
    document.documentElement.dataset.rezim = "app";
    setStart(s);
    setRezim("app");
    window.scrollTo(0, 0);
  }

  if (rezim === "app") return <App start={start} />;
  if (rezim === "pozvanka") return <PozvankaNaPlochu jazyk={jazyk} onProhlizec={() => doAppky()} />;
  return <Predstaveni jazyk={jazyk} onAppka={doAppky} />;
}

// Hlavní tlačítko podle zařízení: iPhone → návod na plochu, Android → instalace, počítač → appka.
function useHlavniAkce(jazyk: Jazyk, onAppka: (s: StartAppky) => void) {
  const tx = T[jazyk];
  const [zarizeni, setZarizeni] = useState<"nevim" | "ios" | "telefon" | "pocitac">("nevim");
  const [navod, setNavod] = useState(false);
  const { muze, instalovat } = useInstalace();
  useEffect(() => {
    const casovac = setTimeout(() => setZarizeni(jeIOS() ? "ios" : jeTelefon() ? "telefon" : "pocitac"), 0);
    return () => clearTimeout(casovac);
  }, []);

  const popis =
    zarizeni === "ios" ? tx.ctaIos : zarizeni === "telefon" && muze ? tx.ctaAndroid : zarizeni === "pocitac" ? tx.ctaWeb : tx.ctaZaklad;
  async function akce() {
    if (zarizeni === "ios") return setNavod(true);
    if (muze) {
      await instalovat();
      return;
    }
    if (zarizeni === "telefon") return setNavod(true);
    onAppka("novy");
  }
  return { zarizeni, popis, akce, navod, zavritNavod: () => setNavod(false) };
}

function Predstaveni({ jazyk, onAppka }: { jazyk: Jazyk; onAppka: (s: StartAppky) => void }) {
  const tx = T[jazyk];
  const { zarizeni, popis, akce, navod, zavritNavod } = useHlavniAkce(jazyk, onAppka);
  // Animované ukázky z návodu používají texty appky: ukázat je až v telefonu se správným jazykem.
  const [ukazky, setUkazky] = useState(false);
  const [qr, setQr] = useState<string | null>(null);

  useEffect(() => {
    pouzitJazyk(jazyk);
    const casovac = setTimeout(() => setUkazky(true), 0);
    return () => clearTimeout(casovac);
  }, [jazyk]);

  useEffect(() => {
    if (zarizeni !== "pocitac") return;
    QRCode.toString(window.location.origin, { type: "svg", margin: 1, color: { dark: "#2a2238", light: "#ffffff" } })
      .then(setQr)
      .catch(() => {});
  }, [zarizeni]);

  const hlavni = (
    <Tlacitko className="w-full py-4 text-lg" onClick={akce}>
      {popis}
    </Tlacitko>
  );
  const vedlejsi = zarizeni !== "pocitac" && (
    <button type="button" onClick={() => onAppka("novy")} className="text-sm font-bold text-akcent underline-offset-4 active:underline">
      {tx.prohlizec}
    </button>
  );

  return (
    <div className="brana-web flex min-h-full flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 pt-[max(env(safe-area-inset-top),1rem)]">
        <Logo />
        <button type="button" onClick={() => onAppka("kod")} className="rounded-full px-3 py-2 text-sm font-bold text-tlumena active:bg-povrch-2">
          {tx.mamKod}
        </button>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-5">
        {/* Úvod */}
        <section className="flex flex-col items-center gap-8 pt-6 pb-12 md:flex-row md:items-center md:gap-12 md:pt-14">
          <div className="flex flex-1 flex-col items-center text-center md:items-start md:text-left">
            <Postavicky className="w-full max-w-[340px] md:hidden" />
            <h1 className="mt-4 text-[2.1rem] leading-[1.1] font-extrabold tracking-tight md:mt-0 md:text-5xl">
              <span className="nadpis-tecka">{tx.h1}</span>
            </h1>
            <p className="mt-4 max-w-md text-lg leading-snug text-tlumena">{tx.lead}</p>
            <div className="mt-7 flex w-full max-w-sm flex-col items-center gap-3 md:items-start">
              {hlavni}
              {vedlejsi}
              <button type="button" onClick={() => onAppka("kod")} className="text-sm font-bold text-tlumena active:underline">
                {tx.kodOdNekoho}
              </button>
            </div>
            <p className="mt-4 text-sm text-tlumena">{tx.pozn}</p>
          </div>
          <div className="hidden flex-1 flex-col items-center md:flex">
            <Postavicky className="w-full max-w-[420px]" />
            {qr && (
              <div className="mt-6 flex items-center gap-4 rounded-3xl bg-povrch p-4 shadow-vznos ring-1 ring-linka">
                <div className="h-28 w-28 overflow-hidden rounded-xl" dangerouslySetInnerHTML={{ __html: qr }} />
                <p className="max-w-[11rem] text-sm font-semibold leading-snug">{tx.qr}</p>
              </div>
            )}
          </div>
        </section>

        {/* Co umí: animované ukázky z návodu */}
        <section className="grid gap-12 pb-14 md:grid-cols-2 md:gap-x-10 md:gap-y-16">
          {tx.funkce.map((f) => (
            <article key={f.karta} className="flex flex-col items-center text-center">
              <div className="w-full">{ukazky ? KARTY[f.karta].ukazka({ nazev: tx.ukazkaKosik, ikona: null }) : <div className="h-56" />}</div>
              <h2 className="nadpis-tecka mt-6 text-2xl font-extrabold tracking-tight">{f.h}</h2>
              <p className="mt-2 max-w-sm text-tlumena">{f.p}</p>
            </article>
          ))}
        </section>

        {/* Jak začít */}
        <section className="mx-auto max-w-md pb-14">
          <h2 className="nadpis-tecka text-center text-2xl font-extrabold tracking-tight">{tx.jakH}</h2>
          <ol className="mt-6 flex flex-col gap-3">
            {tx.jak.map((krok, i) => (
              <li key={krok} className="flex items-center gap-4 rounded-3xl bg-povrch p-4 shadow-vznos ring-1 ring-linka">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-akcent font-extrabold text-na-akcentu">{i + 1}</span>
                <span className="font-semibold">{krok}</span>
              </li>
            ))}
          </ol>
        </section>

        {/* Závěr */}
        <section className="mx-auto flex max-w-sm flex-col items-center gap-3 pb-16 text-center">
          <h2 className="nadpis-tecka text-2xl font-extrabold tracking-tight">{tx.konecH}</h2>
          {hlavni}
          {vedlejsi}
        </section>
      </main>

      <footer className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-center gap-x-4 gap-y-1 px-5 pt-2 pb-[max(env(safe-area-inset-bottom),1.5rem)] text-xs text-tlumena">
        <Link href="/soukromi" className="underline">
          {tx.soukromi}
        </Link>
        <span>{tx.provozuje}</span>
      </footer>

      {navod && <NavodPlocha onZavrit={zavritNavod} />}
    </div>
  );
}

// Pozvánka otevřená v Safari na iPhonu: nejdřív na plochu, jinak by košík zůstal jen v Safari.
function PozvankaNaPlochu({ jazyk, onProhlizec }: { jazyk: Jazyk; onProhlizec: () => void }) {
  const tx = T[jazyk];
  const [kod, setKod] = useState<string | null>(null);
  const [navod, setNavod] = useState(false);

  useEffect(() => {
    pouzitJazyk(jazyk);
    const url = new URL(window.location.href);
    const k = url.searchParams.get("kosik") ?? url.searchParams.get("pozvanka");
    // Kód držet v adrese i v manifestu: appka přidaná na plochu ho dostane do startovní adresy.
    if (k && !jeNaPlose()) nastavitStartAdresu(k, null);
    const casovac = setTimeout(() => setKod(k), 0);
    return () => clearTimeout(casovac);
  }, [jazyk]);

  return (
    <main className="flex flex-1 flex-col items-center justify-center px-5 pt-[max(env(safe-area-inset-top),1rem)] pb-[max(env(safe-area-inset-bottom),1.5rem)]">
      <div className="flex w-full max-w-sm flex-col items-center text-center">
        <Postavicky className="w-full max-w-[320px]" />
        <h1 className="nadpis-tecka mt-4 text-3xl font-extrabold tracking-tight">{tx.pozvH}</h1>
        <p className="mt-3 text-lg leading-snug text-tlumena">{tx.pozvP}</p>
        {kod && (
          <div className="mt-5 w-full rounded-2xl bg-akcent-svetle py-3">
            <p className="text-xs font-extrabold tracking-wider text-akcent uppercase">{tx.pozvKod}</p>
            <p className="mt-1 text-2xl font-extrabold tracking-[0.15em]">{formatKod(kod)}</p>
          </div>
        )}
        <div className="mt-6 flex w-full flex-col gap-3">
          <Tlacitko className="py-4 text-lg" onClick={() => setNavod(true)}>
            {tx.pozvJak}
          </Tlacitko>
          <button type="button" onClick={onProhlizec} className="py-2 text-sm font-bold text-tlumena active:underline">
            {tx.pozvProhlizec}
          </button>
        </div>
      </div>
      {navod && <NavodPlocha onZavrit={() => setNavod(false)} />}
    </main>
  );
}
