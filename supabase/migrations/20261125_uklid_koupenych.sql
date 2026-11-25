-- iDošlo: samo-mazání koupených věcí. Nastavení košíku: 'rucne', '1h', '3h' (výchozí), 'rano'.
-- Úklid spouští appka při otevření seznamu: koupené věci starší než limit jdou do historie (jako Nakoupeno).

alter table public.domacnosti add column if not exists uklid text not null default '3h'
  check (uklid in ('rucne', '1h', '3h', 'rano'));

create or replace function public.uklidit_koupene(p_seznam uuid)
returns int
language plpgsql security definer set search_path = ''
as $$
declare
  v_dom uuid := public.moje_domacnost();
  v_uklid text;
  v_hranice timestamptz;
  v_dnes4 timestamptz;
  v_pocet int;
begin
  if v_dom is null or not exists (select 1 from public.seznamy where id = p_seznam and domacnost_id = v_dom) then
    raise exception 'Seznam nepatří tvé domácnosti';
  end if;
  select uklid into v_uklid from public.domacnosti where id = v_dom;
  if v_uklid = 'rucne' then return 0; end if;
  if v_uklid = '1h' then
    v_hranice := now() - interval '1 hour';
  elsif v_uklid = '3h' then
    v_hranice := now() - interval '3 hours';
  else
    -- 'rano': co bylo koupeno před dnešními 4:00 pražského času (v noci před 4:00 bere včerejší 4:00)
    v_dnes4 := (date_trunc('day', now() at time zone 'Europe/Prague') + interval '4 hours') at time zone 'Europe/Prague';
    v_hranice := case when now() < v_dnes4 then v_dnes4 - interval '1 day' else v_dnes4 end;
  end if;

  insert into public.historie (domacnost_id, nazev, kategorie, nakoupeno)
    select v_dom, nazev, kategorie, odskrtnuto from public.polozky
    where seznam_id = p_seznam and stav = 'v_kosiku' and odskrtnuto < v_hranice;
  delete from public.polozky where seznam_id = p_seznam and stav = 'v_kosiku' and odskrtnuto < v_hranice;
  get diagnostics v_pocet = row_count;
  return v_pocet;
end $$;

revoke execute on function public.uklidit_koupene(uuid) from public, anon;
grant execute on function public.uklidit_koupene(uuid) to authenticated;
