"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { formatKod } from "@/lib/kosik";
import { pouzitJazyk, t, zjistitJazyk, type Jazyk } from "@/lib/preklad";
import { JazykKontext } from "@/lib/jazyk-kontext";
import { zahoditFrontuKosiku } from "@/lib/fronta";
import { odebrat, precist, zapsat } from "@/lib/uloziste";
import { jeIOS, jeNaPlose, nastavitStartAdresu, oznacitStart, startUzPouzity } from "@/lib/plocha";
import {
  KLIC_OTEVIRAT_ROVNOU,
  aktualizovatSezeni,
  clenKosiku,
  nactiKosiky,
  najitPodleKodu,
  oznacitOtevreny,
  posledniRezim,
  prepnoutNa,
  zapamatovatAktualni,
  zapomenoutKosik,
  type KosikNaTelefonu,
  type Rezim,
} from "@/lib/kosiky";
import { KLIC_TEMA, TemaKontext, platneTema, pouzitTema, type TemaId } from "@/lib/tema";
import type { StartAppky } from "./Brana";
import { KLIC_NAVOD } from "./Navod";
import NavodPlocha from "./NavodPlocha";
import Onboarding from "./Onboarding";

const KLIC_PLOCHA_NABIDNUTO = "idoslo-plocha-nabidnuto";
import Seznam from "./Seznam";
import Snih from "./Snih";

// Kód košíku z odkazu pozvánky (?kosik=KOD, starší odkazy ?pozvanka=KOD) a u přesunu ze Safari
// na plochu i člověk, za kterého pokračovat (?jako=ID, D42).
type Odkaz = { kod: string | null; jako: string | null };
function odkazZAdresy(): Odkaz {
  const url = new URL(window.location.href);
  const dotaz = url.search;
  const kod = url.searchParams.get("kosik") ?? url.searchParams.get("pozvanka");
  const jako = url.searchParams.get("jako");
  for (const p of ["kosik", "pozvanka", "jako", "app"]) url.searchParams.delete(p);
  if (dotaz) window.history.replaceState(null, "", url.pathname + url.search);
  // Appka na ploše dostává adresu z ikony pokaždé: použít ji jen poprvé.
  if (!kod || startUzPouzity(dotaz)) return { kod: null, jako: null };
  oznacitStart(dotaz);
  return { kod, jako };
}

// Přečíst jen jednou, i když React efekt spustí víckrát (adresa se po přečtení čistí).
let odkaz: Odkaz | undefined;
function odkazJednou(): Odkaz {
  if (odkaz === undefined) odkaz = odkazZAdresy();
  return odkaz;
}

type Stav =
  | { krok: "nacitam" }
  | { krok: "vitej"; kosiky: KosikNaTelefonu[]; kodZOdkazu: string | null; jako?: string | null; chyba?: string }
  | { krok: "seznam"; userId: string; clenId: string; domacnostId: string; rezim: Rezim };

