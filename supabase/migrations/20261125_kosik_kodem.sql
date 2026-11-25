-- iDošlo: vstup do košíku kódem, bez e-mailu a hesla (D21).
-- Telefon se přihlásí anonymně (Supabase Anonymous Sign-Ins), přístup do košíku dává jen jeho kód.
-- Předpoklad: v Supabase zapnuté Authentication → Sign In / Providers → Anonymous Sign-Ins.

-- Kód bez ohledu na velká/malá písmena, mezery a pomlčky („abcd-efgh“ = „ABCDEFGH“).
create or replace function public.normalizuj_kod(p text)
returns text
language sql immutable set search_path = ''
as $$ select upper(regexp_replace(coalesce(p, ''), '[^A-Za-z0-9]', '', 'g')) $$;

-- Nový kód: 8 znaků bez zaměnitelných (0/O, 1/I), kryptograficky náhodně. 32^8 ≈ 1 bilion kombinací.
create or replace function public.novy_kod()
returns text
language plpgsql volatile set search_path = ''
as $$
declare
  abeceda constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  bajty bytea;
  k text;
begin
  loop
    bajty := extensions.gen_random_bytes(8);
    k := '';
    for i in 0..7 loop
      k := k || substr(abeceda, 1 + (get_byte(bajty, i) % 32), 1);
    end loop;
    exit when not exists (select 1 from public.domacnosti where public.normalizuj_kod(kod_pozvanky) = k);
  end loop;
  return k;
end $$;

alter table public.domacnosti alter column kod_pozvanky set default public.novy_kod();
create unique index if not exists domacnosti_kod_norm on public.domacnosti (public.normalizuj_kod(kod_pozvanky));

-- Co je za kódem: název košíku a jeho lidé (pro obrazovku „Kdo jsi?“).
create or replace function public.kosik_podle_kodu(p_kod text)
returns json
language sql stable security definer set search_path = ''
as $$
  select json_build_object(
    'nazev', d.nazev,
    'clenove', coalesce(
      (select json_agg(json_build_object('user_id', c.user_id, 'jmeno', c.jmeno, 'iniciala', c.iniciala) order by c.vytvoreno)
       from public.clenove c where c.domacnost_id = d.id),
      '[]'::json)
  )
  from public.domacnosti d
  where public.normalizuj_kod(d.kod_pozvanky) = public.normalizuj_kod(p_kod)
$$;

create or replace function public.nazev_pozvanky(p_kod text)
returns text
language sql stable security definer set search_path = ''
as $$ select nazev from public.domacnosti where public.normalizuj_kod(kod_pozvanky) = public.normalizuj_kod(p_kod) $$;

-- Vstup do košíku pod novým jménem.
create or replace function public.pridat_se(p_kod text, p_jmeno text)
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
  insert into public.clenove (user_id, domacnost_id, jmeno, iniciala)
    values (auth.uid(), v_id, trim(p_jmeno), upper(left(trim(p_jmeno), 1)));
  return v_id;
end $$;

-- Návrat pod svým jménem (nový telefon, smazaná data appky): tenhle telefon převezme člena
-- i s jeho položkami. Kód košíku je klíč, kdo ho má, může vstoupit pod kterýmkoli jménem.
create or replace function public.prevzit_clena(p_kod text, p_puvodni uuid)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare v_dom uuid;
begin
  if auth.uid() is null then raise exception 'Nepřihlášen'; end if;
  if exists (select 1 from public.clenove where user_id = auth.uid()) then
    raise exception 'Už jsi v košíku';
  end if;
  select id into v_dom from public.domacnosti where public.normalizuj_kod(kod_pozvanky) = public.normalizuj_kod(p_kod);
  if v_dom is null then raise exception 'Pozvánka neplatí'; end if;
  if not exists (select 1 from public.clenove where user_id = p_puvodni and domacnost_id = v_dom) then
    raise exception 'Člen nenalezen';
  end if;
  update public.clenove set user_id = auth.uid() where user_id = p_puvodni;
  update public.polozky set pridal = auth.uid()
    where pridal = p_puvodni and seznam_id in (select id from public.seznamy where domacnost_id = v_dom);
  update public.polozky set odskrtl = auth.uid()
    where odskrtl = p_puvodni and seznam_id in (select id from public.seznamy where domacnost_id = v_dom);
  return v_dom;
end $$;

revoke execute on function public.kosik_podle_kodu(text), public.prevzit_clena(text, uuid),
  public.novy_kod(), public.normalizuj_kod(text) from public, anon;
grant execute on function public.kosik_podle_kodu(text), public.prevzit_clena(text, uuid),
  public.pridat_se(text, text), public.nazev_pozvanky(text) to authenticated;
grant execute on function public.normalizuj_kod(text), public.novy_kod() to authenticated;
