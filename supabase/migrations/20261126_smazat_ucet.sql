-- Smazání vlastního účtu z appky (D40): GDPR (právo na výmaz) a pravidlo App Storu 5.1.1.
-- Smaže člena košíku a jeho přihlášení. Byl-li v košíku poslední, smaže celý košík
-- (seznamy, položky, historie a oblíbené se smažou s ním). Položky, které přidal do košíku
-- s dalšími lidmi, zůstanou, jen bez jména.

create or replace function public.smazat_me()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_dom uuid;
begin
  if v_uid is null then raise exception 'Nepřihlášen'; end if;
  select domacnost_id into v_dom from public.clenove where user_id = v_uid;
  delete from public.clenove where user_id = v_uid;
  if v_dom is not null and not exists (select 1 from public.clenove where domacnost_id = v_dom) then
    delete from public.domacnosti where id = v_dom;
  end if;
  delete from auth.users where id = v_uid;
end $$;

revoke all on function public.smazat_me() from public, anon;
grant execute on function public.smazat_me() to authenticated;
