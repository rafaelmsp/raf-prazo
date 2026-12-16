-- HISTÓRICO: tabela vazia removida em 16/12/2026 após a migração definitiva.
-- Não executar: o acesso atual usa public.raf_bases_privadas_v1 + conta RAF.
-- Already applied in project RAF. Private per-account bridge; never seed credentials in Git.
create table public.raf_acesso_bases_v1 (user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,module text not null check (module in ('serventia','procedimentos')),unlock_key text not null check (char_length(unlock_key) between 12 and 512),updated_at timestamptz not null default now(),primary key (user_id,module));
alter table public.raf_acesso_bases_v1 enable row level security;
revoke all on public.raf_acesso_bases_v1 from public, anon, authenticated;
grant select,insert,update,delete on public.raf_acesso_bases_v1 to authenticated;
create policy raf_acesso_owner on public.raf_acesso_bases_v1 for all to authenticated using ((select auth.uid())=user_id and coalesce((select auth.jwt()->>'is_anonymous'),'true')='false') with check ((select auth.uid())=user_id and coalesce((select auth.jwt()->>'is_anonymous'),'true')='false');
