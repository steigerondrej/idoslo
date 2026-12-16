"use client";

import { jeIOS, jeNaPlose, useInstalace } from "@/lib/plocha";
import { useRouter } from "next/navigation";
import { EmojiPolozky } from "./Emoji";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { formatKod, inicialaZJmena, sdiletPozvanku } from "@/lib/kosik";
import { normalizuj } from "@/lib/text";
import type { Clen, Domacnost } from "@/lib/typy";
import { KLIC_OTEVIRAT_ROVNOU } from "@/lib/kosiky";
import KosikIkona, { IKONY_KOSIKU } from "./KosikIkona";
import Postavicka, { VyberPostavicky } from "./Postavicka";
import { KodKosiku, QrPozvanka } from "./Pozvanka";
import { Potvrzeni, Rozbalit } from "./ui";
import { useOdchod } from "@/lib/pohyb";
import { JAZYKY, locale, t } from "@/lib/preklad";
import { useJazyk } from "@/lib/jazyk-kontext";
import { sVelkym } from "@/lib/text";
import VyberTematu from "./VyberTematu";
import { useTema } from "@/lib/tema";
import { jeZima, nastavitSnih, useSnihZapnuty } from "@/lib/snih";
import { MOZNOSTI_ZOBRAZENI, VZHLEDY_SEZNAMU, type PrepinacZobrazeni, type VzhledSeznamu, type Zobrazeni } from "@/lib/zobrazeni";

// Nastavení košíku (⚙, dřív ⋯, D54): hlavní stránka na jednu obrazovku, podrobnosti na podstránkách se Zpět,
// jako Nastavení v iPhonu (D26).

export const POPIS_UKLIDU: Record<string, string> = {
  "1h": "po hodině",
  "3h": "po 3 hodinách",
  rano: "druhý den ráno",
  rucne: "jen ručně",
};

type Nakup = { nazev: string; kategorie: string; nakoupeno: string };

const den = () => new Intl.DateTimeFormat(locale(), { weekday: "long", day: "numeric", month: "numeric" });

function Prepinac({ zapnuto, onZmena, popis }: { zapnuto: boolean; onZmena: () => void; popis: string }) {
  return (
    <button type="button" role="switch" aria-checked={zapnuto} onClick={onZmena} className="flex w-full items-center justify-between gap-3 py-1.5 text-left">
      <span className="font-semibold">{t(popis)}</span>
      <span className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${zapnuto ? "bg-akcent" : "bg-linka"}`}>
        <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${zapnuto ? "left-[1.375rem]" : "left-0.5"}`} />
      </span>
    </button>
  );
}

type Stranka = "hlavni" | "lide" | "ja" | "co-videt" | "oblibene" | "historie" | "mazani" | "jazyk";
export type Oblibena = { id: string; nazev: string };

const NAZVY_STRANEK: Record<Stranka, string> = {
  hlavni: "Košík",
  lide: "Lidé",
  ja: "Já a vzhled",
  "co-videt": "Co vidět",
  oblibene: "Oblíbené",
  historie: "Historie nákupů",
  mazani: "Koupené věci mazat",
  jazyk: "Jazyk",
};

// Skupina řádků jako v Nastavení: bílá karta, řádky oddělené linkou.
function Skupina({ children, popis }: { children: React.ReactNode; popis?: string }) {
  return (
    <section className="mt-4">
      <div className="divide-y divide-linka overflow-hidden rounded-2xl bg-povrch ring-1 ring-linka">{children}</div>
      {popis && <p className="mt-1.5 px-4 text-xs text-tlumena">{t(popis)}</p>}
    </section>
  );
}

function Radek({
  popis,
  hodnota,
  onClick,
  cervene,
  sipka = true,
}: {
  popis: string;
  hodnota?: string;
  onClick: () => void;
  cervene?: boolean;
  sipka?: boolean;
}) {
  return (
    <button type="button" onClick={onClick} className="bez-stisku flex w-full items-center gap-3 px-4 py-3 text-left transition-colors active:bg-povrch-2">
      <span className={`min-w-0 flex-1 truncate font-semibold ${cervene ? "text-chyba" : ""}`}>{t(popis)}</span>
      {hodnota && <span className="max-w-[45%] truncate text-tlumena">{hodnota}</span>}
      {sipka && (
        <span className="text-xl leading-none text-tlumena/60" aria-hidden>
          ›
        </span>
      )}
    </button>
  );
}

