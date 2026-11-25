export type Clen = { user_id: string; jmeno: string; iniciala: string; postavicka?: string | null };

export type Domacnost = { id: string; nazev: string; kod_pozvanky: string; ikona?: string | null };

export type Polozka = {
  id: string;
  seznam_id: string;
  nazev: string;
  mnozstvi: string | null;
  poznamka: string | null;
  kategorie: string;
  stav: "koupit" | "v_kosiku";
  pridal: string | null;
  pridano: string;
  odskrtl: string | null;
  odskrtnuto: string | null;
};
