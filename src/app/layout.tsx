import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";

// Zaoblené, přátelské písmo s plnou češtinou.
const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin", "latin-ext"],
});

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
    { media: "(prefers-color-scheme: light)", color: "#f3f7fb" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1720" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="cs"
      className={`${nunito.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-pozadi font-sans text-inkoust">{children}</body>
    </html>
  );
}
