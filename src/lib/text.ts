// Normalizace názvu pro porovnání duplicit a paměť kategorií:
// „Máslo “ a „maslo“ jsou totéž.
export function normalizuj(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function sVelkym(s: string): string {
  const t = s.trim();
  return t.charAt(0).toUpperCase() + t.slice(1);
}
