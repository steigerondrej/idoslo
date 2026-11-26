"use client";

import { EmojiPolozky } from "./Emoji";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { formatKod, inicialaZJmena, sdiletPozvanku } from "@/lib/kosik";
import { normalizuj } from "@/lib/text";
import type { Clen, Domacnost } from "@/lib/typy";
import { KLIC_OTEVIRAT_ROVNOU } from "./KartaKosiku";
import KosikIkona, { IKONY_KOSIKU } from "./KosikIkona";
import Postavicka, { VyberPostavicky } from "./Postavicka";
import { KodKosiku, QrPozvanka } from "./Pozvanka";
import { Potvrzeni } from "./ui";
import VyberTematu from "./VyberTematu";
import { useTema } from "@/lib/tema";
import { MOZNOSTI_ZOBRAZENI, type Zobrazeni } from "@/lib/zobrazeni";

// Panel Košík: všechno o košíku na jednom místě (místo malého menu).

export const POPIS_UKLIDU: Record<string, string> = {
  "1h": "po hodině",
  "3h": "po 3 hodinách",
  rano: "druhý den ráno",
  rucne: "jen ručně",
};

type Nakup = { nazev: string; kategorie: string; nakoupeno: string };

const den = new Intl.DateTimeFormat("cs-CZ", { weekday: "long", day: "numeric", month: "numeric" });

function Sekce({ nadpis, children }: { nadpis: string; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <h3 className="mb-2 px-1 text-xs font-extrabold uppercase tracking-wider text-tlumena">{nadpis}</h3>
      <div className="rounded-3xl bg-povrch p-4 ring-1 ring-linka">{children}</div>
    </section>
  );
}

