"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { pouzitJazyk, zjistitJazyk, type Jazyk } from "@/lib/preklad";

// Zásady ochrany osobních údajů (D40). Stručně a lidsky, česky i anglicky podle jazyka telefonu.
// Není to právní rada. Provozovatel DIPE Studio (D41); právní název, IČO, sídlo a e-mail doplní Ondřej.

const OBSAH: Record<Jazyk, { nadpis: string; zpet: string; aktualizace: string; sekce: [string, string[]][] }> = {
  cs: {
    nadpis: "Ochrana soukromí",
    zpet: "← Zpět do appky",
    aktualizace: "Platí od 26. 11. 2026",
    sekce: [
      ["Kdo appku provozuje", ["iDošlo provozuje DIPE Studio, [doplnit: právní název firmy, IČO a sídlo].", "Dotazy k osobním údajům: [doplnit: e-mail]."]],
      [
        "Co o tobě ukládáme",
        [
          "Jméno nebo přezdívku, kterou si v košíku zvolíš, postavičku a vzhled appky.",
          "Obsah košíku: název a obrázek košíku, věci na seznamu (název, množství, poznámka), oblíbené, historii nákupů a kdo co kdy přidal nebo odškrtl.",
          "Anonymní identifikátor přihlášení. Nechceme e-mail, telefon ani heslo.",
          "Starší účty založené přes e-mail mají uložený i e-mail.",
        ],
      ],
      [
        "K čemu to slouží",
        [
          "Jen k provozu sdíleného nákupního seznamu: aby lidé v jednom košíku viděli stejný seznam.",
          "Počty košíků a jejich aktivity sledujeme jen souhrnně z databáze (kolik košíků je aktivních), bez sledování v telefonu a bez reklamních cookies.",
        ],
      ],
      [
        "Kdo data vidí",
        [
          "Lidé ve stejném košíku vidí tvoje jméno, postavičku a co jsi přidal.",
          "Data ukládá Supabase v EU (Irsko). Appku doručuje Vercel. Oba data zpracovávají jen pro nás.",
          "Nikomu data neprodáváme ani je nepoužíváme na reklamu.",
        ],
      ],
      [
        "V tvém telefonu",
        ["Appka si v telefonu pamatuje přihlášení ke košíkům, poslední stav seznamu a změny, které čekají na signál. Smažeš je odebráním appky nebo odpojením košíku."],
      ],
      [
        "Jak dlouho a jak smazat",
        [
          "Data držíme, dokud účet existuje.",
          "Účet smažeš v appce: nastavení ⚙️ → Smazat můj účet. Smaže se tvoje jméno a přihlášení; když jsi v košíku poslední, smaže se celý košík.",
        ],
      ],
      [
        "Tvoje práva",
        [
          "Máš právo na přístup k údajům, opravu, výmaz, omezení zpracování, přenositelnost a námitku. Stačí napsat na kontakt výše.",
          "Stížnost můžeš podat Úřadu pro ochranu osobních údajů (uoou.gov.cz).",
        ],
      ],
    ],
  },
  en: {
    nadpis: "Privacy",
    zpet: "← Back to the app",
    aktualizace: "Effective 26 Nov 2026",
    sekce: [
      ["Who runs the app", ["iDošlo is run by DIPE Studio, [to be completed: legal company name, company ID and registered address].", "Privacy questions: [to be completed: email]."]],
      [
        "What we store",
        [
          "The name or nickname you choose in a basket, your buddy and app look.",
          "Basket content: basket name and picture, list items (name, amount, note), favourites, shopping history, and who added or ticked what and when.",
          "An anonymous sign-in identifier. We don't ask for email, phone or password.",
          "Older accounts created with email also store that email.",
        ],
      ],
      [
        "Why",
        [
          "Only to run the shared shopping list, so everyone in a basket sees the same list.",
          "We count baskets and activity only in aggregate from the database, with no tracking on your phone and no advertising cookies.",
        ],
      ],
      [
        "Who sees the data",
        [
          "People in the same basket see your name, buddy and what you added.",
          "Data is stored by Supabase in the EU (Ireland). The app is delivered by Vercel. Both process data only on our behalf.",
          "We never sell data or use it for advertising.",
        ],
      ],
      [
        "On your phone",
        ["The app remembers basket sign-ins, the latest list and changes waiting for signal. Removing the app or disconnecting a basket deletes them."],
      ],
      [
        "How long and how to delete",
        [
          "We keep data while your account exists.",
          "Delete your account in the app: settings ⚙️ → Delete my account. Your name and sign-in are deleted; if you're the last one in a basket, the whole basket goes.",
        ],
      ],
      [
        "Your rights",
        [
          "You can ask for access, correction, deletion, restriction, portability, or object. Just write to the contact above.",
          "You can also complain to your data protection authority.",
        ],
      ],
    ],
  },
};

export default function Soukromi() {
  const [jazyk, setJazyk] = useState<Jazyk>("cs");
  useEffect(() => {
    const t = setTimeout(() => {
      const j = zjistitJazyk();
      pouzitJazyk(j);
      setJazyk(j);
    }, 0);
    return () => clearTimeout(t);
  }, []);
  const o = OBSAH[jazyk];
  return (
    <main className="mx-auto w-full max-w-lg px-5 pt-[max(env(safe-area-inset-top),1.5rem)] pb-12">
      <Link href="/" className="text-sm font-bold text-akcent">
        {o.zpet}
      </Link>
      <h1 className="mt-4 text-3xl font-extrabold tracking-tight">{o.nadpis}</h1>
      <p className="mt-1 text-sm text-tlumena">{o.aktualizace}</p>
      {o.sekce.map(([nadpis, odstavce]) => (
        <section key={nadpis} className="mt-6">
          <h2 className="text-lg font-extrabold">{nadpis}</h2>
          {odstavce.map((t) => (
            <p key={t} className="mt-2 leading-relaxed text-inkoust/90">
              {t}
            </p>
          ))}
        </section>
      ))}
    </main>
  );
}
