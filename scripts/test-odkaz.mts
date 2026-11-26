// Test: kód košíku z odkazu, kterým se otevře nativní appka (D45). Spuštění: npx tsx scripts/test-odkaz.mts
import { kodZOdkazu } from "../src/lib/nativni";

const pripady: [string, string | null][] = [
  ["https://idoslo.vercel.app/?kosik=ABCD2345", "ABCD2345"],
  ["https://idoslo.vercel.app/?pozvanka=XYZ12345", "XYZ12345"],
  ["idoslo://kosik/ABCD2345", "ABCD2345"],
  ["idoslo://kosik/ABCD-2345/", "ABCD-2345"],
  ["idoslo://?kosik=QWER1234", "QWER1234"],
  ["idoslo://", null],
  ["https://idoslo.vercel.app/", null],
  ["nesmysl", null],
];
let ok = 0;
for (const [vstup, cekam] of pripady) {
  const vysledek = kodZOdkazu(vstup);
  const dobre = vysledek === cekam;
  if (dobre) ok++;
  console.log(`${dobre ? "✓" : "✗"} ${vstup} → ${vysledek}${dobre ? "" : ` (čekal jsem ${cekam})`}`);
}
console.log(`${ok}/${pripady.length}`);
process.exit(ok === pripady.length ? 0 : 1);
