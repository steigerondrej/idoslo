"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { Tlacitko, Pole, Karta } from "./ui";

// Přihlášení kódem z e-mailu (OTP). Odkaz z e-mailu by se na iPhonu otevřel
// v Safari místo v appce na ploše, kód funguje všude (PRD kap. 7).
export default function Prihlaseni() {
  const [email, setEmail] = useState("");
  const [kod, setKod] = useState("");
  const [odeslano, setOdeslano] = useState(false);
  const [chyba, setChyba] = useState<string | null>(null);
  const [pracuji, setPracuji] = useState(false);

  async function poslatKod(e: React.FormEvent) {
    e.preventDefault();
    setChyba(null);
    setPracuji(true);
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { shouldCreateUser: true },
    });
    setPracuji(false);
    if (error) {
      setChyba(
        error.status === 429
          ? "Moc pokusů za sebou. Zkus to za pár minut."
          : "Kód se nepodařilo poslat. Zkontroluj e-mail a zkus to znovu.",
      );
      return;
    }
    setOdeslano(true);
  }

  async function overitKod(e: React.FormEvent) {
    e.preventDefault();
    setChyba(null);
    setPracuji(true);
    const { error } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: kod.trim(),
      type: "email",
    });
    setPracuji(false);
    if (error) setChyba("Kód nesedí nebo vypršel. Zkus ho opsat znovu, případně si pošli nový.");
  }

  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 py-10">
      <Karta>
        <h1 className="text-3xl font-semibold tracking-tight">iDošlo</h1>
        <p className="mt-1 text-zinc-500">Společný nákupní seznam pro celou domácnost.</p>

        {!odeslano ? (
          <form onSubmit={poslatKod} className="mt-6 flex flex-col gap-3">
            <label className="text-sm font-medium" htmlFor="email">
              Tvůj e-mail
            </label>
            <Pole
              id="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jmeno@email.cz"
            />
            <Tlacitko type="submit" disabled={pracuji || !email}>
              {pracuji ? "Posílám…" : "Poslat přihlašovací kód"}
            </Tlacitko>
          </form>
        ) : (
          <form onSubmit={overitKod} className="mt-6 flex flex-col gap-3">
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Na <strong>{email}</strong> jsme poslali kód. Opiš ho sem.
            </p>
            <Pole
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]*"
              maxLength={10}
              required
              value={kod}
              onChange={(e) => setKod(e.target.value.replace(/\D/g, ""))}
              placeholder="123456"
              className="text-center text-2xl tracking-[0.3em]"
            />
            <Tlacitko type="submit" disabled={pracuji || kod.length < 6}>
              {pracuji ? "Ověřuji…" : "Přihlásit"}
            </Tlacitko>
            <button
              type="button"
              className="text-sm text-zinc-500 underline"
              onClick={() => {
                setOdeslano(false);
                setKod("");
              }}
            >
              Jiný e-mail nebo nový kód
            </button>
          </form>
        )}

        {chyba && <p className="mt-3 text-sm text-red-600">{chyba}</p>}
      </Karta>
    </main>
  );
}
