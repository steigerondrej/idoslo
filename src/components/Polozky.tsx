"use client";

import { EmojiPolozky } from "./Emoji";
import { useRef, useState } from "react";
import { kdyPridano } from "@/lib/cas";
import { KATEGORIE, barvaKategorie, nazevKategorie } from "@/lib/kategorie";
import type { Clen, Polozka } from "@/lib/typy";
import Postavicka from "./Postavicka";
import { Rozbalit, SpodniOkno } from "./ui";
import { useOdchod } from "@/lib/pohyb";
import { aktualniJazyk, t } from "@/lib/preklad";
import { ikonaUkolu } from "@/lib/ukoly-ikony";

// Řádek položky (D37): ťuknutí na věc = úprava (detail), koupeno jen kolečkem nebo tahem prstem,
// táhnutí doprava = koupeno, doleva = smazat.

const PRAH = 90; // kolik pixelů táhnout, než se akce provede

export function Radek({
  p,
  kdo,
  novy = false,
  karta = false,
  odchod,
  ukazAutora = false,
  ukazObrazek = true,
  ukol = false,
  onPrepnout,
  onSmazat,
  onDetail,
}: {
  p: Polozka;
  kdo: Clen | undefined;
  novy?: boolean;
  karta?: boolean; // vzhled Kartičky: každá věc vlastní zakulacená karta, množství před názvem
  // Odchod z listu (D28): „fajfka“ = kolečko se přepne, „sbaleni“ = řádek se plynule sbalí
  // (s přepnutým kolečkem), „maze“ = sbalí se bez přepnutí.
  odchod?: "fajfka" | "sbaleni" | "maze";
  ukazAutora?: boolean;
  ukazObrazek?: boolean;
  ukol?: boolean; // řádek v Úkolníčku (D52): hotovo místo koupeno
  onPrepnout: (zTahu?: boolean) => void;
  onSmazat: () => void;
  onDetail: () => void;
}) {
  const prepina = odchod === "fajfka" || odchod === "sbaleni";
  const vKosiku = prepina ? p.stav !== "v_kosiku" : p.stav === "v_kosiku";
  const mizi = odchod === "sbaleni" || odchod === "maze";
  const [posun, setPosun] = useState(0);
  const [tahne, setTahne] = useState(false);
  const start = useRef<{ x: number; y: number; vodorovne: boolean | null } | null>(null);
  const potlacitKlik = useRef(false);
  const posunRef = useRef(0); // aktuální posun i mezi překreslením (rychlé tahy)

  function dolu(e: React.PointerEvent) {
    start.current = { x: e.clientX, y: e.clientY, vodorovne: null };
  }
  function pohyb(e: React.PointerEvent) {
    const s = start.current;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (s.vodorovne === null) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      s.vodorovne = Math.abs(dx) > Math.abs(dy);
      if (s.vodorovne) {
        setTahne(true);
        try {
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        } catch {
          // Některé prohlížeče zachycení nepovolí, táhnutí funguje i bez něj.
        }
      }
    }
    if (s.vodorovne) {
      const nove = Math.max(-140, Math.min(140, dx));
      posunRef.current = nove;
      setPosun(nove);
    }
  }
  function nahoru() {
    const s = start.current;
    start.current = null;
    if (!s?.vodorovne) return;
    potlacitKlik.current = true;
    setTahne(false);
    const posun = posunRef.current;
    posunRef.current = 0;
    // Za prahem řádek dojede až ven a pak se sbalí (jako v Mailu na iPhonu), jinak se vrátí.
    if (posun > PRAH) {
      navigator.vibrate?.(20);
      setPosun(window.innerWidth);
      onPrepnout(true);
    } else if (posun < -PRAH) {
      navigator.vibrate?.(30);
      setPosun(-window.innerWidth);
      onSmazat();
    } else setPosun(0);
  }
  function klik(akce: () => void) {
    return () => {
      if (potlacitKlik.current) {
        potlacitKlik.current = false;
        return;
      }
      akce();
    };
  }


  return (
    <li
      data-polozka={p.id}
      className="grid"
      style={{
        gridTemplateRows: mizi ? "0fr" : "1fr",
        opacity: mizi ? 0 : 1,
        transition: "grid-template-rows var(--pohyb) var(--krivka-prichod), opacity var(--pohyb) var(--krivka-odchod)",
      }}
    >
      <div className={`relative min-h-0 overflow-hidden ${karta ? "rounded-2xl shadow-karta ring-1 ring-linka" : ""}`}>
      {/* co se odkrývá při táhnutí */}
      <div className="absolute inset-0 flex items-center justify-between text-sm font-bold text-white">
        <span className={`flex h-full items-center bg-akcent pl-5 ${posun > 0 ? "w-full" : "w-0"}`}>
          {vKosiku ? t("↩ Zpět na seznam") : ukol ? t("✓ Hotovo") : t("✓ Koupeno")}
        </span>
        <span className={`flex h-full items-center justify-end bg-chyba pr-5 ${posun < 0 ? "w-full" : "w-0"}`}>{t("Smazat")}</span>
      </div>

      <div
        className={`relative flex touch-pan-y items-center gap-3 bg-povrch px-3 py-2.5 select-none ${tahne ? "" : "transition-transform duration-[260ms] ease-[var(--krivka-prichod)]"} ${novy ? "novy-radek" : ""}`}
        style={{ transform: posun ? `translateX(${posun}px)` : undefined }}
        onPointerDown={dolu}
        onPointerMove={pohyb}
        onPointerUp={nahoru}
        onPointerCancel={nahoru}
      >
        <button
          type="button"
          onClick={klik(onPrepnout)}
          aria-label={vKosiku ? t("Vrátit na seznam") : ukol ? t("Hotovo") : t("Do košíku")}
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold transition-colors ${
            vKosiku ? "border-akcent bg-akcent text-na-akcentu" : "border-linka active:border-akcent"
          }`}
        >
          {vKosiku && "✓"}
        </button>
        {ukazObrazek && (
          <button
            type="button"
            onClick={klik(onDetail)}
            aria-label={t("Upravit {nazev}", { nazev: p.nazev })}
            className={`${ukol ? "dlazdice-ukolu" : "bg-povrch-2"} flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-2xl leading-none active:scale-95 ${
              vKosiku ? "opacity-40 grayscale" : ""
            }`}
            style={ukol ? { backgroundColor: `${ikonaUkolu(p.nazev).barva}24` } : undefined}
          >
            {ukol ? <span className="ikona-emoji">{ikonaUkolu(p.nazev).emoji}</span> : <EmojiPolozky nazev={p.nazev} kategorie={p.kategorie} />}
          </button>
        )}
        {/* Ťuknutí na název otevře úpravu (jako v Připomínkách). Odškrtnout jde jen kolečkem nebo tahem (D37). */}
        <button
          type="button"
          onClick={klik(onDetail)}
          aria-label={t("Upravit {nazev}", { nazev: p.nazev })}
          className="bez-stisku min-w-0 flex-1 rounded-lg py-1 text-left transition-colors active:bg-povrch-2"
        >
          <span className={`block truncate text-base font-semibold ${vKosiku ? "font-normal text-tlumena line-through" : ""}`}>
            {karta && p.mnozstvi && <span className={vKosiku ? "" : "font-extrabold text-akcent"}>{p.mnozstvi} </span>}
            {p.nazev}
          </span>
          {karta ? (
            p.poznamka && (
              <span className={`block truncate text-sm ${vKosiku ? "text-tlumena" : "font-semibold text-akcent"}`}>✎ {p.poznamka}</span>
            )
          ) : (p.mnozstvi || p.poznamka) && (
            <span className="block truncate text-sm">
              {p.mnozstvi && <span className="font-semibold text-tlumena">{p.mnozstvi}</span>}
              {p.mnozstvi && p.poznamka && <span className="text-tlumena"> · </span>}
              {p.poznamka && <span className={vKosiku ? "text-tlumena" : "font-semibold text-akcent"}>✎ {p.poznamka}</span>}
            </span>
          )}
        </button>
        {ukazAutora && kdo && <Postavicka id={kdo.postavicka} iniciala={kdo.iniciala} className="h-8 w-8 shrink-0 text-xs" />}
      </div>
      </div>
    </li>
  );
}

// Vzhled Dlaždice (D29): velký obrázek na ťuknutí jako v Bring!. Ťuknutí = koupeno (nebo zpět),
// podržení nebo ⋯ v rohu = detail.
export function Dlazdice({
  p,
  kdo,
  odchod,
  novy = false,
  ukazAutora = false,
  onPrepnout,
  onDetail,
}: {
  p: Polozka;
  kdo: Clen | undefined;
  odchod?: "fajfka" | "sbaleni" | "maze";
  novy?: boolean;
  ukazAutora?: boolean;
  onPrepnout: () => void;
  onDetail: () => void;
}) {
  const prepina = odchod === "fajfka" || odchod === "sbaleni";
  const vKosiku = prepina ? p.stav !== "v_kosiku" : p.stav === "v_kosiku";
  const mizi = odchod === "sbaleni" || odchod === "maze";
  const drzeni = useRef<ReturnType<typeof setTimeout> | null>(null);
  const podrzeno = useRef(false);

  function dolu() {
    podrzeno.current = false;
    drzeni.current = setTimeout(() => {
      podrzeno.current = true;
      navigator.vibrate?.(15);
      onDetail();
    }, 450);
  }
  function pustit() {
    if (drzeni.current) clearTimeout(drzeni.current);
  }

  return (
    <li
      data-polozka={p.id}
      className="relative"
      style={{
        opacity: mizi ? 0 : 1,
        scale: mizi ? "0.6" : "1",
        transition: "opacity var(--pohyb) var(--krivka-odchod), scale var(--pohyb) var(--krivka-odchod)",
      }}
    >
      <button
        type="button"
        onPointerDown={dolu}
        onPointerUp={pustit}
        onPointerLeave={pustit}
        onPointerCancel={pustit}
        onContextMenu={(e) => e.preventDefault()}
        onClick={() => {
          if (podrzeno.current) return;
          onPrepnout();
        }}
        aria-label={vKosiku ? t("Vrátit {nazev} na seznam", { nazev: p.nazev }) : t("{nazev} do košíku", { nazev: p.nazev })}
        className={`flex aspect-square w-full flex-col items-center justify-center rounded-2xl p-1.5 text-center shadow-karta ring-1 transition-colors select-none [-webkit-touch-callout:none] ${
          vKosiku ? "bg-akcent-svetle ring-akcent/40" : "bg-povrch ring-linka"
        } ${novy ? "novy-radek" : ""}`}
      >
        <span className={`text-4xl leading-none transition-[filter,opacity] ${vKosiku ? "opacity-50 grayscale" : ""}`}>
          <EmojiPolozky nazev={p.nazev} kategorie={p.kategorie} />
        </span>
        <span className={`mt-1.5 line-clamp-2 w-full text-sm leading-tight font-bold ${vKosiku ? "text-tlumena line-through" : ""}`}>
          {p.nazev}
        </span>
        {(p.mnozstvi || p.poznamka) && (
          <span className={`w-full truncate text-xs ${vKosiku ? "text-tlumena" : "font-semibold text-akcent"}`}>
            {[p.mnozstvi, p.poznamka && `✎ ${p.poznamka}`].filter(Boolean).join(" · ")}
          </span>
        )}
      </button>
      {vKosiku && (
        <span className="tlacitko pointer-events-none absolute top-1.5 left-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-akcent text-[11px] font-bold text-na-akcentu">
          ✓
        </span>
      )}
      {ukazAutora && kdo && (
        <Postavicka id={kdo.postavicka} iniciala={kdo.iniciala} className="pointer-events-none absolute bottom-1.5 left-1.5 h-5 w-5 text-[9px]" />
      )}
      <button
        type="button"
        onClick={onDetail}
        aria-label={t("Upravit {nazev}", { nazev: p.nazev })}
        className="absolute top-1 right-1 flex h-7 w-7 items-center justify-center rounded-full text-base leading-none text-tlumena active:bg-povrch-2"
      >
        ⋯
      </button>
    </li>
  );
}

// Detail položky: název, množství, poznámka, kategorie, kdo a kdy přidal, smazat.

// Jednotky podle jazyka (v angličtině i libry a unce).
const jednotky = () => (aktualniJazyk() === "en" ? ["pcs", "lb", "oz", "kg", "pack"] : ["ks", "kg", "g", "l", "bal."]);

function rozlozMnozstvi(m: string | null): { cislo: string; jednotka: string } {
  const shoda = (m ?? "").trim().match(/^([\d.,]+)\s*(.*)$/);
  if (!shoda) return { cislo: "", jednotka: "" };
  return { cislo: shoda[1].replace(".", ","), jednotka: shoda[2] };
}

export function DetailPolozky({
  p,
  kdo,
  onUlozit,
  onSmazat,
  onZavrit,
}: {
  p: Polozka;
  kdo: Clen | undefined;
  onUlozit: (zmeny: Pick<Polozka, "nazev" | "mnozstvi" | "poznamka" | "kategorie">) => void;
  onSmazat: () => void;
  onZavrit: () => void;
}) {
  const vychozi = rozlozMnozstvi(p.mnozstvi);
  const [nazev, setNazev] = useState(p.nazev);
  const [cislo, setCislo] = useState(vychozi.cislo);
  const [jednotka, setJednotka] = useState(vychozi.jednotka);
  const [poznamka, setPoznamka] = useState(p.poznamka ?? "");
  const [kategorie, setKategorie] = useState(p.kategorie);
  const [vyberKategorie, setVyberKategorie] = useState(false);
  const { odchazi, odejit } = useOdchod();

  function krok(o: number) {
    const n = parseFloat(cislo.replace(",", ".")) || 0;
    const velikost = jednotka === "g" ? 100 : 1;
    const nove = Math.max(0, n + o * velikost);
    setCislo(nove === 0 ? "" : String(nove).replace(".", ","));
  }

  // Ukládá se samo: Hotovo, klepnutí mimo okno i zavření (D25). Beze změny se jen zavře.
  function ulozit() {
    const zmeny = {
      nazev: nazev.trim() || p.nazev,
      mnozstvi: cislo ? `${cislo}${jednotka ? ` ${jednotka}` : ""}` : null,
      poznamka: poznamka.trim() || null,
      kategorie,
    };
    const beze = zmeny.nazev === p.nazev && zmeny.mnozstvi === p.mnozstvi && zmeny.poznamka === p.poznamka && zmeny.kategorie === p.kategorie;
    odejit(() => (beze ? onZavrit() : onUlozit(zmeny)));
  }

  return (
    <SpodniOkno odchazi={odchazi} onPozadi={ulozit}>
      <div
        className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-povrch p-5 pb-[max(env(safe-area-inset-bottom),1.25rem)] shadow-vznos sm:rounded-3xl"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-povrch-2 text-3xl">
            <EmojiPolozky nazev={nazev} kategorie={kategorie} />
          </span>
          <input
            value={nazev}
            onChange={(e) => setNazev(e.target.value)}
            aria-label={t("Název")}
            className="min-w-0 flex-1 rounded-xl bg-transparent px-2 py-1 text-2xl font-extrabold tracking-tight outline-none focus:bg-povrch-2"
          />
        </div>
        {kdo && (
          <p className="mt-2 flex items-center gap-2 text-sm text-tlumena">
            <Postavicka id={kdo.postavicka} iniciala={kdo.iniciala} className="h-6 w-6 text-[10px]" />
            {t("Přidáno: {kdo}, {kdy}", { kdo: kdo.jmeno, kdy: kdyPridano(p.pridano) })}
          </p>
        )}

        <p className="mt-5 text-sm font-bold">{t("Kolik")}</p>
        {/* Množství vždy na jednom řádku: − číslo + a jednotky jako přepínač */}
        <div className="mt-2 flex items-center gap-1.5">
          <button type="button" onClick={() => krok(-1)} aria-label={t("Méně")} className="h-10 w-10 shrink-0 rounded-xl bg-povrch-2 text-2xl font-bold active:bg-linka">
            −
          </button>
          <input
            value={cislo}
            onChange={(e) => setCislo(e.target.value.replace(/[^\d,.]/g, ""))}
            inputMode="decimal"
            placeholder="–"
            aria-label={t("Množství")}
            className="h-10 w-14 shrink-0 rounded-xl border border-linka bg-povrch text-center text-lg font-bold outline-none focus:border-akcent"
          />
          <button type="button" onClick={() => krok(1)} aria-label={t("Více")} className="h-10 w-10 shrink-0 rounded-xl bg-povrch-2 text-2xl font-bold active:bg-linka">
            +
          </button>
          <div className="ml-auto flex shrink-0 rounded-full bg-povrch-2 p-0.5">
            {jednotky().map((j) => (
              <button
                key={j}
                type="button"
                onClick={() => setJednotka(jednotka === j ? "" : j)}
                aria-pressed={jednotka === j}
                className={`tlacitko rounded-full px-2 py-1.5 text-sm font-semibold whitespace-nowrap ${jednotka === j ? "bg-akcent text-na-akcentu" : ""}`}
              >
                {j}
              </button>
            ))}
          </div>
        </div>

        <p className="mt-5 text-sm font-bold">{t("Poznámka")}</p>
        <input
          value={poznamka}
          onChange={(e) => setPoznamka(e.target.value)}
          placeholder={t("Třeba bez laktózy, ta modrá…")}
          className="mt-2 w-full rounded-xl border border-linka bg-povrch px-3 py-2.5 text-base outline-none focus:border-akcent"
        />

        {/* Kategorii určí katalog sám, ruční změna je výjimka: jeden řádek, výběr až po klepnutí */}
        <button
          type="button"
          onClick={() => setVyberKategorie((v) => !v)}
          aria-expanded={vyberKategorie}
          className="mt-5 flex w-full items-center gap-2 rounded-xl py-1 text-left"
        >
          <span className="text-sm font-bold">{t("Kategorie")}</span>
          <span className="ml-auto flex min-w-0 items-center gap-1.5 text-sm text-tlumena">
            <span className="tecka-kategorie h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: barvaKategorie(kategorie) }} />
            <span className="truncate">{nazevKategorie(kategorie)}</span>
            <span className={`text-base transition-transform ${vyberKategorie ? "rotate-90" : ""}`} aria-hidden>
              ›
            </span>
          </span>
        </button>
        <Rozbalit otevreno={vyberKategorie}>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {KATEGORIE.map((k) => (
              <button
                key={k.id}
                type="button"
                onClick={() => {
                  setKategorie(k.id);
                  setVyberKategorie(false);
                }}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold ${
                  kategorie === k.id ? "bg-inkoust text-pozadi" : "bg-povrch-2"
                }`}
              >
                <span className="tecka-kategorie h-2 w-2 rounded-full" style={{ backgroundColor: barvaKategorie(k.id) }} />
                {t(k.nazev)}
              </button>
            ))}
          </div>
        </Rozbalit>

        <div className="mt-6 flex gap-2">
          <button type="button" onClick={() => odejit(onSmazat)} className="rounded-2xl bg-povrch-2 px-5 py-3.5 font-bold text-chyba active:bg-linka">
            {t("Smazat")}
          </button>
          <button
            type="button"
            onClick={ulozit}
            className="tlacitko flex-1 rounded-2xl bg-akcent py-3.5 text-base font-bold text-na-akcentu active:bg-akcent-tmave"
          >
            {t("Hotovo")}
          </button>
        </div>
      </div>
    </SpodniOkno>
  );
}

