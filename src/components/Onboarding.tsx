"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  formatKod,
  normalizujKod,
  sdiletPozvanku,
  zajistitPrihlaseni,
} from "@/lib/kosik";
import { najitPodleKodu, uvolnitPrihlaseni, type KosikNaTelefonu, type Rezim } from "@/lib/kosiky";
import KosikIkona, { IKONY_KOSIKU, VYCHOZI_IKONA } from "./KosikIkona";
import Postavicky from "./Postavicky";
import { KodKosiku, Konfety, QrPozvanka } from "./Pozvanka";
import Skener from "./Skener";
import VyberTematu from "./VyberTematu";
import { useTema } from "@/lib/tema";
import Postavicka, { POSTAVICKY, VyberPostavicky, volnaPostavicka } from "./Postavicka";
import { Karta, Logo, Pole, Potvrzeni, Tlacitko } from "./ui";
import { normalizuj } from "@/lib/text";
import { aktualniJazyk, t } from "@/lib/preklad";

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

type Clen = KosikNaTelefonu["clenove"][number];

const VYCHOZI_OBLIBENE = ["Mléko", "Rohlíky", "Chléb", "Vejce", "Máslo", "Banány", "Jogurt", "Sýr", "Rajčata", "Toaletní papír"];
const VYCHOZI_OBLIBENE_EN = ["Milk", "Bread", "Eggs", "Butter", "Bananas", "Yogurt", "Cheese", "Tomatoes", "Coffee", "Toilet paper"];
type Krok =
  | { k: "start" }
  | { k: "kod" }
  | { k: "kdo"; kod: string; nazev: string; ikona: string | null; clenove: Clen[] }
  | { k: "novy" }
  | { k: "hotovo"; domacnostId: string; nazev: string; kod: string; ikona: string };

