-- DO NOT APPLY until an authorized dedicated account exists, it has been enrolled,
-- and the updated frontend is published and its end-to-end login is verified.
-- No data is deleted. Existing RAF Gestor tables/auth accounts are untouched.
begin;
create table if not exists public.raf_suite_members_v1 (
 user_id uuid primary key references auth.users(id) on delete cascade,
 enrolled_at timestamptz not null default now()
);
alter table public.raf_suite_members_v1 enable row level security;
revoke all on public.raf_suite_members_v1 from public, anon, authenticated;
grant select on public.raf_suite_members_v1 to authenticated;
create policy raf_suite_own_membership on public.raf_suite_members_v1 for select to authenticated using (user_id=(select auth.uid()));
-- Before cutover, administrator explicitly enrolls the verified account UID:
-- insert into public.raf_suite_members_v1(user_id) values ('AUTHORIZED_AUTH_USER_UUID');
-- Stop cutover if no enrolled account exists.
do $$ begin if not exists(select 1 from public.raf_suite_members_v1) then raise exception 'Nenhuma conta autorizada cadastrada'; end if; end $$;
-- Existing permissive policies cannot bypass the new restrictive policies.
revoke all on public.raf_pauta_publica_v1, public.raf_pauta_historico_v1 from public, anon;
create policy raf_pauta_suite_restricted on public.raf_pauta_publica_v1 as restrictive for all to authenticated using (coalesce((select auth.jwt()->>'is_anonymous'),'true')='false' and exists(select 1 from public.raf_suite_members_v1 m where m.user_id=(select auth.uid()))) with check (coalesce((select auth.jwt()->>'is_anonymous'),'true')='false' and exists(select 1 from public.raf_suite_members_v1 m where m.user_id=(select auth.uid())));
create policy raf_history_suite_restricted on public.raf_pauta_historico_v1 as restrictive for all to authenticated using (coalesce((select auth.jwt()->>'is_anonymous'),'true')='false' and exists(select 1 from public.raf_suite_members_v1 m where m.user_id=(select auth.uid()))) with check (coalesce((select auth.jwt()->>'is_anonymous'),'true')='false' and exists(select 1 from public.raf_suite_members_v1 m where m.user_id=(select auth.uid())));
commit;
