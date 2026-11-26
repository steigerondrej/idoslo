import { supabase } from "./supabase";
import { t } from "./preklad";
import { WEB_ADRESA, jeNativni } from "./nativni";

// Kód košíku: zobrazit jako „ABCD-EFGH“, porovnávat bez pomlček a velikosti písmen.
export function normalizujKod(k: string): string {
  return k.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function formatKod(k: string): string {
  const n = normalizujKod(k);
  return n.length === 8 ? `${n.slice(0, 4)}-${n.slice(4)}` : n;
}

export function odkazPozvanky(kod: string): string {
  // V nativní appce je adresa stránky interní (capacitor://), odkaz musí vést na web.
  const zaklad = jeNativni() ? WEB_ADRESA : window.location.origin;
  return `${zaklad}/?kosik=${normalizujKod(kod)}`;
}

// Sdílení pozvánky: odkaz i kód (appka na ploše odkaz z Safari nevidí, kód opíše).
export async function sdiletPozvanku(nazev: string, kod: string): Promise<"sdileno" | "zkopirovano" | "zruseno"> {
  const text = t("Přidej se do našeho košíku „{nazev}“ v iDošlo: {odkaz}\n\nKód košíku: {kod}", {
    nazev,
    odkaz: odkazPozvanky(kod),
    kod: formatKod(kod),
  });
  try {
    if (jeNativni()) {
      const { Share } = await import("@capacitor/share");
      await Share.share({ title: "iDošlo", text });
      return "sdileno";
    }
    if (navigator.share) {
      await navigator.share({ title: "iDošlo", text });
      return "sdileno";
    }
    await navigator.clipboard.writeText(text);
    return "zkopirovano";
  } catch {
    return "zruseno";
  }
}

// Telefon bez účtu dostane anonymní (neviditelný) účet. Žádný e-mail ani heslo.
export async function zajistitPrihlaseni(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  if (data.session) return null;
  const { error } = await supabase.auth.signInAnonymously();
  return error ? t("Nepodařilo se připojit. Zkus to prosím za chvilku znovu.") : null;
}

export type UlozenyKosik = {
  domacnostId: string;
  nazev: string;
  kod: string;
  ikona: string | null;
  clenove: { user_id: string; jmeno: string; iniciala: string; postavicka?: string | null }[];
};

export function inicialaZJmena(jmeno: string): string {
  return jmeno.trim().charAt(0).toUpperCase() || "?";
}
