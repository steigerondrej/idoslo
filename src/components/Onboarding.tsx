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
import KosikIkona, { IKONY_KOSIKU, VYCHOZI_IKONA } from "./KosikIkona";
import Postavicky from "./Postavicky";
import { KodKosiku, Konfety, QrPozvanka } from "./Pozvanka";
import Skener from "./Skener";
import Postavicka, { POSTAVICKY, volnaPostavicka } from "./Postavicka";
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
  const [chyba, setChyba] = useState<string | null>(null);
  const [pracuji, setPracuji] = useState(false);

  function jdi(k: Krok) {
    setChyba(null);
    setKrok(k);
  }

  async function jinyKosik() {
    if (ulozeny) {
      const ok = window.confirm(
        `Košík „${ulozeny.nazev}“ odpojíme z tohoto telefonu. Kdykoli se do něj vrátíš jeho kódem ${formatKod(ulozeny.kod)}.`,
      );
      if (!ok) return;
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
      className={`flex flex-1 flex-col items-center px-5 pt-[max(env(safe-area-inset-top),1.5rem)] pb-[max(env(safe-area-inset-bottom),2rem)] ${
        krok.k === "start" ? "justify-center" : ""
      }`}
    >
      {krok.k === "start" ? (
        <div className="flex w-full max-w-sm flex-col items-center">
          <Postavicky className="w-full max-w-[400px]" />
          <div className="mt-3 flex flex-col items-center text-center">
            <Logo velke />
            <p className="mt-3 max-w-[19rem] text-[1.05rem] leading-snug text-tlumena">
              Aby se z obchodu nosilo všechno, pro co se šlo. Ne jen to, na co si kdo vzpomene.
            </p>
          </div>
        </div>
      ) : (
        // Na dalších krocích jen malá hlavička, ať klávesnice nepřekryje formulář.
        <div className="flex w-full max-w-sm items-center justify-between">
          <Logo />
          <Postavicky className="w-36" />
        </div>
      )}

      <div className={`w-full max-w-sm ${krok.k === "start" ? "mt-8" : "mt-4"}`}>
        {krok.k === "start" && (
          <div className="flex flex-col gap-3">
            {ulozeny && (
              <Karta>
                <div className="flex items-center gap-3">
                  <KosikIkona id={ulozeny.ikona} className="h-16 w-16 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-tlumena">Tvůj košík</p>
                    <p className="truncate text-2xl font-extrabold tracking-tight">{ulozeny.nazev}</p>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {ulozeny.clenove.map((c) => (
                    <span key={c.user_id} className="flex items-center gap-1.5 rounded-full bg-akcent-svetle py-0.5 pr-3 pl-0.5 text-sm font-bold text-akcent">
                      <Postavicka id={c.postavicka} iniciala={c.iniciala} className="h-7 w-7 bg-povrch text-xs" />
                      {c.jmeno}
                    </span>
                  ))}
                </div>
                <Tlacitko className="mt-5 w-full" onClick={() => onOtevrit(ulozeny.domacnostId)}>
                  Otevřít košík
                </Tlacitko>
              </Karta>
            )}
            {pozvankaJinam && (
              <p className="rounded-2xl bg-akcent-svetle px-4 py-3 text-sm text-inkoust">
                Máš pozvánku do jiného košíku (kód {formatKod(kodZOdkazu!)}).
              </p>
            )}
            {ulozeny ? (
              <button type="button" onClick={jinyKosik} className="py-2 text-sm font-semibold text-tlumena underline">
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
                <p className="mt-2 text-sm text-tlumena">Kód ti pošle kdokoli z košíku. Najde ho v menu košíku.</p>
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
            {zpet}
            <div className="flex items-center gap-3">
              <KosikIkona id={krok.ikona} className="h-14 w-14 shrink-0" />
              <div className="min-w-0">
                <p className="text-sm text-tlumena">Vstupuješ do košíku</p>
                <p className="truncate text-2xl font-extrabold tracking-tight">{krok.nazev}</p>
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

            <form onSubmit={(e) => vstoupit(e)} className="mt-6 flex flex-col">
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
              <VyberPostavicky vybrana={postavicka} onVyber={setPostavicka} />
              <Tlacitko type="submit" className="mt-6 py-4 text-lg" disabled={pracuji || !jmeno.trim()}>
                {pracuji ? "Chvilku…" : "Vstoupit do košíku"}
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
            {zpet}
            <form onSubmit={zalozit} className="flex flex-col">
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
              <VyberPostavicky vybrana={postavicka} onVyber={setPostavicka} />

              <label className="mt-6 text-lg font-extrabold" htmlFor="nazev">
                Jak se košík bude jmenovat?
              </label>
              <Pole
                id="nazev"
                className="mt-2"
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
                      nazevKosiku === n ? "bg-akcent text-white" : "bg-povrch-2 text-inkoust active:bg-linka"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>

              <p className="mt-6 text-lg font-extrabold">Vyber obrázek košíku</p>
              <div className="mt-2 grid grid-cols-5 gap-2">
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

              <Tlacitko type="submit" className="mt-6 py-4 text-lg" disabled={pracuji || !jmeno.trim()}>
                {pracuji ? "Zakládám…" : "Založit košík"}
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
            <p className="mt-3 text-center text-sm text-tlumena">Kód a pozvánku najdeš kdykoli v menu košíku.</p>
            {qr && <QrPozvanka nazev={krok.nazev} kod={krok.kod} onZavrit={() => setQr(false)} />}
          </Karta>
        )}

        {chyba && <p className="mt-3 text-center text-sm text-chyba">{chyba}</p>}
      </div>
    </main>
  );
}

function VyberPostavicky({ vybrana, onVyber }: { vybrana: string; onVyber: (id: string) => void }) {
  return (
    <div className="mt-4">
      <p className="text-sm font-bold">Vyber si postavičku</p>
      <div className="-mx-1 mt-2 flex gap-2 overflow-x-auto px-1 pb-1">
        {POSTAVICKY.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-label={p.nazev}
            aria-pressed={vybrana === p.id}
            onClick={() => onVyber(p.id)}
            className={`shrink-0 rounded-full p-0.5 transition-all ${vybrana === p.id ? "ring-2 ring-akcent" : "active:scale-95"}`}
          >
            <Postavicka id={p.id} className="h-12 w-12" />
          </button>
        ))}
      </div>
    </div>
  );
}
