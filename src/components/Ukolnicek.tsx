"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Clen, Polozka } from "@/lib/typy";
import { DetailUkolu, Radek } from "./Polozky";
import { Rozbalit } from "./ui";
import { ZapisnikPostavicka } from "./Ikony";
import Postavicka from "./Postavicka";
import { t, tn } from "@/lib/preklad";
import { aplikovat, frontaKosiku, odeslat, zaradit, type NovaOperace } from "@/lib/fronta";
import { precist, zapsat } from "@/lib/uloziste";
import { useKlavesnice } from "@/lib/klavesnice";
import { sVelkym } from "@/lib/text";

// Úkolníček (D52): společný seznam úkolů celé domácnosti vedle nákupního košíku.
// Technicky druhý seznam téhož košíku (tabulka seznamy, pořadí 1), takže sdílí lidi, přihlášení,
// živou synchronizaci i frontu změn bez signálu. Hotové úkoly nejdou do historie nákupů.

const DNY_HOTOVE = 7; // hotové úkoly jdou do archivu a po 7 dnech zmizí samy (D53)

// Najde Úkolníček košíku, a když ještě není, založí ho. Dva telefony naráz → oba vezmou ten s nejmenším id.
async function najitUkolnicek(domacnostId: string): Promise<string | null> {
  const hledat = () =>
    supabase.from("seznamy").select("id").eq("domacnost_id", domacnostId).eq("poradi", 1).order("id").limit(1);
  const { data, error } = await hledat();
  if (error) return null;
  if (data && data.length > 0) return data[0].id as string;
  const { error: chyba } = await supabase
    .from("seznamy")
    .insert({ id: crypto.randomUUID(), domacnost_id: domacnostId, nazev: "Úkolníček", poradi: 1 });
  if (chyba) return null;
  const { data: znovu } = await hledat();
  return (znovu?.[0]?.id as string | undefined) ?? null;
}

type UlozeneUkoly = { seznamId: string | null; ukoly: Polozka[] };
const klicUkolu = (domacnostId: string) => `idoslo-ukoly-${domacnostId}`;

