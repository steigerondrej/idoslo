// Manifest appky (D42). Dynamický kvůli iPhonu: s ikonou na ploše si uloží start_url, a když
// člověk přidává appku z rozjetého košíku, start_url nese kód košíku a kdo je (viz lib/plocha.ts).

export function GET(req: Request) {
  const url = new URL(req.url);
  const p = new URLSearchParams();
  const kosik = url.searchParams.get("kosik");
  const jako = url.searchParams.get("jako");
  if (kosik && /^[A-Za-z0-9-]{4,16}$/.test(kosik)) p.set("kosik", kosik);
  if (jako && /^[0-9a-f-]{36}$/i.test(jako)) p.set("jako", jako);
  const dotaz = p.toString() ? `?${p}` : "";

  const manifest = {
    name: "iDošlo",
    short_name: "iDošlo",
    description: "Sdílený rodinný nákupní seznam",
    id: "/",
    start_url: `/${dotaz}`,
    scope: "/",
    display: "standalone",
    background_color: "#f6f4fb",
    theme_color: "#f6f4fb",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
  return new Response(JSON.stringify(manifest), {
    headers: { "Content-Type": "application/manifest+json", "Cache-Control": "public, max-age=0, must-revalidate" },
  });
}
