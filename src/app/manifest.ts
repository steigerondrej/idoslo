import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "iDošlo",
    short_name: "iDošlo",
    description: "Sdílený rodinný nákupní seznam",
    start_url: "/",
    display: "standalone",
    background_color: "#f6f4fb",
    theme_color: "#f6f4fb",
    lang: "cs",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
