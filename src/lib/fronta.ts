// Fronta změn pro nákup bez signálu (D39). Každá změna v seznamu se nejdřív uloží do telefonu
// a hned se zkusí odeslat. Bez signálu počká a odešle se sama, až se signál vrátí.
// Datová vrstva appky, ne service worker, takže funguje stejně na webu i v nativní appce (D38).

import { supabase } from "./supabase";
import type { Polozka } from "./typy";
import { precist, zapsat } from "./uloziste";

type Zaklad = { id: string; userId: string; domacnostId: string; vytvoreno: string };
export type Operace = Zaklad &
  (
    | { typ: "vlozit"; radky: Partial<Polozka>[] }
    | { typ: "upravit"; polozkaId: string; zmena: Partial<Polozka> }
    | { typ: "smazat"; polozkaId: string }
    | { typ: "nakoupeno"; seznamId: string; ids: string[] }
  );
type BezZakladu<T> = T extends unknown ? Omit<T, keyof Zaklad> : never;
export type NovaOperace = BezZakladu<Operace>;

const KLIC = "idoslo-fronta";

function nacist(): Operace[] {
  return precist<Operace[]>(KLIC, []);
}
function ulozit(f: Operace[]) {
  zapsat(KLIC, f);
  posluchaci.forEach((fn) => fn());
}

const posluchaci = new Set<() => void>();
// Upozornění pro obrazovku, že se počet čekajících změn změnil.
export function sledovatFrontu(fn: () => void): () => void {
  posluchaci.add(fn);
  return () => posluchaci.delete(fn);
}

// Po smazání účtu: zahodit čekající změny jeho košíku.
export function zahoditFrontuKosiku(domacnostId: string) {
  ulozit(nacist().filter((o) => o.domacnostId !== domacnostId));
}

export function frontaKosiku(domacnostId: string): Operace[] {
  return nacist().filter((o) => o.domacnostId === domacnostId);
}

export function zaradit(userId: string, domacnostId: string, op: NovaOperace) {
  const nova = { ...op, id: crypto.randomUUID(), userId, domacnostId, vytvoreno: new Date().toISOString() } as Operace;
  ulozit([...nacist(), nova]);
}

// Položky ze serveru + změny, které ještě čekají v telefonu: obrazovka ukazuje stav, jak ho člověk udělal.
// Fronta je společná pro celý košík (nákup i Úkolníček, D52): nové řádky jen do svého seznamu.
export function aplikovat(polozky: Polozka[], ops: Operace[], seznamId?: string | null): Polozka[] {
  let vysledek = [...polozky];
  for (const o of ops) {
    if (o.typ === "vlozit") {
      for (const r of o.radky) {
        if (seznamId && r.seznam_id && r.seznam_id !== seznamId) continue;
        if (r.id && !vysledek.some((p) => p.id === r.id)) vysledek.push(r as Polozka);
      }
    } else if (o.typ === "upravit") {
      vysledek = vysledek.map((p) => (p.id === o.polozkaId ? { ...p, ...o.zmena } : p));
    } else if (o.typ === "smazat") {
      vysledek = vysledek.filter((p) => p.id !== o.polozkaId);
    } else if (o.typ === "nakoupeno") {
      const ids = new Set(o.ids);
      vysledek = vysledek.filter((p) => !ids.has(p.id));
    }
  }
  return vysledek;
}

// Chyba sítě (bez signálu, výpadek) vs. odmítnutí serverem (to se opakováním nespraví).
export function jeSitovaChyba(chyba: { message?: string } | null | undefined, status?: number): boolean {
  if (typeof navigator !== "undefined" && !navigator.onLine) return true;
  if (status === 0) return true;
  return /fetch|network|load failed|timed? ?out|offline/i.test(chyba?.message ?? "");
}

async function provest(o: Operace): Promise<{ ok: boolean; sit: boolean }> {
  let res: { error: { message?: string; code?: string } | null; status?: number };
  try {
    if (o.typ === "vlozit") res = await supabase.from("polozky").insert(o.radky);
    else if (o.typ === "upravit") res = await supabase.from("polozky").update(o.zmena).eq("id", o.polozkaId);
    else if (o.typ === "smazat") res = await supabase.from("polozky").delete().eq("id", o.polozkaId);
    else res = await supabase.rpc("nakoupeno", { p_seznam: o.seznamId });
  } catch (e) {
    return { ok: false, sit: jeSitovaChyba(e as Error) };
  }
  if (!res.error) return { ok: true, sit: false };
  // Vložení, které se na server dostalo už minule (jen nepřišla odpověď), je hotové.
  if (o.typ === "vlozit" && res.error.code === "23505") return { ok: true, sit: false };
  return { ok: false, sit: jeSitovaChyba(res.error, res.status) };
}

let bezi = false;

// Odešle čekající změny v pořadí, v jakém vznikly. Bez signálu skončí a zkusí to příště.
// Změny jiného košíku (jiné přihlášení na telefonu) počkají, až bude ten košík otevřený.
export async function odeslat(): Promise<{ odeslano: number; zamitnuto: Operace[] }> {
  const vysledek = { odeslano: 0, zamitnuto: [] as Operace[] };
  if (bezi) return vysledek;
  bezi = true;
  try {
    const { data } = await supabase.auth.getSession();
    const uid = data.session?.user.id;
    if (!uid) return vysledek;
    for (const o of nacist()) {
      if (o.userId !== uid) continue;
      const r = await provest(o);
      if (!r.ok && r.sit) break;
      if (!r.ok) vysledek.zamitnuto.push(o);
      else vysledek.odeslano++;
      ulozit(nacist().filter((x) => x.id !== o.id));
    }
  } finally {
    bezi = false;
  }
  return vysledek;
}
