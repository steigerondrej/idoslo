-- iDošlo: osobní postavička člena košíku (mrkev, rajče…) místo písmene.
-- Bez odstraňování (Supabase přes MCP mazání funkcí nepouští): nové funkce vedle starých.
-- Staré pridat_se(text, text) a zalozit_kosik(text, text, text) pak smazat ručně v SQL editoru.

alter table public.clenove add column if not exists postavicka text;

create or replace function public.vstoupit_do_kosiku(p_kod text, p_jmeno text, p_postavicka text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'Nepřihlášen'; end if;
  if length(trim(coalesce(p_jmeno, ''))) = 0 then raise exception 'Chybí jméno'; end if;
  if exists (select 1 from public.clenove where user_id = auth.uid()) then
    raise exception 'Už jsi v košíku';
  end if;
  select id into v_id from public.domacnosti where public.normalizuj_kod(kod_pozvanky) = public.normalizuj_kod(p_kod);
  if v_id is null then raise exception 'Pozvánka neplatí'; end if;
  insert into public.clenove (user_id, domacnost_id, jmeno, iniciala, postavicka)
    values (auth.uid(), v_id, trim(p_jmeno), upper(left(trim(p_jmeno), 1)), nullif(trim(p_postavicka), ''));
  return v_id;
end $$;

create or replace function public.zalozit_kosik(p_nazev text, p_jmeno text, p_ikona text, p_postavicka text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'Nepřihlášen'; end if;
  if length(trim(coalesce(p_jmeno, ''))) = 0 then raise exception 'Chybí jméno'; end if;
  if exists (select 1 from public.clenove where user_id = auth.uid()) then
    raise exception 'Už jsi v košíku';
  end if;
  insert into public.domacnosti (nazev, ikona)
    values (coalesce(nullif(trim(p_nazev), ''), 'Doma'), coalesce(nullif(trim(p_ikona), ''), 'kosik-zelenina'))
    returning id into v_id;
  insert into public.clenove (user_id, domacnost_id, jmeno, iniciala, postavicka)
    values (auth.uid(), v_id, trim(p_jmeno), upper(left(trim(p_jmeno), 1)), nullif(trim(p_postavicka), ''));
  insert into public.seznamy (domacnost_id, nazev, poradi) values (v_id, 'Nákup', 0);
  return v_id;
end $$;

revoke execute on function public.vstoupit_do_kosiku(text, text, text),
  public.zalozit_kosik(text, text, text, text) from public, anon;
grant execute on function public.vstoupit_do_kosiku(text, text, text),
  public.zalozit_kosik(text, text, text, text) to authenticated;

-- Vstup kódem ukáže i postavičky lidí v košíku.
create or replace function public.kosik_podle_kodu(p_kod text)
returns json
language sql stable security definer set search_path = ''
as $$
  select json_build_object(
    'nazev', d.nazev,
    'ikona', d.ikona,
    'clenove', coalesce(
      (select json_agg(json_build_object('user_id', c.user_id, 'jmeno', c.jmeno, 'iniciala', c.iniciala, 'postavicka', c.postavicka) order by c.vytvoreno)
       from public.clenove c where c.domacnost_id = d.id),
      '[]'::json)
  )
  from public.domacnosti d
  where public.normalizuj_kod(d.kod_pozvanky) = public.normalizuj_kod(p_kod)
$$;
