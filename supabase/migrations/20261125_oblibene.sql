-- iDošlo: oblíbené položky košíku (společné pro všechny v košíku), přidání na seznam jedním ťuknutím.

create table if not exists public.oblibene (
  id uuid primary key default gen_random_uuid(),
  domacnost_id uuid not null references public.domacnosti(id) on delete cascade,
  nazev text not null check (length(trim(nazev)) > 0),
  poradi int not null default 0,
  vytvoreno timestamptz not null default now(),
  unique (domacnost_id, nazev)
);
create index if not exists oblibene_domacnost on public.oblibene (domacnost_id, poradi);

alter table public.oblibene enable row level security;

create policy "oblibene domacnosti" on public.oblibene for all to authenticated
  using (domacnost_id = (select public.moje_domacnost()))
  with check (domacnost_id = (select public.moje_domacnost()));
