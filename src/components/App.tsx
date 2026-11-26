"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { formatKod } from "@/lib/kosik";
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
  const [tema, setTema] = useState<TemaId>(() => {
    try {
      return platneTema(localStorage.getItem(KLIC_TEMA));
    } catch {
      return "levandule";
    }
  });

  // Změna vzhledu: hned na celé appce, a když už je člověk v košíku, i k jeho jménu.
  const nastavitTema = useCallback(async (t: TemaId) => {
    setTema(t);
    pouzitTema(t);
    const { data } = await supabase.auth.getSession();
    const uid = data.session?.user.id;
    if (uid) await supabase.from("clenove").update({ tema: t }).eq("user_id", uid);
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
      if (chyba) {
        // Přihlášení košíku už neplatí: zapomenout ho, ať se dá vrátit kódem a svým jménem.
        zapomenoutKosik(k.userId);
        setStav({
          krok: "vitej",
          kosiky: nactiKosiky(),
          kodZOdkazu: null,
          chyba: `Košík „${k.nazev}“ se na tomhle telefonu odhlásil. Zadej jeho kód (${formatKod(k.kod)}) a vrať se pod svým jménem.`,
        });
        return;
      }
    }
    const aktualni = await zapamatovatAktualni();
    if (!aktualni) return;
    const { data: clen } = await supabase.from("clenove").select("tema").eq("user_id", aktualni.userId).maybeSingle();
    if (clen?.tema) {
      const t = platneTema(clen.tema);
      setTema(t);
      pouzitTema(t);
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
    const t = setTimeout(() => nactiUvod(kod), 0);
    return () => clearTimeout(t);
  }, [nactiUvod]);

  // Odpojit košík z telefonu: zrušit jeho přihlášení a zapomenout ho, ostatní košíky zůstanou.
  const odpojit = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    const uid = data.session?.user.id;
    await supabase.auth.signOut();
    if (uid) zapomenoutKosik(uid);
  }, []);

  let obsah: React.ReactNode;
  if (stav.krok === "nacitam") {
    obsah = <main className="flex flex-1 items-center justify-center text-tlumena">Chystám košík…</main>;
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
      />
    );
  }

  return <TemaKontext.Provider value={{ tema, nastavit: nastavitTema }}>{obsah}</TemaKontext.Provider>;
}
