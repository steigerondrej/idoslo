"use client";

import { useOdchod } from "@/lib/pohyb";
import { jeIOS, useInstalace } from "@/lib/plocha";
import { t } from "@/lib/preklad";
import LogoKosik from "./LogoKosik";
import { SpodniOkno, Tlacitko } from "./ui";

// Návod „Přidat na plochu“ (D42): iPhone krok za krokem (iOS 26: ⋯ vedle adresy → Sdílet →
// Přidat na plochu; starší iOS: Sdílet dole), Android tlačítkem Nainstalovat nebo přes menu.

function IkonaSdilet() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 3v12M8 7l4-4 4 4" />
      <path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" />
    </svg>
  );
}

function IkonaPridat() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
      <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
      <path d="M12 8v8M8 12h8" />
    </svg>
  );
}

function Krok({ n, children, ukazka }: { n: number; children: React.ReactNode; ukazka?: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-akcent text-sm font-extrabold text-na-akcentu">{n}</span>
      <div className="min-w-0 flex-1 pt-0.5">
        <p className="leading-snug">{children}</p>
        {ukazka && <div className="mt-2">{ukazka}</div>}
      </div>
    </li>
  );
}

// Napodobenina řádku z nabídky iPhonu, ať člověk ví, co hledat.
function RadekNabidky({ ikona, text }: { ikona: React.ReactNode; text: string }) {
  return (
    <div className="flex items-center justify-between rounded-xl bg-povrch-2 px-3 py-2 text-sm font-semibold">
      <span>{text}</span>
      <span className="text-tlumena">{ikona}</span>
    </div>
  );
}

export default function NavodPlocha({ onZavrit, jmeno }: { onZavrit: () => void; jmeno?: string | null }) {
  const { odchazi, odejit } = useOdchod(260);
  const zavrit = () => odejit(onZavrit);
  const ios = jeIOS();
  const { muze, instalovat } = useInstalace();

  return (
    <SpodniOkno odchazi={odchazi} onPozadi={zavrit} z="z-[60]">
      <div className="w-full max-w-md rounded-t-3xl bg-povrch px-5 pt-5 pb-[max(env(safe-area-inset-bottom),1.25rem)] shadow-vznos sm:rounded-3xl">
        <div className="flex items-center gap-3">
          <LogoKosik className="h-11 w-11 shrink-0 rounded-xl shadow-sm" />
          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-extrabold tracking-tight">{t("Přidej si iDošlo na plochu")}</h2>
            <p className="text-sm text-tlumena">{t("Jako appka: jedno ťuknutí a seznam je tu, i bez signálu.")}</p>
          </div>
        </div>

        {ios ? (
          <ol className="mt-5 flex flex-col gap-4">
            <Krok n={1} ukazka={<RadekNabidky ikona={<span className="text-lg font-extrabold leading-none">⋯</span>} text={t("vedle adresy dole nebo nahoře")} />}>
              {t("Klepni na ⋯ vedle adresy stránky.")}{" "}
              <span className="text-tlumena">{t("Ve starším iOS rovnou na Sdílet")}</span>{" "}
              <span className="inline-flex translate-y-1 text-akcent">
                <IkonaSdilet />
              </span>
            </Krok>
            <Krok n={2} ukazka={<RadekNabidky ikona={<IkonaPridat />} text={t("Přidat na plochu")} />}>
              {t("Zvol Sdílet, sjeď níž a ťukni na Přidat na plochu.")}
            </Krok>
            <Krok n={3}>{t("Klepni na Přidat. Pak iDošlo otevři z plochy.")}</Krok>
          </ol>
        ) : muze ? (
          <p className="mt-5 text-tlumena">{t("Prohlížeč appku nainstaluje jedním ťuknutím.")}</p>
        ) : (
          <ol className="mt-5 flex flex-col gap-4">
            <Krok n={1}>{t("Otevři menu prohlížeče (⋮ nebo ⋯).")}</Krok>
            <Krok n={2}>{t("Zvol Přidat na plochu nebo Nainstalovat aplikaci.")}</Krok>
            <Krok n={3}>{t("Pak iDošlo otevři z plochy.")}</Krok>
          </ol>
        )}

        {ios && jmeno && (
          <p className="mt-5 rounded-2xl bg-akcent-svetle px-4 py-3 text-sm leading-snug">
            {t("Appka na ploše má vlastní paměť. Po otevření se zeptá, jestli pokračuješ jako {jmeno}. Ťukni Ano a jsi zpátky v košíku.", { jmeno })}
          </p>
        )}

        <div className="mt-5 flex flex-col gap-2">
          {!ios && muze && (
            <Tlacitko
              className="py-4 text-lg"
              onClick={async () => {
                if (await instalovat()) zavrit();
              }}
            >
              {t("Nainstalovat appku")}
            </Tlacitko>
          )}
          <Tlacitko varianta="vedlejsi" onClick={zavrit}>
            {t("Rozumím")}
          </Tlacitko>
        </div>
      </div>
    </SpodniOkno>
  );
}
