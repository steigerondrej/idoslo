"use client";

import { EmojiPolozky } from "./Emoji";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { barvaKategorie, nazevKategorie, poradiKategorie } from "@/lib/kategorie";
import type { Clen, Domacnost, Polozka } from "@/lib/typy";
import { Potvrzeni, Rozbalit } from "./ui";
import KosikIkona from "./KosikIkona";
import { DetailPolozky, Dlazdice, Radek } from "./Polozky";
import Ukolnicek, { popisUkolu, ulozenyPocetUkolu } from "./Ukolnicek";
import PanelKosiku, { POPIS_UKLIDU } from "./PanelKosiku";
import Navod, { KLIC_NAVOD } from "./Navod";
import { hlaska, useTema } from "@/lib/tema";
import Vybuch, { vybuchnout } from "./Vybuch";
import { Konfety } from "./Pozvanka";
import Postavicka from "./Postavicka";
import { hledatVKatalogu, najdiVKatalogu } from "@/lib/katalog";
import { normalizuj } from "@/lib/text";
import { formatKod, sdiletPozvanku } from "@/lib/kosik";
import { kdyPridano } from "@/lib/cas";
import { t, tn } from "@/lib/preklad";
import { nactiZobrazeni, ulozZobrazeni, type PrepinacZobrazeni, type VzhledSeznamu, type Zobrazeni } from "@/lib/zobrazeni";
import { rozdelitVstup, rozpoznatPolozku } from "@/lib/vstup";
import { aplikovat, frontaKosiku, odeslat, sledovatFrontu, zaradit, type NovaOperace } from "@/lib/fronta";
import { precist, zapsat } from "@/lib/uloziste";
import { useKlavesnice } from "@/lib/klavesnice";
import { zapamatovatRezim, type Rezim } from "@/lib/kosiky";

