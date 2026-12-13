"use client";

import { IkonaNastaveni, IkonaUkolnicek } from "./Ikony";
import { useRef, useState } from "react";
import KosikIkona from "./KosikIkona";
import Postavicky from "./Postavicky";
import Postavicka from "./Postavicka";
import { useOdchod } from "@/lib/pohyb";
import { t } from "@/lib/preklad";

// Úvodní návod: karty s animovanými ukázkami, posouvání prstem, jde přeskočit.

// Verze 2 (2026-11-26, zjednodušení D23–D27): návod se po nasazení ukáže jednou i těm, kdo viděli první.
export const KLIC_NAVOD = "idoslo-navod-videno-2";

function Telefon({ children }: { children: React.ReactNode }) {
  return (
    <div className="emoji-oblast relative mx-auto h-56 w-full max-w-[300px] overflow-hidden rounded-[2rem] bg-povrch p-3 shadow-vznos ring-1 ring-linka">
      {/* Celá ukázka se na konci smyčky prolne a začne znovu, jednotlivé věci nevyskakují (D28) */}
      <div className="navod-scena h-full">{children}</div>
    </div>
  );
}

function RadekUkazka({ emoji, nazev, druhy }: { emoji: string; nazev: string; druhy?: string }) {
  return (
    <div className="flex items-center gap-2.5 rounded-2xl bg-povrch px-2.5 py-2 ring-1 ring-linka">
      <span className="h-5 w-5 shrink-0 rounded-full border-2 border-linka" />
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-povrch-2 text-xl">{emoji}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold">{nazev}</span>
        {druhy && <span className="block truncate text-xs font-semibold text-akcent">{druhy}</span>}
      </span>
    </div>
  );
}

function Prst({ className = "" }: { className?: string }) {
  return (
    <span className={`pointer-events-none absolute text-3xl drop-shadow ${className}`} aria-hidden>
      👆
    </span>
  );
}