export default function App({ start = null }: { start?: StartAppky } = {}) {
  const [stav, setStav] = useState<Stav>({ krok: "nacitam" });
  // Z představení: rovnou do zakládání nebo zadání kódu (jen poprvé, pak úvod normálně).
  const [startUvodu, setStartUvodu] = useState<StartAppky>(start);
  const [plocha, setPlocha] = useState<string | null | false>(false); // jméno pro návod na plochu, false = zavřeno
  // Jazyk se zjistí až v telefonu (server neví, jaký jazyk telefon má), do té doby jen košík bez textu.
  const [jazyk, setJazyk] = useState<Jazyk>("cs");
  const nastavitJazyk = useCallback((j: Jazyk) => {
    pouzitJazyk(j, true);
    setJazyk(j);
  }, []);
  const [tema, setTema] = useState<TemaId>(() => {
    try {
      return platneTema(localStorage.getItem(KLIC_TEMA));
    } catch {
      return "levandule";
    }
  });

  // Změna vzhledu: hned na celé appce, a když už je člověk v košíku, i k jeho jménu.
  const nastavitTema = useCallback(async (novy: TemaId) => {
    setTema(novy);
    pouzitTema(novy);
    const { data } = await supabase.auth.getSession();
    if (!data.session) return;
    // Člověk, ne zařízení (D57): vzhled patří jménu na všech jeho zařízeních.
    const { data: ja } = await supabase.rpc("ja");
    const uid = (ja as string | null) ?? data.session.user.id;
    await supabase.from("clenove").update({ tema: novy }).eq("user_id", uid);
  }, []);

  // Webová verze: soubory appky uložit do telefonu, ať se spustí i bez signálu (D39, jen produkce).
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);

  // Každé obnovené přihlášení si zapamatovat u jeho košíku (jinak by po přepnutí neplatilo).
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_udalost, sezeni) => aktualizovatSezeni(sezeni));
    return () => data.subscription.unsubscribe();
  }, []);

  // Otevřít košík: přepnout na jeho přihlášení, načíst čerstvé údaje a vzhled člověka.
  // Režim = Košík, nebo Úkolníček (D52); bez volby tam, kde člověk minule skončil.
  const otevrit = useCallback(async (domacnostId: string, rezim: Rezim = posledniRezim()) => {
    const k = nactiKosiky().find((x) => x.domacnostId === domacnostId);
    if (k) {
      const chyba = await prepnoutNa(k);
      if (chyba === "offline") {
        setStav({
          krok: "vitej",
          kosiky: nactiKosiky(),
          kodZOdkazu: null,
          chyba: t("Bez signálu jde otevřít jen košík, který byl otevřený naposledy."),
        });
        return;
      }
      if (chyba !== "ok") {
        // Přihlášení košíku už neplatí: zapomenout ho, ať se dá vrátit kódem a svým jménem.
        zapomenoutKosik(k.userId);
        setStav({
          krok: "vitej",
          kosiky: nactiKosiky(),
          kodZOdkazu: null,
          chyba: t("Košík „{nazev}“ se na tomhle telefonu odhlásil. Zadej jeho kód ({kod}) a vrať se pod svým jménem.", {
            nazev: k.nazev,
            kod: formatKod(k.kod),
          }),
        });
        return;
      }
    }
    const aktualni = await zapamatovatAktualni();
    if (!aktualni) {
      // Bez signálu: otevřít košík z telefonu, seznam se ukáže z uloženého stavu (D39).
      if (k) {
        oznacitOtevreny(k.userId);
        setStav({ krok: "seznam", userId: k.userId, clenId: clenKosiku(k), domacnostId: k.domacnostId, rezim });
      }
      return;
    }
    const { data: clen } = await supabase.from("clenove").select("tema").eq("user_id", clenKosiku(aktualni)).maybeSingle();
    if (clen?.tema) {
      const vzhled = platneTema(clen.tema);
      setTema(vzhled);
      pouzitTema(vzhled);
    }
    oznacitOtevreny(aktualni.userId);
    setStav({ krok: "seznam", userId: aktualni.userId, clenId: clenKosiku(aktualni), domacnostId: aktualni.domacnostId, rezim });
  }, []);

  // Úvodní obrazovka se všemi košíky na telefonu (D30): u každého volba Košík / Úkolníček (D52).
  // S přeskočeným úvodem (D51) rovnou do posledního košíku a tam, kde člověk minule skončil.
  const nactiUvod = useCallback(
    async (kodZOdkazu: string | null, ukazatUvod = false, jako: string | null = null) => {
      // Košík aktuálního přihlášení (i ten z doby před víc košíky) si zapamatovat.
      await zapamatovatAktualni();
      const kosiky = nactiKosiky();
      // Odkaz na košík, který už na telefonu je: rovnou ho otevřít.
      const znamy = kodZOdkazu ? najitPodleKodu(kodZOdkazu) : undefined;
      if (znamy) return otevrit(znamy.domacnostId);
      let rovnou = false;
      try {
        rovnou = localStorage.getItem(KLIC_OTEVIRAT_ROVNOU) === "1";
      } catch {}
      if (rovnou && !kodZOdkazu && !ukazatUvod && kosiky.length > 0) return otevrit(kosiky[0].domacnostId);
      setStav({ krok: "vitej", kosiky, kodZOdkazu, jako });
    },
    [otevrit],
  );

  useEffect(() => {
    const { kod, jako } = odkazJednou();
    // Mimo tělo efektu, ať se stav nenastavuje synchronně.
    const casovac = setTimeout(() => {
      const j = zjistitJazyk();
      pouzitJazyk(j);
      setJazyk(j);
      nactiUvod(kod, false, jako);
    }, 0);
    return () => clearTimeout(casovac);
  }, [nactiUvod]);

  // iPhone v Safari (D42): adresa a manifest nesou otevřený košík a člověka, ať appka přidaná
  // na plochu (vlastní úložiště) rovnou nabídne „Pokračovat jako …“. Jednou nabídnout návod na plochu,
  // až po úvodním návodu appky.
  const otevrenyUserId = stav.krok === "seznam" ? stav.clenId : null;
  const otevrenaDomacnost = stav.krok === "seznam" ? stav.domacnostId : null;
  useEffect(() => {
    if (!otevrenyUserId || !jeIOS() || jeNaPlose()) return;
    const k = nactiKosiky().find((x) => x.domacnostId === otevrenaDomacnost);
    if (k) nastavitStartAdresu(k.kod, otevrenyUserId);
    if (precist(KLIC_PLOCHA_NABIDNUTO, false)) return;
    const jmeno = k?.clenove.find((c) => c.user_id === otevrenyUserId)?.jmeno ?? null;
    const kontrola = setInterval(() => {
      if (!precist(KLIC_NAVOD, false)) return;
      clearInterval(kontrola);
      zapsat(KLIC_PLOCHA_NABIDNUTO, true);
      setPlocha(jmeno);
    }, 1500);
    return () => clearInterval(kontrola);
  }, [otevrenyUserId, otevrenaDomacnost]);

  // Smazat vlastní účet (D40): jméno a přihlášení v košíku, a byl-li člověk poslední, celý košík.
  // Vrací text chyby, nebo null.
  const smazatUcet = useCallback(async (domacnostId: string): Promise<string | null> => {
    const { data } = await supabase.auth.getSession();
    const uid = data.session?.user.id;
    const { error } = await supabase.rpc("smazat_me");
    if (error) return t("Účet se nepodařilo smazat. Zkontroluj připojení a zkus to znovu.");
    await supabase.auth.signOut({ scope: "local" }).catch(() => {});
    if (uid) zapomenoutKosik(uid);
    zahoditFrontuKosiku(domacnostId);
    odebrat(`idoslo-kosik-${domacnostId}`);
    return null;
  }, []);

  // Odpojit košík z telefonu: zrušit jeho přihlášení a zapomenout ho, ostatní košíky zůstanou.
  // Na ostatních zařízeních téhož člověka zůstane v košíku (D57).
  const odpojit = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    const uid = data.session?.user.id;
    await supabase.rpc("odpojit_zarizeni").then(
      () => {},
      () => {},
    );
    await supabase.auth.signOut({ scope: "local" });
    if (uid) zapomenoutKosik(uid);
  }, []);

  let obsah: React.ReactNode;
  if (stav.krok === "nacitam") {
    obsah = (
      <main className="flex flex-1 items-center justify-center" aria-busy>
        <span className="animate-pulse text-4xl" aria-hidden>
          🧺
        </span>
      </main>
    );
  } else if (stav.krok === "vitej") {
    obsah = (
      <Onboarding
        key={stav.chyba ?? "uvod"}
        kosiky={stav.kosiky}
        kodZOdkazu={stav.kodZOdkazu}
        jako={stav.jako ?? null}
        start={startUvodu}
        onStartPouzit={() => setStartUvodu(null)}
        chyba={stav.chyba}
        onOtevrit={otevrit}
      />
    );
  } else {
    obsah = (
      <Seznam
        key={stav.domacnostId}
        userId={stav.userId}
        clenId={stav.clenId}
        domacnostId={stav.domacnostId}
        rezimStart={stav.rezim}
        onOdpojit={async () => {
          await odpojit();
          await nactiUvod(null, true);
        }}
        onUvod={() => nactiUvod(null, true)}
        onPlocha={(jmeno) => setPlocha(jmeno)}
        onSmazatUcet={async () => {
          const chyba = await smazatUcet(stav.domacnostId);
          if (!chyba) await nactiUvod(null, true);
          return chyba;
        }}
      />
    );
  }

  return (
    <JazykKontext.Provider value={{ jazyk, nastavit: nastavitJazyk }}>
      <TemaKontext.Provider value={{ tema, nastavit: nastavitTema }}>
        {obsah}
        {/* Sněžení (D48): po spuštění a na úvodu hustě, v seznamu jen trochu */}
        <Snih husto={stav.krok !== "seznam"} />
        {plocha !== false && <NavodPlocha jmeno={plocha} onZavrit={() => setPlocha(false)} />}
      </TemaKontext.Provider>
    </JazykKontext.Provider>
  );
}
