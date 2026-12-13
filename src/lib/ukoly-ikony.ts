// Obrázek a barva úkolu v Úkolníčku podle toho, co v něm je (2026-12-13).
// Bez AI: jen kořeny slov (slovo začíná na…), „x=“ = přesně celé slovo. Pořadí hraje roli, konkrétnější nahoře.

type Pravidlo = { slova: string[]; emoji: string; barva: string };

const PRAVIDLA: Pravidlo[] = [
  { slova: ["zarovk", "lamp", "svetl"], emoji: "💡", barva: "#e6b422" },
  { slova: ["myck", "nadobi"], emoji: "🍽️", barva: "#4f9488" },
  { slova: ["kadern", "strih", "holic", "nehty", "kosmetik"], emoji: "💇", barva: "#d9659b" },
  { slova: ["kos=", "kose=", "kosi=", "kosu=", "odpad", "smeti", "trid", "popelnic"], emoji: "🗑️", barva: "#6b8f71" },
  { slova: ["zalit", "kytk", "kvetin", "zahrad", "sekat", "travu", "travnik", "plevel"], emoji: "🪴", barva: "#5a9e32" },
  { slova: ["prat", "pradl", "prack", "zehl", "povlec"], emoji: "🧺", barva: "#5b9bd5" },
  { slova: ["uklid", "vysat", "vytrit", "umyt", "utrit", "prach", "luxov", "okna=", "okno="], emoji: "🧹", barva: "#4f9488" },
  { slova: ["auto", "servis", "stk", "pneu", "tankov", "benzin", "nafta", "myt aut"], emoji: "🚗", barva: "#3f7fbf" },
  { slova: ["zaplat", "platb", "faktur", "slozenk", "prevod", "uctu", "najem", "zalohu", "poplat"], emoji: "💳", barva: "#9474c9" },
  { slova: ["zubar", "doktor", "lekar", "pediatr", "ockov", "prohlidk", "vysetr"], emoji: "🩺", barva: "#e0574f" },
  { slova: ["leky=", "leku=", "recept", "lekarn", "vitamin"], emoji: "💊", barva: "#e0574f" },
  { slova: ["skolk", "skol", "krouzek", "ucitel", "druzin"], emoji: "🎒", barva: "#d9659b" },
  { slova: ["pes=", "psa=", "psovi=", "kock", "venc", "veterin", "krmen"], emoji: "🐾", barva: "#9c7a5b" },
  { slova: ["darek", "narozenin", "svatk", "oslav", "vanoc", "jmenin"], emoji: "🎁", barva: "#d9659b" },
  { slova: ["urad", "pas=", "pasu=", "obcank", "dane", "danov", "formular", "pojist", "smlouv", "podepsat", "notar"], emoji: "📄", barva: "#8a7f72" },
  { slova: ["zavolat", "volat", "telefon", "objednat se"], emoji: "📞", barva: "#45b5c9" },
  { slova: ["napsat", "mail", "email", "sms", "zprav", "odepsat", "odpovedet"], emoji: "✉️", barva: "#45b5c9" },
  { slova: ["balik", "poslat", "posta=", "postu=", "poste=", "vratit", "reklamac", "vyzvednout", "zasilk"], emoji: "📦", barva: "#c08a3e" },
  { slova: ["objednat", "rezerv", "koupit", "nakoupit", "sehnat"], emoji: "🛒", barva: "#9474c9" },
  { slova: ["opravit", "oprav", "instalater", "kohout", "vrtat", "povesit", "sroub", "namontovat", "elektrikar", "zamek"], emoji: "🔧", barva: "#b5473a" },
  { slova: ["varit", "uvarit", "upect", "pect", "obed", "vecere", "snidan"], emoji: "🍳", barva: "#e6893a" },
  { slova: ["trenink", "fotbal", "cvic", "plav", "kolo=", "posilov"], emoji: "⚽", barva: "#5a9e32" },
  { slova: ["dovolen", "vylet", "letenk", "ubytovan", "hotel", "chalup", "zabal"], emoji: "🧳", barva: "#3f7fbf" },
];

const VYCHOZI = { emoji: "📌", barva: "#a89a8a" };

function normalizovat(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function ikonaUkolu(nazev: string): { emoji: string; barva: string } {
  const text = ` ${normalizovat(nazev).replace(/[^a-z0-9]+/g, " ")} `;
  const slova = text.split(" ").filter(Boolean);
  for (const p of PRAVIDLA) {
    for (const s of p.slova) {
      const presne = s.endsWith("=");
      const k = presne ? s.slice(0, -1) : s;
      const shoda = k.includes(" ")
        ? text.includes(` ${k}`)
        : slova.some((w) => (presne ? w === k : w.startsWith(k)));
      if (shoda) return { emoji: p.emoji, barva: p.barva };
    }
  }
  return VYCHOZI;
}
