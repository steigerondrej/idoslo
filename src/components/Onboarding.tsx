"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { KLIC_POZVANKY } from "./App";
import { Karta, Pole, Tlacitko } from "./ui";

// První přihlášení: buď založit domácnost, nebo se přidat přes pozvánku.
export default function Onboarding({ onHotovo }: { onHotovo: () => void }) {
  const [ulozenyKod] = useState(() => {
    try {
      return localStorage.getItem(KLIC_POZVANKY) ?? "";
    } catch {
      return "";
    }
  });
  const [jmeno, setJmeno] = useState("");
  const [kod, setKod] = useState(ulozenyKod);
  const [pozvanka, setPozvanka] = useState<{ kod: string; nazev: string | null } | null>(null);
  const [nazevDomacnosti, setNazevDomacnosti] = useState("Domácnost");
  const [rezim, setRezim] = useState<"zalozit" | "pridat">(ulozenyKod ? "pridat" : "zalozit");
  const [chyba, setChyba] = useState<string | null>(null);
  const [pracuji, setPracuji] = useState(false);

  // Ukázat, do které domácnosti se člověk přidává.
  useEffect(() => {
    const k = kod.trim();
    if (rezim !== "pridat" || k.length < 6) return;
    supabase
      .rpc("nazev_pozvanky", { p_kod: k })
      .then(({ data }) => setPozvanka({ kod: k, nazev: (data as string | null) ?? null }));
  }, [kod, rezim]);
  const nazevPozvanky = pozvanka?.kod === kod.trim() ? pozvanka.nazev : null;

  async function odeslat(e: React.FormEvent) {
    e.preventDefault();
    setChyba(null);
    setPracuji(true);
    const { error } =
      rezim === "zalozit"
        ? await supabase.rpc("zalozit_domacnost", { p_nazev: nazevDomacnosti, p_jmeno: jmeno })
        : await supabase.rpc("pridat_se", { p_kod: kod.trim(), p_jmeno: jmeno });
    setPracuji(false);
    if (error) {
      setChyba(
        error.message.includes("Pozvánka")
          ? "Pozvánka neplatí. Požádej o nový odkaz."
          : "Nepovedlo se to. Zkus to prosím znovu.",
      );
      return;
    }
    try {
      localStorage.removeItem(KLIC_POZVANKY);
    } catch {}
    onHotovo();
  }

  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 py-10">
      <Karta>
        <h1 className="text-2xl font-semibold tracking-tight">Vítej v iDošlo</h1>

        <div className="mt-5 grid grid-cols-2 gap-1 rounded-xl bg-zinc-100 p-1 text-sm dark:bg-zinc-800">
          {(["zalozit", "pridat"] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRezim(r)}
              className={`rounded-lg py-2 font-medium ${
                rezim === r ? "bg-white shadow-sm dark:bg-zinc-950" : "text-zinc-500"
              }`}
            >
              {r === "zalozit" ? "Nová domácnost" : "Mám pozvánku"}
            </button>
          ))}
        </div>

        <form onSubmit={odeslat} className="mt-5 flex flex-col gap-3">
          <label className="text-sm font-medium" htmlFor="jmeno">
            Jak ti říkat?
          </label>
          <Pole
            id="jmeno"
            required
            autoComplete="given-name"
            value={jmeno}
            onChange={(e) => setJmeno(e.target.value)}
            placeholder="Ondřej"
          />

          {rezim === "zalozit" ? (
            <>
              <label className="text-sm font-medium" htmlFor="domacnost">
                Název domácnosti
              </label>
              <Pole
                id="domacnost"
                value={nazevDomacnosti}
                onChange={(e) => setNazevDomacnosti(e.target.value)}
              />
            </>
          ) : (
            <>
              <label className="text-sm font-medium" htmlFor="kod">
                Kód pozvánky
              </label>
              <Pole id="kod" required value={kod} onChange={(e) => setKod(e.target.value)} />
              {nazevPozvanky && (
                <p className="text-sm text-emerald-700 dark:text-emerald-400">
                  Přidáš se do domácnosti <strong>{nazevPozvanky}</strong>.
                </p>
              )}
            </>
          )}

          <Tlacitko type="submit" disabled={pracuji || !jmeno.trim()}>
            {pracuji ? "Chvilku…" : rezim === "zalozit" ? "Založit domácnost" : "Přidat se"}
          </Tlacitko>
          {chyba && <p className="text-sm text-red-600">{chyba}</p>}
        </form>
      </Karta>
    </main>
  );
}
