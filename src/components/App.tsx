"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { formatKod } from "@/lib/kosik";
import { pouzitJazyk, t, zjistitJazyk, type Jazyk } from "@/lib/preklad";
import { JazykKontext } from "@/lib/jazyk-kontext";
import { zahoditFrontuKosiku } from "@/lib/fronta";
import { odebrat } from "@/lib/uloziste";
import {
  KLIC_OTEVIRAT_ROVNOU,
  aktualizovatSezeni,
  nactiKosiky,
  najitPodleKodu,
  oznacitOtevreny,
  prepnoutNa,
  zapamatovatAktualni,
  zapomenoutKosik,
  type KosikNaTelefonu,
} from "@/lib/kosiky";
import { KLIC_TEMA, TemaKontext, platneTema, pouzitTema, type TemaId } from "@/lib/tema";
import Onboarding from "./Onboarding";
import Seznam from "./Seznam";

// Kód košíku z odkazu pozvánky (?kosik=KOD, starší odkazy ?pozvanka=KOD).
function kodZAdresy(): string | null {
  const url = new URL(window.location.href);
  const kod = url.searchParams.get("kosik") ?? url.searchParams.get("pozvanka");
  if (kod) {
    url.searchParams.delete("kosik");
    url.searchParams.delete("pozvanka");
    window.history.replaceState(null, "", url.pathname + url.search);
  }
  return kod;
}

// Přečíst jen jednou, i když React efekt spustí víckrát (adresa se po přečtení čistí).
let kodOdkazu: string | null | undefined;
function kodZOdkazuJednou(): string | null {
  if (kodOdkazu === undefined) kodOdkazu = kodZAdresy();
  return kodOdkazu;
}

type Stav =
  | { krok: "nacitam" }
  | { krok: "vitej"; kosiky: KosikNaTelefonu[]; kodZOdkazu: string | null; chyba?: string }
  | { krok: "seznam"; userId: string; domacnostId: string };

export default function App() {
  const [stav, setStav] = useState<Stav>({ krok: "nacitam" });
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
    const uid = data.session?.user.id;
    if (uid) await supabase.from("clenove").update({ tema: novy }).eq("user_id", uid);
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
  const otevrit = useCallback(async (domacnostId: string) => {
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
        setStav({ krok: "seznam", userId: k.userId, domacnostId: k.domacnostId });
      }
      return;
    }
    const { data: clen } = await supabase.from("clenove").select("tema").eq("user_id", aktualni.userId).maybeSingle();
    if (clen?.tema) {
      const vzhled = platneTema(clen.tema);
      setTema(vzhled);
      pouzitTema(vzhled);
    }
    oznacitOtevreny(aktualni.userId);
    setStav({ krok: "seznam", userId: aktualni.userId, domacnostId: aktualni.domacnostId });
  }, []);

  // Úvodní obrazovka se všemi košíky na telefonu (D30). Rovnou do košíku jen když si to člověk zapne.
  const nactiUvod = useCallback(
    async (kodZOdkazu: string | null, ukazatUvod = false) => {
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
      setStav({ krok: "vitej", kosiky, kodZOdkazu });
    },
    [otevrit],
  );

  useEffect(() => {
    const kod = kodZOdkazuJednou();
    // Mimo tělo efektu, ať se stav nenastavuje synchronně.
    const casovac = setTimeout(() => {
      const j = zjistitJazyk();
      pouzitJazyk(j);
      setJazyk(j);
      nactiUvod(kod);
    }, 0);
    return () => clearTimeout(casovac);
  }, [nactiUvod]);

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
  const odpojit = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    const uid = data.session?.user.id;
    await supabase.auth.signOut();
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
        chyba={stav.chyba}
        onOtevrit={otevrit}
      />
    );
  } else {
    obsah = (
      <Seznam
        key={stav.domacnostId}
        userId={stav.userId}
        domacnostId={stav.domacnostId}
        onOdpojit={async () => {
          await odpojit();
          await nactiUvod(null, true);
        }}
        onUvod={() => nactiUvod(null, true)}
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
      <TemaKontext.Provider value={{ tema, nastavit: nastavitTema }}>{obsah}</TemaKontext.Provider>
    </JazykKontext.Provider>
  );
}
