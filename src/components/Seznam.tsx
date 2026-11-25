"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { barvaKategorie, nazevKategorie, poradiKategorie } from "@/lib/kategorie";
import type { Clen, Domacnost, Polozka } from "@/lib/typy";
import { Potvrzeni } from "./ui";
import KosikIkona from "./KosikIkona";
import { DetailPolozky, Radek } from "./Polozky";
import RezimNakupu from "./RezimNakupu";
import { Konfety } from "./Pozvanka";
import Postavicka from "./Postavicka";
import { emojiPolozky, hledatVKatalogu, najdiVKatalogu } from "@/lib/katalog";
import { normalizuj, sVelkym } from "@/lib/text";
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
  const [zprava, setZprava] = useState<{ text: string; akce?: { popis: string; fn: () => void } } | null>(null);
  const [detail, setDetail] = useState<Polozka | null>(null);
  const [sbalene, setSbalene] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("idoslo-sbalene") ?? "[]");
    } catch {
      return [];
    }
  });
  const [rezim, setRezim] = useState(false);
  const [oslava, setOslava] = useState(false);
  const [uklid, setUklid] = useState<string | null>(null);
  const [nastaveniUklidu, setNastaveniUklidu] = useState(false);
  const [koupenoRozbalene, setKoupenoRozbalene] = useState(() => {
    try {
      return localStorage.getItem("idoslo-koupeno-rozbalene") === "1";
    } catch {
      return false;
    }
  });
  const hlavicka = useRef<HTMLElement>(null);
  const [vyskaHlavicky, setVyskaHlavicky] = useState(0);
  const [menu, setMenu] = useState(false);
  const [pripojeno, setPripojeno] = useState(true);
  const [potvrditOdpojeni, setPotvrditOdpojeni] = useState(false);
  const [oblibene, setOblibene] = useState<{ id: string; nazev: string }[]>([]);
  const [ukazOblibene, setUkazOblibene] = useState(() => {
    try {
      return localStorage.getItem("idoslo-oblibene-v-seznamu") !== "0";
    } catch {
      return true;
    }
  });
  const klavesnice = useKlavesnice();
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
        supabase.from("domacnosti").select("id, nazev, kod_pozvanky, ikona").eq("id", domacnostId).single(),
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
        // Nejdřív uklidit staré koupené věci (podle nastavení košíku), pak načíst.
        // Když úklid v databázi ještě není, nic se neděje.
        await supabase.rpc("uklidit_koupene", { p_seznam: sez.id });
        // Načíst hned, nečekat na živé spojení (v obchodě bez signálu se nemusí připojit).
        nactiPolozky(sez.id);
      }
      const { data: nast } = await supabase.from("domacnosti").select("uklid").eq("id", domacnostId).maybeSingle();
      if (nast) setUklid((nast as { uklid: string }).uklid);
      nactiClenove();
      const { data: obl } = await supabase
        .from("oblibene")
        .select("id, nazev")
        .eq("domacnost_id", domacnostId)
        .order("poradi")
        .order("vytvoreno");
      if (obl) setOblibene(obl);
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

  function ukaz(text: string, akce?: { popis: string; fn: () => void }) {
    const z = { text, akce };
    setZprava(z);
    setTimeout(() => setZprava((s) => (s === z ? null : s)), akce ? 5000 : 3500);
  }

  // Výška hlavičky, aby se nadpisy kategorií lepily těsně pod ni.
  useEffect(() => {
    const el = hlavicka.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setVyskaHlavicky(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  function prepnoutSbaleni(kat: string) {
    setSbalene((s) => {
      const nove = s.includes(kat) ? s.filter((k) => k !== kat) : [...s, kat];
      try {
        localStorage.setItem("idoslo-sbalene", JSON.stringify(nove));
      } catch {}
      return nove;
    });
  }

  function pridat(e: React.FormEvent) {
    e.preventDefault();
    pridatNazev(text);
  }

  async function pridatNazev(vstupText: string) {
    const nazev = sVelkym(vstupText);
    if (!nazev || !seznamId) return;
    setText("");

    // Stejná nekoupená položka už na seznamu je → nepřidávat znovu.
    const existuje = koupit.find((p) => normalizuj(p.nazev) === normalizuj(nazev));
    if (existuje) {
      const kdo = clen(existuje.pridal)?.jmeno ?? "někdo";
      ukaz(`${existuje.nazev} už na seznamu je (${kdo}, ${kdyPridano(existuje.pridano)}).`);
      return;
    }

    const nova: Polozka = {
      id: crypto.randomUUID(),
      seznam_id: seznamId,
      nazev,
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
    navigator.vibrate?.(15);
    const { error } = await supabase.from("polozky").insert({
      id: nova.id,
      seznam_id: nova.seznam_id,
      nazev: nova.nazev,
      kategorie: nova.kategorie,
    });
    if (error) {
      setPolozky((p) => p.filter((x) => x.id !== nova.id));
      setText(vstupText);
      ukaz("Nepodařilo se přidat. Zkontroluj připojení a zkus to znovu.");
    }
  }

  function prepnoutOblibene() {
    const nove = !ukazOblibene;
    setUkazOblibene(nove);
    try {
      localStorage.setItem("idoslo-oblibene-v-seznamu", nove ? "1" : "0");
    } catch {}
  }

  async function nastavitStav(p: Polozka, doKosiku: boolean) {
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

  function prepnout(p: Polozka) {
    const doKosiku = p.stav === "koupit";
    nastavitStav(p, doKosiku);
    if (doKosiku) ukaz(`Koupeno: ${p.nazev}`, { popis: "Vrátit", fn: () => nastavitStav(p, false) });
  }

  async function smazat(p: Polozka) {
    setDetail(null);
    setPolozky((vse) => vse.filter((x) => x.id !== p.id));
    const { error } = await supabase.from("polozky").delete().eq("id", p.id);
    if (error && seznamId) {
      ukaz("Smazání se nepovedlo.");
      nactiPolozky(seznamId);
      return;
    }
    ukaz(`Smazáno: ${p.nazev}`, {
      popis: "Vrátit",
      fn: async () => {
        setPolozky((vse) => [...vse, p]);
        await supabase.from("polozky").insert({
          id: p.id,
          seznam_id: p.seznam_id,
          nazev: p.nazev,
          mnozstvi: p.mnozstvi,
          poznamka: p.poznamka,
          kategorie: p.kategorie,
          stav: p.stav,
          pridal: p.pridal,
          pridano: p.pridano,
          odskrtl: p.odskrtl,
          odskrtnuto: p.odskrtnuto,
        });
      },
    });
  }

  async function ulozitDetail(p: Polozka, zmeny: Pick<Polozka, "nazev" | "mnozstvi" | "poznamka" | "kategorie">) {
    setDetail(null);
    setPolozky((vse) => vse.map((x) => (x.id === p.id ? { ...x, ...zmeny } : x)));
    const { error } = await supabase.from("polozky").update(zmeny).eq("id", p.id);
    if (error && seznamId) {
      ukaz("Změnu se nepodařilo uložit.");
      nactiPolozky(seznamId);
    }
  }

  async function nakoupeno() {
    if (!seznamId || vKosiku.length === 0) return;
    const pocetKoupenych = vKosiku.length;
    setPolozky((vse) => vse.filter((x) => x.stav !== "v_kosiku"));
    setRezim(false);
    const { error } = await supabase.rpc("nakoupeno", { p_seznam: seznamId });
    if (error) {
      ukaz("Nepovedlo se uložit nákup.");
      nactiPolozky(seznamId);
    } else {
      setOslava(true);
      setTimeout(() => setOslava(false), 1600);
      ukaz(`Nákup uzavřený, ${pocetKoupenych} ${pocetKoupenych === 1 ? "věc" : pocetKoupenych < 5 ? "věci" : "věcí"} v historii 🎉`);
    }
  }

  async function nastavitUklid(hodnota: string) {
    setNastaveniUklidu(false);
    const puvodni = uklid;
    setUklid(hodnota);
    const { error } = await supabase.from("domacnosti").update({ uklid: hodnota }).eq("id", domacnostId);
    if (error) {
      setUklid(puvodni);
      ukaz("Nastavení se nepodařilo uložit.");
    }
  }

  function prepnoutKoupeno() {
    setKoupenoRozbalene((r) => {
      try {
        localStorage.setItem("idoslo-koupeno-rozbalene", r ? "0" : "1");
      } catch {}
      return !r;
    });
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
  const naSeznamu = (nazev: string) => koupit.some((p) => normalizuj(p.nazev) === normalizuj(nazev));
  const navrhy = hledatVKatalogu(text, 8);

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col pb-60">
      <header ref={hlavicka} className="sticky top-0 z-10 bg-pozadi px-4 pt-[max(env(safe-area-inset-top),1rem)] pb-3 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <KosikIkona id={domacnost?.ikona} className="h-12 w-12 shrink-0" />
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-2xl leading-tight font-extrabold tracking-tight">{domacnost?.nazev ?? ""}</h1>
            <div className="mt-0.5 flex items-center gap-2">
              <div className="flex -space-x-1.5">
                {clenove.slice(0, 6).map((c) => (
                  <Postavicka key={c.user_id} id={c.postavicka} iniciala={c.iniciala} className="h-6 w-6 text-[10px] ring-2 ring-pozadi" />
                ))}
              </div>
              {!pripojeno ? (
                <span className="text-xs font-bold text-tlumena">bez spojení</span>
              ) : (
                <span className="text-xs font-bold text-akcent">
                  {pocet === 0 ? "nic nechybí" : `${pocet} ${pocet === 1 ? "věc" : pocet < 5 ? "věci" : "věcí"}`}
                </span>
              )}
            </div>
          </div>
          {pocet > 0 && (
            <button
              type="button"
              onClick={() => setRezim(true)}
              className="shrink-0 rounded-full bg-akcent px-3.5 py-2 text-sm font-bold text-white shadow-sm active:bg-akcent-tmave"
            >
              🛒 Nakoupit
            </button>
          )}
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
                {uklid && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenu(false);
                      setNastaveniUklidu(true);
                    }}
                    className="block w-full border-t border-linka px-4 py-3 text-left font-semibold active:bg-povrch-2"
                  >
                    Koupené věci mazat
                    <span className="block text-xs font-normal text-tlumena">{POPIS_UKLIDU[uklid] ?? uklid}</span>
                  </button>
                )}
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
            <p className="mt-1 text-sm text-tlumena">Co dojde, napiš dolů. Ostatní to hned uvidí.</p>
          </div>
        )}

        {skupiny.map(([kat, polozkyKat]) => {
          const sbaleno = sbalene.includes(kat);
          return (
            <div key={kat} className="mt-4">
              <button
                type="button"
                onClick={() => prepnoutSbaleni(kat)}
                className="sticky z-[5] -mx-1 mb-1.5 flex w-[calc(100%+0.5rem)] items-center gap-2 bg-pozadi/95 px-2 py-1.5 text-xs font-extrabold uppercase tracking-wider text-tlumena backdrop-blur"
                style={{ top: vyskaHlavicky }}
                aria-expanded={!sbaleno}
              >
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: barvaKategorie(kat) }} aria-hidden />
                {nazevKategorie(kat)}
                <span className="font-bold text-tlumena/70">· {polozkyKat.length}</span>
                <span className={`ml-auto text-base transition-transform ${sbaleno ? "-rotate-90" : ""}`} aria-hidden>
                  ▾
                </span>
              </button>
              {!sbaleno && (
                <ul className="divide-y divide-linka overflow-hidden rounded-2xl bg-povrch shadow-karta ring-1 ring-linka">
                  {polozkyKat.map((p) => (
                    <Radek
                      key={p.id}
                      p={p}
                      kdo={clen(p.pridal)}
                      onPrepnout={() => prepnout(p)}
                      onSmazat={() => smazat(p)}
                      onDetail={() => setDetail(p)}
                    />
                  ))}
                </ul>
              )}
            </div>
          );
        })}

        {vKosiku.length > 0 && (
          <div className="mt-8">
            <button
              type="button"
              onClick={prepnoutKoupeno}
              aria-expanded={koupenoRozbalene}
              className="mb-2 flex w-full items-center gap-2 px-1 text-xs font-extrabold uppercase tracking-wider text-tlumena"
            >
              ✓ Koupeno ({vKosiku.length})
              {uklid && uklid !== "rucne" && (
                <span className="font-semibold normal-case tracking-normal text-tlumena/70">· zmizí {POPIS_UKLIDU[uklid]}</span>
              )}
              <span className={`ml-auto text-base transition-transform ${koupenoRozbalene ? "" : "-rotate-90"}`} aria-hidden>
                ▾
              </span>
            </button>
            {koupenoRozbalene && (
              <ul className="divide-y divide-linka overflow-hidden rounded-2xl bg-povrch/60 ring-1 ring-linka">
                {vKosiku.map((p) => (
                  <Radek
                    key={p.id}
                    p={p}
                    kdo={clen(p.odskrtl)}
                    onPrepnout={() => prepnout(p)}
                    onSmazat={() => smazat(p)}
                    onDetail={() => setDetail(p)}
                  />
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      {rezim && (
        <RezimNakupu
          nazev={domacnost?.nazev ?? ""}
          ikona={domacnost?.ikona}
          koupit={[...koupit].sort((a, b) => poradiKategorie(a.kategorie) - poradiKategorie(b.kategorie))}
          vKosiku={vKosiku}
          onKoupit={(p) => nastavitStav(p, true)}
          onVratit={(p) => nastavitStav(p, false)}
          onUzavrit={nakoupeno}
          onZavrit={() => setRezim(false)}
        />
      )}

      {oslava && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center">
          <div className="relative h-40 w-40">
            <Konfety />
          </div>
        </div>
      )}

      {nastaveniUklidu && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-inkoust/40 sm:items-center" onClick={() => setNastaveniUklidu(false)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-t-3xl bg-povrch p-5 pb-[max(env(safe-area-inset-bottom),1.25rem)] sm:rounded-3xl"
          >
            <p className="text-xl font-extrabold">Koupené věci mazat</p>
            <p className="mt-1 text-sm text-tlumena">Platí pro celý košík. Smazané věci se uloží do historie nákupů.</p>
            <div className="mt-4 flex flex-col gap-2">
              {Object.entries(POPIS_UKLIDU).map(([k, popis]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => nastavitUklid(k)}
                  className={`flex items-center justify-between rounded-2xl px-4 py-3.5 text-left font-semibold ${
                    uklid === k ? "bg-akcent-svetle text-akcent ring-2 ring-akcent" : "bg-povrch-2"
                  }`}
                >
                  {popis.charAt(0).toUpperCase() + popis.slice(1)}
                  {uklid === k && <span>✓</span>}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {detail && (
        <DetailPolozky
          p={detail}
          kdo={clen(detail.pridal)}
          onUlozit={(z) => ulozitDetail(detail, z)}
          onSmazat={() => smazat(detail)}
          onZavrit={() => setDetail(null)}
        />
      )}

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

      {/* Přidávání dole u palce: našeptávač nebo oblíbené, pod tím pole „Co došlo?“ */}
      <div
        className="fixed inset-x-0 bottom-0 z-20 border-t border-linka bg-pozadi/95 pb-[max(env(safe-area-inset-bottom),0.75rem)] backdrop-blur-md transition-transform"
        style={{ transform: klavesnice ? `translateY(-${klavesnice}px)` : undefined }}
      >
        <div className="relative mx-auto max-w-lg px-4 pt-2">
          {zprava && (
            <div className="absolute inset-x-4 bottom-full mb-2 flex items-center gap-3 rounded-2xl bg-inkoust px-4 py-3 text-sm font-semibold text-pozadi shadow-lg">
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
          {vKosiku.length > 0 && !text && (
            <div className="mb-2 flex items-center gap-3 rounded-2xl bg-akcent-svetle py-2 pr-2 pl-4">
              <span className="min-w-0 flex-1 text-sm font-bold text-akcent">
                ✓ Koupeno {vKosiku.length} z {vKosiku.length + koupit.length}
              </span>
              <button
                type="button"
                onClick={nakoupeno}
                className="shrink-0 rounded-xl bg-akcent px-4 py-2 text-sm font-bold text-white active:bg-akcent-tmave"
              >
                Uzavřít nákup
              </button>
            </div>
          )}
          {navrhy.length > 0 ? (
            <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-2">
              {navrhy.map((z) => {
                const uz = naSeznamu(z.nazev);
                return (
                  <button
                    key={z.nazev}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => pridatNazev(z.nazev)}
                    className={`flex shrink-0 items-center gap-1.5 rounded-full py-1.5 pr-3.5 pl-2 text-sm font-semibold ring-1 ring-linka ${
                      uz ? "bg-akcent-svetle text-akcent" : "bg-povrch active:bg-povrch-2"
                    }`}
                  >
                    <span className="text-lg leading-none">{z.emoji}</span>
                    {z.nazev}
                    {uz && " ✓"}
                  </button>
                );
              })}
            </div>
          ) : (
            ukazOblibene &&
            oblibene.length > 0 && (
              <div className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-2">
                {oblibene.map((o) => {
                  const uz = naSeznamu(o.nazev);
                  return (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => pridatNazev(o.nazev)}
                      className="relative flex w-14 shrink-0 flex-col items-center active:scale-95"
                    >
                      <span
                        className={`flex h-10 w-10 items-center justify-center rounded-xl text-xl ${uz ? "bg-akcent-svetle" : "bg-povrch ring-1 ring-linka"}`}
                      >
                        {emojiPolozky(o.nazev, najdiVKatalogu(o.nazev)?.kategorie ?? "ostatni")}
                      </span>
                      <span className="mt-0.5 w-full truncate text-center text-[10px] leading-tight text-tlumena">{o.nazev}</span>
                      {uz && (
                        <span className="absolute -top-1 right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-akcent text-[9px] font-bold text-white">
                          ✓
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )
          )}
          <form
            onSubmit={pridat}
            className="flex items-center gap-2 rounded-2xl bg-povrch p-1.5 shadow-vznos ring-1 ring-linka focus-within:ring-2 focus-within:ring-akcent/40"
          >
            {oblibene.length > 0 && (
              <button
                type="button"
                onClick={prepnoutOblibene}
                aria-label={ukazOblibene ? "Skrýt oblíbené" : "Ukázat oblíbené"}
                aria-pressed={ukazOblibene}
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl ${ukazOblibene ? "bg-akcent-svetle" : "bg-povrch-2 grayscale"}`}
              >
                ⭐
              </button>
            )}
            <input
              ref={vstup}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Co došlo?"
              enterKeyHint="done"
              autoCapitalize="sentences"
              autoComplete="off"
              className="min-w-0 flex-1 bg-transparent px-2 py-2.5 text-base outline-none placeholder:text-tlumena/70"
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
        </div>
      </div>
    </main>
  );
}

const POPIS_UKLIDU: Record<string, string> = {
  "1h": "po hodině",
  "3h": "po 3 hodinách",
  rano: "druhý den ráno",
  rucne: "jen ručně (Uzavřít nákup)",
};

// Výška klávesnice iPhonu: lišta s polem se posune nad ni (fixní prvky iOS jinak schová pod klávesnici).
function useKlavesnice(): number {
  const [vyska, setVyska] = useState(0);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const prepocitat = () => setVyska(Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)));
    vv.addEventListener("resize", prepocitat);
    vv.addEventListener("scroll", prepocitat);
    return () => {
      vv.removeEventListener("resize", prepocitat);
      vv.removeEventListener("scroll", prepocitat);
    };
  }, []);
  return vyska;
}
