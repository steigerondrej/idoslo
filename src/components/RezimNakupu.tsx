"use client";

import { EmojiPolozky } from "./Emoji";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { barvaKategorie } from "@/lib/kategorie";
import { emojiPolozky } from "@/lib/katalog";
import type { Polozka } from "@/lib/typy";
import type { Zobrazeni } from "@/lib/zobrazeni";
import KosikIkona from "./KosikIkona";
import { Konfety } from "./Pozvanka";
import { SpodniOkno } from "./ui";
import { useOdchod } from "@/lib/pohyb";
import { t } from "@/lib/preklad";
import { hmat } from "@/lib/hmat";
import { jeNativni } from "@/lib/nativni";

// Režim nákupu: celá obrazovka velkých ikon. Ťuknutí = věc odletí do košíku dole.
// Velikost ikon se přizpůsobí počtu věcí, aby se ideálně vešly na obrazovku bez posouvání.

const MEZERA = 10;

function rozlozeni(
  n: number,
  w: number,
  h: number,
): { sloupce: number; velikost: number; vyska: number; posouvat: boolean } {
  if (n === 0 || w === 0 || h === 0) return { sloupce: 3, velikost: 100, vyska: 100, posouvat: false };
  let nejlepsi = { sloupce: 2, velikost: 0 };
  for (let sloupce = 2; sloupce <= 6; sloupce++) {
    const radky = Math.ceil(n / sloupce);
    const velikost = Math.min((w - MEZERA * (sloupce - 1)) / sloupce, (h - MEZERA * (radky - 1)) / radky);
    if (velikost > nejlepsi.velikost) nejlepsi = { sloupce, velikost };
  }
  const velikost = Math.min(nejlepsi.velikost, 190);
  if (velikost >= 84) {
    // Dlaždice natáhnout do výšky, ať zaplní obrazovku (nejvýš o polovinu vyšší než široké).
    const radky = Math.ceil(n / nejlepsi.sloupce);
    const sirka = (w - MEZERA * (nejlepsi.sloupce - 1)) / nejlepsi.sloupce;
    const vyska = Math.min((h - MEZERA * (radky - 1)) / radky, sirka * 1.5, 230);
    return { sloupce: nejlepsi.sloupce, velikost, vyska: Math.max(vyska, velikost), posouvat: false };
  }
  // Moc věcí: menší dlaždice a posouvání.
  const sloupce = Math.max(3, Math.floor((w + MEZERA) / (92 + MEZERA)));
  const sirka = (w - MEZERA * (sloupce - 1)) / sloupce;
  return { sloupce, velikost: sirka, vyska: sirka, posouvat: true };
}

type Let = { id: string; emoji: string; od: DOMRect; kam: DOMRect; start: boolean };

