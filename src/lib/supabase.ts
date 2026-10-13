import { createClient } from "@supabase/supabase-js";

// Klient pro prohlížeč. Přihlášení se drží v localStorage telefonu,
// data chrání RLS v databázi (každý vidí jen svou domácnost).
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } },
);
