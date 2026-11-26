"use client";

import { useEffect, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from "react";
import { useOdchod } from "@/lib/pohyb";
import { t } from "@/lib/preklad";
import LogoKosik from "./LogoKosik";

export function Karta({ children }: { children: ReactNode }) {
  return (
    <div className="w-full max-w-sm rounded-3xl bg-povrch p-6 shadow-vznos ring-1 ring-linka">
      {children}
    </div>
  );
}

export function Logo({ velke = false }: { velke?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <LogoKosik className={`tlacitko shrink-0 shadow-sm ${velke ? "h-12 w-12 rounded-2xl" : "h-9 w-9 rounded-xl"}`} />
      <span className={`font-extrabold tracking-tight ${velke ? "text-3xl" : "text-xl"}`}>
        <span className="nadpis-tecka">iDošlo</span>
      </span>
    </div>
  );
}

// Pole s volitelným zaostřením po příjezdu obrazovky (D36): autoFocus během animace kroku
// nechal iPhone posunout stránku za polem do strany, proto se zaostří až po dojetí a bez posunu.
export function Pole({
  className = "",
  zaostrit = false,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { zaostrit?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!zaostrit) return;
    const casovac = setTimeout(() => ref.current?.focus({ preventScroll: true }), 320);
    return () => clearTimeout(casovac);
  }, [zaostrit]);
  return (
    <input
      ref={ref}
      {...props}
      className={`w-full rounded-2xl border border-linka bg-povrch px-4 py-3 text-base text-inkoust outline-none placeholder:text-tlumena/70 focus:border-akcent focus:ring-4 focus:ring-akcent/15 aria-[invalid=true]:border-chyba aria-[invalid=true]:ring-chyba/15 ${className}`}
    />
  );
}

export function Tlacitko({
  className = "",
  varianta = "hlavni",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { varianta?: "hlavni" | "vedlejsi" }) {
  const styl =
    varianta === "hlavni"
      ? "bg-akcent text-na-akcentu shadow-sm active:bg-akcent-tmave disabled:bg-linka disabled:text-tlumena disabled:shadow-none"
      : "bg-povrch-2 text-inkoust active:bg-linka";
  return (
    <button
      {...props}
      className={`tlacitko rounded-2xl px-4 py-3 text-base font-bold transition-colors ${styl} ${className}`}
    />
  );
}

// Potvrzovací panel ve stylu appky (místo systémového okna iPhonu).
export function Potvrzeni({
  titulek,
  text,
  potvrdit,
  zrusit = t("Zrušit"),
  nebezpecne = false,
  onPotvrdit,
  onZrusit,
  children,
}: {
  titulek: string;
  text?: ReactNode;
  potvrdit: string;
  zrusit?: string;
  nebezpecne?: boolean;
  onPotvrdit: () => void;
  onZrusit: () => void;
  children?: ReactNode;
}) {
  // Obě volby nejdřív nechají okno zajet dolů, pak teprve provedou akci.
  const { odchazi, odejit } = useOdchod();
  return (
    <SpodniOkno odchazi={odchazi} onPozadi={() => odejit(onZrusit)} z="z-30" obal="p-4 pb-[max(env(safe-area-inset-bottom),1rem)]">
      <div className="w-full max-w-sm rounded-3xl bg-povrch p-6 shadow-vznos ring-1 ring-linka">
        {children}
        <p className="text-xl font-extrabold">{titulek}</p>
        {text && <p className="mt-2 text-tlumena">{text}</p>}
        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => odejit(onPotvrdit)}
            className={`rounded-2xl py-3.5 text-base font-bold text-white ${
              nebezpecne ? "bg-chyba active:opacity-90" : "bg-akcent active:bg-akcent-tmave"
            }`}
          >
            {potvrdit}
          </button>
          <button type="button" onClick={() => odejit(onZrusit)} className="rounded-2xl bg-povrch-2 py-3.5 text-base font-bold active:bg-linka">
            {zrusit}
          </button>
        </div>
      </div>
    </SpodniOkno>
  );
}

// Spodní okno (D28): pozadí se plynule ztmaví, obsah vyjede zespodu; při odchodu obráceně.
// Klepnutí na ztmavené pozadí volá onPozadi (zavřít, případně uložit).
export function SpodniOkno({
  odchazi,
  onPozadi,
  children,
  z = "z-40",
  obal = "",
}: {
  odchazi: boolean;
  onPozadi: () => void;
  children: ReactNode;
  z?: string;
  obal?: string;
}) {
  const d = odchazi ? { "data-odchazi": "" } : {};
  return (
    <div className={`fixed inset-0 ${z} flex items-end justify-center sm:items-center ${obal}`}>
      <div {...d} className="p-pozadi absolute inset-0 bg-inkoust/40" onClick={onPozadi} aria-hidden />
      <div {...d} role="dialog" aria-modal="true" className="p-spodni relative flex w-full justify-center">
        {children}
      </div>
    </div>
  );
}

// Rozbalovací obsah (D28): výška se plynule mění, zavřený obsah se nedá omylem ovládat.
export function Rozbalit({ otevreno, children }: { otevreno: boolean; children: ReactNode }) {
  return (
    <div className="p-rozbalit" data-otevreno={otevreno ? "" : undefined} aria-hidden={!otevreno} inert={!otevreno}>
      <div>{children}</div>
    </div>
  );
}
