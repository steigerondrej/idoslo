"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  formatKod,
  normalizujKod,
  sdiletPozvanku,
  zajistitPrihlaseni,
  type UlozenyKosik,
} from "@/lib/kosik";
import KartaKosiku from "./KartaKosiku";
import KosikIkona, { IKONY_KOSIKU, VYCHOZI_IKONA } from "./KosikIkona";
import Postavicky from "./Postavicky";
import { KodKosiku, Konfety, QrPozvanka } from "./Pozvanka";
import Skener from "./Skener";
import VyberTematu from "./VyberTematu";
import { useTema } from "@/lib/tema";
import Postavicka, { POSTAVICKY, VyberPostavicky, volnaPostavicka } from "./Postavicka";
import { Karta, Logo, Pole, Potvrzeni, Tlacitko } from "./ui";
import { normalizuj } from "@/lib/text";

// Úvodní obrazovka a vstup do košíku: uložený košík jedním klepnutím, kód košíku, nebo nový košík.
// Žádný e-mail ani heslo: telefon dostane anonymní účet, přístup dává kód košíku (D21).

// Návrhy názvu košíku: pár obyčejných a pár pro radost.
const NAVRHY_NAZVU = [
  "Doma",
  "Chalupa",
  "Lednice na dálku",
  "Velitelství spíže",
  "Operace Nákup",
  "Kdo snědl poslední jogurt",
  "Tým Rohlík",
  "Spíž snů",
  "Máslo nedošlo",
  "U Hladových",
];

type Clen = UlozenyKosik["clenove"][number];
type Krok =
  | { k: "start" }
  | { k: "kod" }
  | { k: "kdo"; kod: string; nazev: string; ikona: string | null; clenove: Clen[] }
  | { k: "novy" }
  | { k: "hotovo"; domacnostId: string; nazev: string; kod: string; ikona: string };

