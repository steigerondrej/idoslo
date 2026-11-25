-- iDošlo: vzhled appky, který si každý člověk vybere (spuštěno 2026-11-25).
alter table public.clenove add column if not exists tema text;
comment on column public.clenove.tema is 'Vzhled appky, který si člověk vybral: levandule, klid, hrdina, terminal (null = levandule)';
