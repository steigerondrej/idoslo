-- iDošlo krok 1: domácnost, členové, seznamy, položky, historie
-- Každý vidí jen data své domácnosti (RLS přes moje_domacnost()).

create table public.domacnosti (
  id uuid primary key default gen_random_uuid(),
  nazev text not null,
  kod_pozvanky text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 10),
  vytvoreno timestamptz not null default now()
);

create table public.clenove (
  user_id uuid primary key references auth.users(id) on delete cascade,
  domacnost_id uuid not null references public.domacnosti(id) on delete cascade,
  jmeno text not null check (length(trim(jmeno)) > 0),
  iniciala text not null,
  vytvoreno timestamptz not null default now()
);
create index on public.clenove (domacnost_id);

create table public.seznamy (
  id uuid primary key default gen_random_uuid(),
  domacnost_id uuid not null references public.domacnosti(id) on delete cascade,
  nazev text not null,
  poradi int not null default 0
);
create index on public.seznamy (domacnost_id);

create table public.polozky (
  id uuid primary key default gen_random_uuid(),
  seznam_id uuid not null references public.seznamy(id) on delete cascade,
  nazev text not null check (length(trim(nazev)) > 0),
  mnozstvi text,
  poznamka text,
  kategorie text not null default 'ostatni',
  stav text not null default 'koupit' check (stav in ('koupit', 'v_kosiku')),
  pridal uuid default auth.uid() references auth.users(id) on delete set null,
  pridano timestamptz not null default now(),
  odskrtl uuid references auth.users(id) on delete set null,
  odskrtnuto timestamptz
);
create index on public.polozky (seznam_id);
create index on public.polozky (pridal);
create index on public.polozky (odskrtl);

create table public.historie (
  id uuid primary key default gen_random_uuid(),
  domacnost_id uuid not null references public.domacnosti(id) on delete cascade,
  nazev text not null,
  kategorie text not null,
  nakoupeno timestamptz not null default now()
);
create index on public.historie (domacnost_id, nakoupeno);

-- Domácnost přihlášeného uživatele
create or replace function public.moje_domacnost()
returns uuid
language sql stable security definer set search_path = ''
as $$ select domacnost_id from public.clenove where user_id = (select auth.uid()) $$;

-- RLS
alter table public.domacnosti enable row level security;
alter table public.clenove enable row level security;
alter table public.seznamy enable row level security;
alter table public.polozky enable row level security;
alter table public.historie enable row level security;

create policy "vlastni domacnost" on public.domacnosti for select to authenticated
  using (id = (select public.moje_domacnost()));
create policy "prejmenovat domacnost" on public.domacnosti for update to authenticated
  using (id = (select public.moje_domacnost()));

create policy "clenove domacnosti" on public.clenove for select to authenticated
  using (domacnost_id = (select public.moje_domacnost()));
create policy "upravit sebe" on public.clenove for update to authenticated
  using (user_id = (select auth.uid()))
  with check (domacnost_id = (select public.moje_domacnost()));

create policy "seznamy domacnosti" on public.seznamy for all to authenticated
  using (domacnost_id = (select public.moje_domacnost()))
  with check (domacnost_id = (select public.moje_domacnost()));

create policy "polozky domacnosti" on public.polozky for all to authenticated
  using (seznam_id in (select id from public.seznamy where domacnost_id = (select public.moje_domacnost())))
  with check (seznam_id in (select id from public.seznamy where domacnost_id = (select public.moje_domacnost())));

create policy "historie domacnosti" on public.historie for select to authenticated
  using (domacnost_id = (select public.moje_domacnost()));

-- Založení domácnosti (první uživatel), rovnou se seznamem „Nákup“
create or replace function public.zalozit_domacnost(p_nazev text, p_jmeno text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'Nepřihlášen'; end if;
  if exists (select 1 from public.clenove where user_id = auth.uid()) then
    raise exception 'Už jsi v domácnosti';
  end if;
  insert into public.domacnosti (nazev)
    values (coalesce(nullif(trim(p_nazev), ''), 'Domácnost')) returning id into v_id;
  insert into public.clenove (user_id, domacnost_id, jmeno, iniciala)
    values (auth.uid(), v_id, trim(p_jmeno), upper(left(trim(p_jmeno), 1)));
  insert into public.seznamy (domacnost_id, nazev, poradi) values (v_id, 'Nákup', 0);
  return v_id;
end $$;

-- Připojení přes pozvánku
create or replace function public.pridat_se(p_kod text, p_jmeno text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'Nepřihlášen'; end if;
  if exists (select 1 from public.clenove where user_id = auth.uid()) then
    raise exception 'Už jsi v domácnosti';
  end if;
  select id into v_id from public.domacnosti where kod_pozvanky = trim(p_kod);
  if v_id is null then raise exception 'Pozvánka neplatí'; end if;
  insert into public.clenove (user_id, domacnost_id, jmeno, iniciala)
    values (auth.uid(), v_id, trim(p_jmeno), upper(left(trim(p_jmeno), 1)));
  return v_id;
end $$;

-- Název domácnosti podle pozvánky (nový člen vidí, kam se přidává)
create or replace function public.nazev_pozvanky(p_kod text)
returns text
language sql stable security definer set search_path = ''
as $$ select nazev from public.domacnosti where kod_pozvanky = trim(p_kod) $$;

-- Nakoupeno: košík do historie a pryč ze seznamu
create or replace function public.nakoupeno(p_seznam uuid)
returns int
language plpgsql security definer set search_path = ''
as $$
declare v_dom uuid := public.moje_domacnost(); v_pocet int;
begin
  if v_dom is null or not exists (select 1 from public.seznamy where id = p_seznam and domacnost_id = v_dom) then
    raise exception 'Seznam nepatří tvé domácnosti';
  end if;
  insert into public.historie (domacnost_id, nazev, kategorie)
    select v_dom, nazev, kategorie from public.polozky where seznam_id = p_seznam and stav = 'v_kosiku';
  delete from public.polozky where seznam_id = p_seznam and stav = 'v_kosiku';
  get diagnostics v_pocet = row_count;
  return v_pocet;
end $$;

revoke execute on function public.moje_domacnost(), public.zalozit_domacnost(text, text),
  public.pridat_se(text, text), public.nazev_pozvanky(text), public.nakoupeno(uuid) from public, anon;
grant execute on function public.moje_domacnost(), public.zalozit_domacnost(text, text),
  public.pridat_se(text, text), public.nazev_pozvanky(text), public.nakoupeno(uuid) to authenticated;

-- Realtime: změny položek a členů hned u obou
alter publication supabase_realtime add table public.polozky, public.clenove;
