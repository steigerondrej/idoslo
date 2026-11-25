"use client";

import { EmojiPolozky } from "./Emoji";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { kdyPridano } from "@/lib/cas";
import { najdiVKatalogu } from "@/lib/katalog";
import type { UlozenyKosik } from "@/lib/kosik";
import { normalizuj, sVelkym } from "@/lib/text";
import KosikIkona from "./KosikIkona";
import Postavicka from "./Postavicka";
import { Karta, Tlacitko } from "./ui";

// Karta uloženého košíku na úvodní obrazovce: co je nového, rychlé „Co došlo?“, oblíbené na ťuknutí.

export const KLIC_OTEVIRAT_ROVNOU = "idoslo-otevirat-rovnou";

// Výchozí oblíbené pro nový košík (dají se upravit).
const VYCHOZI_OBLIBENE = ["Mléko", "Rohlíky", "Chléb", "Vejce", "Máslo", "Banány", "Jogurt", "Sýr", "Rajčata", "Toaletní papír"];

type NaSeznamu = { id: string; nazev: string; pridal: string | null; pridano: string };
type Oblibena = { id: string; nazev: string };

export default function KartaKosiku({
  kosik,
  onOtevrit,
}: {
  kosik: UlozenyKosik;
  onOtevrit: () => void;
}) {
  const [seznamId, setSeznamId] = useState<string | null>(null);
  const [naSeznamu, setNaSeznamu] = useState<NaSeznamu[] | null>(null);
  const [oblibene, setOblibene] = useState<Oblibena[]>([]);
  const [text, setText] = useState("");
  const [zprava, setZprava] = useState<string | null>(null);
  const [upravuji, setUpravuji] = useState(false);
  const [novaOblibena, setNovaOblibena] = useState("");
  const [rovnou, setRovnou] = useState(() => {
    try {
      return localStorage.getItem(KLIC_OTEVIRAT_ROVNOU) === "1";
    } catch {
      return false;
    }
  });

  const nacti = useCallback(async () => {
    const { data: sez } = await supabase
      .from("seznamy")
      .select("id")
      .eq("domacnost_id", kosik.domacnostId)
      .order("poradi")
      .limit(1)
      .single();
    if (!sez) return;
    setSeznamId(sez.id);
    const [{ data: pol }, { data: obl }] = await Promise.all([
      supabase
        .from("polozky")
        .select("id, nazev, pridal, pridano")
        .eq("seznam_id", sez.id)
        .eq("stav", "koupit")
        .order("pridano", { ascending: false }),
      supabase.from("oblibene").select("id, nazev").eq("domacnost_id", kosik.domacnostId).order("poradi").order("vytvoreno"),
    ]);
    setNaSeznamu(pol ?? []);
    if (obl && obl.length > 0) {
      setOblibene(obl);
    } else {
      // Nový košík: naplnit výchozími oblíbenými (souběh dvou telefonů ohlídá unikátnost názvu).
      await supabase.from("oblibene").upsert(
        VYCHOZI_OBLIBENE.map((nazev, i) => ({ domacnost_id: kosik.domacnostId, nazev, poradi: i })),
        { onConflict: "domacnost_id,nazev", ignoreDuplicates: true },
      );
      const { data: znovu } = await supabase
        .from("oblibene")
        .select("id, nazev")
        .eq("domacnost_id", kosik.domacnostId)
        .order("poradi");
      setOblibene(znovu ?? []);
    }
  }, [kosik.domacnostId]);

  useEffect(() => {
    const t = setTimeout(nacti, 0);
    return () => clearTimeout(t);
  }, [nacti]);

  function ukaz(z: string) {
    setZprava(z);
    setTimeout(() => setZprava((s) => (s === z ? null : s)), 2500);
  }

  async function pridat(nazevVstup: string) {
    const nazev = sVelkym(nazevVstup);
    if (!nazev || !seznamId || !naSeznamu) return;
    if (naSeznamu.some((p) => normalizuj(p.nazev) === normalizuj(nazev))) {
      ukaz(`${nazev} už na seznamu je.`);
      return;
    }
    const { data: sezeni } = await supabase.auth.getSession();
    const nova: NaSeznamu = {
      id: crypto.randomUUID(),
      nazev,
      pridal: sezeni.session?.user.id ?? null,
      pridano: new Date().toISOString(),
    };
    setNaSeznamu((s) => [nova, ...(s ?? [])]);
    navigator.vibrate?.(15);
    const { error } = await supabase.from("polozky").insert({
      id: nova.id,
      seznam_id: seznamId,
      nazev,
      kategorie: najdiVKatalogu(nazev)?.kategorie ?? "ostatni",
    });
    if (error) {
      setNaSeznamu((s) => (s ?? []).filter((p) => p.id !== nova.id));
      ukaz("Nepodařilo se přidat. Zkontroluj připojení.");
    } else {
      ukaz(`Přidáno: ${nazev}`);
    }
  }

  async function pridatOblibenou(e: React.FormEvent) {
    e.preventDefault();
    const nazev = sVelkym(novaOblibena);
    if (!nazev || oblibene.some((o) => normalizuj(o.nazev) === normalizuj(nazev))) return;
    setNovaOblibena("");
    const { data } = await supabase
      .from("oblibene")
      .insert({ domacnost_id: kosik.domacnostId, nazev, poradi: oblibene.length })
      .select("id, nazev")
      .single();
    if (data) setOblibene((o) => [...o, data]);
  }

  async function odebratOblibenou(o: Oblibena) {
    setOblibene((vse) => vse.filter((x) => x.id !== o.id));
    await supabase.from("oblibene").delete().eq("id", o.id);
  }

  function prepnoutRovnou() {
    const nove = !rovnou;
    setRovnou(nove);
    try {
      localStorage.setItem(KLIC_OTEVIRAT_ROVNOU, nove ? "1" : "0");
    } catch {}
  }

  const posledni = naSeznamu?.[0];
  const kdoPosledni = kosik.clenove.find((c) => c.user_id === posledni?.pridal);
  const pocet = naSeznamu?.length ?? 0;

  return (
    <Karta>
      <div className="flex items-center gap-3">
        <KosikIkona id={kosik.ikona} className="h-14 w-14 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-extrabold uppercase tracking-wider text-tlumena">Tvůj košík</p>
          <p className="nadpis-tecka text-2xl leading-tight font-extrabold tracking-tight break-words">{kosik.nazev}</p>
          <div className="mt-1 flex items-center gap-2">
            <div className="flex -space-x-2">
              {kosik.clenove.slice(0, 5).map((c) => (
                <Postavicka key={c.user_id} id={c.postavicka} iniciala={c.iniciala} className="h-7 w-7 text-xs ring-2 ring-povrch" />
              ))}
            </div>
            <span className="truncate text-sm text-tlumena">
              {kosik.clenove.length === 1
                ? "jen ty"
                : `${kosik.clenove.length} ${kosik.clenove.length < 5 ? "lidé" : "lidí"}`}
            </span>
          </div>
        </div>
      </div>

      {/* Co je nového */}
      <div className="mt-4 rounded-2xl bg-povrch-2 px-4 py-3">
        {naSeznamu === null ? (
          <p className="text-sm text-tlumena">Načítám…</p>
        ) : pocet === 0 ? (
          <p className="text-sm font-semibold">Seznam je prázdný, nic nechybí 🎉</p>
        ) : (
          <>
            <p className="font-extrabold">
              Na seznamu {pocet} {pocet === 1 ? "věc" : pocet < 5 ? "věci" : "věcí"}
            </p>
            {posledni && (
              <p className="mt-0.5 flex items-center gap-1.5 text-sm text-tlumena">
                Naposledy: {posledni.nazev}
                {kdoPosledni && ` (${kdoPosledni.jmeno}, ${kdyPridano(posledni.pridano)})`}
              </p>
            )}
          </>
        )}
      </div>

      {/* Rychlé přidání */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          pridat(text);
          setText("");
        }}
        className="mt-3 flex items-center gap-2 rounded-2xl bg-povrch p-1.5 ring-1 ring-linka focus-within:ring-2 focus-within:ring-akcent/40"
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Co došlo?"
          enterKeyHint="done"
          autoCapitalize="sentences"
          className="min-w-0 flex-1 bg-transparent px-3 py-2 text-base outline-none placeholder:text-tlumena/70"
        />
        <button
          type="submit"
          disabled={!text.trim()}
          aria-label="Přidat"
          className="tlacitko flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-akcent text-2xl font-bold text-na-akcentu active:bg-akcent-tmave disabled:bg-povrch-2 disabled:text-tlumena"
        >
          +
        </button>
      </form>

      {/* Oblíbené */}
      <div className="mt-4 flex items-center justify-between">
        <p className="text-sm font-bold">Oblíbené</p>
        <button type="button" onClick={() => setUpravuji((u) => !u)} className="text-sm font-semibold text-akcent">
          {upravuji ? "Hotovo" : "Upravit"}
        </button>
      </div>
      <div className="mt-2 grid grid-cols-5 gap-x-1 gap-y-2">
        {oblibene.map((o) => {
          const uzJe = naSeznamu?.some((p) => normalizuj(p.nazev) === normalizuj(o.nazev));
          return (
            <button
              key={o.id}
              type="button"
              onClick={() => (upravuji ? odebratOblibenou(o) : pridat(o.nazev))}
              className="relative flex flex-col items-center rounded-xl py-1 active:scale-95"
            >
              <span
                className={`flex h-11 w-11 items-center justify-center rounded-xl text-2xl ${
                  uzJe && !upravuji ? "bg-akcent-svetle" : "bg-povrch-2"
                } ${upravuji ? "animate-pulse" : ""}`}
              >
                <EmojiPolozky nazev={o.nazev} kategorie={najdiVKatalogu(o.nazev)?.kategorie ?? "ostatni"} />
              </span>
              <span className="mt-1 w-full truncate text-center text-[11px] leading-tight text-tlumena">{o.nazev}</span>
              {upravuji ? (
                <span className="absolute -top-0.5 right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-chyba text-xs font-bold text-white">
                  ×
                </span>
              ) : (
                uzJe && (
                  <span className="tlacitko absolute -top-0.5 right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-akcent text-[10px] font-bold text-na-akcentu">
                    ✓
                  </span>
                )
              )}
            </button>
          );
        })}
      </div>
      {upravuji && (
        <form onSubmit={pridatOblibenou} className="mt-2 flex gap-2">
          <input
            value={novaOblibena}
            onChange={(e) => setNovaOblibena(e.target.value)}
            placeholder="Přidat oblíbenou…"
            className="min-w-0 flex-1 rounded-xl border border-linka bg-povrch px-3 py-2 text-base outline-none focus:border-akcent"
          />
          <button type="submit" disabled={!novaOblibena.trim()} className="tlacitko rounded-xl bg-akcent px-4 font-bold text-na-akcentu disabled:bg-povrch-2 disabled:text-tlumena">
            Přidat
          </button>
        </form>
      )}

      <Tlacitko className="mt-5 w-full py-4 text-lg" onClick={onOtevrit}>
        Otevřít košík
      </Tlacitko>

      <label className="mt-4 flex cursor-pointer items-center justify-between gap-3">
        <span className="text-sm text-tlumena">Po spuštění rovnou otevřít košík</span>
        <button
          type="button"
          role="switch"
          aria-checked={rovnou}
          onClick={prepnoutRovnou}
          className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${rovnou ? "bg-akcent" : "bg-linka"}`}
        >
          <span
            className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${rovnou ? "left-[1.375rem]" : "left-0.5"}`}
          />
        </button>
      </label>

      {zprava && (
        <div className="zprava fixed inset-x-4 bottom-[max(env(safe-area-inset-bottom),1rem)] z-20 mx-auto max-w-sm rounded-2xl bg-inkoust px-4 py-3 text-sm font-semibold text-pozadi shadow-lg">
          {zprava}
        </div>
      )}
    </Karta>
  );
}
