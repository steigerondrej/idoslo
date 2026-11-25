-- iDošlo: obrázek košíku (košík s veselými potravinami), vybírá se při založení.
-- Zpětně kompatibilní: stávající košíky dostanou výchozí obrázek, starší appka volá
-- zalozit_domacnost bez p_ikona a funguje dál.

alter table public.domacnosti add column if not exists ikona text not null default 'kosik-zelenina';

drop function if exists public.zalozit_domacnost(text, text);

create or replace function public.zalozit_domacnost(p_nazev text, p_jmeno text, p_ikona text default 'kosik-zelenina')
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
  insert into public.clenove (user_id, domacnost_id, jmeno, iniciala)
    values (auth.uid(), v_id, trim(p_jmeno), upper(left(trim(p_jmeno), 1)));
  insert into public.seznamy (domacnost_id, nazev, poradi) values (v_id, 'Nákup', 0);
  return v_id;
end $$;

revoke execute on function public.zalozit_domacnost(text, text, text) from public, anon;
grant execute on function public.zalozit_domacnost(text, text, text) to authenticated;

-- Vstup kódem ukáže i obrázek košíku.
create or replace function public.kosik_podle_kodu(p_kod text)
returns json
language sql stable security definer set search_path = ''
as $$
  select json_build_object(
    'nazev', d.nazev,
    'ikona', d.ikona,
    'clenove', coalesce(
      (select json_agg(json_build_object('user_id', c.user_id, 'jmeno', c.jmeno, 'iniciala', c.iniciala) order by c.vytvoreno)
       from public.clenove c where c.domacnost_id = d.id),
      '[]'::json)
  )
  from public.domacnosti d
  where public.normalizuj_kod(d.kod_pozvanky) = public.normalizuj_kod(p_kod)
$$;