export default function Onboarding({
  kosiky,
  kodZOdkazu,
  jako = null,
  start = null,
  onStartPouzit,
  chyba: chybaZvenku,
  onOtevrit,
}: {
  kosiky: KosikNaTelefonu[];
  kodZOdkazu: string | null;
  jako?: string | null; // přesun ze Safari na plochu: za koho pokračovat (D42)
  start?: "kod" | "novy" | null; // z představení rovnou do zadání kódu nebo zakládání
  onStartPouzit?: () => void;
  chyba?: string;
  onOtevrit: (domacnostId: string, rezim?: Rezim) => void;
}) {
  const maKosiky = kosiky.length > 0;
  const [krok, setKrok] = useState<Krok>(() =>
    kodZOdkazu || start === "kod" ? { k: "kod" } : start === "novy" ? { k: "novy" } : { k: "start" },
  );
  // Start z představení platí jen jednou: Zpět pak vede na normální úvod appky.
  useEffect(() => {
    if (start) onStartPouzit?.();
  }, [start, onStartPouzit]);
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
  const [navrat, setNavrat] = useState<{ clen: Clen; duplicitni: boolean; presun?: boolean } | null>(null);
  const [rada, setRada] = useState<string | null>(null);
  const { tema, nastavit: nastavitTema } = useTema();
  const [chyba, setChyba] = useState<string | null>(chybaZvenku ?? null);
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

  // Ověří kód košíku. Tiše = při psaní: když kód nesedí, nic nehlásí (člověk možná ještě píše).
  const overit = useCallback(async (zadany: string, tiche = false) => {
    if (overuji.current) return;
    overuji.current = true;
    // Kód košíku, který už na telefonu je: rovnou ho otevřít.
    const znamy = najitPodleKodu(zadany);
    if (znamy) {
      overuji.current = false;
      onOtevrit(znamy.domacnostId);
      return;
    }
    setPracuji(true);
    setChybaKodu(null);
    // Další košík potřebuje vlastní přihlášení; to stávající zůstane uložené (D30).
    await uvolnitPrihlaseni();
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
        error ? t("Kód se nepodařilo ověřit. Zkus to prosím znovu.") : t("Tenhle kód neznáme. Zkontroluj ho, nebo si řekni o nový."),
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
    // Appka nově na ploše, košík už člověk má ze Safari: rovnou nabídnout pokračovat pod svým jménem.
    const ja = jako ? k.clenove.find((c) => c.user_id === jako) : undefined;
    if (ja) setNavrat({ clen: ja, duplicitni: false, presun: true });
  }, [onOtevrit, jako]);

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
    if (!kodZOdkazu) return;
    const t = setTimeout(() => overit(kodZOdkazu), 0);
    return () => clearTimeout(t);
  }, [kodZOdkazu, overit]);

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
      setChyba(t("Do košíku se nepodařilo vstoupit. Zkus to prosím znovu."));
      return;
    }
    // Vybraný vzhled uložit k nově vzniklému členovi (při návratu pod jménem zůstane jeho dřívější).
    if (!puvodni) await nastavitTema(tema);
    onOtevrit(data as string, "kosik");
  }

  async function zalozit(e: React.FormEvent) {
    e.preventDefault();
    setPracuji(true);
    setChyba(null);
    // Další košík potřebuje vlastní přihlášení; to stávající zůstane uložené (D30).
    await uvolnitPrihlaseni();
    const chybaPrihlaseni = await zajistitPrihlaseni();
    if (chybaPrihlaseni) {
      setPracuji(false);
      setChyba(chybaPrihlaseni);
      return;
    }
    const { data: id, error } = await supabase.rpc("zalozit_kosik", {
      p_nazev: nazevKosiku.trim() || t("Doma"),
      p_jmeno: jmeno,
      p_ikona: ikona,
      p_postavicka: postavicka,
    });
    if (error || !id) {
      setPracuji(false);
      setChyba(t("Košík se nepodařilo založit. Zkus to prosím znovu."));
      return;
    }
    await nastavitTema(tema);
    // Výchozí oblíbené pro nový košík v jazyce telefonu (pod srdíčkem, upravit jdou v ⋯ → Oblíbené).
    const vychozi = aktualniJazyk() === "en" ? VYCHOZI_OBLIBENE_EN : VYCHOZI_OBLIBENE;
    await supabase
      .from("oblibene")
      .upsert(vychozi.map((nazev, i) => ({ domacnost_id: id, nazev, poradi: i })), { onConflict: "domacnost_id,nazev", ignoreDuplicates: true });
    const { data: dom } = await supabase.from("domacnosti").select("nazev, kod_pozvanky").eq("id", id).single();
    setPracuji(false);
    jdi({ k: "hotovo", domacnostId: id as string, nazev: dom?.nazev ?? nazevKosiku, kod: dom?.kod_pozvanky ?? "", ikona });
  }

  const zpet = (
    <button type="button" onClick={() => jdi({ k: "start" })} className="mb-4 text-sm font-semibold text-tlumena">
      ← {t("Zpět")}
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
          <Postavicky className={`w-full ${maKosiky ? "max-w-[320px]" : "max-w-[400px]"}`} />
          <div className="mt-3 flex flex-col items-center text-center">
            <Logo velke={!maKosiky} />
            <p className="mt-3 max-w-[19rem] text-[1.05rem] leading-snug text-tlumena">
              {maKosiky
                ? t("Kam dneska? Do košíku, nebo do úkolníčku?")
                : t("Aby se z obchodu nosilo všechno, pro co se šlo. Ne jen to, na co si kdo vzpomene.")}
            </p>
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
        className={`relative z-[1] w-full max-w-sm ${krok.k === "start" ? (maKosiky ? "mt-5" : "mt-8") : "mt-4"} ${
          smer === "vpred" ? "p-vpred" : smer === "zpet" ? "p-zpet" : ""
        }`}
      >
        {krok.k === "start" && (
          <div className="flex flex-col gap-3">
            {/* Košíky na tomhle telefonu (D30), u každého volba Košík / Úkolníček (D52) */}
            {kosiky.map((k) => (
              <div key={k.userId} className="w-full rounded-3xl bg-povrch p-3.5 shadow-vznos ring-1 ring-linka">
                <div className="flex items-center gap-3">
                  <KosikIkona id={k.ikona} className="h-14 w-14 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="nadpis-tecka block truncate text-xl font-extrabold tracking-tight">{k.nazev}</span>
                    <span className="mt-1 flex items-center gap-1.5">
                      <span className="flex -space-x-1.5">
                        {k.clenove.slice(0, 5).map((c) => (
                          <Postavicka key={c.user_id} id={c.postavicka} iniciala={c.iniciala} className="h-6 w-6 text-[10px] ring-2 ring-povrch" />
                        ))}
                      </span>
                      <span className="truncate text-sm text-tlumena">{k.clenove.map((c) => c.jmeno).join(", ")}</span>
                    </span>
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onOtevrit(k.domacnostId, "kosik")}
                    className="tlacitko flex items-center justify-center gap-2 rounded-2xl bg-akcent py-3.5 font-bold text-na-akcentu active:bg-akcent-tmave"
                  >
                    <span className="ikona-emoji text-lg">🧺</span> {t("Košík")}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOtevrit(k.domacnostId, "ukoly")}
                    className="tlacitko flex items-center justify-center gap-2 rounded-2xl bg-povrch-2 py-3.5 font-bold active:bg-linka"
                  >
                    <span className="ikona-emoji text-lg">📝</span> {t("Úkolníček")}
                  </button>
                </div>
              </div>
            ))}
            {maKosiky ? (
              <div className="mt-1 grid grid-cols-2 gap-2">
                <Tlacitko varianta="vedlejsi" onClick={() => jdi({ k: "novy" })}>
                  + {t("Nový košík")}
                </Tlacitko>
                <Tlacitko varianta="vedlejsi" onClick={() => jdi({ k: "kod" })}>
                  {t("Mám kód")}
                </Tlacitko>
              </div>
            ) : (
              <>
                <Tlacitko className="py-4 text-lg" onClick={() => jdi({ k: "novy" })}>
                  {t("Založit nový košík")}
                </Tlacitko>
                <Tlacitko varianta="vedlejsi" className="py-4 text-lg" onClick={() => jdi({ k: "kod" })}>
                  {t("Mám kód od někoho")}
                </Tlacitko>
                <p className="mt-1 text-center text-sm text-tlumena">{t("Bez registrace, e-mailu a hesla. Stačí jméno.")}</p>
                <Link href="/soukromi" className="text-center text-xs text-tlumena underline">
                  {t("Ochrana soukromí")}
                </Link>
              </>
            )}
          </div>
        )}

        {krok.k === "kod" && (
          <Karta>
            {zpet}
            <form onSubmit={overitKod} className="flex flex-col">
              <label className="text-lg font-extrabold" htmlFor="kod">
                {t("Kód košíku")}
              </label>
              <div key={zatres} className={zatres ? "zatres" : undefined}>
                <Pole
                  id="kod"
                  zaostrit={!kodZOdkazu}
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
                <p className="mt-2 text-sm text-tlumena">{t("Kód ti pošle kdokoli z košíku. Najde ho v nastavení ⚙️ nahoře v seznamu.")}</p>
              )}
              <Tlacitko type="submit" className="mt-4" disabled={pracuji || normalizujKod(kod).length < 6}>
                {pracuji ? t("Hledám tvůj košík…") : t("Pokračovat")}
              </Tlacitko>
              <div className="my-4 flex items-center gap-3 text-xs font-bold uppercase tracking-wider text-tlumena">
                <span className="h-px flex-1 bg-linka" />
                nebo
                <span className="h-px flex-1 bg-linka" />
              </div>
              <Tlacitko type="button" varianta="vedlejsi" onClick={() => setSkener(true)}>
                {t("Naskenovat QR kód")}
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
                    <p className="text-sm text-tlumena">{t("Vstupuješ do košíku")}</p>
                    <p className="nadpis-tecka truncate text-2xl font-extrabold tracking-tight">{krok.nazev}</p>
                  </div>
                </div>
                {krok.clenove.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <span className="text-sm text-tlumena">{t("Uvnitř:")}</span>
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
                    {t("Jak ti říkat?")}
                  </label>
                  <Pole
                    id="jmeno"
                    className="mt-2"
                    zaostrit
                    autoComplete="given-name"
                    value={jmeno}
                    onChange={(e) => {
                      setJmeno(e.target.value);
                      setRada(null);
                    }}
                    placeholder={t("Tvoje jméno")}
                  />
                  {rada ? (
                    <p className="mt-1.5 text-sm font-semibold text-akcent">{rada}</p>
                  ) : (
                    <p className="mt-1.5 text-sm text-tlumena">{t("Takhle tě uvidí ostatní v košíku.")}</p>
                  )}
                  <Tlacitko type="submit" className="mt-6 py-4 text-lg" disabled={pracuji || !jmeno.trim()}>
                    {t("Další")}
                  </Tlacitko>
                </form>
                {krok.clenove.length > 0 && (
                  <div className="mt-4 text-center">
                    {!ukazJmena ? (
                      <button type="button" onClick={() => setUkazJmena(true)} className="text-sm font-semibold text-tlumena underline">
                        {t("Už tu máš jméno? Vrať se pod ním")}
                      </button>
                    ) : (
                      <div className="rounded-2xl bg-povrch-2 p-3 text-left">
                        <p className="text-sm font-bold">{t("Kdo jsi?")}</p>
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
                <p className="text-lg font-extrabold">{t("Vyber si postavičku")}</p>
                <p className="mt-1 text-sm text-tlumena">{t("Bude u tebe v košíku, ať ostatní hned vidí, kdo co přidal.")}</p>
                <VyberPostavicky velke vybrana={postavicka} onVyber={setPostavicka} />
                <Tlacitko className="mt-6 py-4 text-lg" onClick={() => naCast(2)}>
                  {t("Další")}
                </Tlacitko>
              </>
            )}

            {cast === 2 && (
              <>
                <p className="text-lg font-extrabold">{t("Vyber si vzhled")}</p>
                <p className="mt-1 text-sm text-tlumena">{t("Jen pro tebe, ostatní v košíku můžou mít jiný. Změníš ho kdykoli v nastavení ⚙️.")}</p>
                <VyberTematu bezNadpisu vybrane={tema} onVyber={nastavitTema} />
                <Tlacitko className="mt-6 py-4 text-lg" disabled={pracuji} onClick={() => vstoupit(null)}>
                  {pracuji ? t("Otevírám košík…") : t("Hurá do košíku")}
                </Tlacitko>
              </>
            )}

            {navrat && (
              <Potvrzeni
                titulek={
                  navrat.presun
                    ? t("Pokračovat jako {jmeno}?", { jmeno: navrat.clen.jmeno })
                    : navrat.duplicitni
                      ? t("{jmeno} už v košíku je. Jsi to ty?", { jmeno: navrat.clen.jmeno })
                      : t("Vrátit se jako {jmeno}?", { jmeno: navrat.clen.jmeno })
                }
                text={
                  navrat.presun
                    ? t("Appka na ploše převezme tvůj košík {nazev} z prohlížeče i se jménem a položkami.", { nazev: krok.k === "kdo" ? krok.nazev : "" })
                    : t("Tenhle telefon převezme jméno i přidané položky. Na druhém telefonu se pak {jmeno} z košíku odpojí.", { jmeno: navrat.clen.jmeno })
                }
                potvrdit={t("Ano, jsem {jmeno}", { jmeno: navrat.clen.jmeno })}
                zrusit={navrat.duplicitni ? t("Ne, jsem někdo jiný") : t("Zrušit")}
                onPotvrdit={() => vstoupit(null, navrat.clen)}
                onZrusit={() => {
                  if (navrat.duplicitni) setRada(t("Přidej ke jménu něco navíc, třeba {jmeno} 2 nebo přezdívku.", { jmeno: navrat.clen.jmeno }));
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
                    {t("Jak ti říkat?")}
                  </label>
                  <Pole
                    id="jmeno-novy"
                    className="mt-2"
                    required
                    zaostrit
                    autoComplete="given-name"
                    value={jmeno}
                    onChange={(e) => setJmeno(e.target.value)}
                    placeholder={t("Tvoje jméno")}
                  />
                  <p className="mt-1.5 text-sm text-tlumena">{t("Takhle tě uvidí ostatní v košíku.")}</p>
                </>
              )}

              {cast === 1 && (
                <>
                  <p className="text-lg font-extrabold">{t("Vyber si postavičku")}</p>
                  <p className="mt-1 text-sm text-tlumena">{t("Bude u tebe v košíku, ať ostatní hned vidí, kdo co přidal.")}</p>
                  <VyberPostavicky velke vybrana={postavicka} onVyber={setPostavicka} />
                </>
              )}

              {cast === 2 && (
                <>
                  <p className="text-lg font-extrabold">{t("Vyber si vzhled")}</p>
                  <p className="mt-1 text-sm text-tlumena">{t("Jen pro tebe, ostatní v košíku můžou mít jiný. Změníš ho kdykoli v nastavení ⚙️.")}</p>
                  <VyberTematu bezNadpisu vybrane={tema} onVyber={nastavitTema} />
                </>
              )}

              {cast === 3 && (
                <>
                  <label className="text-lg font-extrabold" htmlFor="nazev">
                    {t("Jak se košík bude jmenovat?")}
                  </label>
                  <Pole
                    id="nazev"
                    className="mt-2"
                    zaostrit
                    value={nazevKosiku}
                    onChange={(e) => setNazevKosiku(e.target.value)}
                    placeholder={t("Doma")}
                  />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {NAVRHY_NAZVU.map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setNazevKosiku(t(n))}
                        className={`rounded-full px-3 py-1.5 text-sm font-semibold transition-colors ${
                          nazevKosiku === t(n) ? "bg-akcent text-na-akcentu" : "bg-povrch-2 text-inkoust active:bg-linka"
                        }`}
                      >
                        {t(n)}
                      </button>
                    ))}
                  </div>
                </>
              )}

              {cast === 4 && (
                <>
                  <p className="text-lg font-extrabold">{t("Vyber obrázek košíku")}</p>
                  <p className="mt-1 text-sm text-tlumena">{t("Uvidí ho všichni v košíku.")}</p>
                  <div className="mt-3 grid grid-cols-5 gap-2">
                    {IKONY_KOSIKU.map((i) => (
                      <button
                        key={i.id}
                        type="button"
                        aria-label={t(i.nazev)}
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
                {cast < 4 ? t("Další") : pracuji ? t("Pletu košík…") : t("Uplést košík")}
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
            <p className="mt-2 text-center text-2xl font-extrabold tracking-tight">{t("Košík je upletený 🎉")}</p>
            <p className="mt-2 text-center text-tlumena">
              {t("Pošli ostatním odkaz. Otevřou ho, napíšou jméno a jsou v košíku s tebou.")}
            </p>
            <div className="mt-4">
              <KodKosiku kod={krok.kod} />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Tlacitko varianta="vedlejsi" onClick={() => sdiletPozvanku(krok.nazev, krok.kod)}>
                {t("Poslat odkaz")}
              </Tlacitko>
              <Tlacitko varianta="vedlejsi" onClick={() => setQr(true)}>
                {t("Ukázat QR")}
              </Tlacitko>
            </div>
            <Tlacitko className="mt-3 w-full py-4 text-lg" onClick={() => onOtevrit(krok.domacnostId, "kosik")}>
              {t("Jdeme na to")}
            </Tlacitko>
            <p className="mt-3 text-center text-sm text-tlumena">{t("Kód a pozvánku najdeš kdykoli v nastavení ⚙️ nahoře v seznamu.")}</p>
            {qr && <QrPozvanka nazev={krok.nazev} kod={krok.kod} onZavrit={() => setQr(false)} />}
          </Karta>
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
          ← {t("Zpět")}
        </button>
        <span className="text-sm font-bold text-tlumena">{t("Krok {a} z {b}", { a: cislo, b: celkem })}</span>
      </div>
      <div className="mt-2 flex gap-1" aria-hidden>
        {Array.from({ length: celkem }, (_, i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${i < cislo ? "bg-akcent" : "bg-povrch-2"}`} />
        ))}
      </div>
    </div>
  );
}
