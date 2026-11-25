// Čas přidání položky lidsky: „teď“, „před 5 min“, „dnes 8:30“, „včera“, „23. 11.“
const kdy = new Intl.DateTimeFormat("cs-CZ", { hour: "numeric", minute: "2-digit" });
const datum = new Intl.DateTimeFormat("cs-CZ", { day: "numeric", month: "numeric" });

export function kdyPridano(iso: string): string {
  const d = new Date(iso);
  const ted = new Date();
  const minut = Math.round((ted.getTime() - d.getTime()) / 60000);
  if (minut < 1) return "teď";
  if (minut < 60) return `před ${minut} min`;
  const dnes = new Date(ted.getFullYear(), ted.getMonth(), ted.getDate());
  if (d >= dnes) return `dnes ${kdy.format(d)}`;
  if (d >= new Date(dnes.getTime() - 86400000)) return "včera";
  return datum.format(d);
}