export default function Seznam({
  userId,
  domacnostId,
  onOdpojit,
  onUvod,
  onSmazatUcet,
  onPlocha,
  rezimStart = "kosik",
}: {
  userId: string;
  domacnostId: string;
  rezimStart?: Rezim;
  onOdpojit: () => Promise<void>;
  onSmazatUcet: () => Promise<string | null>;
  onUvod: () => void;
  onPlocha?: (jmeno: string | null) => void;
}) {
  // Košík, nebo Úkolníček (D52). Kde člověk skončí, tam se po spuštění vrátí (s přeskočeným úvodem).
  const [rezim, setRezimStav] = useState<Rezim>(rezimStart);
  const [pocetUkolu, setPocetUkolu] = useState(() => ulozenyPocetUkolu(domacnostId));
  const prepnoutRezim = (r: Rezim) => {
    setRezimStav(r);
    zapamatovatRezim(r);
    window.scrollTo({ top: 0 });
  };
  useEffect(() => {
    zapamatovatRezim(rezimStart);
  }, [rezimStart]);
  // Poslední známý stav košíku uložený v telefonu (D39): appka ho ukáže hned, i bez signálu.
  const [ulozeny] = useState(() => precist<UlozenyStav | null>(klicKosiku(domacnostId), null));
  const [domacnost, setDomacnost] = useState<Domacnost | null>(ulozeny?.domacnost ?? null);
  const [clenove, setClenove] = useState<Clen[]>(ulozeny?.clenove ?? []);
  const [seznamId, setSeznamId] = useState<string | null>(ulozeny?.seznamId ?? null);
  const [polozky, setPolozky] = useState<Polozka[]>(() => aplikovat(ulozeny?.polozky ?? [], frontaKosiku(domacnostId), ulozeny?.seznamId));
  // Bez signálu (telefon to ví) a počet změn, které čekají v telefonu na odeslání.
  const [online, setOnline] = useState(() => (typeof navigator === "undefined" ? true : navigator.onLine));
  const [ceka, setCeka] = useState(() => frontaKosiku(domacnostId).length);
  const [text, setText] = useState("");
  const [zprava, setZprava] = useState<{ id: number; text: string; akce?: { popis: string; fn: () => void }; pryc?: boolean } | null>(null);
  const zpravaId = useRef(0);
  // Řádky, které právě odcházejí ze seznamu (odškrtnuté nebo smazané) a plynule se sbalují (D28).
  const [odchody, setOdchody] = useState<Record<string, "fajfka" | "sbaleni" | "maze">>({});
  const [detail, setDetail] = useState<Polozka | null>(null);
  const [sbalene, setSbalene] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("idoslo-sbalene") ?? "[]");
    } catch {
      return [];
    }
  });
  const [oslava, setOslava] = useState(false);
  const [uklid, setUklid] = useState<string | null>(ulozeny?.uklid ?? null);
  const [koupenoRozbalene, setKoupenoRozbalene] = useState(() => {
    try {
      return localStorage.getItem("idoslo-koupeno-rozbalene") === "1";
    } catch {
      return false;
    }
  });
  const hlavicka = useRef<HTMLElement>(null);
  const [vyskaHlavicky, setVyskaHlavicky] = useState(0);
  const [panel, setPanel] = useState(false);
  const { tema } = useTema();
  // Úvodní návod: poprvé na tomhle telefonu sám, pak z panelu Košík.
  const [navod, setNavod] = useState(() => {
    try {
      return localStorage.getItem(KLIC_NAVOD) !== "1";
    } catch {
      return false;
    }
  });
  const [pripojeno, setPripojeno] = useState(true);
  const [potvrditOdpojeni, setPotvrditOdpojeni] = useState(false);
  const [oblibene, setOblibene] = useState<{ id: string; nazev: string }[]>(ulozeny?.oblibene ?? []);
  // Často kupujete (posledních 8 týdnů), ukazuje se pod srdíčkem za oblíbenými (D26).
  const [casto, setCasto] = useState<{ nazev: string; kategorie: string }[]>(ulozeny?.casto ?? []);
  // Co člověk chce v seznamu vidět (D23): výchozí minimum, zbytek si zapne v ⋯.
  const [zobrazeni, setZobrazeni] = useState<Zobrazeni>(nactiZobrazeni);
  // Oblíbené vyjedou po klepnutí na srdíčko (nebo jsou pořád, když si to člověk zapne).
  const [oblibeneOtevrene, setOblibeneOtevrene] = useState(() => nactiZobrazeni().oblibene);
  const klavesnice = useKlavesnice();
  const vstup = useRef<HTMLInputElement>(null);
  const spodek = useRef<HTMLDivElement>(null);
  // Právě přidané položky: seznam k nim sjede a na chvilku se rozsvítí.
  const [noveIds, setNoveIds] = useState<string[]>([]);

  const nactiPolozky = useCallback(async (id: string) => {
    const { data, error } = await supabase
      .from("polozky")
      .select("*")
      .eq("seznam_id", id)
      .order("pridano", { ascending: true });
    // Ze serveru + změny, které ještě čekají v telefonu (jinak by na chvíli „zmizely“).
    if (!error && data) setPolozky(aplikovat(data as Polozka[], frontaKosiku(domacnostId), id));
  }, [domacnostId]);

  // Odeslat čekající změny. Co server odmítne (ne kvůli signálu), zahodit a načíst aktuální stav.
  const odeslatFrontu = useCallback(async () => {
    const r = await odeslat();
    setCeka(frontaKosiku(domacnostId).length);
    if (r.zamitnuto.some((o) => o.domacnostId === domacnostId)) {
      ukazRef.current?.(t("Změnu se nepodařilo uložit."));
      if (seznamIdRef.current) nactiPolozky(seznamIdRef.current);
    }
  }, [domacnostId, nactiPolozky]);
  const ukazRef = useRef<((text: string) => void) | null>(null);
  const seznamIdRef = useRef<string | null>(seznamId);
  useEffect(() => {
    seznamIdRef.current = seznamId;
  }, [seznamId]);

  // Změna v seznamu: hned na obrazovce, uložit do fronty v telefonu a zkusit odeslat.
  function zmenit(op: NovaOperace) {
    zaradit(userId, domacnostId, op);
    setCeka(frontaKosiku(domacnostId).length);
    odeslatFrontu();
  }

  // Signál pryč / zpátky, počet čekajících změn, a pravidelný pokus o odeslání, dokud něco čeká.
  useEffect(() => {
    const naSignal = () => {
      setOnline(true);
      odeslatFrontu();
    };
    const bezSignalu = () => setOnline(false);
    window.addEventListener("online", naSignal);
    window.addEventListener("offline", bezSignalu);
    const odhlasit = sledovatFrontu(() => setCeka(frontaKosiku(domacnostId).length));
    const casovac = setInterval(() => {
      if (frontaKosiku(domacnostId).length > 0) odeslatFrontu();
    }, 15000);
    const prvni = setTimeout(odeslatFrontu, 0);
    return () => {
      window.removeEventListener("online", naSignal);
      window.removeEventListener("offline", bezSignalu);
      odhlasit();
      clearInterval(casovac);
      clearTimeout(prvni);
    };
  }, [domacnostId, odeslatFrontu]);

  // Uložit poslední stav košíku do telefonu pro příští spuštění (i bez signálu).
  useEffect(() => {
    if (!domacnost) return;
    zapsat(klicKosiku(domacnostId), { domacnost, clenove, seznamId, polozky, uklid, oblibene, casto } satisfies UlozenyStav);
  }, [domacnostId, domacnost, clenove, seznamId, polozky, uklid, oblibene, casto]);

  const nactiClenove = useCallback(async () => {
    const { data } = await supabase
      .from("clenove")
      .select("user_id, jmeno, iniciala, postavicka")
      .eq("domacnost_id", domacnostId);
    if (data) setClenove(data);
  }, [domacnostId]);

  const nactiCasto = useCallback(async () => {
    const { data } = await supabase
      .from("historie")
      .select("nazev, kategorie, nakoupeno")
      .eq("domacnost_id", domacnostId)
      .order("nakoupeno", { ascending: false })
      .limit(400);
    const odKdy = Date.now() - 56 * 86400000;
    const pocty = new Map<string, { nazev: string; kategorie: string; n: number }>();
    for (const h of (data ?? []) as { nazev: string; kategorie: string; nakoupeno: string }[]) {
      if (new Date(h.nakoupeno).getTime() < odKdy) continue;
      const k = normalizuj(h.nazev);
      const z = pocty.get(k) ?? { nazev: h.nazev, kategorie: h.kategorie, n: 0 };
      z.n++;
      pocty.set(k, z);
    }
    setCasto([...pocty.values()].sort((a, b) => b.n - a.n).slice(0, 12));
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
        // Nejdřív odeslat, co čeká v telefonu, a uklidit staré koupené věci (podle nastavení košíku).
        await odeslatFrontu();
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
      nactiCasto();
    })();
  }, [domacnostId, nactiClenove, nactiPolozky, nactiCasto, odeslatFrontu]);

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

  // Hláška dole: vyjede, chvíli zůstane a plynule zmizí.
  useEffect(() => {
    ukazRef.current = (text: string) => ukaz(text);
  });
  function ukaz(text: string, akce?: { popis: string; fn: () => void }) {
    const id = ++zpravaId.current;
    const doba = akce ? 5000 : 3500;
    setZprava({ id, text, akce });
    setTimeout(() => setZprava((s) => (s?.id === id ? { ...s, pryc: true } : s)), doba);
    setTimeout(() => setZprava((s) => (s?.id === id ? null : s)), doba + 200);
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

  // Přidání z pole: víc věcí naraz přes čárku, množství rovnou v textu („2 mléka“, „mléko 2 l“).
  async function pridatNazev(vstupText: string) {
    const casti = rozdelitVstup(vstupText);
    if (casti.length === 0 || !seznamId) return;
    setText("");

    const nove: Polozka[] = [];
    const uz: Polozka[] = [];
    for (const cast of casti) {
      const { nazev, mnozstvi } = rozpoznatPolozku(cast);
      if (!nazev) continue;
      // Stejná nekoupená položka už na seznamu je → nepřidávat znovu.
      const existuje = [...koupit, ...nove].find((p) => normalizuj(p.nazev) === normalizuj(nazev));
      if (existuje) {
        if (!uz.includes(existuje)) uz.push(existuje);
        continue;
      }
      nove.push({
        id: crypto.randomUUID(),
        seznam_id: seznamId,
        nazev,
        mnozstvi,
        poznamka: null,
        // Kategorii určí katalog běžných položek, neznámé věci jdou do Ostatní.
        kategorie: najdiVKatalogu(nazev)?.kategorie ?? "ostatni",
        stav: "koupit",
        pridal: userId,
        pridano: new Date().toISOString(),
        odskrtl: null,
        odskrtnuto: null,
      });
    }

    if (uz.length === 1 && nove.length === 0) {
      const p = uz[0];
      ukaz(t("{nazev} už na seznamu čeká ({kdo}, {kdy}).", { nazev: p.nazev, kdo: clen(p.pridal)?.jmeno ?? t("někdo"), kdy: kdyPridano(p.pridano) }));
    } else if (uz.length > 0) {
      ukaz(t(uz.length === 1 ? "{nazvy} už na seznamu čeká." : "{nazvy} už na seznamu čekají.", { nazvy: uz.map((p) => p.nazev).join(", ") }));
    }
    if (uz.length > 0) ukazatNove(uz.map((p) => p.id), uz.map((p) => p.kategorie));
    if (nove.length === 0) return;

    setPolozky((p) => [...p, ...nove]);
    ukazatNove(nove.map((p) => p.id), nove.map((p) => p.kategorie));
    navigator.vibrate?.(15);
    if (tema === "hrdina") ukaz(hlaska(tema, "pridano", nove.map((p) => p.nazev).join(", ")));
    zmenit({ typ: "vlozit", radky: nove });
  }

  // Sjede k položkám (rozbalí jejich kategorii) a krátce je rozsvítí. Jen když nejsou vidět celé.
  function ukazatNove(ids: string[], kategorie: string[]) {
    setNoveIds(ids);
    setSbalene((s) => {
      const nove = s.filter((k) => !kategorie.includes(k));
      if (nove.length !== s.length) {
        try {
          localStorage.setItem("idoslo-sbalene", JSON.stringify(nove));
        } catch {}
      }
      return nove;
    });
    setTimeout(() => {
      // U víc věcí naraz sjet k té, která je v seznamu nejvýš.
      const prvky = ids.map((id) => document.querySelector(`[data-polozka="${id}"]`)).filter((x): x is Element => !!x);
      if (prvky.length === 0) return;
      const r = prvky.map((x) => x.getBoundingClientRect()).sort((a, b) => a.top - b.top)[0];
      const nahore = vyskaHlavicky + 40;
      const dole = (window.visualViewport?.height ?? window.innerHeight) - (spodek.current?.offsetHeight ?? 0) - klavesnice;
      if (r.top >= nahore && r.bottom <= dole) return;
      window.scrollTo({ top: window.scrollY + r.top - (nahore + (dole - nahore) / 2 - r.height / 2), behavior: "smooth" });
    }, 60);
    setTimeout(() => setNoveIds((s) => (s === ids ? [] : s)), 1800);
  }

  // Vložený seznam ze zprávy (každá věc na řádku) → položky oddělené čárkou.
  function vlozit(e: React.ClipboardEvent<HTMLInputElement>) {
    const t = e.clipboardData.getData("text");
    if (!/\n/.test(t.trim())) return;
    e.preventDefault();
    const radky = t
      .split(/\r?\n/)
      .map((r) => r.replace(/^\s*(?:[-•*–]|\[\s?[xX]?\])\s*/, "").trim())
      .filter(Boolean);
    setText((s) => [s.trim(), ...radky].filter(Boolean).join(", "));
  }

  function nastavitVzhled(vzhled: VzhledSeznamu) {
    const nove = { ...zobrazeni, vzhled };
    setZobrazeni(nove);
    ulozZobrazeni(nove);
  }

  function prepnoutZobrazeni(klic: PrepinacZobrazeni) {
    const nove = { ...zobrazeni, [klic]: !zobrazeni[klic] };
    setZobrazeni(nove);
    ulozZobrazeni(nove);
    if (klic === "oblibene") setOblibeneOtevrene(nove.oblibene);
  }

  async function nastavitStav(p: Polozka, doKosiku: boolean, vybuch = true) {
    const zmena = {
      stav: doKosiku ? ("v_kosiku" as const) : ("koupit" as const),
      odskrtl: doKosiku ? userId : null,
      odskrtnuto: doKosiku ? new Date().toISOString() : null,
    };
    setPolozky((vse) => vse.map((x) => (x.id === p.id ? { ...x, ...zmena } : x)));
    if (vybuch && doKosiku && tema === "hrdina") vybuchnout();
    zmenit({ typ: "upravit", polozkaId: p.id, zmena });
  }

  // Odškrtnutí jako v Připomínkách: kolečko se hned přepne, řádek se po chvilce plynule sbalí
  // a teprve pak se věc přesune. Po tahu prstem je řádek už venku, sbalí se rovnou.
  function prepnout(p: Polozka, zTahu = false) {
    if (odchody[p.id]) return;
    const doKosiku = p.stav === "koupit";
    if (doKosiku && tema === "hrdina") vybuchnout();
    const pauza = zTahu ? 0 : 280;
    setOdchody((o) => ({ ...o, [p.id]: zTahu ? "sbaleni" : "fajfka" }));
    setTimeout(() => setOdchody((o) => ({ ...o, [p.id]: "sbaleni" })), pauza);
    setTimeout(() => {
      nastavitStav(p, doKosiku, false);
      setOdchody((o) => {
        const n = { ...o };
        delete n[p.id];
        return n;
      });
    }, pauza + 260);
  }

  // Smazání: řádek se nejdřív sbalí, pak zmizí.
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


  async function smazat(p: Polozka) {
    setDetail(null);
    setPolozky((vse) => vse.filter((x) => x.id !== p.id));
    zmenit({ typ: "smazat", polozkaId: p.id });
    ukaz(hlaska(tema, "smazano", p.nazev), {
      popis: t("Vrátit"),
      fn: () => {
        setPolozky((vse) => [...vse, p]);
        zmenit({ typ: "vlozit", radky: [p] });
      },
    });
  }

  async function ulozitDetail(p: Polozka, zmeny: Pick<Polozka, "nazev" | "mnozstvi" | "poznamka" | "kategorie">) {
    setDetail(null);
    setPolozky((vse) => vse.map((x) => (x.id === p.id ? { ...x, ...zmeny } : x)));
    zmenit({ typ: "upravit", polozkaId: p.id, zmena: zmeny });
  }

  async function nakoupeno() {
    if (!seznamId || vKosiku.length === 0) return;
    const pocetKoupenych = vKosiku.length;
    const ids = vKosiku.map((p) => p.id);
    setPolozky((vse) => vse.filter((x) => x.stav !== "v_kosiku"));
    // Uzavření nákupu jde také přes frontu: v obchodě bez signálu se odešle, až bude signál.
    zmenit({ typ: "nakoupeno", seznamId, ids });
    setOslava(true);
    setTimeout(() => setOslava(false), 1600);
    setTimeout(nactiCasto, 2500);
    const kolik = `${pocetKoupenych} ${tn(pocetKoupenych, "věc|věci|věcí")}`;
    ukaz(tema === "levandule" ? t("Nákup hotový, {kolik} doma 🎉 Díky!", { kolik }) : hlaska(tema, "uzavreno", kolik));
  }

  async function nastavitUklid(hodnota: string) {
    const puvodni = uklid;
    setUklid(hodnota);
    const { error } = await supabase.from("domacnosti").update({ uklid: hodnota }).eq("id", domacnostId);
    if (error) {
      setUklid(puvodni);
      ukaz(t("Nastavení se nepodařilo uložit."));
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
    if (!domacnost) return;
    const vysledek = await sdiletPozvanku(domacnost.nazev, domacnost.kod_pozvanky);
    if (vysledek === "zkopirovano") ukaz(t("Pozvánka je zkopírovaná, vlož ji do zprávy."));
  }

  function odpojit() {
    setPanel(false);
    setPotvrditOdpojeni(true);
  }

  // Položky ve zvoleném vzhledu (D29): řádky, kartičky, nebo dlaždice.
  function polozkyVeVzhledu(polozky: Polozka[], koupene: boolean) {
    const spolecne = (p: Polozka) => ({
      p,
      kdo: clen(koupene ? p.odskrtl : p.pridal),
      novy: noveIds.includes(p.id),
      ukazAutora: zobrazeni.autor,
      odchod: odchody[p.id],
      onDetail: () => setDetail(p),
    });
    if (zobrazeni.vzhled === "dlazdice")
      return (
        <ul className={`grid grid-cols-3 gap-2 ${koupene ? "opacity-80" : ""}`}>
          {polozky.map((p) => (
            <Dlazdice key={p.id} {...spolecne(p)} onPrepnout={() => prepnout(p)} />
          ))}
        </ul>
      );
    const karty = zobrazeni.vzhled === "karty";
    return (
      <ul
        className={
          karty
            ? "flex flex-col gap-2"
            : `divide-y divide-linka overflow-hidden rounded-2xl ring-1 ring-linka ${koupene ? "bg-povrch/60" : "bg-povrch shadow-karta"}`
        }
      >
        {polozky.map((p) => (
          <Radek
            key={p.id}
            {...spolecne(p)}
            karta={karty}
            ukazObrazek={zobrazeni.obrazky}
            onPrepnout={(zTahu) => prepnout(p, zTahu)}
            onSmazat={() => smazatPlynule(p)}
          />
        ))}
      </ul>
    );
  }

  const pocet = koupit.length;
  const naSeznamu = (nazev: string) => koupit.some((p) => normalizuj(p.nazev) === normalizuj(nazev));
  // Našeptávač hledá podle poslední rozepsané věci („mléko, roh“ → rohlíky), bez čísla a jednotky.
  const casti = text.split(/(?:[;\n]|(?<!\d),|,(?!\d))/);
  const rozepsano = rozpoznatPolozku(casti[casti.length - 1] ?? "");
  const navrhy = hledatVKatalogu(rozepsano.nazev, 8);
  // Často kupované, které nejsou mezi oblíbenými (ty jsou pod srdíčkem první).
  const oblibeneNorm = new Set(oblibene.map((o) => normalizuj(o.nazev)));
  const castoNavic = casto.filter((c) => !oblibeneNorm.has(normalizuj(c.nazev))).slice(0, 8);
  const vybratNavrh = (nazev: string) =>
    pridatNazev([...casti.slice(0, -1), rozepsano.mnozstvi ? `${nazev} ${rozepsano.mnozstvi}` : nazev].join(","));

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col pb-60">
      <header ref={hlavicka} className="sticky top-0 z-10 bg-pozadi px-4 pt-[max(env(safe-area-inset-top),1rem)] pb-3 backdrop-blur-md">
        <div className="flex items-center gap-3">
          {/* Klepnutí na košík = zpět na všechny košíky (D30) */}
          <button type="button" onClick={onUvod} aria-label={t("Všechny košíky")} className="relative shrink-0">
            <KosikIkona id={domacnost?.ikona} className="h-12 w-12" />
            <span className="absolute -bottom-0.5 -left-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-povrch text-xs font-bold text-tlumena shadow-sm ring-1 ring-linka" aria-hidden>
              ‹
            </span>
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-2xl leading-tight font-extrabold tracking-tight">
              <span className="nadpis-tecka">{domacnost?.nazev ?? ""}</span>
            </h1>
            <div className="mt-0.5 flex items-center gap-2">
              <div className="flex -space-x-1.5">
                {clenove.slice(0, 6).map((c) => (
                  <Postavicka key={c.user_id} id={c.postavicka} iniciala={c.iniciala} className="h-6 w-6 text-[10px] ring-2 ring-pozadi" />
                ))}
              </div>
              {!online || (!pripojeno && ceka > 0) ? (
                <span className="text-xs font-bold whitespace-nowrap text-tlumena">
                  {ceka > 0 ? t("bez signálu · {n} v telefonu", { n: ceka }) : t("bez signálu 📵")}
                </span>
              ) : ceka > 0 ? (
                <span className="text-xs font-bold whitespace-nowrap text-tlumena">{t("ukládám…")}</span>
              ) : (
                <span className="text-xs font-bold whitespace-nowrap text-akcent">
                  {rezim === "ukoly"
                    ? popisUkolu(pocetUkolu)
                    : pocet === 0
                      ? t("lednice spokojená")
                      : `${pocet} ${tn(pocet, "věc|věci|věcí")}`}
                </span>
              )}
            </div>
          </div>
          <div className="relative">
            <button
              type="button"
              aria-label={t("Menu")}
              onClick={() => setPanel(true)}
              className="flex h-10 w-10 items-center justify-center rounded-full text-xl text-tlumena active:bg-povrch-2"
            >
              ⋯
            </button>
          </div>
        </div>

        {clenove.length === 1 && (
          <button type="button" onClick={pozvat} className="mt-2 text-sm font-semibold text-akcent underline">
            {t("Pozvi ostatní do košíku")}
          </button>
        )}

        {/* Přepínač Košík / Úkolníček (D52), místo dřívějšího režimu V obchodě */}
        <div role="tablist" aria-label={t("Košík nebo Úkolníček")} className="mt-3 grid grid-cols-2 gap-1 rounded-2xl bg-povrch-2 p-1">
          {(
            [
              { id: "kosik", emoji: "🧺", popis: t("Košík"), n: pocet },
              { id: "ukoly", emoji: "📝", popis: t("Úkolníček"), n: pocetUkolu },
            ] as const
          ).map((z) => (
            <button
              key={z.id}
              type="button"
              role="tab"
              aria-selected={rezim === z.id}
              onClick={() => prepnoutRezim(z.id)}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-sm font-bold transition-colors ${
                rezim === z.id ? "bg-povrch text-inkoust shadow-sm ring-1 ring-linka" : "text-tlumena active:bg-linka/50"
              }`}
            >
              <span className="ikona-emoji">{z.emoji}</span>
              {z.popis}
              {z.n > 0 && (
                <span className={`rounded-full px-1.5 text-xs ${rezim === z.id ? "bg-akcent text-na-akcentu" : "bg-linka text-tlumena"}`}>{z.n}</span>
              )}
            </button>
          ))}
        </div>
      </header>

      {rezim === "ukoly" && <Ukolnicek userId={userId} domacnostId={domacnostId} clenove={clenove} onPocet={setPocetUkolu} />}
      {/* Hlášky z panelu ⋯ (pozvánka, chyby) i v Úkolníčku, který má vlastní spodní lištu */}
      {rezim === "ukoly" && zprava && (
        <div
          key={zprava.id}
          {...(zprava.pryc ? { "data-odchazi": "" } : {})}
          className="zprava p-objevit fixed inset-x-4 bottom-28 z-30 mx-auto max-w-md rounded-2xl bg-inkoust px-4 py-3 text-sm font-semibold text-pozadi shadow-lg"
        >
          {zprava.text}
        </div>
      )}

      {rezim === "kosik" && (
      <section className="px-4">
        {koupit.length === 0 && (
          <div className="flex flex-col items-center py-16 text-center">
            <span className="text-5xl" aria-hidden>🧺</span>
            <p className="mt-3 font-bold">{t("Lednice je spokojená 😌")}</p>
            <p className="mt-1 text-sm text-tlumena">{t("Až něco dojde, napiš to dolů. Ostatní to uvidí hned.")}</p>
          </div>
        )}

        {skupiny.map(([kat, polozkyKat]) => {
          const sbaleno = sbalene.includes(kat);
          return (
            <div key={kat} className="mt-4">
              <button
                type="button"
                onClick={() => prepnoutSbaleni(kat)}
                className="bez-stisku sticky z-[5] -mx-1 mb-1.5 flex w-[calc(100%+0.5rem)] items-center gap-2 bg-pozadi/95 px-2 py-1.5 text-xs font-extrabold uppercase tracking-wider text-tlumena backdrop-blur"
                style={{ top: vyskaHlavicky }}
                aria-expanded={!sbaleno}
              >
                <span className="tecka-kategorie h-2.5 w-2.5 rounded-full" style={{ backgroundColor: barvaKategorie(kat) }} aria-hidden />
                {nazevKategorie(kat)}
                <span className="font-bold text-tlumena/70">· {polozkyKat.length}</span>
                <span className={`ml-auto text-base transition-transform ${sbaleno ? "-rotate-90" : ""}`} aria-hidden>
                  ▾
                </span>
              </button>
              <Rozbalit otevreno={!sbaleno}>
                {polozkyVeVzhledu(polozkyKat, false)}
              </Rozbalit>
            </div>
          );
        })}

        {vKosiku.length > 0 && (
          <div className="mt-8">
            <div className="mb-2 flex items-center gap-2 px-1">
              <button
                type="button"
                onClick={prepnoutKoupeno}
                aria-expanded={koupenoRozbalene}
                className="bez-stisku flex min-w-0 flex-1 items-center gap-2 py-1 text-left text-xs font-extrabold uppercase tracking-wider text-tlumena"
              >
                <span className={`text-base transition-transform ${koupenoRozbalene ? "" : "-rotate-90"}`} aria-hidden>
                  ▾
                </span>
                <span className="shrink-0">{t("Koupeno ({n})", { n: vKosiku.length })}</span>
                {uklid && uklid !== "rucne" && (
                  <span className="truncate font-semibold normal-case tracking-normal text-tlumena/70">· {t("zmizí {kdy}", { kdy: t(POPIS_UKLIDU[uklid]) })}</span>
                )}
              </button>
              <button
                type="button"
                onClick={nakoupeno}
                className="shrink-0 rounded-full px-2 py-1 text-sm font-bold text-akcent active:bg-akcent-svetle"
              >
                {t("Uzavřít nákup")}
              </button>
            </div>
            <Rozbalit otevreno={koupenoRozbalene}>
              {polozkyVeVzhledu(vKosiku, true)}
            </Rozbalit>
          </div>
        )}
      </section>
      )}

      {oslava && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center">
          <div className="relative h-40 w-40">
            <Konfety />
          </div>
        </div>
      )}

      {panel && domacnost && (
        <PanelKosiku
          domacnost={domacnost}
          clenove={clenove}
          userId={userId}
          naSeznamu={koupit.map((p) => p.nazev)}
          uklid={uklid}
          zobrazeni={zobrazeni}
          oblibene={oblibene}
          onOblibene={setOblibene}
          onDomacnost={(z) => setDomacnost((d) => (d ? { ...d, ...z } : d))}
          onClenove={nactiClenove}
          onPridat={(n) => pridatNazev(n)}
          onUklid={nastavitUklid}
          onZobrazeni={prepnoutZobrazeni}
          onVzhled={nastavitVzhled}
          onUvod={() => {
            setPanel(false);
            onUvod();
          }}
          onOdpojit={odpojit}
          onSmazatUcet={async () => {
            const chyba = await onSmazatUcet();
            if (chyba) ukaz(chyba);
          }}
          onNavod={() => {
            setPanel(false);
            setNavod(true);
          }}
          onPlocha={
            onPlocha
              ? () => {
                  setPanel(false);
                  onPlocha(clenove.find((c) => c.user_id === userId)?.jmeno ?? null);
                }
              : undefined
          }
          onZavrit={() => setPanel(false)}
          ukaz={(t) => ukaz(t)}
        />
      )}

      {tema === "hrdina" && <Vybuch />}

      {navod && domacnost && (
        <Navod
          nazev={domacnost.nazev}
          ikona={domacnost.ikona}
          onHotovo={() => {
            setNavod(false);
            try {
              localStorage.setItem(KLIC_NAVOD, "1");
            } catch {}
          }}
        />
      )}

      {detail && (
        <DetailPolozky
          p={detail}
          kdo={clen(detail.pridal)}
          onUlozit={(z) => ulozitDetail(detail, z)}
          onSmazat={() => smazatPlynule(detail)}
          onZavrit={() => setDetail(null)}
        />
      )}

      {potvrditOdpojeni && (
        <Potvrzeni
          titulek={t("Odpojit košík z tohoto telefonu?")}
          text={
            <>
              {t("Vrátíš se do něj kdykoli kódem")}{" "}
              <strong className="text-inkoust">{domacnost ? formatKod(domacnost.kod_pozvanky) : ""}</strong>.
            </>
          }
          potvrdit={t("Odpojit")}
          nebezpecne
          onPotvrdit={() => {
            setPotvrditOdpojeni(false);
            onOdpojit();
          }}
          onZrusit={() => setPotvrditOdpojeni(false)}
        />
      )}

      {/* Přidávání dole u palce: našeptávač nebo oblíbené, pod tím pole „Co došlo?“ (Úkolníček má vlastní) */}
      {rezim === "kosik" && (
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
              className="zprava p-objevit absolute inset-x-4 bottom-full mb-2 flex items-center gap-3 rounded-2xl bg-inkoust px-4 py-3 text-sm font-semibold text-pozadi shadow-lg">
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
          {zobrazeni.lista && vKosiku.length > 0 && !text && (
            <div className="mb-2 flex items-center gap-3 rounded-2xl bg-akcent-svetle py-2 pr-2 pl-4">
              <span className="min-w-0 flex-1 text-sm font-bold text-akcent">
                ✓ {t("Koupeno {a} z {b}", { a: vKosiku.length, b: vKosiku.length + koupit.length })}
              </span>
              <button
                type="button"
                onClick={nakoupeno}
                className="tlacitko shrink-0 rounded-xl bg-akcent px-4 py-2 text-sm font-bold text-na-akcentu active:bg-akcent-tmave"
              >
                {t("Uzavřít nákup")}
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
                    onClick={() => vybratNavrh(z.nazev)}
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
            // Pás pod srdíčkem se plynule vysune a zasune (D28)
            <Rozbalit otevreno={oblibeneOtevrene}>
            {(oblibene.length === 0 && castoNavic.length === 0 ? (
              <p className="px-1 pb-2 text-sm text-tlumena">{t("Srdíčko je zatím prázdné. Oblíbené přidáš v ⋯ → Oblíbené.")}</p>
            ) : (
              <div className="-mx-4 flex items-start gap-1 overflow-x-auto px-4 pb-2">
                {oblibene.map((o) => (
                  <Dlazdicka key={o.id} nazev={o.nazev} uz={naSeznamu(o.nazev)} onClick={() => pridatNazev(o.nazev)} />
                ))}
                {castoNavic.length > 0 && (
                  <>
                    {oblibene.length > 0 && <span className="mx-1 mt-1 h-9 w-px shrink-0 bg-linka" aria-hidden />}
                    <span className="mt-3 shrink-0 pr-1 text-[10px] leading-tight font-bold text-tlumena uppercase">
                      {t("často")}
                      <br />
                      {t("kupujete")}
                    </span>
                    {castoNavic.map((c) => (
                      <Dlazdicka key={c.nazev} nazev={c.nazev} kategorie={c.kategorie} uz={naSeznamu(c.nazev)} onClick={() => pridatNazev(c.nazev)} />
                    ))}
                  </>
                )}
              </div>
            ))}
            </Rozbalit>
          )}
          <form
            onSubmit={pridat}
            className="flex items-center gap-2 rounded-2xl bg-povrch p-1.5 shadow-vznos ring-1 ring-linka focus-within:ring-2 focus-within:ring-akcent/40"
          >
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setOblibeneOtevrene((o) => !o)}
              aria-label={oblibeneOtevrene ? t("Skrýt oblíbené") : t("Ukázat oblíbené")}
              aria-pressed={oblibeneOtevrene}
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors ${
                oblibeneOtevrene ? "bg-akcent-svetle text-akcent" : "text-tlumena active:bg-povrch-2"
              }`}
            >
              <Srdicko plne={oblibeneOtevrene} />
            </button>
            <input
              ref={vstup}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onPaste={vlozit}
              placeholder={t("Co došlo?")}
              enterKeyHint="done"
              autoCapitalize="sentences"
              autoComplete="off"
              className="min-w-0 flex-1 bg-transparent px-2 py-2.5 text-base outline-none placeholder:text-tlumena/70"
            />
            {/* + až při psaní, prázdné pole zůstane čisté (výška se drží, nic neposkočí) */}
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
      )}
    </main>
  );
}

