"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { KATEGORIE, barvaKategorie, nazevKategorie, poradiKategorie } from "@/lib/kategorie";
import type { Clen, Domacnost, Polozka } from "@/lib/typy";
import { Logo, Potvrzeni } from "./ui";
import Postavicka from "./Postavicka";
import { emojiPolozky, najdiVKatalogu } from "@/lib/katalog";
import { normalizuj } from "@/lib/text";
import { formatKod, inicialaZJmena, sdiletPozvanku } from "@/lib/kosik";
import { kdyPridano } from "@/lib/cas";

export default function Seznam({
  userId,
  domacnostId,
  onOdpojit,
  onUvod,
}: {
  userId: string;
  domacnostId: string;
  onOdpojit: () => Promise<void>;
  onUvod: () => void;
}) {
  const [domacnost, setDomacnost] = useState<Domacnost | null>(null);
  const [clenove, setClenove] = useState<Clen[]>([]);
  const [seznamId, setSeznamId] = useState<string | null>(null);
  const [polozky, setPolozky] = useState<Polozka[]>([]);
  const [text, setText] = useState("");
  const [zprava, setZprava] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const [pripojeno, setPripojeno] = useState(true);
  const [potvrditOdpojeni, setPotvrditOdpojeni] = useState(false);
  const [uprava, setUprava] = useState<{ co: "jmeno" | "kosik"; hodnota: string } | null>(null);
  const vstup = useRef<HTMLInputElement>(null);

  const nactiPolozky = useCallback(async (id: string) => {
    const { data, error } = await supabase
      .from("polozky")
      .select("*")
      .eq("seznam_id", id)
      .order("pridano", { ascending: true });
    if (!error && data) setPolozky(data as Polozka[]);
  }, []);

  const nactiClenove = useCallback(async () => {
    const { data } = await supabase
      .from("clenove")
      .select("user_id, jmeno, iniciala, postavicka")
      .eq("domacnost_id", domacnostId);
    if (data) setClenove(data);
  }, [domacnostId]);

  // Úvodní načtení
  useEffect(() => {
    (async () => {
      const [{ data: dom }, { data: sez }] = await Promise.all([
        supabase.from("domacnosti").select("id, nazev, kod_pozvanky").eq("id", domacnostId).single(),
        supabase
          .from("seznamy")
          .select("id")
          .eq("domacnost_id", domacnostId)
          .order("poradi")
          .limit(1)
          .single(),
      ]);
      if (dom) setDomacnost(dom);
      if (sez) {
        setSeznamId(sez.id);
        // Načíst hned, nečekat na živé spojení (v obchodě bez signálu se nemusí připojit).
        nactiPolozky(sez.id);
      }
      nactiClenove();
    })();
  }, [domacnostId, nactiClenove, nactiPolozky]);

  // Realtime: každá změna u druhého → znovu načíst seznam (je malý, je to nejspolehlivější).
  useEffect(() => {
    if (!seznamId) return;

    const kanal = supabase
      .channel(`seznam-${seznamId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "polozky", filter: `seznam_id=eq.${seznamId}` },
        () => nactiPolozky(seznamId),
      )
      // Mazání nejde filtrovat podle seznamu, proto zvlášť.
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "polozky" }, () =>
        nactiPolozky(seznamId),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "clenove", filter: `domacnost_id=eq.${domacnostId}` },
        () => nactiClenove(),
      )
      // Po (znovu)připojení vždy načíst aktuální stav, ať nic neutekne.
      .subscribe((status) => {
        setPripojeno(status === "SUBSCRIBED");
        if (status === "SUBSCRIBED") nactiPolozky(seznamId);
      });

    // iPhone uspí appku na pozadí; po návratu dotáhnout, co se mezitím změnilo.
    const priNavratu = () => {
      if (document.visibilityState === "visible") nactiPolozky(seznamId);
    };
    document.addEventListener("visibilitychange", priNavratu);
    window.addEventListener("online", priNavratu);

    return () => {
      document.removeEventListener("visibilitychange", priNavratu);
      window.removeEventListener("online", priNavratu);
      supabase.removeChannel(kanal);
    };
  }, [seznamId, domacnostId, nactiPolozky, nactiClenove]);

  const clen = useCallback(
    (id: string | null) => clenove.find((c) => c.user_id === id),
    [clenove],
  );

  const koupit = useMemo(
    () => polozky.filter((p) => p.stav === "koupit"),
    [polozky],
  );
  const vKosiku = useMemo(
    () =>
      polozky
        .filter((p) => p.stav === "v_kosiku")
        .sort((a, b) => (b.odskrtnuto ?? "").localeCompare(a.odskrtnuto ?? "")),
    [polozky],
  );
  const skupiny = useMemo(() => {
    const mapa = new Map<string, Polozka[]>();
    for (const p of koupit) {
      // Starší položky bez kategorie zařadí katalog (ručně zvolená kategorie má přednost).
      const kat = p.kategorie === "ostatni" ? (najdiVKatalogu(p.nazev)?.kategorie ?? "ostatni") : p.kategorie;
      mapa.set(kat, [...(mapa.get(kat) ?? []), p]);
    }
    return [...mapa.entries()].sort((a, b) => poradiKategorie(a[0]) - poradiKategorie(b[0]));
  }, [koupit]);

  function ukaz(z: string) {
    setZprava(z);
    setTimeout(() => setZprava((s) => (s === z ? null : s)), 3500);
  }

  async function pridat(e: React.FormEvent) {
    e.preventDefault();
    const nazev = text.trim();
    if (!nazev || !seznamId) return;

    // Stejná nekoupená položka už na seznamu je → nepřidávat znovu.
    const existuje = koupit.find((p) => normalizuj(p.nazev) === normalizuj(nazev));
    if (existuje) {
      const kdo = clen(existuje.pridal)?.jmeno ?? "někdo";
      ukaz(`${existuje.nazev} už na seznamu je (${kdo}, ${kdyPridano(existuje.pridano)}).`);
      setText("");
      return;
    }

    const nova: Polozka = {
      id: crypto.randomUUID(),
      seznam_id: seznamId,
      nazev: nazev.charAt(0).toUpperCase() + nazev.slice(1),
      mnozstvi: null,
      poznamka: null,
      // Kategorii určí katalog běžných položek, neznámé věci jdou do Ostatní.
      kategorie: najdiVKatalogu(nazev)?.kategorie ?? "ostatni",
      stav: "koupit",
      pridal: userId,
      pridano: new Date().toISOString(),
      odskrtl: null,
      odskrtnuto: null,
    };
    setPolozky((p) => [...p, nova]);
    setText("");
    vstup.current?.focus();
    const { error } = await supabase.from("polozky").insert({
      id: nova.id,
      seznam_id: nova.seznam_id,
      nazev: nova.nazev,
      kategorie: nova.kategorie,
    });
    if (error) {
      setPolozky((p) => p.filter((x) => x.id !== nova.id));
      setText(nazev);
      ukaz("Nepodařilo se přidat. Zkontroluj připojení a zkus to znovu.");
    }
  }

  async function prepnout(p: Polozka) {
    const doKosiku = p.stav === "koupit";
    const zmena = {
      stav: doKosiku ? ("v_kosiku" as const) : ("koupit" as const),
      odskrtl: doKosiku ? userId : null,
      odskrtnuto: doKosiku ? new Date().toISOString() : null,
    };
    setPolozky((vse) => vse.map((x) => (x.id === p.id ? { ...x, ...zmena } : x)));
    const { error } = await supabase.from("polozky").update(zmena).eq("id", p.id);
    if (error && seznamId) {
      ukaz("Změnu se nepodařilo uložit.");
      nactiPolozky(seznamId);
    }
  }

  async function smazat(p: Polozka) {
    setPolozky((vse) => vse.filter((x) => x.id !== p.id));
    const { error } = await supabase.from("polozky").delete().eq("id", p.id);
    if (error && seznamId) {
      ukaz("Smazání se nepovedlo.");
      nactiPolozky(seznamId);
    }
  }

  async function zmenitKategorii(p: Polozka, kategorie: string) {
    setPolozky((vse) => vse.map((x) => (x.id === p.id ? { ...x, kategorie } : x)));
    await supabase.from("polozky").update({ kategorie }).eq("id", p.id);
  }

  async function nakoupeno() {
    if (!seznamId || vKosiku.length === 0) return;
    setPolozky((vse) => vse.filter((x) => x.stav !== "v_kosiku"));
    const { error } = await supabase.rpc("nakoupeno", { p_seznam: seznamId });
    if (error) {
      ukaz("Nepovedlo se uložit nákup.");
      nactiPolozky(seznamId);
    } else {
      ukaz("Nakoupeno. Košík je prázdný.");
    }
  }

  async function pozvat() {
    setMenu(false);
    if (!domacnost) return;
    const vysledek = await sdiletPozvanku(domacnost.nazev, domacnost.kod_pozvanky);
    if (vysledek === "zkopirovano") ukaz("Pozvánka je zkopírovaná, vlož ji do zprávy.");
  }

  async function ulozitUpravu(e: React.FormEvent) {
    e.preventDefault();
    if (!uprava) return;
    const hodnota = uprava.hodnota.trim();
    if (!hodnota) return;
    setUprava(null);
    if (uprava.co === "jmeno") {
      setClenove((vse) =>
        vse.map((c) => (c.user_id === userId ? { ...c, jmeno: hodnota, iniciala: inicialaZJmena(hodnota) } : c)),
      );
      const { error } = await supabase
        .from("clenove")
        .update({ jmeno: hodnota, iniciala: inicialaZJmena(hodnota) })
        .eq("user_id", userId);
      ukaz(error ? "Jméno se nepodařilo uložit." : `Teď jsi v košíku jako ${hodnota}.`);
      if (error) nactiClenove();
    } else {
      setDomacnost((d) => (d ? { ...d, nazev: hodnota } : d));
      const { error } = await supabase.from("domacnosti").update({ nazev: hodnota }).eq("id", domacnostId);
      if (error) ukaz("Název se nepodařilo uložit.");
    }
  }

  function odpojit() {
    setMenu(false);
    setPotvrditOdpojeni(true);
  }

  const ja = clenove.find((c) => c.user_id === userId);

  const pocet = koupit.length;

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col pb-28">
      <header className="sticky top-0 z-10 bg-pozadi/90 px-4 pt-[max(env(safe-area-inset-top),1rem)] pb-3 backdrop-blur-md">
        <div className="flex items-center justify-between">
          <Logo />
          <div className="relative">
            <button
              type="button"
              aria-label="Menu"
              onClick={() => setMenu((m) => !m)}
              className="flex h-10 w-10 items-center justify-center rounded-full text-xl text-tlumena active:bg-povrch-2"
            >
              ⋯
            </button>
            {menu && (
              <div className="absolute right-0 mt-1 w-64 overflow-hidden rounded-2xl bg-povrch shadow-vznos ring-1 ring-linka">
                <button type="button" onClick={pozvat} className="block w-full px-4 py-3 text-left font-semibold active:bg-povrch-2">
                  Pozvat do košíku
                  {domacnost && (
                    <span className="block text-xs font-normal text-tlumena">Kód košíku: {formatKod(domacnost.kod_pozvanky)}</span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenu(false);
                    setUprava({ co: "jmeno", hodnota: ja?.jmeno ?? "" });
                  }}
                  className="block w-full border-t border-linka px-4 py-3 text-left font-semibold active:bg-povrch-2"
                >
                  Změnit moje jméno
                  {ja && <span className="block text-xs font-normal text-tlumena">Teď: {ja.jmeno}</span>}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenu(false);
                    setUprava({ co: "kosik", hodnota: domacnost?.nazev ?? "" });
                  }}
                  className="block w-full border-t border-linka px-4 py-3 text-left font-semibold active:bg-povrch-2"
                >
                  Přejmenovat košík
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenu(false);
                    onUvod();
                  }}
                  className="block w-full border-t border-linka px-4 py-3 text-left font-semibold active:bg-povrch-2"
                >
                  Úvodní obrazovka
                  <span className="block text-xs font-normal text-tlumena">Při spuštění zase ukazovat úvod</span>
                </button>
                <button
                  type="button"
                  onClick={odpojit}
                  className="block w-full border-t border-linka px-4 py-3 text-left font-semibold text-chyba active:bg-povrch-2"
                >
                  Odpojit z tohoto telefonu
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="mt-4 flex items-end justify-between">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">Nákup</h1>
            <p className="text-sm text-tlumena">
              {domacnost?.nazev ?? ""}
              {clenove.length > 0 && ` · ${clenove.map((c) => c.jmeno).join(", ")}`}
            </p>
          </div>
          {!pripojeno ? (
            <span className="rounded-full bg-povrch-2 px-3 py-1 text-xs font-bold text-tlumena">bez spojení</span>
          ) : (
            pocet > 0 && (
              <span className="rounded-full bg-akcent-svetle px-3 py-1 text-xs font-bold text-akcent">
                {pocet} {pocet === 1 ? "věc" : pocet < 5 ? "věci" : "věcí"}
              </span>
            )
          )}
        </div>

        <form onSubmit={pridat} className="mt-3 flex items-center gap-2 rounded-2xl bg-povrch p-1.5 shadow-vznos ring-1 ring-linka focus-within:ring-2 focus-within:ring-akcent/40">
          <input
            ref={vstup}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Co došlo?"
            enterKeyHint="done"
            autoCapitalize="sentences"
            className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-base outline-none placeholder:text-tlumena/70"
          />
          <button
            type="submit"
            disabled={!text.trim()}
            aria-label="Přidat"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-akcent text-2xl font-bold text-white transition-colors active:bg-akcent-tmave disabled:bg-povrch-2 disabled:text-tlumena"
          >
            +
          </button>
        </form>
        {clenove.length === 1 && (
          <button type="button" onClick={pozvat} className="mt-2 text-sm font-semibold text-akcent underline">
            Pozvi ostatní do košíku
          </button>
        )}
      </header>

      <section className="px-4">
        {koupit.length === 0 && (
          <div className="flex flex-col items-center py-16 text-center">
            <span className="text-5xl" aria-hidden>🧺</span>
            <p className="mt-3 font-bold">Nic nedošlo</p>
            <p className="mt-1 text-sm text-tlumena">Co dojde, napiš nahoru. Druhý to hned uvidí.</p>
          </div>
        )}

        {skupiny.map(([kat, polozkyKat]) => (
          <div key={kat} className="mt-5">
            <h2 className="mb-2 flex items-center gap-2 px-1 text-xs font-extrabold uppercase tracking-wider text-tlumena">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: barvaKategorie(kat) }} aria-hidden />
              {nazevKategorie(kat)}
            </h2>
            <ul className="divide-y divide-linka overflow-hidden rounded-2xl bg-povrch shadow-karta ring-1 ring-linka">
              {polozkyKat.map((p) => (
                <Radek
                  key={p.id}
                  p={p}
                  pridal={clen(p.pridal)}
                  onPrepnout={() => prepnout(p)}
                  onSmazat={() => smazat(p)}
                  onKategorie={(k) => zmenitKategorii(p, k)}
                />
              ))}
            </ul>
          </div>
        ))}

        {vKosiku.length > 0 && (
          <div className="mt-10">
            <div className="mb-2 flex items-center justify-between px-1">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-tlumena">
                V košíku ({vKosiku.length})
              </h2>
              <button
                type="button"
                onClick={nakoupeno}
                className="rounded-full bg-akcent px-4 py-1.5 text-sm font-bold text-white shadow-sm active:bg-akcent-tmave"
              >
                Nakoupeno
              </button>
            </div>
            <ul className="divide-y divide-linka overflow-hidden rounded-2xl bg-povrch/60 ring-1 ring-linka">
              {vKosiku.map((p) => (
                <Radek
                  key={p.id}
                  p={p}
                  pridal={clen(p.odskrtl)}
                  onPrepnout={() => prepnout(p)}
                  onSmazat={() => smazat(p)}
                />
              ))}
            </ul>
          </div>
        )}
      </section>

      {potvrditOdpojeni && (
        <Potvrzeni
          titulek="Odpojit košík z tohoto telefonu?"
          text={
            <>
              Vrátíš se do něj kdykoli kódem{" "}
              <strong className="text-inkoust">{domacnost ? formatKod(domacnost.kod_pozvanky) : ""}</strong>.
            </>
          }
          potvrdit="Odpojit"
          nebezpecne
          onPotvrdit={() => {
            setPotvrditOdpojeni(false);
            onOdpojit();
          }}
          onZrusit={() => setPotvrditOdpojeni(false)}
        />
      )}

      {uprava && (
        <div className="fixed inset-0 z-30 flex items-end justify-center bg-inkoust/30 p-4 pb-[max(env(safe-area-inset-bottom),1rem)] sm:items-center" onClick={() => setUprava(null)}>
          <form
            onSubmit={ulozitUpravu}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-povrch p-5 shadow-vznos ring-1 ring-linka"
          >
            <label htmlFor="uprava" className="text-lg font-extrabold">
              {uprava.co === "jmeno" ? "Jak ti v košíku říkat?" : "Název košíku"}
            </label>
            <input
              id="uprava"
              autoFocus
              value={uprava.hodnota}
              onChange={(e) => setUprava({ ...uprava, hodnota: e.target.value })}
              className="mt-3 w-full rounded-2xl border border-linka bg-povrch px-4 py-3 text-base outline-none focus:border-akcent focus:ring-4 focus:ring-akcent/15"
            />
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={() => setUprava(null)} className="flex-1 rounded-2xl bg-povrch-2 py-3 font-bold">
                Zrušit
              </button>
              <button
                type="submit"
                disabled={!uprava.hodnota.trim()}
                className="flex-1 rounded-2xl bg-akcent py-3 font-bold text-white active:bg-akcent-tmave disabled:bg-linka disabled:text-tlumena"
              >
                Uložit
              </button>
            </div>
          </form>
        </div>
      )}

      {zprava && (
        <div className="fixed inset-x-4 bottom-[max(env(safe-area-inset-bottom),1rem)] z-20 mx-auto max-w-lg rounded-2xl bg-inkoust px-4 py-3 text-sm font-semibold text-pozadi shadow-lg">
          {zprava}
        </div>
      )}
    </main>
  );
}

function Radek({
  p,
  pridal,
  onPrepnout,
  onSmazat,
  onKategorie,
}: {
  p: Polozka;
  pridal: Clen | undefined;
  onPrepnout: () => void;
  onSmazat: () => void;
  onKategorie?: (k: string) => void;
}) {
  const vKosiku = p.stav === "v_kosiku";
  const [detail, setDetail] = useState(false);
  return (
    <li>
      <div className="flex items-center gap-3 px-3 py-3">
        <button
          type="button"
          onClick={onPrepnout}
          aria-label={vKosiku ? "Vrátit na seznam" : "Do košíku"}
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold transition-colors ${
            vKosiku ? "border-akcent bg-akcent text-white" : "border-linka active:border-akcent"
          }`}
        >
          {vKosiku && "✓"}
        </button>
        <span
          aria-hidden
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-povrch-2 text-2xl leading-none ${
            vKosiku ? "opacity-40 grayscale" : ""
          }`}
        >
          {emojiPolozky(p.nazev, p.kategorie)}
        </span>
        <button type="button" onClick={onPrepnout} className="min-w-0 flex-1 text-left">
          <span className={`block truncate text-base font-semibold ${vKosiku ? "font-normal text-tlumena line-through" : ""}`}>
            {p.nazev}
            {p.mnozstvi && <span className="font-normal text-tlumena"> · {p.mnozstvi}</span>}
          </span>
          {p.poznamka && <span className="block truncate text-sm text-tlumena">{p.poznamka}</span>}
        </button>
        <button
          type="button"
          onClick={() => setDetail((d) => !d)}
          title={pridal ? `${vKosiku ? "Odškrtl(a)" : "Přidal(a)"} ${pridal.jmeno}` : undefined}
          className="flex shrink-0 items-center gap-2 text-xs text-tlumena"
        >
          <span>{kdyPridano(vKosiku ? (p.odskrtnuto ?? p.pridano) : p.pridano)}</span>
          {pridal && <Postavicka id={pridal.postavicka} iniciala={pridal.iniciala} className="h-8 w-8" />}
        </button>
      </div>
      {detail && (
        <div className="flex flex-wrap items-center gap-2 border-t border-linka bg-povrch-2/50 px-3 py-2 text-sm">
          {onKategorie && (
            <select
              value={p.kategorie}
              onChange={(e) => {
                onKategorie(e.target.value);
                setDetail(false);
              }}
              className="rounded-xl border border-linka bg-povrch px-2 py-1.5"
            >
              {KATEGORIE.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.nazev}
                </option>
              ))}
            </select>
          )}
          <button type="button" onClick={onSmazat} className="ml-auto rounded-xl px-3 py-1.5 font-semibold text-chyba active:bg-povrch-2">
            Smazat
          </button>
        </div>
      )}
    </li>
  );
}
