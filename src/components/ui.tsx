import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";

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
      <span
        aria-hidden
        className={`tlacitko flex shrink-0 items-center justify-center rounded-2xl bg-akcent text-na-akcentu shadow-sm ${
          velke ? "h-12 w-12" : "h-9 w-9 rounded-xl"
        }`}
      >
        <svg viewBox="0 0 24 24" className={velke ? "h-7 w-7" : "h-5 w-5"} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 8h14l-1.3 10.4a2 2 0 0 1-2 1.6H8.3a2 2 0 0 1-2-1.6L5 8Z" />
          <path d="M9 8a3 3 0 0 1 6 0" />
          <path d="m9.5 13.5 2 2 3.5-3.5" />
        </svg>
      </span>
      <span className={`font-extrabold tracking-tight ${velke ? "text-3xl" : "text-xl"}`}>
        <span className="nadpis-tecka">iDošlo</span>
        <span className="terminal-kurzor" />
      </span>
    </div>
  );
}

export function Pole({ className = "", ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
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
  zrusit = "Zrušit",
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
  return (
    <div
      className="fixed inset-0 z-30 flex items-end justify-center bg-inkoust/40 p-4 pb-[max(env(safe-area-inset-bottom),1rem)] sm:items-center"
      onClick={onZrusit}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-3xl bg-povrch p-6 shadow-vznos ring-1 ring-linka"
      >
        {children}
        <p className="text-xl font-extrabold">{titulek}</p>
        {text && <p className="mt-2 text-tlumena">{text}</p>}
        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={onPotvrdit}
            className={`rounded-2xl py-3.5 text-base font-bold text-white ${
              nebezpecne ? "bg-chyba active:opacity-90" : "bg-akcent active:bg-akcent-tmave"
            }`}
          >
            {potvrdit}
          </button>
          <button type="button" onClick={onZrusit} className="rounded-2xl bg-povrch-2 py-3.5 text-base font-bold active:bg-linka">
            {zrusit}
          </button>
        </div>
      </div>
    </div>
  );
}
