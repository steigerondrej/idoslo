import type { Metadata, Viewport } from "next";
import { Bangers, Figtree, Nunito } from "next/font/google";
import "./globals.css";

// Písma témat: Levandule (Nunito), Klid (Figtree), Superhrdina (Bangers).
const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin", "latin-ext"] });
const figtree = Figtree({ variable: "--font-figtree", subsets: ["latin", "latin-ext"], preload: false });
const bangers = Bangers({ variable: "--font-bangers", weight: "400", subsets: ["latin", "latin-ext"], preload: false });

export const metadata: Metadata = {
  title: "iDošlo",
  description: "Sdílený rodinný nákupní seznam",
  metadataBase: new URL(process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000"),
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "iDošlo", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f4fb" },
    { media: "(prefers-color-scheme: dark)", color: "#15121f" },
  ],
};

// Téma nastavit ještě před vykreslením, ať appka neblikne výchozími barvami.
const nastavTema = `try{var t=localStorage.getItem("idoslo-tema");if(t)document.documentElement.dataset.tema=t}catch(e){}`;

// Vstupní brána na / (D42): rozhodnout před vykreslením, jestli ukázat představení (nový člověk
// v prohlížeči), appku (z plochy, nebo už má košík) nebo pozvánku na plochu (odkaz v Safari na iPhonu).
const nastavRezim = `try{if(location.pathname==="/"){var q=location.search,l=localStorage,d=document.documentElement,`
  + `s=matchMedia("(display-mode: standalone)").matches||navigator.standalone===true,`
  + `ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1),`
  + `p=/[?&](kosik|pozvanka)=/.test(q),m=false;for(var i=0;i<l.length;i++){var k=l.key(i);`
  + `if((k==="idoslo-kosiky"&&l.getItem(k)!=="[]")||/^sb-.+-auth-token$/.test(k))m=true}`
  + `d.dataset.rezim=(s||m||/[?&]app(=|&|$)/.test(q))?"app":p?(ios?"pozvanka":"app"):"web"}}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="cs"
      suppressHydrationWarning
      className={`${nunito.variable} ${figtree.variable} ${bangers.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: nastavTema + nastavRezim }} />
      </head>
      <body className="flex min-h-full flex-col bg-pozadi font-sans text-inkoust">{children}</body>
    </html>
  );
}
