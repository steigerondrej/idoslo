// Test párování názvů s katalogem: npx tsx scripts/test-katalog.mts
import { najdiVKatalogu, POCET_V_KATALOGU } from "../src/lib/katalog";
const vstupy = ["Rohlíky", "rohlík", "Chleba", "mlíko", "Mléko polotučné", "kefír", "Kuřecí prsa", "kuřecí stehýnka", "mleté hovězí", "Rajčata cherry", "rajče", "jablka", "mrkve", "brambory nové", "Banány", "toaleťák", "Jar", "prášek na praní", "Pivo", "Kofola", "vajíčka", "Tvaroh měkký", "šunka", "eidam plátky", "Těstoviny", "špagety", "olivový olej", "Káva", "zubní pasta", "pleny", "Ibalgin", "kočičí krmivo", "granule pro psa", "Zmrzlina", "hranolky", "něco na snídani", "ehm", "Droždí", "Kysané zelí", "Jogurt bílý", "smetana na vaření", "pytle na odpadky", "Ledový salát", "ledvinky", "Medvídci", "Ořechy vlašské", "bylinkový čaj", "Mozzarella", "fazole", "Kuskus"];
console.log(`Katalog: ${POCET_V_KATALOGU} položek\n`);
let nenalezeno = 0;
for (const v of vstupy) {
  const z = najdiVKatalogu(v);
  if (!z) nenalezeno++;
  console.log(`${(z?.emoji ?? "  ")}  ${v.padEnd(22)} → ${z ? `${z.nazev} [${z.kategorie}]` : "—"}`);
}
console.log(`\nNenalezeno ${nenalezeno} z ${vstupy.length}`);