// Detail úkolu v Úkolníčku (D52): jen název, poznámka a kdo přidal. Ukládá se samo jako detail položky.
export function DetailUkolu({
  p,
  kdo,
  onUlozit,
  onSmazat,
  onZavrit,
}: {
  p: Polozka;
  kdo: Clen | undefined;
  onUlozit: (zmeny: Pick<Polozka, "nazev" | "poznamka">) => void;
  onSmazat: () => void;
  onZavrit: () => void;
}) {
  const [nazev, setNazev] = useState(p.nazev);
  const [poznamka, setPoznamka] = useState(p.poznamka ?? "");
  const { odchazi, odejit } = useOdchod();

  function ulozit() {
    const zmeny = { nazev: nazev.trim() || p.nazev, poznamka: poznamka.trim() || null };
    const beze = zmeny.nazev === p.nazev && zmeny.poznamka === p.poznamka;
    odejit(() => (beze ? onZavrit() : onUlozit(zmeny)));
  }

  return (
    <SpodniOkno odchazi={odchazi} onPozadi={ulozit}>
      <div className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-povrch p-5 pb-[max(env(safe-area-inset-bottom),1.25rem)] shadow-vznos sm:rounded-3xl">
        <textarea
          value={nazev}
          onChange={(e) => setNazev(e.target.value.replace(/\n/g, " "))}
          aria-label={t("Úkol")}
          rows={nazev.length > 22 ? 2 : 1}
          className="w-full resize-none rounded-xl bg-transparent px-2 py-1 text-2xl leading-tight font-extrabold tracking-tight outline-none focus:bg-povrch-2"
        />
        {kdo && (
          <p className="mt-2 flex items-center gap-2 px-2 text-sm text-tlumena">
            <Postavicka id={kdo.postavicka} iniciala={kdo.iniciala} className="h-6 w-6 text-[10px]" />
            {t("Přidáno: {kdo}, {kdy}", { kdo: kdo.jmeno, kdy: kdyPridano(p.pridano) })}
          </p>
        )}

        <p className="mt-5 text-sm font-bold">{t("Poznámka")}</p>
        <input
          value={poznamka}
          onChange={(e) => setPoznamka(e.target.value)}
          placeholder={t("Třeba do pátku, číslo na instalatéra…")}
          className="mt-2 w-full rounded-xl border border-linka bg-povrch px-3 py-2.5 text-base outline-none focus:border-akcent"
        />

        <div className="mt-6 flex gap-2">
          <button type="button" onClick={() => odejit(onSmazat)} className="rounded-2xl bg-povrch-2 px-5 py-3.5 font-bold text-chyba active:bg-linka">
            {t("Smazat")}
          </button>
          <button
            type="button"
            onClick={ulozit}
            className="tlacitko flex-1 rounded-2xl bg-akcent py-3.5 text-base font-bold text-na-akcentu active:bg-akcent-tmave"
          >
            {t("Hotovo")}
          </button>
        </div>
      </div>
    </SpodniOkno>
  );
}
