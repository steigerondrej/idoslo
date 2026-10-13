"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { KATEGORIE, nazevKategorie, poradiKategorie } from "@/lib/kategorie";
import type { Clen, Domacnost, Polozka } from "@/lib/typy";
import { Tlacitko } from "./ui";

const kdy = new Intl.DateTimeFormat("cs-CZ", { hour: "numeric", minute: "2-digit" });
const datum = new Intl.DateTimeFormat("cs-CZ", { day: "numeric", month: "numeric" });

function kdyPridano(iso: string): string {
  const d = new Date(iso);
  const ted = new Date();
  const minut = Math.round((ted.getTime() - d.getTime()) / 60000);
  if (minut < 1) return "teď";
  if (minut < 60) return `před ${minut} min`;
  const dnes = new Date(ted.getFullYear(), ted.getMonth(), ted.getDate());
  if (d >= dnes) return `dnes ${kdy.format(d)}`;
  if (d >= new Date(dnes.getTime() - 86400000)) return "včera";
  return datum.format(d);
}

export default function Seznam({ userId, domacnostId }: { userId: string; domacnostId: string }) {
  const [domacnost, setDomacnost] = useState<Domacnost | null>(null);
  const [clenove, setClenove] = useState<Clen[]>([]);
  const [seznamId, setSeznamId] = useState<string | null>(null);
  const [polozky, setPolozky] = useState<Polozka[]>([]);
  const [text, setText] = useState("");
  const [zprava, setZprava] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const [pripojeno, setPripojeno] = useState(true);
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
      .select("user_id, jmeno, iniciala")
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
      if (sez) setSeznamId(sez.id);
      nactiClenove();
    })();
  }, [domacnostId, nactiClenove]);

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
    for (const p of koupit) mapa.set(p.kategorie, [...(mapa.get(p.kategorie) ?? []), p]);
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
    const existuje = koupit.find((p) => p.nazev.toLowerCase() === nazev.toLowerCase());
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
      kategorie: "ostatni",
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
    if (!domacnost) return;
    const odkaz = `${window.location.origin}/?pozvanka=${domacnost.kod_pozvanky}`;
    const text = `Přidej se k nám do iDošlo (${domacnost.nazev}): ${odkaz}\n\nAppku si přidej na plochu (Safari → Sdílet → Přidat na plochu). Když se tě zeptá na pozvánku, kód je: ${domacnost.kod_pozvanky}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "iDošlo", text });
      } else {
        await navigator.clipboard.writeText(text);
        ukaz("Odkaz na pozvánku je zkopírovaný.");
      }
    } catch {
      // Uživatel sdílení zavřel.
    }
    setMenu(false);
  }

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col pb-24">
      <header className="sticky top-0 z-10 bg-zinc-50/90 px-4 pt-[max(env(safe-area-inset-top),1rem)] pb-3 backdrop-blur dark:bg-black/80">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Nákup</h1>
            <p className="text-sm text-zinc-500">
              {domacnost?.nazev ?? ""}
              {clenove.length > 0 && ` · ${clenove.map((c) => c.jmeno).join(", ")}`}
              {!pripojeno && " · bez spojení"}
            </p>
          </div>
          <div className="relative">
            <button
              type="button"
              aria-label="Menu"
              onClick={() => setMenu((m) => !m)}
              className="flex h-10 w-10 items-center justify-center rounded-full text-xl text-zinc-600 active:bg-zinc-200 dark:text-zinc-300 dark:active:bg-zinc-800"
            >
              ⋯
            </button>
            {menu && (
              <div className="absolute right-0 mt-1 w-56 overflow-hidden rounded-xl bg-white shadow-lg ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800">
                <button type="button" onClick={pozvat} className="block w-full px-4 py-3 text-left active:bg-zinc-100 dark:active:bg-zinc-800">
                  Pozvat do domácnosti
                  {domacnost && (
                    <span className="block text-xs text-zinc-500">Kód pozvánky: {domacnost.kod_pozvanky}</span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => supabase.auth.signOut()}
                  className="block w-full px-4 py-3 text-left text-red-600 active:bg-zinc-100 dark:active:bg-zinc-800"
                >
                  Odhlásit
                </button>
              </div>
            )}
          </div>
        </div>

        <form onSubmit={pridat} className="mt-3 flex gap-2">
          <input
            ref={vstup}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Co došlo?"
            enterKeyHint="done"
            autoCapitalize="sentences"
            className="min-w-0 flex-1 rounded-xl border border-zinc-300 bg-white px-4 py-3 text-base outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 dark:border-zinc-700 dark:bg-zinc-950"
          />
          <Tlacitko type="submit" disabled={!text.trim()} aria-label="Přidat">
            Přidat
          </Tlacitko>
        </form>
        {clenove.length === 1 && (
          <button type="button" onClick={pozvat} className="mt-2 text-sm text-emerald-700 underline dark:text-emerald-400">
            Pozvi druhého člena domácnosti
          </button>
        )}
      </header>

      <section className="px-4">
        {koupit.length === 0 && (
          <p className="py-12 text-center text-zinc-400">
            Seznam je prázdný. Co došlo, napiš nahoru.
          </p>
        )}

        {skupiny.map(([kat, polozkyKat]) => (
          <div key={kat} className="mt-4">
            <h2 className="mb-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">
              {nazevKategorie(kat)}
            </h2>
            <ul className="divide-y divide-zinc-100 overflow-hidden rounded-xl bg-white ring-1 ring-zinc-200 dark:divide-zinc-800 dark:bg-zinc-900 dark:ring-zinc-800">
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
          <div className="mt-8">
            <div className="mb-1 flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                V košíku ({vKosiku.length})
              </h2>
              <button type="button" onClick={nakoupeno} className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
                Nakoupeno
              </button>
            </div>
            <ul className="divide-y divide-zinc-100 overflow-hidden rounded-xl bg-white/60 ring-1 ring-zinc-200 dark:divide-zinc-800 dark:bg-zinc-900/60 dark:ring-zinc-800">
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

      {zprava && (
        <div className="fixed inset-x-4 bottom-[max(env(safe-area-inset-bottom),1rem)] z-20 mx-auto max-w-lg rounded-xl bg-zinc-900 px-4 py-3 text-sm text-white shadow-lg dark:bg-zinc-100 dark:text-zinc-900">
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
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 ${
            vKosiku ? "border-emerald-600 bg-emerald-600 text-white" : "border-zinc-300 dark:border-zinc-600"
          }`}
        >
          {vKosiku && "✓"}
        </button>
        <button type="button" onClick={onPrepnout} className="min-w-0 flex-1 text-left">
          <span className={`block truncate text-base ${vKosiku ? "text-zinc-400 line-through" : ""}`}>
            {p.nazev}
            {p.mnozstvi && <span className="text-zinc-500"> · {p.mnozstvi}</span>}
          </span>
          {p.poznamka && <span className="block truncate text-sm text-zinc-500">{p.poznamka}</span>}
        </button>
        <button
          type="button"
          onClick={() => setDetail((d) => !d)}
          title={pridal ? `${vKosiku ? "Odškrtl(a)" : "Přidal(a)"} ${pridal.jmeno}` : undefined}
          className="flex shrink-0 items-center gap-2 text-xs text-zinc-400"
        >
          <span>{kdyPridano(vKosiku ? (p.odskrtnuto ?? p.pridano) : p.pridano)}</span>
          {pridal && (
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-100 font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
              {pridal.iniciala}
            </span>
          )}
        </button>
      </div>
      {detail && (
        <div className="flex flex-wrap items-center gap-2 border-t border-zinc-100 px-3 py-2 text-sm dark:border-zinc-800">
          {onKategorie && (
            <select
              value={p.kategorie}
              onChange={(e) => {
                onKategorie(e.target.value);
                setDetail(false);
              }}
              className="rounded-lg border border-zinc-300 bg-white px-2 py-1.5 dark:border-zinc-700 dark:bg-zinc-950"
            >
              {KATEGORIE.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.nazev}
                </option>
              ))}
            </select>
          )}
          <button type="button" onClick={onSmazat} className="ml-auto rounded-lg px-3 py-1.5 text-red-600 active:bg-red-50 dark:active:bg-red-950">
            Smazat
          </button>
        </div>
      )}
    </li>
  );
}