export default function PanelKosiku({
  domacnost,
  clenove,
  userId,
  naSeznamu,
  uklid,
  zobrazeni,
  oblibene,
  onOblibene,
  onDomacnost,
  onClenove,
  onPridat,
  onUklid,
  onZobrazeni,
  onVzhled,
  onUvod,
  onOdpojit,
  onSmazatUcet,
  onNavod,
  onPlocha,
  onZavrit,
  ukaz,
}: {
  domacnost: Domacnost;
  clenove: Clen[];
  userId: string;
  naSeznamu: string[];
  uklid: string | null;
  zobrazeni: Zobrazeni;
  oblibene: Oblibena[];
  onOblibene: (o: Oblibena[]) => void;
  onDomacnost: (zmena: Partial<Domacnost>) => void;
  onClenove: () => void;
  onPridat: (nazev: string) => void;
  onUklid: (hodnota: string) => void;
  onZobrazeni: (klic: PrepinacZobrazeni) => void;
  onVzhled: (v: VzhledSeznamu) => void;
  onUvod: () => void;
  onOdpojit: () => void;
  onSmazatUcet: () => Promise<void>;
  onNavod: () => void;
  onPlocha?: () => void;
  onZavrit: () => void;
  ukaz: (text: string) => void;
}) {
  // Appka zatím jen v prohlížeči (D42): nabídnout přidání na plochu (iPhone návod, Android instalace).
  const { muze: lzeInstalovat } = useInstalace();
  const [naIOSvProhlizeci] = useState(() => jeIOS() && !jeNaPlose());
  const mimoPlochu = naIOSvProhlizeci || lzeInstalovat;
  const ja = clenove.find((c) => c.user_id === userId);
  const { tema, nastavit: nastavitTema } = useTema();
  const snih = useSnihZapnuty();
  const { jazyk, nastavit: nastavitJazyk } = useJazyk();
  const router = useRouter();
  const [stranka, setStranka] = useState<Stranka>("hlavni");
  // Podstránka přijede zprava, Zpět vrací zleva; celý panel vyjede zespodu a zajede dolů (D28).
  const [smer, setSmer] = useState<"vpred" | "zpet" | null>(null);
  const { odejit, data } = useOdchod(260);
  const jdiNa = (s: Stranka) => {
    setSmer(s === "hlavni" ? "zpet" : "vpred");
    setStranka(s);
  };
  const zavrit = () => odejit(onZavrit);
  const [jmeno, setJmeno] = useState(ja?.jmeno ?? "");
  const [nazev, setNazev] = useState(domacnost.nazev);
  const [vyberIkony, setVyberIkony] = useState(false);
  const [qr, setQr] = useState(false);
  const [odebrat, setOdebrat] = useState<Clen | null>(null);
  const [novyKod, setNovyKod] = useState(false);
  const [smazatUcet, setSmazatUcet] = useState(false);
  const [historie, setHistorie] = useState<Nakup[] | null>(null);
  const [novaOblibena, setNovaOblibena] = useState("");
  const [rovnou, setRovnou] = useState(() => {
    try {
      return localStorage.getItem(KLIC_OTEVIRAT_ROVNOU) === "1";
    } catch {
      return false;
    }
  });

  // Historie se načte až při otevření její stránky.
  useEffect(() => {
    if (stranka !== "historie" || historie) return;
    supabase
      .from("historie")
      .select("nazev, kategorie, nakoupeno")
      .eq("domacnost_id", domacnost.id)
      .order("nakoupeno", { ascending: false })
      .limit(400)
      .then(({ data }) => setHistorie(data ?? []));
  }, [stranka, historie, domacnost.id]);

  const naSeznamuNorm = useMemo(() => new Set(naSeznamu.map(normalizuj)), [naSeznamu]);

  const poDnech = useMemo(() => {
    const dny = new Map<string, Nakup[]>();
    for (const h of historie ?? []) {
      const d = den().format(new Date(h.nakoupeno));
      dny.set(d, [...(dny.get(d) ?? []), h]);
    }
    return [...dny.entries()].slice(0, 8);
  }, [historie]);

  async function ulozitJmeno() {
    const j = jmeno.trim();
    if (!j || j === ja?.jmeno) return;
    const { error } = await supabase.from("clenove").update({ jmeno: j, iniciala: inicialaZJmena(j) }).eq("user_id", userId);
    if (error) ukaz(t("Jméno se nepodařilo uložit."));
    else onClenove();
  }

  async function ulozitPostavicku(id: string) {
    const { error } = await supabase.from("clenove").update({ postavicka: id }).eq("user_id", userId);
    if (error) ukaz(t("Postavičku se nepodařilo uložit."));
    else onClenove();
  }

  async function ulozitNazev() {
    const n = nazev.trim();
    if (!n || n === domacnost.nazev) return;
    onDomacnost({ nazev: n });
    const { error } = await supabase.from("domacnosti").update({ nazev: n }).eq("id", domacnost.id);
    if (error) ukaz(t("Název se nepodařilo uložit."));
  }

  async function ulozitIkonu(id: string) {
    setVyberIkony(false);
    onDomacnost({ ikona: id });
    const { error } = await supabase.from("domacnosti").update({ ikona: id }).eq("id", domacnost.id);
    if (error) ukaz(t("Obrázek se nepodařilo uložit."));
  }

  async function vymenitKod() {
    setNovyKod(false);
    const { data: kod } = await supabase.rpc("novy_kod");
    if (!kod) {
      ukaz(t("Nový kód se nepodařilo vytvořit."));
      return;
    }
    const { error } = await supabase.from("domacnosti").update({ kod_pozvanky: kod }).eq("id", domacnost.id);
    if (error) ukaz(t("Nový kód se nepodařilo uložit."));
    else {
      onDomacnost({ kod_pozvanky: kod as string });
      ukaz(t("Nový kód košíku: {kod}", { kod: formatKod(kod as string) }));
    }
  }

  async function odebratClena(c: Clen) {
    setOdebrat(null);
    const { error } = await supabase.rpc("odebrat_clena", { p_clen: c.user_id });
    if (error) ukaz(t("Odebrání zatím nejde, chybí úprava databáze."));
    else {
      ukaz(t("{jmeno} už v košíku není.", { jmeno: c.jmeno }));
      onClenove();
    }
  }

  function prepnoutRovnou() {
    const nove = !rovnou;
    setRovnou(nove);
    try {
      localStorage.setItem(KLIC_OTEVIRAT_ROVNOU, nove ? "1" : "0");
    } catch {}
  }

  async function pridatOblibenou(e: React.FormEvent) {
    e.preventDefault();
    const n = sVelkym(novaOblibena);
    if (!n || oblibene.some((o) => normalizuj(o.nazev) === normalizuj(n))) {
      setNovaOblibena("");
      return;
    }
    setNovaOblibena("");
    const { data, error } = await supabase
      .from("oblibene")
      .insert({ domacnost_id: domacnost.id, nazev: n, poradi: oblibene.length })
      .select("id, nazev")
      .single();
    if (error || !data) ukaz(t("Oblíbenou se nepodařilo uložit."));
    else onOblibene([...oblibene, data]);
  }

  async function odebratOblibenou(o: Oblibena) {
    onOblibene(oblibene.filter((x) => x.id !== o.id));
    const { error } = await supabase.from("oblibene").delete().eq("id", o.id);
    if (error) {
      ukaz(t("Oblíbenou se nepodařilo odebrat."));
      onOblibene(oblibene);
    }
  }

  const nazevTematu = t({ levandule: "Levandule", klid: "Klid", hrdina: "Superhrdina" }[tema]);

  return (
    <div {...data} className="p-obrazovka fixed inset-0 z-40 overflow-x-hidden overflow-y-auto bg-pozadi">
      <div className="mx-auto max-w-lg px-4 pb-[max(env(safe-area-inset-bottom),2rem)]">
        {/* Hlavička: přilepená nahoře i při posouvání, s rozmazaným podkladem; Zpět vlevo, Hotovo vpravo */}
        <div className="sticky top-0 z-10 -mx-4 grid grid-cols-[1fr_auto_1fr] items-center gap-2 border-b border-linka/60 bg-pozadi/85 px-4 pt-[max(env(safe-area-inset-top),0.75rem)] pb-2 backdrop-blur-md">
          <div>
            {stranka !== "hlavni" && (
              <button type="button" onClick={() => jdiNa("hlavni")} className="rounded-full bg-povrch-2 px-3.5 py-1.5 font-bold text-akcent active:bg-linka">
                ‹ {t("Nastavení")}
              </button>
            )}
          </div>
          <h2 className={`nadpis-tecka truncate text-center font-extrabold tracking-tight ${stranka === "hlavni" ? "text-2xl" : "text-lg"}`}>
            {stranka === "hlavni" ? t("Nastavení") : t(NAZVY_STRANEK[stranka])}
          </h2>
          <button type="button" onClick={zavrit} className="tlacitko justify-self-end rounded-full bg-akcent px-4 py-1.5 font-bold text-na-akcentu shadow-sm active:bg-akcent-tmave">
            {t("Hotovo")}
          </button>
        </div>

        <div key={stranka} className={smer === "vpred" ? "p-vpred" : smer === "zpet" ? "p-zpet" : ""}>
        {stranka === "hlavni" && (
          <>
            {/* Košík: obrázek, název, kód a pozvání */}
            <section className="mt-3 rounded-3xl bg-povrch p-4 ring-1 ring-linka">
              <div className="flex items-center gap-3">
                <button type="button" onClick={() => setVyberIkony((v) => !v)} aria-label={t("Změnit obrázek košíku")} className="relative shrink-0">
                  <KosikIkona id={domacnost.ikona} className="h-14 w-14" />
                  <span className="tlacitko absolute -right-1 -bottom-1 flex h-5 w-5 items-center justify-center rounded-full bg-akcent text-[10px] text-na-akcentu ring-2 ring-povrch">
                    ✎
                  </span>
                </button>
                <input
                  value={nazev}
                  onChange={(e) => setNazev(e.target.value)}
                  onBlur={ulozitNazev}
                  aria-label={t("Název košíku")}
                  className="min-w-0 flex-1 rounded-xl bg-transparent px-2 py-1.5 text-2xl font-extrabold outline-none focus:bg-povrch-2"
                />
              </div>
              <Rozbalit otevreno={vyberIkony}>
                <div className="mt-3 grid grid-cols-5 gap-2">
                  {IKONY_KOSIKU.map((i) => (
                    <button
                      key={i.id}
                      type="button"
                      aria-label={t(i.nazev)}
                      onClick={() => ulozitIkonu(i.id)}
                      className={`aspect-square rounded-2xl p-1 ${domacnost.ikona === i.id ? "bg-akcent-svetle ring-2 ring-akcent" : "bg-povrch-2"}`}
                    >
                      <KosikIkona id={i.id} className="h-full w-full" />
                    </button>
                  ))}
                </div>
              </Rozbalit>
              <div className="mt-3">
                <KodKosiku kod={domacnost.kod_pozvanky} />
              </div>
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => sdiletPozvanku(domacnost.nazev, domacnost.kod_pozvanky)}
                  className="tlacitko flex-1 rounded-2xl bg-akcent py-3 font-bold text-na-akcentu active:bg-akcent-tmave"
                >
                  {t("Poslat odkaz")}
                </button>
                <button type="button" onClick={() => setQr(true)} className="rounded-2xl bg-povrch-2 px-5 py-3 font-bold active:bg-linka">
                  QR
                </button>
              </div>
            </section>

            <Skupina>
              <Radek popis="Lidé" hodnota={String(clenove.length)} onClick={() => jdiNa("lide")} />
              <Radek popis="Já a vzhled" hodnota={`${ja?.jmeno ?? ""} · ${nazevTematu}`} onClick={() => jdiNa("ja")} />
              <Radek popis="Co vidět" onClick={() => jdiNa("co-videt")} />
              {/* D51: po spuštění rovnou do posledního košíku, tam kde člověk skončil (Košík, nebo Úkolníček) */}
              <Radek popis="Přeskočit úvodní obrazovku" hodnota={t(rovnou ? "Zapnuto" : "Vypnuto")} onClick={prepnoutRovnou} sipka={false} />
              {jeZima() && (
                <Radek popis="Sníh ❄️" hodnota={t(snih ? "Padá" : "Vypnutý")} onClick={() => nastavitSnih(!snih)} sipka={false} />
              )}
              <Radek popis="Oblíbené" hodnota={String(oblibene.length)} onClick={() => jdiNa("oblibene")} />
              <Radek popis="Historie nákupů" onClick={() => jdiNa("historie")} />
              <Radek popis="Jazyk" hodnota={JAZYKY.find((j) => j.id === jazyk)?.nazev} onClick={() => jdiNa("jazyk")} />
              {uklid && <Radek popis="Koupené mazat" hodnota={t(POPIS_UKLIDU[uklid])} onClick={() => jdiNa("mazani")} />}
            </Skupina>

            <Skupina>
              {onPlocha && mimoPlochu && <Radek popis="Přidat na plochu" onClick={onPlocha} sipka={false} />}
              <Radek popis="Pustit návod" onClick={onNavod} sipka={false} />
              <Radek popis="Všechny košíky" onClick={onUvod} sipka={false} />
              <Radek popis="Vyměnit kód košíku" onClick={() => setNovyKod(true)} sipka={false} />
              <Radek popis="Ochrana soukromí" onClick={() => router.push("/soukromi")} sipka={false} />
            </Skupina>

            <Skupina>
              <Radek popis="Odpojit košík z tohoto telefonu" onClick={onOdpojit} cervene sipka={false} />
              <Radek popis="Smazat můj účet" onClick={() => setSmazatUcet(true)} cervene sipka={false} />
            </Skupina>
          </>
        )}

        {stranka === "lide" && (
          <Skupina popis="Pozvat dalšího jde odkazem nebo QR na hlavní stránce.">
            {clenove.map((c) => (
              <div key={c.user_id} className="flex items-center gap-3 px-4 py-2.5">
                <Postavicka id={c.postavicka} iniciala={c.iniciala} className="h-10 w-10 text-sm" />
                <span className="min-w-0 flex-1 truncate font-semibold">
                  {c.jmeno}
                  {c.user_id === userId && <span className="font-normal text-tlumena"> (ty)</span>}
                </span>
                {c.user_id !== userId && (
                  <button type="button" onClick={() => setOdebrat(c)} className="rounded-full px-3 py-1.5 text-sm font-semibold text-chyba active:bg-povrch-2">
                    {t("Odebrat")}
                  </button>
                )}
              </div>
            ))}
          </Skupina>
        )}

        {stranka === "ja" && (
          <section className="mt-5 rounded-3xl bg-povrch p-4 ring-1 ring-linka">
            <label className="text-sm font-bold" htmlFor="moje-jmeno">
              {t("Jak ti říkat")}
            </label>
            <input
              id="moje-jmeno"
              value={jmeno}
              onChange={(e) => setJmeno(e.target.value)}
              onBlur={ulozitJmeno}
              className="mt-2 w-full rounded-xl border border-linka bg-povrch px-3 py-2.5 text-base outline-none focus:border-akcent"
            />
            <VyberPostavicky vybrana={ja?.postavicka ?? ""} onVyber={ulozitPostavicku} />
            <VyberTematu vybrane={tema} onVyber={nastavitTema} />
          </section>
        )}

        {stranka === "co-videt" && (
          <>
            {/* Vzhled seznamu (D29): tři varianty s malým náhledem */}
            <p className="mt-5 px-4 text-xs font-extrabold uppercase tracking-wider text-tlumena">{t("Vzhled seznamu")}</p>
            <div className="mt-1.5 grid grid-cols-3 gap-2">
              {VZHLEDY_SEZNAMU.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  aria-pressed={zobrazeni.vzhled === v.id}
                  onClick={() => onVzhled(v.id)}
                  className={`rounded-2xl bg-povrch p-2.5 text-left ring-1 transition-colors ${
                    zobrazeni.vzhled === v.id ? "ring-2 ring-akcent" : "ring-linka"
                  }`}
                >
                  <NahledVzhledu vzhled={v.id} />
                  <span className="mt-2 block text-sm font-bold">{t(v.nazev)}</span>
                  <span className="block text-[11px] leading-tight text-tlumena">{t(v.popis)}</span>
                </button>
              ))}
            </div>
            <p className="mt-5 px-4 text-xs font-extrabold uppercase tracking-wider text-tlumena">{t("V seznamu")}</p>
            <div className="mt-1.5 rounded-2xl bg-povrch px-4 py-1.5 ring-1 ring-linka">
              {MOZNOSTI_ZOBRAZENI.map((m) => (
                <Prepinac key={m.klic} zapnuto={zobrazeni[m.klic]} onZmena={() => onZobrazeni(m.klic)} popis={m.popis} />
              ))}
            </div>
            <p className="mt-5 px-4 text-xs font-extrabold uppercase tracking-wider text-tlumena">{t("Po spuštění")}</p>
            <div className="mt-1.5 rounded-2xl bg-povrch px-4 py-1.5 ring-1 ring-linka">
              <Prepinac zapnuto={rovnou} onZmena={prepnoutRovnou} popis="Přeskočit úvodní obrazovku" />
            </div>
            <p className="mt-1.5 px-4 text-xs text-tlumena">{t("Appka se otevře v posledním košíku, tam kde jsi skončil: v košíku, nebo v úkolníčku.")}</p>
            <p className="mt-1.5 px-4 text-xs text-tlumena">{t("Všechno jen na tomhle telefonu.")}</p>
          </>
        )}

        {stranka === "oblibene" && (
          <>
            <p className="mt-2 px-1 text-sm text-tlumena">{t("Věci, které kupujete pořád. V seznamu je máš pod srdíčkem vedle pole. Společné pro celý košík.")}</p>
            <form onSubmit={pridatOblibenou} className="mt-3 flex gap-2">
              <input
                value={novaOblibena}
                onChange={(e) => setNovaOblibena(e.target.value)}
                placeholder={t("Přidat oblíbenou…")}
                autoCapitalize="sentences"
                className="min-w-0 flex-1 rounded-xl border border-linka bg-povrch px-3 py-2.5 text-base outline-none focus:border-akcent"
              />
              <button
                type="submit"
                disabled={!novaOblibena.trim()}
                className="tlacitko rounded-xl bg-akcent px-4 font-bold text-na-akcentu disabled:bg-povrch-2 disabled:text-tlumena"
              >
                {t("Přidat")}
              </button>
            </form>
            {oblibene.length > 0 && (
              <Skupina>
                {oblibene.map((o) => (
                  <div key={o.id} className="flex items-center gap-3 px-4 py-2.5">
                    <span className="text-xl leading-none">
                      <EmojiPolozky nazev={o.nazev} kategorie="ostatni" />
                    </span>
                    <span className="min-w-0 flex-1 truncate font-semibold">{o.nazev}</span>
                    <button
                      type="button"
                      onClick={() => odebratOblibenou(o)}
                      aria-label={t("Odebrat {nazev} z oblíbených", { nazev: o.nazev })}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-lg text-tlumena active:bg-povrch-2 active:text-chyba"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </Skupina>
            )}
          </>
        )}

        {stranka === "historie" && (
          <section className="mt-4">
            {historie === null ? (
              <p className="px-1 text-sm text-tlumena">{t("Načítám…")}</p>
            ) : historie.length === 0 ? (
              <p className="px-1 text-sm text-tlumena">{t("Zatím žádný uzavřený nákup.")}</p>
            ) : (
              <>
                <p className="px-1 text-sm text-tlumena">{t("Ťukni na věc a je zpátky na seznamu.")}</p>
                {poDnech.map(([d, veci]) => (
                  <div key={d} className="mt-4">
                    <p className="px-1 text-xs font-extrabold uppercase tracking-wider text-tlumena">{d}</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {veci.map((v, i) => {
                        const uz = naSeznamuNorm.has(normalizuj(v.nazev));
                        return (
                          <button
                            key={i}
                            type="button"
                            onClick={() => onPridat(v.nazev)}
                            className={`flex items-center gap-1.5 rounded-full py-1.5 pr-3 pl-2 text-sm font-semibold ${uz ? "bg-akcent-svetle text-akcent" : "bg-povrch ring-1 ring-linka active:bg-povrch-2"}`}
                          >
                            <span className="text-base leading-none">
                              <EmojiPolozky nazev={v.nazev} kategorie={v.kategorie} />
                            </span>
                            {v.nazev}
                            {uz && " ✓"}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </>
            )}
          </section>
        )}

        {stranka === "jazyk" && (
          <Skupina>
            {JAZYKY.map((j) => (
              <button
                key={j.id}
                type="button"
                onClick={() => nastavitJazyk(j.id)}
                className="bez-stisku flex w-full items-center px-4 py-3.5 text-left font-semibold active:bg-povrch-2"
              >
                <span className="flex-1">{j.nazev}</span>
                {jazyk === j.id && <span className="font-bold text-akcent">✓</span>}
              </button>
            ))}
          </Skupina>
        )}

        {stranka === "mazani" && (
          <Skupina popis="Platí pro celý košík. Koupené věci zmizí ze sekce Koupeno, v historii zůstanou.">
            {Object.entries(POPIS_UKLIDU).map(([k, popis]) => (
              <button
                key={k}
                type="button"
                onClick={() => onUklid(k)}
                className="flex w-full items-center px-4 py-3.5 text-left font-semibold active:bg-povrch-2"
              >
                <span className="flex-1">{sVelkym(t(popis))}</span>
                {uklid === k && <span className="font-bold text-akcent">✓</span>}
              </button>
            ))}
          </Skupina>
        )}
        </div>
      </div>

      {qr && <QrPozvanka nazev={domacnost.nazev} kod={domacnost.kod_pozvanky} onZavrit={() => setQr(false)} />}
      {odebrat && (
        <Potvrzeni
          titulek={t("Odebrat {jmeno} z košíku?", { jmeno: odebrat.jmeno })}
          text={t("Na telefonu, kde je {jmeno} přihlášený, košík zmizí. Vrátit se jde jen kódem košíku. Přidané položky zůstanou.", { jmeno: odebrat.jmeno })}
          potvrdit={t("Odebrat")}
          nebezpecne
          onPotvrdit={() => odebratClena(odebrat)}
          onZrusit={() => setOdebrat(null)}
        >
          <Postavicka id={odebrat.postavicka} iniciala={odebrat.iniciala} className="mb-3 h-14 w-14 text-xl" />
        </Potvrzeni>
      )}
      {smazatUcet && (
        <Potvrzeni
          titulek={t("Smazat tvůj účet?")}
          text={
            clenove.length <= 1
              ? t("Jsi v košíku „{nazev}“ poslední, takže se smaže celý: seznam, historie i oblíbené. Vrátit to nejde.", { nazev: domacnost.nazev })
              : t("Smaže se tvoje jméno a přihlášení v košíku „{nazev}“, na všech tvých zařízeních. Věci, které jsi přidal, zůstanou ostatním na seznamu. Vrátit to nejde.", { nazev: domacnost.nazev })
          }
          potvrdit={t("Smazat účet")}
          nebezpecne
          onPotvrdit={() => {
            setSmazatUcet(false);
            onSmazatUcet();
          }}
          onZrusit={() => setSmazatUcet(false)}
        />
      )}
      {novyKod && (
        <Potvrzeni
          titulek={t("Vyměnit kód košíku?")}
          text={t("Starý kód a staré odkazy přestanou fungovat. Lidé, kteří už v košíku jsou, zůstanou. Hodí se, když se kód dostal, kam neměl.")}
          potvrdit={t("Vyměnit kód")}
          onPotvrdit={vymenitKod}
          onZrusit={() => setNovyKod(false)}
        />
      )}
    </div>
  );
}

// Malý náhled vzhledu seznamu pro výběr v Co vidět.
function NahledVzhledu({ vzhled }: { vzhled: VzhledSeznamu }) {
  const cara = "h-1.5 rounded-full bg-linka";
  if (vzhled === "dlazdice")
    return (
      <span className="grid h-12 grid-cols-3 gap-1" aria-hidden>
        {["🍅", "🥛", "🍞", "🧀", "🍌", "☕"].map((e) => (
          <span key={e} className="flex items-center justify-center rounded-md bg-povrch-2 text-[11px]">
            {e}
          </span>
        ))}
      </span>
    );
  if (vzhled === "karty")
    return (
      <span className="flex h-12 flex-col justify-between" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span key={i} className="flex items-center gap-1 rounded-md bg-povrch-2 px-1 py-0.5">
            <span className="h-1.5 w-1.5 rounded-full border border-tlumena" />
            <span className={`${cara} flex-1`} />
          </span>
        ))}
      </span>
    );
  return (
    <span className="flex h-12 flex-col justify-around rounded-md bg-povrch-2 px-1" aria-hidden>
      {[0, 1, 2, 3].map((i) => (
        <span key={i} className="flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full border border-tlumena" />
          <span className={`${cara} flex-1`} />
        </span>
      ))}
    </span>
  );
}
