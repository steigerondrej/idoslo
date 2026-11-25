"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { UlozenyKosik } from "@/lib/kosik";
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
      .select("domacnost_id")
      .eq("user_id", userId)
      .maybeSingle();
    if (!clen) {
      setStav({ krok: "vitej", ulozeny: null, kodZOdkazu });
      return;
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

  if (stav.krok === "nacitam") {
    return <main className="flex flex-1 items-center justify-center text-tlumena">Načítám…</main>;
  }
  if (stav.krok === "vitej") {
    return (
      <Onboarding
        ulozeny={stav.ulozeny}
        kodZOdkazu={stav.kodZOdkazu}
        onOtevrit={otevrit}
        onOdpojit={odpojit}
      />
    );
  }
  return (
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