export default function Ukolnicek({
  userId,
  domacnostId,
  clenove,
  onPocet,
}: {
  userId: string;
  domacnostId: string;
  clenove: Clen[];
  onPocet: (n: number) => void;
}) {
  // Poslední stav v telefonu: Úkolníček se ukáže hned, i bez signálu (jako košík, D39).
  const [ulozeny] = useState(() => precist<UlozeneUkoly | null>(klicUkolu(domacnostId), null));
  const [seznamId, setSeznamId] = useState<string | null>(ulozeny?.seznamId ?? null);
  const [ukoly, setUkoly] = useState<Polozka[]>(() =>
    aplikovat(ulozeny?.ukoly ?? [], frontaKosiku(domacnostId), ulozeny?.seznamId),
  );
  const [nacteno, setNacteno] = useState(!!ulozeny);
  const [text, setText] = useState("");
  const [detail, setDetail] = useState<Polozka | null>(null);
  const [odchody, setOdchody] = useState<Record<string, "fajfka" | "sbaleni" | "maze">>({});
  const [noveIds, setNoveIds] = useState<string[]>([]);
  const [hotoveRozbalene, setHotoveRozbalene] = useState(() => precist("idoslo-hotove-rozbalene", false));
  const [zprava, setZprava] = useState<{ id: number; text: string; akce?: { popis: string; fn: () => void }; pryc?: boolean } | null>(null);
  const zpravaId = useRef(0);
  const spodek = useRef<HTMLDivElement>(null);
  const klavesnice = useKlavesnice();

  const nactiUkoly = useCallback(
    async (id: string) => {
      const { data, error } = await supabase.from("polozky").select("*").eq("seznam_id", id).order("pridano", { ascending: true });
      if (!error && data) setUkoly(aplikovat(data as Polozka[], frontaKosiku(domacnostId), id));
    },
    [domacnostId],
  );

  // Změna: hned na obrazovce, do fronty v telefonu a zkusit odeslat (opakování hlídá košík).
  function zmenit(op: NovaOperace) {
    zaradit(userId, domacnostId, op);
    odeslat();
  }

  // Úvodní načtení: najít (nebo založit) Úkolníček a jeho úkoly. Hotové starší než týden uklidit.
  useEffect(() => {
    let zruseno = false;
    (async () => {
      const id = await najitUkolnicek(domacnostId);
      if (zruseno || !id) return;
      setSeznamId(id);
      const { data } = await supabase.from("polozky").select("*").eq("seznam_id", id).order("pridano", { ascending: true });
      if (zruseno || !data) return;
      const hranice = Date.now() - DNY_HOTOVE * 86400000;
      const stare = (data as Polozka[]).filter((p) => p.stav === "v_kosiku" && p.odskrtnuto && new Date(p.odskrtnuto).getTime() < hranice);
      for (const p of stare) zaradit(userId, domacnostId, { typ: "smazat", polozkaId: p.id });
      if (stare.length) odeslat();
      setUkoly(aplikovat(data as Polozka[], frontaKosiku(domacnostId), id));
      setNacteno(true);
    })();
    return () => {
      zruseno = true;
    };
  }, [domacnostId, userId]);

  // Uložit stav do telefonu pro příští spuštění.
  useEffect(() => {
    if (!seznamId) return;
    zapsat(klicUkolu(domacnostId), { seznamId, ukoly } satisfies UlozeneUkoly);
  }, [domacnostId, seznamId, ukoly]);

  // Živá synchronizace s ostatními + dotažení po návratu appky z pozadí.
  useEffect(() => {
    if (!seznamId) return;
    const kanal = supabase
      .channel(`ukoly-${seznamId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "polozky", filter: `seznam_id=eq.${seznamId}` }, () =>
        nactiUkoly(seznamId),
      )
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "polozky" }, () => nactiUkoly(seznamId))
      .subscribe((status) => {
        if (status === "SUBSCRIBED") nactiUkoly(seznamId);
      });
    const priNavratu = () => {
      if (document.visibilityState === "visible") nactiUkoly(seznamId);
    };
    document.addEventListener("visibilitychange", priNavratu);
    window.addEventListener("online", priNavratu);
    return () => {
      document.removeEventListener("visibilitychange", priNavratu);
      window.removeEventListener("online", priNavratu);
      supabase.removeChannel(kanal);
    };
  }, [seznamId, nactiUkoly]);

  const otevrene = useMemo(() => ukoly.filter((p) => p.stav === "koupit"), [ukoly]);
  const hotove = useMemo(
    () => ukoly.filter((p) => p.stav === "v_kosiku").sort((a, b) => (b.odskrtnuto ?? "").localeCompare(a.odskrtnuto ?? "")),
    [ukoly],
  );

  useEffect(() => {
    onPocet(otevrene.length);
  }, [otevrene.length, onPocet]);

  const clen = (id: string | null) => clenove.find((c) => c.user_id === id);

  function ukaz(text: string, akce?: { popis: string; fn: () => void }) {
    const id = ++zpravaId.current;
    const doba = akce ? 5000 : 3500;
    setZprava({ id, text, akce });
    setTimeout(() => setZprava((s) => (s?.id === id ? { ...s, pryc: true } : s)), doba);
    setTimeout(() => setZprava((s) => (s?.id === id ? null : s)), doba + 200);
  }

  // Přidání: jeden úkol na řádek (čárky v úkolu nevadí, „zavolat mámě, koupit dárek“ zůstane celé).
  function pridatUkoly(nazvy: string[]) {
    if (!seznamId) return;
    const nove: Polozka[] = nazvy
      .map((n) => sVelkym(n.trim()))
      .filter(Boolean)
      .map((nazev) => ({
        id: crypto.randomUUID(),
        seznam_id: seznamId,
        nazev,
        mnozstvi: null,
        poznamka: null,
        kategorie: "ostatni",
        stav: "koupit" as const,
        pridal: userId,
        pridano: new Date().toISOString(),
        odskrtl: null,
        odskrtnuto: null,
      }));
    if (nove.length === 0) return;
    setText("");
    setUkoly((u) => [...u, ...nove]);
    navigator.vibrate?.(15);
    zmenit({ typ: "vlozit", radky: nove });
    const ids = nove.map((p) => p.id);
    setNoveIds(ids);
    setTimeout(() => {
      const el = document.querySelector(`[data-polozka="${ids[0]}"]`);
      if (!el) return;
      const r = el.getBoundingClientRect();
      const dole = (window.visualViewport?.height ?? window.innerHeight) - (spodek.current?.offsetHeight ?? 0) - klavesnice;
      if (r.bottom > dole) window.scrollTo({ top: window.scrollY + r.bottom - dole + 24, behavior: "smooth" });
    }, 60);
    setTimeout(() => setNoveIds((s) => (s === ids ? [] : s)), 1800);
  }

  function pridat(e: React.FormEvent) {
    e.preventDefault();
    pridatUkoly([text]);
  }

  // Vložený seznam ze zprávy (každý úkol na řádku) → víc úkolů naráz.
  function vlozit(e: React.ClipboardEvent<HTMLInputElement>) {
    const vlozeny = e.clipboardData.getData("text");
    if (!/\n/.test(vlozeny.trim())) return;
    e.preventDefault();
    pridatUkoly(vlozeny.split(/\r?\n/).map((r) => r.replace(/^\s*(?:[-•*–]|\[\s?[xX]?\])\s*/, "")));
  }

  function nastavitStav(p: Polozka, hotovo: boolean) {
    const zmena = {
      stav: hotovo ? ("v_kosiku" as const) : ("koupit" as const),
      odskrtl: hotovo ? userId : null,
      odskrtnuto: hotovo ? new Date().toISOString() : null,
    };
    setUkoly((vse) => vse.map((x) => (x.id === p.id ? { ...x, ...zmena } : x)));
    zmenit({ typ: "upravit", polozkaId: p.id, zmena });
  }

  // Odškrtnutí jako v Připomínkách (D28): kolečko, plynulé sbalení, přesun. Bez hlášky (D51).
  function prepnout(p: Polozka, zTahu = false) {
    if (odchody[p.id]) return;
    const hotovo = p.stav === "koupit";
    const pauza = zTahu ? 0 : 280;
    setOdchody((o) => ({ ...o, [p.id]: zTahu ? "sbaleni" : "fajfka" }));
    setTimeout(() => setOdchody((o) => ({ ...o, [p.id]: "sbaleni" })), pauza);
    setTimeout(() => {
      nastavitStav(p, hotovo);
      setOdchody((o) => {
        const n = { ...o };
        delete n[p.id];
        return n;
      });
    }, pauza + 260);
  }

  function smazat(p: Polozka) {
    setDetail(null);
    setUkoly((vse) => vse.filter((x) => x.id !== p.id));
    zmenit({ typ: "smazat", polozkaId: p.id });
    ukaz(t("Úkol smazaný"), {
      popis: t("Vrátit"),
      fn: () => {
        setUkoly((vse) => [...vse, p]);
        zmenit({ typ: "vlozit", radky: [p] });
      },
    });
  }

  function smazatPlynule(p: Polozka) {
    if (odchody[p.id]) return;
    setOdchody((o) => ({ ...o, [p.id]: "maze" }));
    setTimeout(() => {
      smazat(p);
      setOdchody((o) => {
        const n = { ...o };
        delete n[p.id];
        return n;
      });
    }, 260);
  }

  function ulozitDetail(p: Polozka, zmeny: Pick<Polozka, "nazev" | "poznamka">) {
    setDetail(null);
    setUkoly((vse) => vse.map((x) => (x.id === p.id ? { ...x, ...zmeny } : x)));
    zmenit({ typ: "upravit", polozkaId: p.id, zmena: zmeny });
  }

  function prepnoutHotove() {
    setHotoveRozbalene((r) => {
      zapsat("idoslo-hotove-rozbalene", !r);
      return !r;
    });
  }

  const vice = clenove.length > 1;
  const podil = hotove.length / Math.max(1, otevrene.length + hotove.length);
  const nalada =
    otevrene.length === 0 ? "Všechno hotovo 🎉" : hotove.length === 0 ? "Jdeme na to 💪" : podil < 0.5 ? "Rozjíždí se to" : "Pěkně to odsýpá";
  // Kdo kolik udělal za posledních 7 dní (archiv drží právě tolik), nejvíc první.
  const kdoUdelal = Object.entries(
    hotove.reduce<Record<string, number>>((a, p) => {
      if (p.odskrtl) a[p.odskrtl] = (a[p.odskrtl] ?? 0) + 1;
      return a;
    }, {}),
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);
  const seznamUkolu = (polozky: Polozka[], hotoveSekce: boolean) => (
    <ul
      className={`divide-y divide-linka overflow-hidden rounded-2xl ring-1 ring-linka ${hotoveSekce ? "bg-povrch/60" : "bg-povrch shadow-karta"}`}
    >
      {polozky.map((p) => (
        <Radek
          key={p.id}
          p={p}
          kdo={clen(hotoveSekce ? p.odskrtl : p.pridal)}
          novy={noveIds.includes(p.id)}
          ukazAutora={vice}
          ukol
          odchod={odchody[p.id]}
          onPrepnout={(zTahu) => prepnout(p, zTahu)}
          onSmazat={() => smazatPlynule(p)}
          onDetail={() => setDetail(p)}
        />
      ))}
    </ul>
  );

  return (
    <>
      <section className="px-4">
        {nacteno && otevrene.length === 0 && hotove.length === 0 && (
          <div className="flex flex-col items-center py-14 text-center">
            <ZapisnikPostavicka className="postava-hup h-28 w-28" />
            <p className="mt-2 font-bold">{t("Nic nehoří 😌")}</p>
            <p className="mt-1 text-sm text-tlumena">{t("Co je potřeba udělat, napiš dolů. Ostatní to uvidí hned.")}</p>
          </div>
        )}

        {/* Týdenní karta: zápisník, kolik je hotovo za 7 dní a kdo to udělal (2026-12-13) */}
        {otevrene.length + hotove.length > 0 && (
          <div className="mt-4 flex items-center gap-3 rounded-3xl bg-povrch p-3.5 shadow-karta ring-1 ring-linka">
            <ZapisnikPostavicka className="h-16 w-16 shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <p className="truncate font-extrabold">{t(nalada)}</p>
                <p className="shrink-0 text-sm font-extrabold text-akcent">
                  {hotove.length}/{otevrene.length + hotove.length}
                </p>
              </div>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-povrch-2" aria-hidden>
                <div
                  className="h-full rounded-full bg-akcent transition-[width] duration-700 ease-out"
                  style={{ width: `${Math.round((hotove.length / (otevrene.length + hotove.length)) * 100)}%` }}
                />
              </div>
              <div className="mt-1.5 flex items-center gap-2 text-xs text-tlumena">
                <span className="truncate">{t("Hotovo za posledních 7 dní")}</span>
                {vice &&
                  kdoUdelal.map(([id, n]) => {
                    const c = clen(id);
                    return (
                      <span key={id} className="flex shrink-0 items-center gap-0.5 font-bold text-inkoust">
                        <Postavicka id={c?.postavicka} iniciala={c?.iniciala} className="h-5 w-5 text-[9px]" />
                        {n}
                      </span>
                    );
                  })}
              </div>
            </div>
          </div>
        )}

        {otevrene.length > 0 && <div className="mt-4">{seznamUkolu(otevrene, false)}</div>}

        {hotove.length > 0 && (
          <div className="mt-8">
            {/* Archiv hotových (D53): sbalený, kolečkem jde úkol vrátit, po 7 dnech zmizí sám */}
            <div className="mb-2 flex items-center gap-2 px-1">
              <button
                type="button"
                onClick={prepnoutHotove}
                aria-expanded={hotoveRozbalene}
                className="bez-stisku flex min-w-0 flex-1 items-center gap-2 py-1 text-left text-xs font-extrabold uppercase tracking-wider text-tlumena"
              >
                <span className={`text-base transition-transform ${hotoveRozbalene ? "" : "-rotate-90"}`} aria-hidden>
                  ▾
                </span>
                <span className="shrink-0">🗄️ {t("Archiv ({n})", { n: hotove.length })}</span>
                <span className="truncate font-semibold normal-case tracking-normal text-tlumena/70">· {t("hotové, zmizí po 7 dnech")}</span>
              </button>
            </div>
            <Rozbalit otevreno={hotoveRozbalene}>{seznamUkolu(hotove, true)}</Rozbalit>
          </div>
        )}
      </section>

      {detail && (
        <DetailUkolu
          p={detail}
          kdo={clen(detail.pridal)}
          onUlozit={(z) => ulozitDetail(detail, z)}
          onSmazat={() => smazatPlynule(detail)}
          onZavrit={() => setDetail(null)}
        />
      )}

      {/* Přidávání dole u palce, stejně jako v košíku */}
      <div
        ref={spodek}
        className="fixed inset-x-0 bottom-0 z-20 border-t border-linka bg-pozadi/95 pb-[max(env(safe-area-inset-bottom),0.75rem)] backdrop-blur-md transition-transform"
        style={{ transform: klavesnice ? `translateY(-${klavesnice}px)` : undefined }}
      >
        <div className="relative mx-auto max-w-lg px-4 pt-2">
          {zprava && (
            <div
              key={zprava.id}
              {...(zprava.pryc ? { "data-odchazi": "" } : {})}
              className="zprava p-objevit absolute inset-x-4 bottom-full mb-2 flex items-center gap-3 rounded-2xl bg-inkoust px-4 py-3 text-sm font-semibold text-pozadi shadow-lg"
            >
              <span className="min-w-0 flex-1">{zprava.text}</span>
              {zprava.akce && (
                <button
                  type="button"
                  onClick={() => {
                    zprava.akce?.fn();
                    setZprava(null);
                  }}
                  className="shrink-0 rounded-lg bg-pozadi/15 px-3 py-1 font-bold text-pozadi active:bg-pozadi/25"
                >
                  {zprava.akce.popis}
                </button>
              )}
            </div>
          )}
          <form
            onSubmit={pridat}
            className="flex items-center gap-2 rounded-2xl bg-povrch p-1.5 shadow-vznos ring-1 ring-linka focus-within:ring-2 focus-within:ring-akcent/40"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center text-xl" aria-hidden>
              📝
            </span>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              onPaste={vlozit}
              placeholder={t("Co je potřeba udělat?")}
              enterKeyHint="done"
              autoCapitalize="sentences"
              autoComplete="off"
              className="min-w-0 flex-1 bg-transparent px-1 py-2.5 text-base outline-none placeholder:text-tlumena/70"
            />
            {text.trim() ? (
              <button
                type="submit"
                aria-label={t("Přidat")}
                className="tlacitko vyskoc flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-akcent text-2xl font-bold text-na-akcentu active:bg-akcent-tmave"
              >
                +
              </button>
            ) : (
              <span className="h-11 w-1 shrink-0" aria-hidden />
            )}
          </form>
        </div>
      </div>
    </>
  );
}

// Počet otevřených úkolů z posledního stavu v telefonu: přepínač ho ukáže, i když je otevřený košík.
export function ulozenyPocetUkolu(domacnostId: string): number {
  return (precist<UlozeneUkoly | null>(klicUkolu(domacnostId), null)?.ukoly ?? []).filter((p) => p.stav === "koupit").length;
}

// Počet úkolů do hlavičky („3 úkoly“).
export function popisUkolu(n: number): string {
  return n === 0 ? t("nic nehoří") : `${n} ${tn(n, "úkol|úkoly|úkolů")}`;
}
