import { locale, t } from "./preklad";

// Čas přidání položky lidsky: „teď“, „před 5 min“, „dnes 8:30“, „včera“, „23. 11.“
const kdy = () => new Intl.DateTimeFormat(locale(), { hour: "numeric", minute: "2-digit" });
const datum = () => new Intl.DateTimeFormat(locale(), { day: "numeric", month: "numeric" });

export function kdyPridano(iso: string): string {
  const d = new Date(iso);
  const ted = new Date();
  const minut = Math.round((ted.getTime() - d.getTime()) / 60000);
  if (minut < 1) return t("teď");
  if (minut < 60) return t("před {n} min", { n: minut });
  const dnes = new Date(ted.getFullYear(), ted.getMonth(), ted.getDate());
  if (d >= dnes) return t("dnes {cas}", { cas: kdy().format(d) });
  if (d >= new Date(dnes.getTime() - 86400000)) return t("včera");
  return datum().format(d);
}
