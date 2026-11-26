// iDošlo: spuštění appky bez signálu ve webové verzi (D39). Jen soubory appky, žádná data:
// data (seznam a fronta změn) drží appka sama v telefonu. V nativní appce (App Store) se nepoužije.
const CACHE = "idoslo-v2";

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(["/"])));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((klice) => Promise.all(klice.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET") return;
  const url = new URL(r.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  // Stránka appky: nejdřív ze sítě (ať je vždy nejnovější), bez signálu uložená verze.
  if (r.mode === "navigate") {
    e.respondWith(
      fetch(r)
        .then((odpoved) => {
          const kopie = odpoved.clone();
          // Uložit stránku a hned i všechny skripty, styly a písma, které potřebuje,
          // ať se appka příště spustí bez signálu celá (ne jen to, co se náhodou stihlo načíst).
          kopie.text().then(async (html) => {
            const c = await caches.open(CACHE);
            await c.put("/", new Response(html, { headers: { "content-type": "text/html; charset=utf-8" } }));
            const soubory = [...new Set(html.match(/\/_next\/static\/[^"'\s)\\]+/g) ?? [])];
            await Promise.all(
              soubory.map((u) =>
                c.match(u).then((uz) => uz || fetch(u).then((o) => (o.ok ? c.put(u, o) : undefined)).catch(() => undefined)),
              ),
            );
          });
          return odpoved;
        })
        .catch(() => caches.match("/").then((u) => u || Response.error())),
    );
    return;
  }

  // Skripty, styly, písma a obrázky appky: mají v názvu otisk verze, stačí je uložit jednou.
  if (url.pathname.startsWith("/_next/static/") || /\.(svg|png|ico|woff2?|webmanifest)$/.test(url.pathname) || url.pathname === "/apple-icon") {
    e.respondWith(
      caches.match(r).then(
        (ulozena) =>
          ulozena ||
          fetch(r).then((odpoved) => {
            if (odpoved.ok) {
              const kopie = odpoved.clone();
              caches.open(CACHE).then((c) => c.put(r, kopie));
            }
            return odpoved;
          }),
      ),
    );
  }
});
