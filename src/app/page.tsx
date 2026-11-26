import type { Metadata } from "next";
import { headers } from "next/headers";
import Brana from "@/components/Brana";
import type { Jazyk } from "@/lib/preklad";

// Stránka závisí na jazyku prohlížeče (hlavička Accept-Language), vykreslí se při každém načtení.
export const instant = false;

// Jazyk představení podle prohlížeče (čeština a slovenština → česky, jinak anglicky), stejně jako appka.
async function jazykZHlavicky(): Promise<Jazyk> {
  const h = (await headers()).get("accept-language") ?? "";
  return /^(cs|sk)/i.test(h.trim()) ? "cs" : "en";
}

const POPIS: Record<Jazyk, Metadata> = {
  cs: {
    title: "iDošlo: společný nákupní seznam pro celou domácnost",
    description: "Co dojde, napíšeš do košíku. Kdo jde nakoupit, má to hned v telefonu. Zdarma, bez registrace.",
  },
  en: {
    title: "iDošlo: one shopping list for the whole household",
    description: "When something runs out, add it. Whoever goes shopping has it on their phone right away. Free, no sign-up.",
  },
};

export async function generateMetadata(): Promise<Metadata> {
  const j = await jazykZHlavicky();
  const m = POPIS[j];
  return {
    ...m,
    openGraph: { title: m.title ?? undefined, description: m.description ?? undefined, type: "website", siteName: "iDošlo" },
    twitter: { card: "summary_large_image", title: m.title ?? undefined, description: m.description ?? undefined },
  };
}

export default async function Home() {
  return <Brana jazyk={await jazykZHlavicky()} />;
}