export const KARTY: { titulek: string; text: string; ukazka: (k: { nazev: string; ikona: string | null | undefined }) => React.ReactNode }[] = [
  {
    titulek: "Vítej v košíku",
    text: "Za půl minuty ti ukážeme, jak na to. Kdykoli můžeš přeskočit.",
    ukazka: ({ ikona }) => (
      <div className="flex flex-col items-center">
        <Postavicky className="w-full max-w-[280px]" />
        <KosikIkona id={ikona} className="oslava -mt-2 h-20 w-20" />
      </div>
    ),
  },
  {
    titulek: "Co dojde, napiš dolů",
    text: "Appka napoví a věc sama zařadí do kategorie. Klidně víc věcí naraz a s množstvím: „2 mléka, rohlíky, máslo“.",
    ukazka: () => (
      <Telefon>
        <div className="navod-novy-radek">
          <RadekUkazka emoji="🥛" nazev={t("Kefír")} />
        </div>
        <div className="absolute inset-x-3 bottom-3">
          <div className="navod-napoveda mb-2 inline-flex items-center gap-1.5 rounded-full bg-povrch py-1 pr-3 pl-2 text-sm font-semibold ring-1 ring-linka">
            <span className="text-lg leading-none">🥛</span> {t("Kefír")}
          </div>
          <div className="flex items-center gap-2 rounded-2xl bg-povrch p-1.5 ring-2 ring-akcent/40">
            <span className="min-w-0 flex-1 px-2 py-1.5 text-sm">
              <span className="navod-psani inline-block overflow-hidden align-bottom whitespace-nowrap">kef</span>
              <span className="navod-kurzor ml-px inline-block h-4 w-0.5 bg-akcent align-middle" />
            </span>
            <span className="tlacitko flex h-8 w-8 items-center justify-center rounded-xl bg-akcent text-lg font-bold text-na-akcentu">+</span>
          </div>
        </div>
        <Prst className="navod-prst-napoveda bottom-9 left-16" />
      </Telefon>
    ),
  },
  {
    titulek: "Oblíbené jedním ťuknutím",
    text: "Ťukni na srdíčko vedle pole. Vyjedou oblíbené a za nimi to, co kupujete nejčastěji. Ťukneš na věc a je na seznamu. Oblíbené si upravíš v nastavení ⚙️ → Oblíbené.",
    ukazka: () => (
      <Telefon>
        <div className="navod-novy-radek">
          <RadekUkazka emoji="🥖" nazev={t("Rohlíky")} />
        </div>
        <div className="absolute inset-x-3 bottom-3">
          <div className="navod-vyjeti mb-2 flex justify-center gap-1.5">
            {["🥛", "🥖", "🍞", "🥚", "🧈"].map((e, i) => (
              <span key={e} className="relative flex flex-col items-center">
                <span
                  className={`flex h-11 w-11 items-center justify-center rounded-xl bg-povrch-2 text-2xl ring-1 ring-linka ${i === 1 ? "navod-tuk" : ""}`}
                >
                  {e}
                </span>
                {i === 1 && (
                  <span className="tlacitko navod-fajfka absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-akcent text-[10px] font-bold text-na-akcentu">
                    ✓
                  </span>
                )}
              </span>
            ))}
          </div>
          <div className="flex items-center gap-2 rounded-2xl bg-povrch p-1.5 ring-1 ring-linka">
            <span className="relative flex h-8 w-8 items-center justify-center rounded-xl text-akcent">
              <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
                <path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2Z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
              </svg>
              <span className="navod-srdce absolute inset-0 flex items-center justify-center rounded-xl bg-akcent-svetle">
                <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
                  <path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2Z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
                </svg>
              </span>
            </span>
            <span className="flex-1 text-sm text-tlumena">{t("Co došlo?")}</span>
          </div>
        </div>
        <Prst className="navod-prst-srdce bottom-0 left-6" />
        <Prst className="navod-prst-tuk bottom-14 left-[30%]" />
      </Telefon>
    ),
  },
  {
    titulek: "Táhni prstem",
    text: "Doprava = koupeno, doleva = smazat. Spleteš se? Dole se objeví Vrátit.",
    ukazka: () => (
      <Telefon>
        <div className="flex h-full flex-col justify-center gap-3">
          <div className="relative overflow-hidden rounded-2xl">
            <div className="absolute inset-0 flex items-center justify-between text-xs font-bold text-white">
              <span className="flex h-full w-1/2 items-center bg-akcent pl-3">{t("✓ Koupeno")}</span>
              <span className="flex h-full w-1/2 items-center justify-end bg-chyba pr-3">{t("Smazat")}</span>
            </div>
            <div className="navod-tah relative">
              <RadekUkazka emoji="🍌" nazev={t("Banány")} />
            </div>
          </div>
          <div className="navod-vratit flex items-center justify-between rounded-2xl bg-inkoust px-3 py-2 text-xs font-semibold text-pozadi">
            {t("Pápá, {nazev} 👋", { nazev: t("Banány") })} <span className="rounded-md bg-pozadi/15 px-2 py-0.5 font-bold">{t("Vrátit")}</span>
          </div>
        </div>
      </Telefon>
    ),
  },
  {
    titulek: "Ťukni na věc",
    text: "Otevře se úprava: název, kolik koupit a poznámka („bez laktózy“). Ukládá se samo, stačí ťuknout vedle. Koupené odškrtneš kolečkem.",
    ukazka: () => (
      <Telefon>
        <RadekUkazka emoji="🥣" nazev={t("Jogurt")} druhy={`2 ${t("ks")} · ✎ ${t("bez laktózy")}`} />
        <Prst className="navod-prst-ikona top-6 left-14" />
        <div className="navod-panel absolute inset-x-0 bottom-0 rounded-t-3xl bg-povrch p-4 shadow-vznos ring-1 ring-linka">
          <p className="text-sm font-bold">{t("Kolik")}</p>
          <div className="mt-1.5 flex items-center gap-1.5">
            <span className="rounded-lg bg-povrch-2 px-2.5 py-1 font-bold">−</span>
            <span className="rounded-lg px-2 py-1 font-bold ring-1 ring-linka">2</span>
            <span className="rounded-lg bg-povrch-2 px-2.5 py-1 font-bold">+</span>
            <span className="tlacitko rounded-full bg-akcent px-2.5 py-1 text-xs font-semibold text-na-akcentu">{t("ks")}</span>
            <span className="rounded-full bg-povrch-2 px-2.5 py-1 text-xs font-semibold">kg</span>
          </div>
          <p className="mt-2 text-sm font-bold">{t("Poznámka")}</p>
          <p className="mt-1 rounded-lg px-2 py-1 text-sm ring-1 ring-linka">{t("bez laktózy")}</p>
        </div>
      </Telefon>
    ),
  },
  {
    // D52: místo režimu V obchodě (zrušený v D51)
    titulek: "Vedle košíku je Úkolníček",
    text: "Ikonka vedle ozubeného kolečka přepne mezi košíkem a úkoly. Vynést koš, zavolat instalatérovi: co je potřeba udělat, vidí celá domácnost. Hotové odškrtneš kolečkem a půjdou do archivu.",
    ukazka: () => (
      <Telefon>
        <div className="flex items-center gap-2">
          <span className="min-w-0 flex-1 truncate font-extrabold">{t("Úkolníček")}</span>
          <span className="navod-tuk relative flex h-8 w-8 items-center justify-center rounded-xl bg-akcent-svetle text-akcent">
            <IkonaUkolnicek className="h-5 w-5" />
            <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-akcent px-0.5 text-[9px] font-extrabold text-na-akcentu">2</span>
          </span>
          <span className="rounded-xl p-1 text-tlumena">
            <IkonaNastaveni className="h-5 w-5" />
          </span>
        </div>
        <div className="mt-3 flex flex-col gap-2">
          {[t("Vynést koš"), t("Zavolat instalatérovi"), t("Zalít kytky")].map((u, i) => (
            <div key={u} className="flex items-center gap-2.5 rounded-2xl bg-povrch px-3 py-2.5 ring-1 ring-linka">
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 text-[10px] font-bold ${
                  i === 2 ? "border-akcent bg-akcent text-na-akcentu" : "border-linka"
                }`}
              >
                {i === 2 && "✓"}
              </span>
              <span className={`truncate text-sm font-semibold ${i === 2 ? "font-normal text-tlumena line-through" : ""}`}>{u}</span>
            </div>
          ))}
        </div>
        <Prst className="navod-prst-tuk top-2 right-9" />
      </Telefon>
    ),
  },
  {
    titulek: "Pozvi ostatní",
    text: "Pod ozubeným kolečkem vpravo nahoře je kód košíku a QR pro ostatní. Najdeš tam i lidi v košíku, oblíbené, historii nákupů a svůj vzhled.",
    ukazka: ({ nazev, ikona }) => (
      <Telefon>
        <div className="flex items-center gap-2">
          <KosikIkona id={ikona} className="h-10 w-10" />
          <span className="min-w-0 flex-1 truncate font-extrabold">{nazev}</span>
          <span className="navod-tuk rounded-xl p-1 text-tlumena">
            <IkonaNastaveni className="h-5 w-5" />
          </span>
        </div>
        <div className="navod-panel absolute inset-x-0 bottom-0 rounded-t-3xl bg-povrch p-4 shadow-vznos ring-1 ring-linka">
          <p className="text-center text-xs font-extrabold tracking-wider text-akcent uppercase">{t("Kód košíku")}</p>
          <p className="text-center text-2xl font-extrabold tracking-[0.15em]">ABCD-EFGH</p>
          <div className="mt-2 grid grid-cols-2 gap-2 text-center text-sm font-bold">
            <span className="tlacitko rounded-xl bg-akcent py-2 text-na-akcentu">{t("Poslat odkaz")}</span>
            <span className="rounded-xl bg-povrch-2 py-2">{t("Ukázat QR")}</span>
          </div>
        </div>
      </Telefon>
    ),
  },
  {
    titulek: "Ukaž si, co chceš",
    text: "Seznam je schválně jednoduchý. V nastavení ⚙️ → Co vidět si zapneš víc: kdo co přidal, oblíbené pořád nad polem a lištu Koupeno.",
    ukazka: () => (
      <Telefon>
        <div className="relative overflow-hidden rounded-2xl">
          <div className="flex items-center gap-2.5 rounded-2xl bg-povrch px-2.5 py-2 ring-1 ring-linka">
            <span className="h-5 w-5 shrink-0 rounded-full border-2 border-linka" />
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-povrch-2 text-xl">🥛</span>
            <span className="min-w-0 flex-1 truncate text-sm font-semibold">{t("Mléko")}</span>
            <span className="navod-objeveni">
              <Postavicka id="jahoda" className="h-7 w-7 text-xs" />
            </span>
          </div>
        </div>
        <div className="mt-3 divide-y divide-linka rounded-2xl bg-povrch-2/60 px-3 text-sm font-semibold">
          {["Obrázky u věcí", "Kdo věc přidal", "Oblíbené pořád nad polem"].map((popis, i) => (
            <div key={popis} className="flex items-center justify-between py-2">
              <span>{t(popis)}</span>
              <span className={`relative h-5 w-9 shrink-0 rounded-full ${i === 0 ? "bg-akcent" : i === 1 ? "navod-prepinac bg-linka" : "bg-linka"}`}>
                <span className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow ${i === 0 ? "translate-x-4" : i === 1 ? "navod-knofik" : ""}`} />
              </span>
            </div>
          ))}
        </div>
        <Prst className="navod-prst-tuk top-[60%] right-3" />
      </Telefon>
    ),
  },
];