// Srdíčko u pole: obrys = oblíbené schované, plné = vyjeté.
function Srdicko({ plne }: { plne: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden>
      <path
        d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2Z"
        fill={plne ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// Dlaždička pod srdíčkem (oblíbené a často kupované): ťuknutí = na seznam, ✓ když už tam je.
function Dlazdicka({ nazev, kategorie, uz, onClick }: { nazev: string; kategorie?: string; uz: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="relative flex w-14 shrink-0 flex-col items-center active:scale-95">
      <span className={`flex h-10 w-10 items-center justify-center rounded-xl text-xl ${uz ? "bg-akcent-svetle" : "bg-povrch ring-1 ring-linka"}`}>
        <EmojiPolozky nazev={nazev} kategorie={kategorie ?? najdiVKatalogu(nazev)?.kategorie ?? "ostatni"} />
      </span>
      <span className="mt-0.5 w-full truncate text-center text-[10px] leading-tight text-tlumena">{nazev}</span>
      {uz && (
        <span className="tlacitko absolute -top-1 right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-akcent text-[9px] font-bold text-na-akcentu">
          ✓
        </span>
      )}
    </button>
  );
}

// Uložený stav košíku v telefonu (D39).
type UlozenyStav = {
  domacnost: Domacnost | null;
  clenove: Clen[];
  seznamId: string | null;
  polozky: Polozka[];
  uklid: string | null;
  oblibene: { id: string; nazev: string }[];
  casto: { nazev: string; kategorie: string }[];
};
const klicKosiku = (domacnostId: string) => `idoslo-kosik-${domacnostId}`;
