import type { NextConfig } from "next";

// Dvě sestavení z jednoho kódu (D43):
// - web (Vercel): představení na /, manifest, hlídač databáze. Soubory *.web.tsx / *.web.ts.
// - nativní (NATIVE=1, App Store): statické soubory do out/ pro Capacitor, na / rovnou appka.
//   Soubory *.native.tsx. Webové soubory se v něm ignorují (jejich jméno pak není page/route).
const nativni = process.env.NATIVE === "1";

const nextConfig: NextConfig = {
  ...(nativni ? { output: "export" as const, trailingSlash: true } : {}),
  pageExtensions: nativni ? ["native.tsx", "tsx", "ts"] : ["web.tsx", "web.ts", "tsx", "ts"],
  env: { NEXT_PUBLIC_NATIVE: nativni ? "1" : "" },
  // Statický export (nativní) neumí předvykreslování po částech, ve webu zůstává.
  cacheComponents: !nativni,
  partialPrefetching: !nativni,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
