"use client";

import { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { normalizujKod } from "@/lib/kosik";
import { t } from "@/lib/preklad";
import { hmat } from "@/lib/hmat";

// Čtení QR kódu pozvánky fotoaparátem přímo v appce. Systémový fotoaparát by odkaz
// otevřel v Safari, ne v appce na ploše, proto vlastní skener.

// Z naskenovaného textu vytáhnout kód košíku: odkaz ?kosik=KOD, nebo samotný kód.
function kodZTextu(text: string): string | null {
  try {
    const url = new URL(text);
    const k = url.searchParams.get("kosik") ?? url.searchParams.get("pozvanka");
    if (k) return normalizujKod(k);
  } catch {
    // Není to odkaz.
  }
  const k = normalizujKod(text);
  return k.length >= 6 && k.length <= 12 ? k : null;
}

export default function Skener({ onKod, onZavrit }: { onKod: (kod: string) => void; onZavrit: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [chyba, setChyba] = useState<string | null>(() =>
    typeof navigator !== "undefined" && !navigator.mediaDevices
      ? t("Tenhle prohlížeč fotoaparát nepustí. Kód prosím opiš ručně.")
      : null,
  );

  useEffect(() => {
    let stream: MediaStream | null = null;
    let bezi = true;
    let posledni = 0;
    const platno = document.createElement("canvas");
    const ctx = platno.getContext("2d", { willReadFrequently: true });

    function snimek(cas: number) {
      if (!bezi) return;
      const v = video.current;
      // Stačí ~6 pokusů za vteřinu, šetří baterii.
      if (v && ctx && v.readyState >= 2 && cas - posledni > 160) {
        posledni = cas;
        const sirka = 480;
        const vyska = Math.round((v.videoHeight / v.videoWidth) * sirka) || 480;
        platno.width = sirka;
        platno.height = vyska;
        ctx.drawImage(v, 0, 0, sirka, vyska);
        const obraz = ctx.getImageData(0, 0, sirka, vyska);
        const qr = jsQR(obraz.data, sirka, vyska, { inversionAttempts: "dontInvert" });
        const kod = qr ? kodZTextu(qr.data) : null;
        if (kod) {
          bezi = false;
          hmat("uspech");
          onKod(kod);
          return;
        }
      }
      requestAnimationFrame(snimek);
    }

    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: "environment" }, audio: false })
      .then((s) => {
        if (!bezi) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        if (video.current) {
          video.current.srcObject = s;
          video.current.play().catch(() => {});
        }
        requestAnimationFrame(snimek);
      })
      .catch(() =>
        setChyba(t("Fotoaparát není povolený. Povol ho v Nastavení iPhonu, nebo kód opiš ručně.")),
      );

    return () => {
      bezi = false;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [onKod]);

  return (
    <div className="p-obrazovka fixed inset-0 z-30 flex flex-col bg-black">
      <video ref={video} playsInline muted className="absolute inset-0 h-full w-full object-cover" />
      {/* rámeček, kam namířit */}
      <div className="relative flex flex-1 items-center justify-center">
        <div className="h-64 w-64 rounded-3xl border-4 border-white/90 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]" />
      </div>
      <div className="relative px-5 pb-[max(env(safe-area-inset-bottom),1.5rem)] text-center text-white [text-shadow:0_1px_8px_rgba(0,0,0,0.7)]">
        <p className="text-lg font-extrabold">{chyba ?? t("Namiř na QR kód košíku")}</p>
        {!chyba && <p className="mt-1 text-sm text-white/75">{t("Najdeš ho u druhého v ⋯ nahoře v seznamu.")}</p>}
        <button
          type="button"
          onClick={onZavrit}
          className="mt-4 w-full rounded-2xl bg-white/15 py-3 font-bold backdrop-blur active:bg-white/25"
        >
          {t("Zavřít")}
        </button>
      </div>
    </div>
  );
}
