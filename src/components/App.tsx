"use client";

import { useCallback, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import Prihlaseni from "./Prihlaseni";
import Onboarding from "./Onboarding";
import Seznam from "./Seznam";

export const KLIC_POZVANKY = "idoslo-pozvanka";

type Stav =
  | { krok: "nacitam" }
  | { krok: "prihlaseni" }
  | { krok: "onboarding"; session: Session }
  | { krok: "seznam"; session: Session; domacnostId: string };

export default function App() {
  const [stav, setStav] = useState<Stav>({ krok: "nacitam" });

  // Pozvánka z odkazu (?pozvanka=KOD) se uloží a z adresy zmizí.
  useEffect(() => {
    const url = new URL(window.location.href);
    const kod = url.searchParams.get("pozvanka");
    if (kod) {
      try {
        localStorage.setItem(KLIC_POZVANKY, kod);
      } catch {}
      url.searchParams.delete("pozvanka");
      window.history.replaceState(null, "", url.pathname + url.search);
    }
  }, []);

  const vyhodnot = useCallback(async (session: Session | null) => {
    if (!session) {
      setStav({ krok: "prihlaseni" });
      return;
    }
    const { data } = await supabase
      .from("clenove")
      .select("domacnost_id")
      .eq("user_id", session.user.id)
      .maybeSingle();
    if (data?.domacnost_id) {
      setStav({ krok: "seznam", session, domacnostId: data.domacnost_id });
    } else {
      setStav({ krok: "onboarding", session });
    }
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => vyhodnot(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT") {
        // Mimo callback, aby se nezablokoval auth klient.
        setTimeout(() => vyhodnot(session), 0);
      }
    });
    return () => sub.subscription.unsubscribe();
  }, [vyhodnot]);

  if (stav.krok === "nacitam") {
    return (
      <main className="flex flex-1 items-center justify-center text-zinc-400">Načítám…</main>
    );
  }
  if (stav.krok === "prihlaseni") return <Prihlaseni />;
  if (stav.krok === "onboarding") {
    return <Onboarding onHotovo={() => vyhodnot(stav.session)} />;
  }
  return <Seznam userId={stav.session.user.id} domacnostId={stav.domacnostId} />;
}
