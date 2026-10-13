import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";

export function Karta({ children }: { children: ReactNode }) {
  return (
    <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-sm ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800">
      {children}
    </div>
  );
}

export function Pole({ className = "", ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`w-full rounded-xl border border-zinc-300 bg-white px-4 py-3 text-base outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 dark:border-zinc-700 dark:bg-zinc-950 ${className}`}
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
      ? "bg-emerald-600 text-white active:bg-emerald-700 disabled:bg-zinc-300 dark:disabled:bg-zinc-700"
      : "bg-zinc-100 text-zinc-800 active:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-100";
  return (
    <button
      {...props}
      className={`rounded-xl px-4 py-3 text-base font-medium transition-colors ${styl} ${className}`}
    />
  );
}
