import type { Metadata, Viewport } from "next";
import { Bangers, Figtree, JetBrains_Mono, Nunito } from "next/font/google";
import "./globals.css";

// Písma témat: Levandule (Nunito), Klid (Figtree), Terminál (JetBrains Mono), Superhrdina (Bangers).
const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin", "latin-ext"] });
const figtree = Figtree({ variable: "--font-figtree", subsets: ["latin", "latin-ext"], preload: false });
const mono = JetBrains_Mono({ variable: "--font-mono-tema", subsets: ["latin", "latin-ext"], preload: false });
const bangers = Bangers({ variable: "--font-bangers", weight: "400", subsets: ["latin", "latin-ext"], preload: false });

export const metadata: Metadata = {
  title: "iDošlo",
  description: "Sdílený rodinný nákupní seznam",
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

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="cs"
      suppressHydrationWarning
      className={`${nunito.variable} ${figtree.variable} ${mono.variable} ${bangers.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: nastavTema }} />
      </head>
      <body className="flex min-h-full flex-col bg-pozadi font-sans text-inkoust">{children}</body>
    </html>
  );
}
