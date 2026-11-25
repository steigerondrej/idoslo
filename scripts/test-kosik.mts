// Test vstupu do košíku kódem proti ostré databázi: npx tsx --env-file=.env.local scripts/test-kosik.mts
// Založí zkušební košík „Test Claude“ se třemi anonymními telefony. Úklid jen se souhlasem Ondřeje.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const klic = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const telefon = () => createClient(url, klic, { auth: { persistSession: false, autoRefreshToken: false } });
let chyb = 0;
const ok = (podminka: boolean, popis: string) => { console.log(`${podminka ? "✅" : "❌"} ${popis}`); if (!podminka) chyb++; };
const prihlasit = async (sb: SupabaseClient) => { const { data, error } = await sb.auth.signInAnonymously(); if (error) throw error; return data.user!.id; };

const A = telefon(), B = telefon(), C = telefon(), cizi = telefon();
const idA = await prihlasit(A);
ok(!!idA, "Telefon A: anonymní přihlášení bez e-mailu");

const { data: dom, error: e1 } = await A.rpc("zalozit_kosik", { p_nazev: "Test Claude", p_jmeno: "Tester A", p_ikona: "kosik-ovoce", p_postavicka: "mrkev" });
ok(!e1 && !!dom, "A založí košík „Test Claude“");
const { data: d } = await A.from("domacnosti").select("kod_pozvanky").eq("id", dom).single();
const kod = d!.kod_pozvanky as string;
ok(/^[A-HJ-NP-Z2-9]{8}$/.test(kod), `Nový košík má čitelný kód ${kod.slice(0, 4)}-${kod.slice(4)}`);
const { data: sez } = await A.from("seznamy").select("id").eq("domacnost_id", dom).single();
const { error: e2 } = await A.from("polozky").insert({ seznam_id: sez!.id, nazev: "Mléko", kategorie: "mlecne" });
ok(!e2, "A přidá položku Mléko");

const idB = await prihlasit(B);
const zapis = `${kod.slice(0, 4).toLowerCase()}-${kod.slice(4).toLowerCase()}`;
const { data: info } = await B.rpc("kosik_podle_kodu", { p_kod: zapis });
ok((info as { nazev: string })?.nazev === "Test Claude", `B najde košík kódem napsaným malými písmeny (${zapis})`);
ok((info as { clenove: unknown[] })?.clenove.length === 1, "B vidí, kdo už v košíku je (Tester A)");
ok((info as { ikona: string })?.ikona === "kosik-ovoce", "B vidí obrázek košíku (banán a jablko)");
ok((info as { clenove: { postavicka: string }[] })?.clenove[0]?.postavicka === "mrkev", "B vidí postavičku Testera A (mrkev)");
const { data: spatne } = await B.rpc("kosik_podle_kodu", { p_kod: "XXXX-YYYY" });
ok(spatne === null, "Špatný kód nenajde nic");
const { error: e3 } = await B.rpc("vstoupit_do_kosiku", { p_kod: zapis, p_jmeno: "Tester B", p_postavicka: "rajce" });
ok(!e3, "B vstoupí do košíku jako Tester B s postavičkou rajče");
const { data: postB } = await B.from("clenove").select("postavicka").eq("user_id", idB).single();
ok(postB?.postavicka === "rajce", "Postavička B je uložená");
const { data: polB } = await B.from("polozky").select("nazev, pridal");
ok(polB?.length === 1 && polB[0].nazev === "Mléko", "B vidí Mléko od A");
const { error: e4 } = await B.from("clenove").update({ jmeno: "Béčko", iniciala: "B" }).eq("user_id", idB);
const { data: jmB } = await B.from("clenove").select("jmeno").eq("user_id", idB).single();
ok(!e4 && jmB?.jmeno === "Béčko", "B si změní jméno na Béčko");
const { data: ciziJm } = await B.from("clenove").update({ jmeno: "Hacker" }).eq("user_id", idA).select();
ok((ciziJm ?? []).length === 0, "B nemůže přejmenovat A");
await B.from("domacnosti").update({ nazev: "Test Claude 2" }).eq("id", dom);
const { data: nazev } = await A.from("domacnosti").select("nazev").eq("id", dom).single();
ok(nazev?.nazev === "Test Claude 2", "B přejmenuje košík a A vidí nový název");
const { error: e5 } = await B.rpc("vstoupit_do_kosiku", { p_kod: kod, p_jmeno: "Znovu", p_postavicka: "jablko" });
ok(!!e5, "B se nemůže přidat podruhé");

const idC = await prihlasit(C);
const { error: e6 } = await C.rpc("prevzit_clena", { p_kod: kod, p_puvodni: idA });
ok(!e6, "C (nový telefon) se vrátí jako Tester A");
const { data: polC } = await C.from("polozky").select("nazev, pridal");
ok(polC?.[0]?.pridal === idC, "Mléko teď patří C, položky šly s ním");
const { data: polA } = await A.from("polozky").select("nazev");
ok((polA ?? []).length === 0, "Starý telefon A už do košíku nevidí");

await prihlasit(cizi);
const [{ data: p1 }, { data: p2 }, { data: p3 }] = await Promise.all([
  cizi.from("polozky").select("id"), cizi.from("domacnosti").select("id"), cizi.from("clenove").select("jmeno"),
]);
ok(!p1?.length && !p2?.length && !p3?.length, "Cizí telefon bez kódu nevidí žádný košík, položky ani jména (ani Dejvice)");
const { error: e7 } = await cizi.rpc("prevzit_clena", { p_kod: "XXXXYYYY", p_puvodni: idB });
ok(!!e7, "Cizí telefon bez kódu nepřevezme nikoho");

console.log(`\n${chyb === 0 ? "Vše prošlo" : `Selhalo: ${chyb}`}. Zkušební košík: ${dom}`);
