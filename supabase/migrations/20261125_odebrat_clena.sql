-- iDošlo: odebrání člověka z košíku (kdokoli z košíku může odebrat kohokoli jiného, sebe ne).
-- Odebraný telefon ztratí přístup, jeho dřívější položky v seznamu zůstanou.

create or replace function public.odebrat_clena(p_clen uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare v_dom uuid := public.moje_domacnost();
begin
  if v_dom is null then raise exception 'Nejsi v košíku'; end if;
  if p_clen = auth.uid() then raise exception 'Sebe neodebereš, použij Odpojit'; end if;
  if not exists (select 1 from public.clenove where user_id = p_clen and domacnost_id = v_dom) then
    raise exception 'Člen nenalezen';
  end if;
  delete from public.clenove where user_id = p_clen and domacnost_id = v_dom;
end $$;

revoke execute on function public.odebrat_clena(uuid) from public, anon;
grant execute on function public.odebrat_clena(uuid) to authenticated;
