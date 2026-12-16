-- Applied on 16/12/2026 after the authenticated bases were published.
begin;
do $$ begin
 if exists(select 1 from public.raf_acesso_bases_v1) then raise exception 'Chaves legadas ainda existentes; interromper'; end if;
 if (select count(*) from public.raf_bases_privadas_v1) <> 2 then raise exception 'Bases privadas ainda incompletas'; end if;
end $$;
revoke all on public.raf_acesso_bases_v1 from public, anon, authenticated;
drop table public.raf_acesso_bases_v1;
commit;
