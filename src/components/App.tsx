"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { UlozenyKosik } from "@/lib/kosik";
import { KLIC_TEMA, TemaKontext, platneTema, pouzitTema, type TemaId } from "@/lib/tema";
import { KLIC_OTEVIRAT_ROVNOU } from "./KartaKosiku";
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
  | { krok: "vitej"; ulozeny: UlozenyKosik | null; kodZOdkazu: string | null }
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

  // Úvodní obrazovka: má tenhle telefon uložený košík?
  const nactiUvod = useCallback(async (kodZOdkazu: string | null) => {
    const { data } = await supabase.auth.getSession();
    const userId = data.session?.user.id;
    if (!userId) {
      setStav({ krok: "vitej", ulozeny: null, kodZOdkazu });
      return;
    }
    const { data: clen } = await supabase
      .from("clenove")
      .select("domacnost_id, tema")
      .eq("user_id", userId)
      .maybeSingle();
    if (!clen) {
      setStav({ krok: "vitej", ulozeny: null, kodZOdkazu });
      return;
    }
    // Téma uložené u člověka (platí i na novém telefonu).
    if (clen.tema) {
      const t = platneTema(clen.tema);
      setTema(t);
      pouzitTema(t);
    }
    const [{ data: dom }, { data: clenove }] = await Promise.all([
      supabase.from("domacnosti").select("nazev, kod_pozvanky, ikona").eq("id", clen.domacnost_id).single(),
      supabase.from("clenove").select("user_id, jmeno, iniciala, postavicka").eq("domacnost_id", clen.domacnost_id).order("vytvoreno"),
    ]);
    // Uživatel si zapnul „Po spuštění rovnou otevřít košík“ (a nepřišel z cizí pozvánky).
    let rovnou = false;
    try {
      rovnou = localStorage.getItem(KLIC_OTEVIRAT_ROVNOU) === "1";
    } catch {}
    if (rovnou && !kodZOdkazu) {
      setStav({ krok: "seznam", userId, domacnostId: clen.domacnost_id });
      return;
    }
    setStav({
      krok: "vitej",
      kodZOdkazu,
      ulozeny: {
        domacnostId: clen.domacnost_id,
        nazev: dom?.nazev ?? "Košík",
        kod: dom?.kod_pozvanky ?? "",
        ikona: dom?.ikona ?? null,
        clenove: clenove ?? [],
      },
    });
  }, []);

  useEffect(() => {
    const kod = kodZOdkazuJednou();
    // Mimo tělo efektu, ať se stav nenastavuje synchronně.
    const t = setTimeout(() => nactiUvod(kod), 0);
    return () => clearTimeout(t);
  }, [nactiUvod]);

  const otevrit = useCallback(async (domacnostId: string) => {
    const { data } = await supabase.auth.getSession();
    if (data.session) setStav({ krok: "seznam", userId: data.session.user.id, domacnostId });
  }, []);

  const odpojit = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  let obsah: React.ReactNode;
  if (stav.krok === "nacitam") {
    obsah = <main className="flex flex-1 items-center justify-center text-tlumena">Načítám…</main>;
  } else if (stav.krok === "vitej") {
    obsah = (
      <Onboarding
        ulozeny={stav.ulozeny}
        kodZOdkazu={stav.kodZOdkazu}
        onOtevrit={otevrit}
        onOdpojit={odpojit}
      />
    );
  } else {
    obsah = (
    <Seznam
      userId={stav.userId}
      domacnostId={stav.domacnostId}
      onOdpojit={async () => {
        await odpojit();
        await nactiUvod(null);
      }}
      onUvod={() => {
        try {
          localStorage.setItem(KLIC_OTEVIRAT_ROVNOU, "0");
        } catch {}
        nactiUvod(null);
      }}
    />
  );
  }

  return <TemaKontext.Provider value={{ tema, nastavit: nastavitTema }}>{obsah}</TemaKontext.Provider>;
}
