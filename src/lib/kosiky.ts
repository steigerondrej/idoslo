"use client";

import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import { normalizujKod } from "./kosik";
import { t } from "./preklad";
import { precist, zapsat } from "./uloziste";
import { jeSitovaChyba } from "./fronta";

// Víc košíků na jednom telefonu (D30). Databáze počítá s jedním košíkem na přihlášení,
// proto má každý košík na telefonu vlastní anonymní přihlášení a appka mezi nimi přepíná.
// Tady se drží seznam košíků i s jejich přihlášením (stejně jako Supabase drží to aktivní).

export type KosikNaTelefonu = {
  userId: string; // přihlášení tohoto zařízení (přepínání košíků, fronta změn)
  clenId?: string; // člověk v košíku; na připojeném zařízení jiný než userId (D57). Starší záznamy ho nemají.
  domacnostId: string;
  nazev: string;
  ikona: string | null;
  kod: string;
  clenove: { user_id: string; jmeno: string; iniciala: string; postavicka?: string | null }[];
  otevreno: string; // kdy naposledy otevřený (řazení, „rovnou otevřít“)
  sezeni: { access_token: string; refresh_token: string } | null;
};

const KLIC = "idoslo-kosiky";
// Přeskočit úvodní obrazovku (D51): po spuštění rovnou tam, kde člověk minule skončil.
export const KLIC_OTEVIRAT_ROVNOU = "idoslo-otevirat-rovnou";

// Košík (nákupní seznam), nebo Úkolníček (D52). Pamatuje se, kde člověk naposledy byl.
export type Rezim = "kosik" | "ukoly";
const KLIC_REZIM = "idoslo-posledni-rezim";
export function posledniRezim(): Rezim {
  return precist<Rezim>(KLIC_REZIM, "kosik") === "ukoly" ? "ukoly" : "kosik";
}
export function zapamatovatRezim(r: Rezim) {
  zapsat(KLIC_REZIM, r);
}
// Přihlášení, které bylo aktivní naposledy: jen jeho košík jde otevřít bez signálu (D39).
const KLIC_AKTIVNI = "idoslo-aktivni-uzivatel";

export function nactiKosiky(): KosikNaTelefonu[] {
  try {
    const k = JSON.parse(localStorage.getItem(KLIC) ?? "[]") as KosikNaTelefonu[];
    return k.sort((a, b) => b.otevreno.localeCompare(a.otevreno));
  } catch {
    return [];
  }
}

function ulozit(k: KosikNaTelefonu[]) {
  try {
    localStorage.setItem(KLIC, JSON.stringify(k));
  } catch {}
}

export function najitPodleKodu(kod: string): KosikNaTelefonu | undefined {
  return nactiKosiky().find((k) => normalizujKod(k.kod) === normalizujKod(kod));
}

// Přihlášení se průběžně obnovuje: u košíku, ke kterému patří, vždy držet to nejnovější.
export function aktualizovatSezeni(s: Session | null) {
  if (!s) return;
  const vse = nactiKosiky();
  const k = vse.find((x) => x.userId === s.user.id);
  if (!k) return;
  k.sezeni = { access_token: s.access_token, refresh_token: s.refresh_token };
  ulozit(vse);
}

// Načte košík aktuálního přihlášení z databáze a zapamatuje si ho (nový i existující).
export async function zapamatovatAktualni(): Promise<KosikNaTelefonu | null> {
  try {
    return await zapamatovatAktualniBezChyb();
  } catch {
    return null; // bez signálu: košíky zůstanou, jak jsou uložené v telefonu
  }
}

