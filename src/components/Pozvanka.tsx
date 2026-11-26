"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { formatKod, odkazPozvanky } from "@/lib/kosik";
import { SpodniOkno } from "./ui";
import { useOdchod } from "@/lib/pohyb";
import { t } from "@/lib/preklad";

// Kód košíku: ťuknutím se zkopíruje.
export function KodKosiku({ kod }: { kod: string }) {
  const [zkopirovano, setZkopirovano] = useState(false);
  async function kopirovat() {
    try {
      await navigator.clipboard.writeText(formatKod(kod));
      setZkopirovano(true);
      setTimeout(() => setZkopirovano(false), 2000);
    } catch {
      // Schránka nedostupná (starý prohlížeč), kód je vidět, jde opsat.
    }
  }
  return (
    <button
      type="button"
      onClick={kopirovat}
      className="w-full rounded-2xl bg-akcent-svetle py-4 text-center transition-transform active:scale-[0.98]"
    >
      <span className="block text-xs font-extrabold uppercase tracking-wider text-akcent">
        {zkopirovano ? t("Zkopírováno ✓") : t("Kód košíku · ťukni a zkopíruj")}
      </span>
      <span className="mt-1 block text-3xl font-extrabold tracking-[0.15em] text-inkoust">{formatKod(kod)}</span>
    </button>
  );
}

// QR kód s odkazem do košíku: druhý telefon ho načte fotoaparátem.
export function QrPozvanka({ nazev, kod, onZavrit }: { nazev: string; kod: string; onZavrit: () => void }) {
  const [svg, setSvg] = useState<string | null>(null);
  useEffect(() => {
    QRCode.toString(odkazPozvanky(kod), {
      type: "svg",
      margin: 1,
      errorCorrectionLevel: "M",
      color: { dark: "#25203a", light: "#ffffff" },
    }).then(setSvg);
  }, [kod]);
  const { odchazi, odejit } = useOdchod();
  const zavrit = () => odejit(onZavrit);

  return (
    <SpodniOkno odchazi={odchazi} onPozadi={zavrit} z="z-30" obal="p-4 pb-[max(env(safe-area-inset-bottom),1rem)]">
      <div className="w-full max-w-sm rounded-3xl bg-povrch p-6 text-center shadow-vznos ring-1 ring-linka">
        <p className="text-xl font-extrabold">{t("Naskenuj fotoaparátem")}</p>
        <p className="mt-1 text-sm text-tlumena">{t("Druhý telefon otevře košík „{nazev}“ a stačí napsat jméno.", { nazev })}</p>
        <div className="mx-auto mt-4 aspect-square w-full max-w-[16rem] rounded-2xl bg-white p-3 ring-1 ring-linka">
          {svg ? (
            <div className="h-full w-full [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
          ) : (
            <div className="h-full w-full animate-pulse rounded-xl bg-povrch-2" />
          )}
        </div>
        <p className="mt-3 text-2xl font-extrabold tracking-[0.15em]">{formatKod(kod)}</p>
        <button type="button" onClick={zavrit} className="mt-4 w-full rounded-2xl bg-povrch-2 py-3 font-bold active:bg-linka">
          {t("Hotovo")}
        </button>
      </div>
    </SpodniOkno>
  );
}

// Krátká oslava při založení košíku: konfety v barvách appky.
const BARVY = ["var(--akcent)", "#f28c38", "#5ba84a", "#e8503a", "#f7d046", "#5b9bd5"];
export function Konfety() {
  const kusy = Array.from({ length: 18 }, (_, i) => {
    const uhel = (i / 18) * Math.PI * 2;
    const vzdalenost = 70 + (i % 3) * 28;
    return {
      dx: Math.round(Math.cos(uhel) * vzdalenost),
      dy: Math.round(Math.sin(uhel) * vzdalenost * 0.8 - 30),
      barva: BARVY[i % BARVY.length],
      otoceni: (i * 47) % 360,
      tvar: i % 3 === 0 ? "rounded-full" : "rounded-sm",
    };
  });
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center">
      {kusy.map((k, i) => (
        <span
          key={i}
          className={`konfeta absolute h-2.5 w-1.5 ${k.tvar}`}
          style={
            {
              backgroundColor: k.barva,
              "--dx": `${k.dx}px`,
              "--dy": `${k.dy}px`,
              "--rot": `${k.otoceni + 360}deg`,
              animationDelay: `${0.15 + (i % 4) * 0.04}s`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