export default function RezimNakupu({
  nazev,
  ikona,
  koupit,
  vKosiku,
  onKoupit,
  onVratit,
  onUzavrit,
  onZavrit,
  zobrazeni,
}: {
  nazev: string;
  ikona: string | null | undefined;
  koupit: Polozka[];
  vKosiku: Polozka[];
  onKoupit: (p: Polozka) => void;
  onVratit: (p: Polozka) => void;
  onUzavrit: () => void;
  onZavrit: () => void;
  zobrazeni: Zobrazeni;
}) {
  const plocha = useRef<HTMLDivElement>(null);
  const kosik = useRef<HTMLButtonElement>(null);
  const [rozmer, setRozmer] = useState({ w: 0, h: 0 });
  const [lety, setLety] = useState<Let[]>([]);
  const [houpani, setHoupani] = useState(0);
  const [ukazKosik, setUkazKosik] = useState(false);
  // Celá obrazovka vyjede zespodu a při Hotovo/Uzavřít zajede dolů (D28).
  const { odejit, data } = useOdchod(260);
  const kosikOkno = useOdchod();
  const zavritKosik = () => kosikOkno.odejit(() => setUkazKosik(false));

  useLayoutEffect(() => {
    const el = plocha.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setRozmer({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Displej během nákupu nezhasne (iPhone od iOS 16.4, v nativní appce přes systém, D45).
  useEffect(() => {
    if (jeNativni()) {
      const ka = import("@capacitor-community/keep-awake").then(({ KeepAwake }) => KeepAwake.keepAwake().then(() => KeepAwake));
      ka.catch(() => {});
      return () => {
        ka.then((K) => K.allowSleep()).catch(() => {});
      };
    }
    let zamek: WakeLockSentinel | null = null;
    navigator.wakeLock
      ?.request("screen")
      .then((z) => (zamek = z))
      .catch(() => {});
    return () => {
      zamek?.release().catch(() => {});
    };
  }, []);

  const celkem = koupit.length + vKosiku.length;
  const { sloupce, velikost, vyska, posouvat } = rozlozeni(koupit.length, rozmer.w, rozmer.h);

  function tuk(p: Polozka, e: React.MouseEvent<HTMLButtonElement>) {
    const od = e.currentTarget.getBoundingClientRect();
    const kam = kosik.current?.getBoundingClientRect();
    hmat("stredni");
    if (kam) {
      const let_ = { id: p.id, emoji: emojiPolozky(p.nazev, p.kategorie), od, kam, start: false };
      setLety((l) => [...l, let_]);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => setLety((l) => l.map((x) => (x.id === p.id ? { ...x, start: true } : x)))),
      );
      setTimeout(() => {
        setLety((l) => l.filter((x) => x.id !== p.id));
        setHoupani((h) => h + 1);
      }, 560);
    }
    onKoupit(p);
  }

  return (
    <div {...data} className="p-obrazovka fixed inset-0 z-40 flex flex-col bg-pozadi pt-[max(env(safe-area-inset-top),0.75rem)]">
      {/* horní lišta */}
      {/* Název uprostřed, Hotovo vpravo (počítadlo vlevo jen když si ho člověk zapne) */}
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 pb-2">
        <div>
          {zobrazeni.nakupPocitadlo && (
            <span className="rounded-full bg-akcent-svetle px-3 py-1.5 text-sm font-extrabold text-akcent">
              {vKosiku.length} z {celkem}
            </span>
          )}
        </div>
        <p className="nadpis-tecka max-w-[50vw] truncate text-center text-lg font-extrabold">{nazev}</p>
        <button
          type="button"
          onClick={() => odejit(onZavrit)}
          className="justify-self-end rounded-full px-2 py-2 text-base font-bold text-akcent active:bg-akcent-svetle"
        >
          {t("Hotovo")}
        </button>
      </div>
      <div className="mx-4 h-1.5 overflow-hidden rounded-full bg-povrch-2">
        <div className="h-full rounded-full bg-akcent transition-all duration-500" style={{ width: `${celkem ? (vKosiku.length / celkem) * 100 : 0}%` }} />
      </div>

      {/* dlaždice */}
      <div ref={plocha} className={`relative mx-4 my-3 flex-1 ${posouvat ? "overflow-y-auto" : "overflow-hidden"}`}>
        {koupit.length === 0 ? (
          <div className="relative flex h-full flex-col items-center justify-center text-center">
            {vKosiku.length > 0 && <Konfety />}
            <p className="text-5xl">🎉</p>
            <p className="mt-3 text-2xl font-extrabold">{vKosiku.length > 0 ? t("Máš všechno! Hurá k pokladně") : t("Tady není co lovit, seznam je prázdný")}</p>
            {vKosiku.length > 0 && (
              <button
                type="button"
                onClick={() => odejit(onUzavrit)}
                className="tlacitko mt-6 rounded-2xl bg-akcent px-8 py-4 text-lg font-bold text-na-akcentu shadow-vznos active:bg-akcent-tmave"
              >
                {t("Uzavřít nákup")}
              </button>
            )}
          </div>
        ) : (
          <div className="grid content-start" style={{ gridTemplateColumns: `repeat(${sloupce}, minmax(0, 1fr))`, gap: MEZERA }}>
            {koupit.map((p) => {
              const leti = lety.some((l) => l.id === p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={(e) => tuk(p, e)}
                  className={`dlazdice relative flex flex-col items-center justify-center overflow-hidden rounded-3xl bg-povrch p-2 shadow-karta ring-1 ring-linka transition-transform active:scale-95 ${
                    leti ? "invisible" : ""
                  }`}
                  style={{ height: vyska }}
                >
                  {zobrazeni.nakupTecky && (
                    <span
                      className="tecka-kategorie absolute top-2.5 left-2.5 h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: barvaKategorie(p.kategorie) }}
                      aria-hidden
                    />
                  )}
                  <span className="leading-none" style={{ fontSize: velikost * 0.4 }}>
                    <EmojiPolozky nazev={p.nazev} kategorie={p.kategorie} />
                  </span>
                  <span
                    className="mt-1.5 line-clamp-2 w-full text-center leading-tight font-bold"
                    style={{ fontSize: Math.max(12, Math.min(20, velikost * 0.115)) }}
                  >
                    {p.nazev}
                  </span>
                  {(p.mnozstvi || p.poznamka) && (
                    <span
                      className="w-full truncate text-center text-akcent"
                      style={{ fontSize: Math.max(11, Math.min(16, velikost * 0.095)) }}
                    >
                      {[p.mnozstvi, p.poznamka].filter(Boolean).join(" · ")}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* košík dole */}
      <div className="flex items-center justify-center gap-4 border-t border-linka bg-povrch/80 px-4 pt-3 pb-[max(env(safe-area-inset-bottom),0.75rem)]">
        <button
          ref={kosik}
          type="button"
          onClick={() => setUkazKosik(true)}
          aria-label={t("V košíku {n}, ukázat", { n: vKosiku.length })}
          className="relative"
        >
          <KosikIkona key={houpani} id={ikona} className={`h-20 w-20 ${houpani ? "houpnuti" : ""}`} />
          {vKosiku.length > 0 && (
            <span className="tlacitko absolute -top-1 -right-1 flex h-7 min-w-7 items-center justify-center rounded-full bg-akcent px-1.5 text-sm font-extrabold text-na-akcentu ring-2 ring-povrch">
              {vKosiku.length}
            </span>
          )}
        </button>
        {vKosiku.length > 0 && koupit.length > 0 && (
          <button type="button" onClick={() => odejit(onUzavrit)} className="rounded-2xl bg-povrch-2 px-4 py-3 text-sm font-bold active:bg-linka">
            {t("Uzavřít nákup")}
          </button>
        )}
      </div>

      {/* letící ikony */}
      {lety.map((l) => {
        const dx = l.kam.left + l.kam.width / 2 - (l.od.left + l.od.width / 2);
        const dy = l.kam.top + l.kam.height / 2 - (l.od.top + l.od.height / 2);
        return (
          <div
            key={l.id}
            className="pointer-events-none fixed z-50 flex items-center justify-center rounded-3xl bg-povrch shadow-vznos"
            style={{
              left: l.od.left,
              top: l.od.top,
              width: l.od.width,
              height: l.od.height,
              fontSize: l.od.height * 0.4,
              transition: "transform 520ms cubic-bezier(0.5, -0.3, 0.7, 1), opacity 520ms ease-in",
              transform: l.start ? `translate(${dx}px, ${dy}px) scale(0.2) rotate(25deg)` : "none",
              opacity: l.start ? 0.4 : 1,
            }}
          >
            <span className="ikona-emoji">{l.emoji}</span>
          </div>
        );
      })}

      {/* co je v košíku: ťuknutím vrátit */}
      {ukazKosik && (
        <SpodniOkno odchazi={kosikOkno.odchazi} onPozadi={zavritKosik} z="z-50">
          <div
            className="max-h-[70dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-povrch p-5 pb-[max(env(safe-area-inset-bottom),1.25rem)]"
          >
            <p className="text-xl font-extrabold">{t("V košíku ({n})", { n: vKosiku.length })}</p>
            <p className="mt-1 text-sm text-tlumena">{t("Něco navíc? Ťukni a vrátí se na seznam.")}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {vKosiku.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onVratit(p)}
                  className="flex items-center gap-1.5 rounded-full bg-povrch-2 py-1.5 pr-3.5 pl-2 font-semibold active:bg-linka"
                >
                  <span className="text-xl leading-none"><EmojiPolozky nazev={p.nazev} kategorie={p.kategorie} /></span>
                  {p.nazev} ↩
                </button>
              ))}
              {vKosiku.length === 0 && <p className="text-tlumena">{t("Košík zatím zívá prázdnotou.")}</p>}
            </div>
            <button type="button" onClick={zavritKosik} className="mt-5 w-full rounded-2xl bg-povrch-2 py-3 font-bold">
              {t("Zavřít")}
            </button>
          </div>
        </SpodniOkno>
      )}
    </div>
  );
}
