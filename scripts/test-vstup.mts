// Test rozpoznání vstupu: npx tsx scripts/test-vstup.mts
import { rozdelitVstup, rozpoznatPolozku } from "../src/lib/vstup";

const pripady: [string, string[]][] = [
  ["mléko", ["Mléko | –"]],
  ["mléko, rohlíky, máslo", ["Mléko | –", "Rohlíky | –", "Máslo | –"]],
  ["mléko 1,5 l, chleba", ["Mléko | 1,5 l", "Chleba | –"]],
  ["2 mléka", ["Mléko | 2 ks"]],
  ["mléko 2 l", ["Mléko | 2 l"]],
  ["mléko 2l", ["Mléko | 2 l"]],
  ["rohlíky 10x", ["Rohlíky | 10 ks"]],
  ["10 rohlíků", ["Rohlíky | 10 ks"]],
  ["3 vajíčka", ["Vejce | 3 ks"]],
  ["kuřecí prsa 500 g", ["Kuřecí prsa | 500 g"]],
  ["2 kg brambor", ["Brambory | 2 kg"]],
  ["mléko polotučné", ["Mléko polotučné | –"]],
  ["jogurt; kefír\nmáslo", ["Jogurt | –", "Kefír | –", "Máslo | –"]],
  ["pivo 6", ["Pivo | 6 ks"]],
  ["mléko 1,5 %", ["Mléko 1,5 % | –"]],
  ["7up", ["7up | –"]],
];

let chyb = 0;
for (const [vstup, cekam] of pripady) {
  const vysledek = rozdelitVstup(vstup).map((s) => {
    const r = rozpoznatPolozku(s);
    return `${r.nazev} | ${r.mnozstvi ?? "–"}`;
  });
  const ok = JSON.stringify(vysledek) === JSON.stringify(cekam);
  if (!ok) chyb++;
  console.log(`${ok ? "✓" : "✗"} ${JSON.stringify(vstup).padEnd(28)} → ${vysledek.join(" ; ")}${ok ? "" : `   (čekám ${cekam.join(" ; ")})`}`);
}
console.log(`\n${pripady.length - chyb}/${pripady.length} v pořádku`);