async function zapamatovatAktualniBezChyb(): Promise<KosikNaTelefonu | null> {
  const { data } = await supabase.auth.getSession();
  const s = data.session;
  if (!s) return null;
  // Člověk, ke kterému tohle přihlášení patří (D57: jeden člověk může mít víc zařízení).
  const { data: ja } = await supabase.rpc("ja");
  const clenId = (ja as string | null) ?? s.user.id;
  const { data: clen } = await supabase.from("clenove").select("domacnost_id").eq("user_id", clenId).maybeSingle();
  if (!clen) return null;
  const [{ data: dom }, { data: clenove }] = await Promise.all([
    supabase.from("domacnosti").select("nazev, kod_pozvanky, ikona").eq("id", clen.domacnost_id).single(),
    supabase.from("clenove").select("user_id, jmeno, iniciala, postavicka").eq("domacnost_id", clen.domacnost_id).order("vytvoreno"),
  ]);
  const vse = nactiKosiky().filter((x) => x.userId !== s.user.id);
  const k: KosikNaTelefonu = {
    userId: s.user.id,
    clenId,
    domacnostId: clen.domacnost_id,
    nazev: dom?.nazev ?? t("Košík"),
    ikona: dom?.ikona ?? null,
    kod: dom?.kod_pozvanky ?? "",
    clenove: clenove ?? [],
    otevreno: new Date().toISOString(),
    sezeni: { access_token: s.access_token, refresh_token: s.refresh_token },
  };
  ulozit([k, ...vse]);
  return k;
}

// Přepne přihlášení na daný košík. „ok“, „offline“ (bez signálu jde jen naposledy aktivní košík),
// nebo text chyby, když přihlášení košíku už neplatí. Výpadek signálu košík nikdy nezapomene.
export async function prepnoutNa(k: KosikNaTelefonu): Promise<"ok" | "offline" | string> {
  const bezSignalu = typeof navigator !== "undefined" && !navigator.onLine;
  if (bezSignalu) return precist<string | null>(KLIC_AKTIVNI, null) === k.userId ? "ok" : "offline";
  try {
    const { data } = await supabase.auth.getSession();
    if (data.session?.user.id === k.userId) return "ok";
    if (data.session) aktualizovatSezeni(data.session);
    if (!k.sezeni) return t("Košík se nepodařilo otevřít.");
    const { error } = await supabase.auth.setSession(k.sezeni);
    if (!error) return "ok";
    if (error.name === "AuthRetryableFetchError" || jeSitovaChyba(error)) return "offline";
    return t("Košík se nepodařilo otevřít. Zkus zadat jeho kód znovu.");
  } catch (e) {
    return jeSitovaChyba(e as Error) ? "offline" : t("Košík se nepodařilo otevřít.");
  }
}

// Před založením dalšího košíku nebo vstupem do dalšího: když je současné přihlášení už
// v nějakém košíku, uložit ho stranou a rovnou vytvořit nové. POZOR: žádné signOut, ani
// „local“ – to přihlášení zruší i na serveru a do původního košíku by se už nešlo vrátit.
// Nové anonymní přihlášení jen přepíše to aktivní v telefonu, staré zůstane platné.
export async function uvolnitPrihlaseni(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  const s = data.session;
  if (!s) return null;
  const { data: vKosiku } = await supabase.rpc("je_v_kosiku");
  if (!vKosiku) return null;
  aktualizovatSezeni(s);
  const { error } = await supabase.auth.signInAnonymously();
  return error ? t("Nepodařilo se připojit. Zkus to prosím za chvilku znovu.") : null;
}

// Člověk v košíku (D57), u starších záznamů v telefonu stejný jako přihlášení.
export function clenKosiku(k: KosikNaTelefonu): string {
  return k.clenId ?? k.userId;
}

export function zapomenoutKosik(userId: string) {
  ulozit(nactiKosiky().filter((x) => x.userId !== userId));
}

export function oznacitOtevreny(userId: string) {
  zapsat(KLIC_AKTIVNI, userId);
  const vse = nactiKosiky();
  const k = vse.find((x) => x.userId === userId);
  if (!k) return;
  k.otevreno = new Date().toISOString();
  ulozit(vse);
}
