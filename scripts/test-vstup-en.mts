// Anglické rozpoznávání vstupu a katalog (D33): npx tsx scripts/test-vstup-en.mts
import { pouzitJazyk } from "../src/lib/preklad";
import { rozdelitVstup, rozpoznatPolozku } from "../src/lib/vstup";
import { najdiVKatalogu, hledatVKatalogu } from "../src/lib/katalog";

pouzitJazyk("en");
const pripady: [string, string[]][] = [
  ["milk", ["Milk | –"]],
  ["milk, bread, butter", ["Milk | –", "Bread | –", "Butter | –"]],
  ["2 milks", ["Milk | 2 pcs"]],
  ["milk 2l", ["Milk | 2 l"]],
  ["milk 1.5 l, eggs", ["Milk | 1.5 l", "Eggs | –"]],
  ["a dozen eggs", ["Eggs | 12 pcs"]],
  ["1 lb ground beef", ["Ground beef | 1 lb"]],
  ["3 apples", ["Apples | 3 pcs"]],
  ["bananas 6x", ["Bananas | 6 pcs"]],
  ["toilet paper 2 packs", ["Toilet paper | 2 pack"]],
  ["oat milk", ["Oat milk | –"]],
];
let chyb = 0;
for (const [vstup, cekam] of pripady) {
  const v = rozdelitVstup(vstup).map((s) => {
    const r = rozpoznatPolozku(s);
    return `${r.nazev} | ${r.mnozstvi ?? "–"}`;
  });
  const ok = JSON.stringify(v) === JSON.stringify(cekam);
  if (!ok) chyb++;
  console.log(`${ok ? "✓" : "✗"} ${JSON.stringify(vstup).padEnd(26)} → ${v.join(" ; ")}${ok ? "" : `   (expected ${cekam.join(" ; ")})`}`);
}
console.log(`\n${pripady.length - chyb}/${pripady.length} OK`);

const kategorie: [string, string][] = [
  ["zucchini", "ovoce_zelenina"], ["courgette", "ovoce_zelenina"], ["chips", "sladkosti"], ["paper towels", "drogerie"],
  ["peanut butter", "trvanlive"], ["sour cream", "mlecne"], ["bacon", "maso"], ["ibuprofen", "lekarna"], ["shampoo", "drogerie"],
  ["frozen peas", "mrazene"], ["orange juice", "napoje"], ["bagels", "pecivo"], ["cheddar", "syry"],
];
let spatne = 0;
for (const [n, k] of kategorie) {
  const z = najdiVKatalogu(n);
  const ok = z?.kategorie === k;
  if (!ok) spatne++;
  console.log(`${ok ? "✓" : "✗"} ${n.padEnd(14)} → ${z ? `${z.emoji} ${z.nazev} [${z.kategorie}]` : "—"}`);
}
console.log(`\nKategorie ${kategorie.length - spatne}/${kategorie.length} OK; našeptávač „mi“: ${hledatVKatalogu("mi", 5).map((z) => z.nazev).join(", ")}`);