export default function Onboarding({
  ulozeny: ulozenyPuvodni,
  kodZOdkazu,
  onOtevrit,
  onOdpojit,
}: {
  ulozeny: UlozenyKosik | null;
  kodZOdkazu: string | null;
  onOtevrit: (domacnostId: string) => void;
  onOdpojit: () => Promise<void>;
}) {
  // Po odpojení košíku z telefonu už se uložený košík nenabízí.
  const [odpojeno, setOdpojeno] = useState(false);
  const ulozeny = odpojeno ? null : ulozenyPuvodni;
  const pozvankaJinam =
    !!ulozeny && !!kodZOdkazu && normalizujKod(kodZOdkazu) !== normalizujKod(ulozeny.kod);
  const [krok, setKrok] = useState<Krok>(() =>
    !ulozeny && kodZOdkazu ? { k: "kod" } : { k: "start" },
  );
  const [kod, setKod] = useState(kodZOdkazu ? formatKod(kodZOdkazu) : "");
  const [jmeno, setJmeno] = useState("");
  const [nazevKosiku, setNazevKosiku] = useState("");
  const [ikona, setIkona] = useState(VYCHOZI_IKONA);
  const [qr, setQr] = useState(false);
  const [skener, setSkener] = useState(false);
  const [chybaKodu, setChybaKodu] = useState<string | null>(null);
  const [zatres, setZatres] = useState(0); // změna = pole se zatřese
  const overuji = useRef(false);
  const [postavicka, setPostavicka] = useState<string>(POSTAVICKY[0].id);
  const [ukazJmena, setUkazJmena] = useState(false);
  // Potvrzení návratu pod existujícím jménem; duplicitni = napsal(a) jméno, které už v košíku je.
  const [navrat, setNavrat] = useState<{ clen: Clen; duplicitni: boolean } | null>(null);
  const [rada, setRada] = useState<string | null>(null);
  const [potvrditJiny, setPotvrditJiny] = useState(false);
  const { tema, nastavit: nastavitTema } = useTema();
  const [chyba, setChyba] = useState<string | null>(null);
  const [pracuji, setPracuji] = useState(false);
  // Zakládání (5 kroků) a vstup kódem (3 kroky) jdou po jedné věci, s ukazatelem „Krok 2 z 5“ (D27).
  const [cast, setCast] = useState(0);
  // Směr přechodu (D28): další krok přijede zprava, zpět zleva.
  const [smer, setSmer] = useState<"vpred" | "zpet" | null>(null);
  const naCast = (n: number) => {
    setSmer(n > cast ? "vpred" : "zpet");
    setCast(n);
  };

  function jdi(k: Krok) {
    setSmer(k.k === "start" ? "zpet" : "vpred");
    setChyba(null);
    setCast(0);
    setKrok(k);
  }

  function dalsiZaJmenem(e: React.FormEvent) {
    e.preventDefault();
    if (krok.k !== "kdo" || !jmeno.trim()) return;
    // Napsané jméno už v košíku je: nejdřív se zeptat, jestli je to on(a).
    const shoda = krok.clenove.find((c) => normalizuj(c.jmeno) === normalizuj(jmeno));
    if (shoda) setNavrat({ clen: shoda, duplicitni: true });
    else naCast(1);
  }

  async function jinyKosik() {
    setPotvrditJiny(false);
    if (ulozeny) {
      await onOdpojit();
      setOdpojeno(true);
    }
    jdi({ k: "kod" });
  }

  // Ověří kód košíku. Tiše = při psaní: když kód nesedí, nic nehlásí (člověk možná ještě píše).
  const overit = useCallback(async (zadany: string, tiche = false) => {
    if (overuji.current) return;
    overuji.current = true;
    setPracuji(true);
    setChybaKodu(null);
    const chybaPrihlaseni = await zajistitPrihlaseni();
    if (chybaPrihlaseni) {
      overuji.current = false;
      setPracuji(false);
      setChybaKodu(chybaPrihlaseni);
      return;
    }
    const { data, error } = await supabase.rpc("kosik_podle_kodu", { p_kod: zadany });
    overuji.current = false;
    setPracuji(false);
    if (error || !data) {
      if (tiche && !error) return;
      setChybaKodu(
        error ? "Kód se nepodařilo ověřit. Zkus to prosím znovu." : "Tenhle kód neznáme. Zkontroluj ho, nebo si řekni o nový.",
      );
      setZatres((z) => z + 1);
      return;
    }
    const k = data as { nazev: string; ikona?: string; clenove: Clen[] };
    setChyba(null);
    setPostavicka(volnaPostavicka(k.clenove.map((c) => c.postavicka)));
    setCast(0);
    setSmer("vpred");
    setKrok({ k: "kdo", kod: zadany, nazev: k.nazev, ikona: k.ikona ?? null, clenove: k.clenove });
  }, []);

  function overitKod(e: React.FormEvent) {
    e.preventDefault();
    overit(kod);
  }

  function zmenaKodu(hodnota: string) {
    const novy = formatKod(hodnota).slice(0, 12);
    setKod(novy);
    setChybaKodu(null);
    // Celý kód napsaný nebo vložený: ověřit hned, bez klepnutí na Pokračovat.
    if (normalizujKod(novy).length === 8) overit(novy, true);
  }

  const naskenovano = useCallback(
    (k: string) => {
      setSkener(false);
      setKod(formatKod(k));
      overit(k);
    },
    [overit],
  );

  // Odkaz nebo QR s kódem: rovnou ověřit a přeskočit zadávání.
  useEffect(() => {
    if (ulozenyPuvodni || !kodZOdkazu) return;
    const t = setTimeout(() => overit(kodZOdkazu), 0);
    return () => clearTimeout(t);
  }, [ulozenyPuvodni, kodZOdkazu, overit]);

  async function vstoupit(e: React.FormEvent | null, puvodni?: Clen) {
    e?.preventDefault();
    if (krok.k !== "kdo") return;
    // Napsané jméno už v košíku je: nejdřív se zeptat, jestli je to on(a).
    if (!puvodni) {
      const shoda = krok.clenove.find((c) => normalizuj(c.jmeno) === normalizuj(jmeno));
      if (shoda) {
        setNavrat({ clen: shoda, duplicitni: true });
        return;
      }
    }
    setNavrat(null);
    setPracuji(true);
    setChyba(null);
    const { data, error } = puvodni
      ? await supabase.rpc("prevzit_clena", { p_kod: krok.kod, p_puvodni: puvodni.user_id })
      : await supabase.rpc("vstoupit_do_kosiku", { p_kod: krok.kod, p_jmeno: jmeno, p_postavicka: postavicka });
    setPracuji(false);
    if (error || !data) {
      setChyba("Do košíku se nepodařilo vstoupit. Zkus to prosím znovu.");
      return;
    }
    // Vybraný vzhled uložit k nově vzniklému členovi (při návratu pod jménem zůstane jeho dřívější).
    if (!puvodni) await nastavitTema(tema);
    onOtevrit(data as string);
  }

  async function zalozit(e: React.FormEvent) {
    e.preventDefault();
    setPracuji(true);
    setChyba(null);
    const chybaPrihlaseni = await zajistitPrihlaseni();
    if (chybaPrihlaseni) {
      setPracuji(false);
      setChyba(chybaPrihlaseni);
      return;
    }
    const { data: id, error } = await supabase.rpc("zalozit_kosik", {
      p_nazev: nazevKosiku.trim() || "Doma",
      p_jmeno: jmeno,
      p_ikona: ikona,
      p_postavicka: postavicka,
    });
    if (error || !id) {
      setPracuji(false);
      setChyba("Košík se nepodařilo založit. Zkus to prosím znovu.");
      return;
    }
    await nastavitTema(tema);
    const { data: dom } = await supabase.from("domacnosti").select("nazev, kod_pozvanky").eq("id", id).single();
    setPracuji(false);
    jdi({ k: "hotovo", domacnostId: id as string, nazev: dom?.nazev ?? nazevKosiku, kod: dom?.kod_pozvanky ?? "", ikona });
  }

  const zpet = (
    <button type="button" onClick={() => jdi({ k: "start" })} className="mb-4 text-sm font-semibold text-tlumena">
      ← Zpět
    </button>
  );

  return (
    <main
      className={`flex flex-1 flex-col items-center overflow-x-hidden px-5 pt-[max(env(safe-area-inset-top),1.5rem)] pb-[max(env(safe-area-inset-bottom),2rem)] ${
        krok.k === "start" ? "justify-center" : ""
      }`}
    >
      {krok.k === "start" ? (
        <div className="relative z-[1] flex w-full max-w-sm flex-col items-center">
          <Postavicky className={`w-full ${ulozeny ? "max-w-[260px]" : "max-w-[400px]"}`} />
          <div className="mt-3 flex flex-col items-center text-center">
            <Logo velke={!ulozeny} />
            {!ulozeny && (
              <p className="mt-3 max-w-[19rem] text-[1.05rem] leading-snug text-tlumena">
                Aby se z obchodu nosilo všechno, pro co se šlo. Ne jen to, na co si kdo vzpomene.
              </p>
            )}
          </div>
        </div>
      ) : (
        // Na dalších krocích jen malá hlavička, ať klávesnice nepřekryje formulář.
        <div className="relative z-[1] flex w-full max-w-sm items-center justify-between">
          <Logo />
          <Postavicky className="w-36" />
        </div>
      )}

      <div
        key={`${krok.k}-${cast}`}
        className={`relative z-[1] w-full max-w-sm ${krok.k === "start" ? (ulozeny ? "mt-5" : "mt-8") : "mt-4"} ${
          smer === "vpred" ? "p-vpred" : smer === "zpet" ? "p-zpet" : ""
        }`}
      >
        {krok.k === "start" && (
          <div className="flex flex-col gap-3">
            {ulozeny && <KartaKosiku kosik={ulozeny} onOtevrit={() => onOtevrit(ulozeny.domacnostId)} />}
            {pozvankaJinam && (
              <p className="rounded-2xl bg-akcent-svetle px-4 py-3 text-sm text-inkoust">
                Máš pozvánku do jiného košíku (kód {formatKod(kodZOdkazu!)}).
              </p>
            )}
            {ulozeny ? (
              <button type="button" onClick={() => setPotvrditJiny(true)} className="py-2 text-sm font-semibold text-tlumena underline">
                Připojit se k jinému košíku
              </button>
            ) : (
              <>
                <Tlacitko className="py-4 text-lg" onClick={() => jdi({ k: "novy" })}>
                  Založit nový košík
                </Tlacitko>
                <Tlacitko varianta="vedlejsi" className="py-4 text-lg" onClick={() => jdi({ k: "kod" })}>
                  Mám kód od někoho
                </Tlacitko>
                <p className="mt-1 text-center text-sm text-tlumena">Bez registrace, e-mailu a hesla. Stačí jméno.</p>
              </>
            )}
          </div>
        )}

        {krok.k === "kod" && (
          <Karta>
            {zpet}
            <form onSubmit={overitKod} className="flex flex-col">
              <label className="text-lg font-extrabold" htmlFor="kod">
                Kód košíku
              </label>
              <div key={zatres} className={zatres ? "zatres" : undefined}>
                <Pole
                  id="kod"
                  autoFocus={!kodZOdkazu}
                  required
                  autoCapitalize="characters"
                  autoCorrect="off"
                  autoComplete="off"
                  spellCheck={false}
                  value={kod}
                  onChange={(e) => zmenaKodu(e.target.value)}
                  placeholder="ABCD-EFGH"
                  aria-invalid={!!chybaKodu}
                  className="mt-2 text-center text-2xl font-extrabold tracking-[0.15em]"
                />
              </div>
              {chybaKodu ? (
                <p className="mt-2 text-sm font-semibold text-chyba">{chybaKodu}</p>
              ) : (
                <p className="mt-2 text-sm text-tlumena">Kód ti pošle kdokoli z košíku. Najde ho v ⋯ nahoře v seznamu.</p>
              )}
              <Tlacitko type="submit" className="mt-4" disabled={pracuji || normalizujKod(kod).length < 6}>
                {pracuji ? "Hledám košík…" : "Pokračovat"}
              </Tlacitko>
              <div className="my-4 flex items-center gap-3 text-xs font-bold uppercase tracking-wider text-tlumena">
                <span className="h-px flex-1 bg-linka" />
                nebo
                <span className="h-px flex-1 bg-linka" />
              </div>
              <Tlacitko type="button" varianta="vedlejsi" onClick={() => setSkener(true)}>
                Naskenovat QR kód
              </Tlacitko>
            </form>
            {skener && <Skener onKod={naskenovano} onZavrit={() => setSkener(false)} />}
          </Karta>
        )}

        {krok.k === "kdo" && (
          <Karta>
            <HlavaKroku cislo={cast + 1} celkem={3} onZpet={() => (cast === 0 ? jdi({ k: "start" }) : naCast(cast - 1))} />

            {cast === 0 && (
              <>
                <div className="flex items-center gap-3">
                  <KosikIkona id={krok.ikona} className="h-14 w-14 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm text-tlumena">Vstupuješ do košíku</p>
                    <p className="nadpis-tecka truncate text-2xl font-extrabold tracking-tight">{krok.nazev}</p>
                  </div>
                </div>
                {krok.clenove.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <span className="text-sm text-tlumena">Uvnitř:</span>
                    {krok.clenove.map((c) => (
                      <span key={c.user_id} className="flex items-center gap-1.5 rounded-full bg-povrch-2 py-0.5 pr-3 pl-0.5 text-sm font-semibold">
                        <Postavicka id={c.postavicka} iniciala={c.iniciala} className="h-6 w-6 text-xs" />
                        {c.jmeno}
                      </span>
                    ))}
                  </div>
                )}
                <form onSubmit={dalsiZaJmenem} className="mt-6 flex flex-col">
                  <label className="text-lg font-extrabold" htmlFor="jmeno">
                    Jak ti říkat?
                  </label>
                  <Pole
                    id="jmeno"
                    className="mt-2"
                    autoFocus
                    autoComplete="given-name"
                    value={jmeno}
                    onChange={(e) => {
                      setJmeno(e.target.value);
                      setRada(null);
                    }}
                    placeholder="Tvoje jméno"
                  />
                  {rada ? (
                    <p className="mt-1.5 text-sm font-semibold text-akcent">{rada}</p>
                  ) : (
                    <p className="mt-1.5 text-sm text-tlumena">Takhle tě uvidí ostatní v košíku.</p>
                  )}
                  <Tlacitko type="submit" className="mt-6 py-4 text-lg" disabled={pracuji || !jmeno.trim()}>
                    Další
                  </Tlacitko>
                </form>
                {krok.clenove.length > 0 && (
                  <div className="mt-4 text-center">
                    {!ukazJmena ? (
                      <button type="button" onClick={() => setUkazJmena(true)} className="text-sm font-semibold text-tlumena underline">
                        Už tu máš jméno? Vrať se pod ním
                      </button>
                    ) : (
                      <div className="rounded-2xl bg-povrch-2 p-3 text-left">
                        <p className="text-sm font-bold">Kdo jsi?</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {krok.clenove.map((c) => (
                            <button
                              key={c.user_id}
                              type="button"
                              disabled={pracuji}
                              onClick={() => setNavrat({ clen: c, duplicitni: false })}
                              className="flex items-center gap-2 rounded-full bg-povrch py-1 pr-4 pl-1 font-semibold ring-1 ring-linka active:bg-linka"
                            >
                              <Postavicka id={c.postavicka} iniciala={c.iniciala} className="h-8 w-8 text-sm" />
                              {c.jmeno}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}

            {cast === 1 && (
              <>
                <p className="text-lg font-extrabold">Vyber si postavičku</p>
                <p className="mt-1 text-sm text-tlumena">Bude u tebe v košíku, ať ostatní hned vidí, kdo co přidal.</p>
                <VyberPostavicky velke vybrana={postavicka} onVyber={setPostavicka} />
                <Tlacitko className="mt-6 py-4 text-lg" onClick={() => naCast(2)}>
                  Další
                </Tlacitko>
              </>
            )}

            {cast === 2 && (
              <>
                <p className="text-lg font-extrabold">Vyber si vzhled</p>
                <p className="mt-1 text-sm text-tlumena">Jen pro tebe, ostatní v košíku můžou mít jiný. Změníš ho kdykoli v ⋯.</p>
                <VyberTematu bezNadpisu vybrane={tema} onVyber={nastavitTema} />
                <Tlacitko className="mt-6 py-4 text-lg" disabled={pracuji} onClick={() => vstoupit(null)}>
                  {pracuji ? "Chvilku…" : "Vstoupit do košíku"}
                </Tlacitko>
              </>
            )}

            {navrat && (
              <Potvrzeni
                titulek={navrat.duplicitni ? `${navrat.clen.jmeno} už v košíku je. Jsi to ty?` : `Vrátit se jako ${navrat.clen.jmeno}?`}
                text={`Tenhle telefon převezme jméno i přidané položky. Na druhém telefonu se pak ${navrat.clen.jmeno} z košíku odpojí.`}
                potvrdit={`Ano, jsem ${navrat.clen.jmeno}`}
                zrusit={navrat.duplicitni ? "Ne, jsem někdo jiný" : "Zrušit"}
                onPotvrdit={() => vstoupit(null, navrat.clen)}
                onZrusit={() => {
                  if (navrat.duplicitni) setRada(`Přidej ke jménu něco navíc, třeba ${navrat.clen.jmeno} 2 nebo přezdívku.`);
                  setNavrat(null);
                }}
              >
                <Postavicka id={navrat.clen.postavicka} iniciala={navrat.clen.iniciala} className="mb-3 h-14 w-14 text-xl" />
              </Potvrzeni>
            )}
          </Karta>
        )}

        {krok.k === "novy" && (
          <Karta>
            <HlavaKroku cislo={cast + 1} celkem={5} onZpet={() => (cast === 0 ? jdi({ k: "start" }) : naCast(cast - 1))} />
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!jmeno.trim()) return;
                if (cast < 4) naCast(cast + 1);
                else zalozit(e);
              }}
              className="flex flex-col"
            >
              {cast === 0 && (
                <>
                  <label className="text-lg font-extrabold" htmlFor="jmeno-novy">
                    Jak ti říkat?
                  </label>
                  <Pole
                    id="jmeno-novy"
                    className="mt-2"
                    required
                    autoFocus
                    autoComplete="given-name"
                    value={jmeno}
                    onChange={(e) => setJmeno(e.target.value)}
                    placeholder="Tvoje jméno"
                  />
                  <p className="mt-1.5 text-sm text-tlumena">Takhle tě uvidí ostatní v košíku.</p>
                </>
              )}

              {cast === 1 && (
                <>
                  <p className="text-lg font-extrabold">Vyber si postavičku</p>
                  <p className="mt-1 text-sm text-tlumena">Bude u tebe v košíku, ať ostatní hned vidí, kdo co přidal.</p>
                  <VyberPostavicky velke vybrana={postavicka} onVyber={setPostavicka} />
                </>
              )}

              {cast === 2 && (
                <>
                  <p className="text-lg font-extrabold">Vyber si vzhled</p>
                  <p className="mt-1 text-sm text-tlumena">Jen pro tebe, ostatní v košíku můžou mít jiný. Změníš ho kdykoli v ⋯.</p>
                  <VyberTematu bezNadpisu vybrane={tema} onVyber={nastavitTema} />
                </>
              )}

              {cast === 3 && (
                <>
                  <label className="text-lg font-extrabold" htmlFor="nazev">
                    Jak se košík bude jmenovat?
                  </label>
                  <Pole
                    id="nazev"
                    className="mt-2"
                    autoFocus
                    value={nazevKosiku}
                    onChange={(e) => setNazevKosiku(e.target.value)}
                    placeholder="Doma"
                  />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {NAVRHY_NAZVU.map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setNazevKosiku(n)}
                        className={`rounded-full px-3 py-1.5 text-sm font-semibold transition-colors ${
                          nazevKosiku === n ? "bg-akcent text-na-akcentu" : "bg-povrch-2 text-inkoust active:bg-linka"
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </>
              )}

              {cast === 4 && (
                <>
                  <p className="text-lg font-extrabold">Vyber obrázek košíku</p>
                  <p className="mt-1 text-sm text-tlumena">Uvidí ho všichni v košíku.</p>
                  <div className="mt-3 grid grid-cols-5 gap-2">
                    {IKONY_KOSIKU.map((i) => (
                      <button
                        key={i.id}
                        type="button"
                        aria-label={i.nazev}
                        aria-pressed={ikona === i.id}
                        onClick={() => setIkona(i.id)}
                        className={`aspect-square rounded-2xl p-1 transition-all ${
                          ikona === i.id ? "bg-akcent-svetle ring-2 ring-akcent" : "bg-povrch-2 active:scale-95"
                        }`}
                      >
                        <KosikIkona id={i.id} className="h-full w-full" />
                      </button>
                    ))}
                  </div>
                </>
              )}

              <Tlacitko type="submit" className="mt-6 py-4 text-lg" disabled={pracuji || !jmeno.trim()}>
                {cast < 4 ? "Další" : pracuji ? "Zakládám…" : "Založit košík"}
              </Tlacitko>
            </form>
          </Karta>
        )}

        {krok.k === "hotovo" && (
          <Karta>
            <div className="relative">
              <Konfety />
              <KosikIkona id={krok.ikona} className="oslava mx-auto h-24 w-24" />
            </div>
            <p className="mt-2 text-center text-2xl font-extrabold tracking-tight">Košík je připravený 🎉</p>
            <p className="mt-2 text-center text-tlumena">
              Pošli ostatním odkaz. Otevřou ho, napíšou jméno a jsou v košíku s tebou.
            </p>
            <div className="mt-4">
              <KodKosiku kod={krok.kod} />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Tlacitko varianta="vedlejsi" onClick={() => sdiletPozvanku(krok.nazev, krok.kod)}>
                Poslat odkaz
              </Tlacitko>
              <Tlacitko varianta="vedlejsi" onClick={() => setQr(true)}>
                Ukázat QR
              </Tlacitko>
            </div>
            <Tlacitko className="mt-3 w-full py-4 text-lg" onClick={() => onOtevrit(krok.domacnostId)}>
              Otevřít košík
            </Tlacitko>
            <p className="mt-3 text-center text-sm text-tlumena">Kód a pozvánku najdeš kdykoli v ⋯ nahoře v seznamu.</p>
            {qr && <QrPozvanka nazev={krok.nazev} kod={krok.kod} onZavrit={() => setQr(false)} />}
          </Karta>
        )}

        {potvrditJiny && ulozeny && (
          <Potvrzeni
            titulek="Připojit se k jinému košíku?"
            text={
              <>
                Košík „{ulozeny.nazev}“ z tohoto telefonu odpojíme. Kdykoli se do něj vrátíš kódem{" "}
                <strong className="text-inkoust">{formatKod(ulozeny.kod)}</strong>.
              </>
            }
            potvrdit="Odpojit a zadat nový kód"
            onPotvrdit={jinyKosik}
            onZrusit={() => setPotvrditJiny(false)}
          >
            <KosikIkona id={ulozeny.ikona} className="mb-2 h-14 w-14" />
          </Potvrzeni>
        )}

        {chyba && <p className="mt-3 text-center text-sm text-chyba">{chyba}</p>}
      </div>
    </main>
  );
}

// Hlavička kroku při zakládání a vstupu: Zpět, „Krok 2 z 5“ a pruh s dílky.
function HlavaKroku({ cislo, celkem, onZpet }: { cislo: number; celkem: number; onZpet: () => void }) {
  return (
    <div className="mb-5">
      <div className="flex items-center justify-between">
        <button type="button" onClick={onZpet} className="-ml-1 rounded-full px-1 py-1 text-sm font-semibold text-tlumena active:bg-povrch-2">
          ← Zpět
        </button>
        <span className="text-sm font-bold text-tlumena">
          Krok {cislo} z {celkem}
        </span>
      </div>
      <div className="mt-2 flex gap-1" aria-hidden>
        {Array.from({ length: celkem }, (_, i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${i < cislo ? "bg-akcent" : "bg-povrch-2"}`} />
        ))}
      </div>
    </div>
  );
}
