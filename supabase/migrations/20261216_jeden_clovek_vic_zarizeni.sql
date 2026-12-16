-- Jeden člověk na víc zařízeních (D57, 2026-12-16).
-- Dřív: připojení pod existujícím jménem (prevzit_clena) jméno PŘESUNULO na nové zařízení
-- a staré zařízení z košíku vypadlo (vypadalo to jako smazaný košík).
-- Teď: nové zařízení se k člověku PŘIPOJÍ. Telefon, počítač i prohlížeč jsou jeden člen,
-- vidí totéž a synchronizují se. Člena dál drží jeho původní přihlášení (clenove.user_id),
-- další zařízení jsou v tabulce zarizeni.

create table if not exists public.zarizeni (
  user_id uuid primary key references auth.users(id) on delete cascade,
  clen_id uuid not null references public.clenove(user_id) on update cascade on delete cascade,
  vytvoreno timestamptz not null default now()
);
create index if not exists zarizeni_clen_idx on public.zarizeni (clen_id);
-- Bez pravidel pro čtení a zápis: tabulku obsluhují jen funkce níže (security definer).
alter table public.zarizeni enable row level security;

-- Kdo jsem: člen, ke kterému patří tohle přihlášení (připojené zařízení), jinak přihlášení samo.
create or replace function public.ja()
returns uuid
language sql
stable
security definer
set search_path to ''
as $$
  select coalesce(
    (select clen_id from public.zarizeni where user_id = (select auth.uid())),
    (select auth.uid())
  )
$$;

-- Je tohle přihlášení už v nějakém košíku (jako člen, nebo jako připojené zařízení)?
create or replace function public.je_v_kosiku()
returns boolean
language sql
stable
security definer
set search_path to ''
as $$
  select exists (select 1 from public.clenove where user_id = (select auth.uid()))
      or exists (select 1 from public.zarizeni where user_id = (select auth.uid()))
$$;

create or replace function public.moje_domacnost()
returns uuid
language sql
stable
security definer
set search_path to ''
as $$ select domacnost_id from public.clenove where user_id = public.ja() $$;

-- Úprava vlastního jména, postavičky a vzhledu i z připojeného zařízení.
drop policy if exists "upravit sebe" on public.clenove;
create policy "upravit sebe" on public.clenove
  for update
  using (user_id = (select public.ja()))
  with check (domacnost_id = (select public.moje_domacnost()));

-- Připojit zařízení k existujícímu členovi (místo přesunu jména).
create or replace function public.prevzit_clena(p_kod text, p_puvodni uuid)
returns uuid
language plpgsql
security definer
set search_path to ''
as $$
declare v_dom uuid;
begin
  if auth.uid() is null then raise exception 'Nepřihlášen'; end if;
  if public.je_v_kosiku() then raise exception 'Už jsi v košíku'; end if;
  select id into v_dom from public.domacnosti where public.normalizuj_kod(kod_pozvanky) = public.normalizuj_kod(p_kod);
  if v_dom is null then raise exception 'Pozvánka neplatí'; end if;
  if not exists (select 1 from public.clenove where user_id = p_puvodni and domacnost_id = v_dom) then
    raise exception 'Člen nenalezen';
  end if;
  insert into public.zarizeni (user_id, clen_id) values (auth.uid(), p_puvodni);
  return v_dom;
end $$;

create or replace function public.vstoupit_do_kosiku(p_kod text, p_jmeno text, p_postavicka text)
returns uuid
language plpgsql
security definer
set search_path to ''
as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'Nepřihlášen'; end if;
  if length(trim(coalesce(p_jmeno, ''))) = 0 then raise exception 'Chybí jméno'; end if;
  if public.je_v_kosiku() then raise exception 'Už jsi v košíku'; end if;
  select id into v_id from public.domacnosti where public.normalizuj_kod(kod_pozvanky) = public.normalizuj_kod(p_kod);
  if v_id is null then raise exception 'Pozvánka neplatí'; end if;
  insert into public.clenove (user_id, domacnost_id, jmeno, iniciala, postavicka)
    values (auth.uid(), v_id, trim(p_jmeno), upper(left(trim(p_jmeno), 1)), nullif(trim(p_postavicka), ''));
  return v_id;
end $$;

create or replace function public.zalozit_kosik(p_nazev text, p_jmeno text, p_ikona text, p_postavicka text)
returns uuid
language plpgsql
security definer
set search_path to ''
as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'Nepřihlášen'; end if;
  if length(trim(coalesce(p_jmeno, ''))) = 0 then raise exception 'Chybí jméno'; end if;
  if public.je_v_kosiku() then raise exception 'Už jsi v košíku'; end if;
  insert into public.domacnosti (nazev, ikona)
    values (coalesce(nullif(trim(p_nazev), ''), 'Doma'), coalesce(nullif(trim(p_ikona), ''), 'kosik-zelenina'))
    returning id into v_id;
  insert into public.clenove (user_id, domacnost_id, jmeno, iniciala, postavicka)
    values (auth.uid(), v_id, trim(p_jmeno), upper(left(trim(p_jmeno), 1)), nullif(trim(p_postavicka), ''));
  insert into public.seznamy (domacnost_id, nazev, poradi) values (v_id, 'Nákup', 0);
  return v_id;
end $$;

create or replace function public.odebrat_clena(p_clen uuid)
returns void
language plpgsql
security definer
set search_path to ''
as $$
declare v_dom uuid := public.moje_domacnost();
begin
  if v_dom is null then raise exception 'Nejsi v košíku'; end if;
  if p_clen = public.ja() then raise exception 'Sebe neodebereš, použij Odpojit'; end if;
  if not exists (select 1 from public.clenove where user_id = p_clen and domacnost_id = v_dom) then
    raise exception 'Člen nenalezen';
  end if;
  delete from public.clenove where user_id = p_clen and domacnost_id = v_dom;
end $$;

-- Smazat účet: člověk zmizí ze všech svých zařízení najednou.
create or replace function public.smazat_me()
returns void
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_clen uuid := public.ja();
  v_dom uuid;
  v_ucty uuid[];
begin
  if auth.uid() is null then raise exception 'Nepřihlášen'; end if;
  select domacnost_id into v_dom from public.clenove where user_id = v_clen;
  v_ucty := array(select user_id from public.zarizeni where clen_id = v_clen) || v_clen || auth.uid();
  delete from public.clenove where user_id = v_clen;
  if v_dom is not null and not exists (select 1 from public.clenove where domacnost_id = v_dom) then
    delete from public.domacnosti where id = v_dom;
  end if;
  delete from auth.users where id = any(v_ucty);
end $$;

-- Odpojit tohle zařízení: člověk v košíku zůstává na svých ostatních zařízeních.
create or replace function public.odpojit_zarizeni()
returns void
language sql
security definer
set search_path to ''
as $$ delete from public.zarizeni where user_id = (select auth.uid()) $$;

revoke all on function public.ja(), public.je_v_kosiku(), public.odpojit_zarizeni() from public, anon;
grant execute on function public.ja(), public.je_v_kosiku(), public.odpojit_zarizeni() to authenticated;