export default function Navod({
  nazev,
  ikona,
  onHotovo,
}: {
  nazev: string;
  ikona: string | null | undefined;
  onHotovo: () => void;
}) {
  const pas = useRef<HTMLDivElement>(null);
  const [aktivni, setAktivni] = useState(0);
  const posledni = aktivni === KARTY.length - 1;
  const { odejit, data } = useOdchod(260);
  const hotovo = () => odejit(onHotovo);

  function jdiNa(i: number) {
    const el = pas.current;
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  }

  return (
    <div {...data} className="p-obrazovka fixed inset-0 z-50 flex flex-col bg-pozadi pt-[max(env(safe-area-inset-top),0.75rem)] pb-[max(env(safe-area-inset-bottom),1rem)]">
      <div className="flex items-center justify-between px-5">
        <span className="text-sm font-bold text-tlumena">
          {aktivni + 1} / {KARTY.length}
        </span>
        <button type="button" onClick={hotovo} className="rounded-full px-3 py-1.5 text-sm font-bold text-tlumena active:bg-povrch-2">
          {t("Přeskočit")}
        </button>
      </div>

      <div
        ref={pas}
        onScroll={(e) => {
          const el = e.currentTarget;
          setAktivni(Math.round(el.scrollLeft / el.clientWidth));
        }}
        className="flex flex-1 snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {KARTY.map((k, i) => (
          <section key={i} className="flex w-full shrink-0 snap-center flex-col justify-center px-6">
            {/* animace běží jen na viditelné kartě, ať se pokaždé přehraje od začátku */}
            <div key={aktivni === i ? "aktivni" : "skryta"}>{aktivni === i ? k.ukazka({ nazev, ikona }) : <div className="h-56" />}</div>
            <h2 className="nadpis-tecka mt-8 text-center text-2xl font-extrabold tracking-tight">
              {i === 0 ? `${t(k.titulek)} ${nazev}` : t(k.titulek)}
            </h2>
            <p className="mx-auto mt-2 max-w-xs text-center text-tlumena">{t(k.text)}</p>
          </section>
        ))}
      </div>

      <div className="flex justify-center gap-1.5 py-4">
        {KARTY.map((_, i) => (
          <button
            key={i}
            type="button"
            aria-label={t("Karta {n}", { n: i + 1 })}
            onClick={() => jdiNa(i)}
            className={`h-2 rounded-full transition-all ${i === aktivni ? "w-6 bg-akcent" : "w-2 bg-linka"}`}
          />
        ))}
      </div>
      <div className="px-5">
        <button
          type="button"
          onClick={() => (posledni ? hotovo() : jdiNa(aktivni + 1))}
          className="tlacitko w-full rounded-2xl bg-akcent py-4 text-lg font-bold text-na-akcentu shadow-sm active:bg-akcent-tmave"
        >
          {posledni ? t("Jdeme na to") : t("Další")}
        </button>
      </div>
    </div>
  );
}
