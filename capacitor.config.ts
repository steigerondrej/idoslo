import type { CapacitorConfig } from "@capacitor/cli";

// Nativní obal appky pro App Store (D43). Web se sestaví jako statické soubory (NATIVE=1 → out/)
// a přibalí se do appky, takže se spustí i bez signálu. appId (bundle ID) potvrdí Ondřej, po vydání
// v App Storu už nejde změnit.
const config: CapacitorConfig = {
  appId: "cz.dipestudio.idoslo",
  appName: "iDošlo",
  webDir: "out",
  ios: {
    contentInset: "never",
    backgroundColor: "#f6f4fb",
  },
};

export default config;
