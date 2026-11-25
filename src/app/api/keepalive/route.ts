import { connection } from "next/server";
import { createClient } from "@supabase/supabase-js";

// Denní dotaz do databáze (Vercel Cron, vercel.json), aby Supabase Free projekt
// neusnul po týdnu bez aktivity. Bez přihlášení vrátí RLS prázdný výsledek, ale dotaz do databáze proběhne.

export async function GET() {
  await connection(); // vždy živý dotaz, nikdy předpočítaná odpověď z buildu
  const sb = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false } },
  );
  const { error } = await sb.from("domacnosti").select("id").limit(1);
  if (error) {
    console.error("keepalive", error.message);
    return Response.json({ ok: false }, { status: 503 });
  }
  return Response.json({ ok: true, cas: new Date().toISOString() });
}