function Prepinac({ zapnuto, onZmena, popis }: { zapnuto: boolean; onZmena: () => void; popis: string }) {
  return (
    <button type="button" role="switch" aria-checked={zapnuto} onClick={onZmena} className="flex w-full items-center justify-between gap-3 py-1.5 text-left">
      <span className="font-semibold">{popis}</span>
      <span className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${zapnuto ? "bg-akcent" : "bg-linka"}`}>
        <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${zapnuto ? "left-[1.375rem]" : "left-0.5"}`} />
      </span>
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
  onDomacnost,
  onClenove,
  onPridat,
  onUklid,
  onZobrazeni,
  onUvod,
  onOdpojit,
  onNavod,
  onZavrit,
  ukaz,
}: {
  domacnost: Domacnost;
  clenove: Clen[];
  userId: string;
  naSeznamu: string[];
  uklid: string | null;
  zobrazeni: Zobrazeni;
  onDomacnost: (zmena: Partial<Domacnost>) => void;
  onClenove: () => void;
  onPridat: (nazev: string) => void;
  onUklid: (hodnota: string) => void;
  onZobrazeni: (klic: keyof Zobrazeni) => void;
  onUvod: () => void;
  onOdpojit: () => void;
  onNavod: () => void;
  onZavrit: () => void;
  ukaz: (text: string) => void;
}) {
  const ja = clenove.find((c) => c.user_id === userId);
  const { tema, nastavit: nastavitTema } = useTema();
  const [jmeno, setJmeno] = useState(ja?.jmeno ?? "");
  const [nazev, setNazev] = useState(domacnost.nazev);
  const [vyberIkony, setVyberIkony] = useState(false);
  const [qr, setQr] = useState(false);
  const [odebrat, setOdebrat] = useState<Clen | null>(null);
  const [novyKod, setNovyKod] = useState(false);
  const [historie, setHistorie] = useState<Nakup[] | null>(null);
  const [odKdy, setOdKdy] = useState(0); // hranice „posledních 8 týdnů“ pro Často kupujete
  const [rovnou, setRovnou] = useState(() => {
    try {
      return localStorage.getItem(KLIC_OTEVIRAT_ROVNOU) === "1";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    supabase
      .from("historie")
      .select("nazev, kategorie, nakoupeno")
      .eq("domacnost_id", domacnost.id)
      .order("nakoupeno", { ascending: false })
      .limit(400)
      .then(({ data }) => {
        setOdKdy(Date.now() - 56 * 86400000);
        setHistorie(data ?? []);
      });
  }, [domacnost.id]);

  const naSeznamuNorm = useMemo(() => new Set(naSeznamu.map(normalizuj)), [naSeznamu]);

  // Často kupujete: posledních 8 týdnů, nejčastější věci, které teď na seznamu nejsou (PRD 3.5).
  const casto = useMemo(() => {
    if (!historie) return [];
    const pocty = new Map<string, { nazev: string; kategorie: string; n: number }>();
    for (const h of historie) {
      if (new Date(h.nakoupeno).getTime() < odKdy) continue;
      const k = normalizuj(h.nazev);
      const z = pocty.get(k) ?? { nazev: h.nazev, kategorie: h.kategorie, n: 0 };
      z.n++;
      pocty.set(k, z);
    }
    return [...pocty.entries()]
      .filter(([k]) => !naSeznamuNorm.has(k))
      .sort((a, b) => b[1].n - a[1].n)
      .slice(0, 10)
      .map(([, z]) => z);
  }, [historie, naSeznamuNorm, odKdy]);

  const poDnech = useMemo(() => {
    const dny = new Map<string, Nakup[]>();
    for (const h of historie ?? []) {
      const d = den.format(new Date(h.nakoupeno));
      dny.set(d, [...(dny.get(d) ?? []), h]);
    }
    return [...dny.entries()].slice(0, 5);
  }, [historie]);

  async function ulozitJmeno() {
    const j = jmeno.trim();
    if (!j || j === ja?.jmeno) return;
    const { error } = await supabase.from("clenove").update({ jmeno: j, iniciala: inicialaZJmena(j) }).eq("user_id", userId);
    if (error) ukaz("Jméno se nepodařilo uložit.");
    else onClenove();
  }

  async function ulozitPostavicku(id: string) {
    const { error } = await supabase.from("clenove").update({ postavicka: id }).eq("user_id", userId);
    if (error) ukaz("Postavičku se nepodařilo uložit.");
    else onClenove();
  }

  async function ulozitNazev() {
    const n = nazev.trim();
    if (!n || n === domacnost.nazev) return;
    onDomacnost({ nazev: n });
    const { error } = await supabase.from("domacnosti").update({ nazev: n }).eq("id", domacnost.id);
    if (error) ukaz("Název se nepodařilo uložit.");
  }

  async function ulozitIkonu(id: string) {
    setVyberIkony(false);
    onDomacnost({ ikona: id });
    const { error } = await supabase.from("domacnosti").update({ ikona: id }).eq("id", domacnost.id);
    if (error) ukaz("Obrázek se nepodařilo uložit.");
  }

  async function vymenitKod() {
    setNovyKod(false);
    const { data: kod } = await supabase.rpc("novy_kod");
    if (!kod) {
      ukaz("Nový kód se nepodařilo vytvořit.");
      return;
    }
    const { error } = await supabase.from("domacnosti").update({ kod_pozvanky: kod }).eq("id", domacnost.id);
    if (error) ukaz("Nový kód se nepodařilo uložit.");
    else {
      onDomacnost({ kod_pozvanky: kod as string });
      ukaz(`Nový kód košíku: ${formatKod(kod as string)}`);
    }
  }

  async function odebratClena(c: Clen) {
    setOdebrat(null);
    const { error } = await supabase.rpc("odebrat_clena", { p_clen: c.user_id });
    if (error) ukaz("Odebrání zatím nejde, chybí úprava databáze.");
    else {
      ukaz(`${c.jmeno} už v košíku není.`);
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

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-pozadi">
      <div className="mx-auto max-w-lg px-4 pt-[max(env(safe-area-inset-top),1rem)] pb-[max(env(safe-area-inset-bottom),2rem)]">
        <div className="flex items-center justify-between">
          <h2 className="nadpis-tecka text-2xl font-extrabold tracking-tight">Košík</h2>
          <button type="button" onClick={onZavrit} className="rounded-full bg-povrch-2 px-4 py-2 font-bold active:bg-linka">
            Hotovo
          </button>
        </div>

        {/* Košík */}
        <Sekce nadpis="Košík">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setVyberIkony((v) => !v)} aria-label="Změnit obrázek košíku" className="relative shrink-0">
              <KosikIkona id={domacnost.ikona} className="h-16 w-16" />
              <span className="tlacitko absolute -right-1 -bottom-1 flex h-6 w-6 items-center justify-center rounded-full bg-akcent text-xs text-na-akcentu ring-2 ring-povrch">
                ✎
              </span>
            </button>
            <input
              value={nazev}
              onChange={(e) => setNazev(e.target.value)}
              onBlur={ulozitNazev}
              aria-label="Název košíku"
              className="min-w-0 flex-1 rounded-xl bg-povrch-2 px-3 py-2.5 text-xl font-extrabold outline-none focus:ring-2 focus:ring-akcent"
            />
          </div>
          {vyberIkony && (
            <div className="mt-3 grid grid-cols-5 gap-2">
              {IKONY_KOSIKU.map((i) => (
                <button
                  key={i.id}
                  type="button"
                  aria-label={i.nazev}
                  onClick={() => ulozitIkonu(i.id)}
                  className={`aspect-square rounded-2xl p-1 ${domacnost.ikona === i.id ? "bg-akcent-svetle ring-2 ring-akcent" : "bg-povrch-2"}`}
                >
                  <KosikIkona id={i.id} className="h-full w-full" />
                </button>
              ))}
            </div>
          )}
          <div className="mt-4">
            <KodKosiku kod={domacnost.kod_pozvanky} />
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => sdiletPozvanku(domacnost.nazev, domacnost.kod_pozvanky)} className="tlacitko rounded-2xl bg-akcent py-3 font-bold text-na-akcentu active:bg-akcent-tmave">
              Poslat odkaz
            </button>
            <button type="button" onClick={() => setQr(true)} className="rounded-2xl bg-povrch-2 py-3 font-bold active:bg-linka">
              Ukázat QR
            </button>
          </div>
        </Sekce>

        {/* Lidé */}
        <Sekce nadpis={`Lidé v košíku (${clenove.length})`}>
          <ul className="flex flex-col gap-2">
            {clenove.map((c) => (
              <li key={c.user_id} className="flex items-center gap-3">
                <Postavicka id={c.postavicka} iniciala={c.iniciala} className="h-10 w-10 text-sm" />
                <span className="min-w-0 flex-1 truncate font-semibold">
                  {c.jmeno}
                  {c.user_id === userId && <span className="font-normal text-tlumena"> (ty)</span>}
                </span>
                {c.user_id !== userId && (
                  <button type="button" onClick={() => setOdebrat(c)} className="rounded-full px-3 py-1.5 text-sm font-semibold text-chyba active:bg-povrch-2">
                    Odebrat
                  </button>
                )}
              </li>
            ))}
          </ul>
        </Sekce>

        {/* Já */}
        <Sekce nadpis="Já">
          <label className="text-sm font-bold" htmlFor="moje-jmeno">
            Jak ti říkat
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
        </Sekce>

        {/* Co vidět (D23): výchozí minimum, jen pro tenhle telefon */}
        <Sekce nadpis="Co vidět">
          <p className="text-xs text-tlumena">Jen na tomhle telefonu.</p>
          {(["Seznam", "Nákup"] as const).map((kde) => (
            <div key={kde} className="mt-3">
              <p className="text-sm font-bold">{kde === "Seznam" ? "V seznamu" : "Při nákupu"}</p>
              {MOZNOSTI_ZOBRAZENI.filter((m) => m.kde === kde).map((m) => (
                <Prepinac key={m.klic} zapnuto={zobrazeni[m.klic]} onZmena={() => onZobrazeni(m.klic)} popis={m.popis} />
              ))}
            </div>
          ))}
        </Sekce>

        {/* Často kupujete a historie */}
        <Sekce nadpis="Co kupujeme">
          {historie === null ? (
            <p className="text-sm text-tlumena">Načítám…</p>
          ) : historie.length === 0 ? (
            <p className="text-sm text-tlumena">Zatím žádný uzavřený nákup. Po prvním se tu ukáže, co kupujete nejčastěji.</p>
          ) : (
            <>
              {casto.length > 0 && (
                <>
                  <p className="text-sm font-bold">Často kupujete · ťukni a je to na seznamu</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {casto.map((z) => (
                      <button
                        key={z.nazev}
                        type="button"
                        onClick={() => onPridat(z.nazev)}
                        className="flex items-center gap-1.5 rounded-full bg-povrch-2 py-1.5 pr-3 pl-2 text-sm font-semibold active:bg-linka"
                      >
                        <span className="text-lg leading-none"><EmojiPolozky nazev={z.nazev} kategorie={z.kategorie} /></span>
                        {z.nazev}
                        <span className="text-xs text-tlumena">{z.n}×</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
              <p className="mt-4 text-sm font-bold">Poslední nákupy</p>
              {poDnech.map(([d, veci]) => (
                <div key={d} className="mt-2">
                  <p className="text-xs font-semibold text-tlumena first-letter:uppercase">{d}</p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {veci.map((v, i) => {
                      const uz = naSeznamuNorm.has(normalizuj(v.nazev));
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() => onPridat(v.nazev)}
                          className={`flex items-center gap-1 rounded-full py-1 pr-2.5 pl-1.5 text-xs font-semibold ${uz ? "bg-akcent-svetle text-akcent" : "bg-povrch-2 active:bg-linka"}`}
                        >
                          <span className="text-base leading-none"><EmojiPolozky nazev={v.nazev} kategorie={v.kategorie} /></span>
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
        </Sekce>

        {/* Nastavení */}
        <Sekce nadpis="Nastavení">
          {uklid && (
            <>
              <p className="font-semibold">Koupené věci mazat</p>
              <div className="mt-2 mb-3 grid grid-cols-2 gap-1.5">
                {Object.entries(POPIS_UKLIDU).map(([k, popis]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => onUklid(k)}
                    className={`tlacitko rounded-xl px-3 py-2 text-sm font-semibold ${uklid === k ? "bg-akcent text-na-akcentu" : "bg-povrch-2"}`}
                  >
                    {popis}
                  </button>
                ))}
              </div>
            </>
          )}
          <Prepinac zapnuto={rovnou} onZmena={prepnoutRovnou} popis="Po spuštění rovnou otevřít seznam" />
          <button type="button" onClick={() => setNovyKod(true)} className="mt-3 w-full rounded-2xl bg-povrch-2 py-3 text-sm font-bold active:bg-linka">
            Vyměnit kód košíku
          </button>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button type="button" onClick={onNavod} className="rounded-2xl bg-povrch-2 py-3 text-sm font-bold active:bg-linka">
              Pustit návod
            </button>
            <button type="button" onClick={onUvod} className="rounded-2xl bg-povrch-2 py-3 text-sm font-bold active:bg-linka">
              Úvodní obrazovka
            </button>
          </div>
        </Sekce>

        <button type="button" onClick={onOdpojit} className="mt-6 w-full rounded-2xl py-3.5 font-bold text-chyba ring-1 ring-linka active:bg-povrch-2">
          Odpojit košík z tohoto telefonu
        </button>
      </div>

      {qr && <QrPozvanka nazev={domacnost.nazev} kod={domacnost.kod_pozvanky} onZavrit={() => setQr(false)} />}
      {odebrat && (
        <Potvrzeni
          titulek={`Odebrat ${odebrat.jmeno} z košíku?`}
          text={`Na telefonu, kde je ${odebrat.jmeno} přihlášený, košík zmizí. Vrátit se jde jen kódem košíku. Přidané položky zůstanou.`}
          potvrdit="Odebrat"
          nebezpecne
          onPotvrdit={() => odebratClena(odebrat)}
          onZrusit={() => setOdebrat(null)}
        >
          <Postavicka id={odebrat.postavicka} iniciala={odebrat.iniciala} className="mb-3 h-14 w-14 text-xl" />
        </Potvrzeni>
      )}
      {novyKod && (
        <Potvrzeni
          titulek="Vyměnit kód košíku?"
          text="Starý kód a staré odkazy přestanou fungovat. Lidé, kteří už v košíku jsou, zůstanou. Hodí se, když se kód dostal, kam neměl."
          potvrdit="Vyměnit kód"
          onPotvrdit={vymenitKod}
          onZrusit={() => setNovyKod(false)}
        />
      )}
    </div>
  );
}
