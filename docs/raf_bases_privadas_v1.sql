-- Applied to RAF project. The private payloads are provisioned separately;
-- never include real data, keys, or credentials in this public repository.
begin;
create table public.raf_bases_privadas_v1 (
  module text primary key check (module in ('serventia','procedimentos')),
  revision integer not null check (revision > 0),
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  updated_at timestamptz not null default now()
);
alter table public.raf_bases_privadas_v1 enable row level security;
revoke all on public.raf_bases_privadas_v1 from public, anon, authenticated;
grant select on public.raf_bases_privadas_v1 to authenticated;
create policy raf_bases_suite_members_read on public.raf_bases_privadas_v1 for select to authenticated
using (
  (select auth.uid()) is not null
  and coalesce((select auth.jwt()->>'is_anonymous'),'true')='false'
  and exists(select 1 from public.raf_suite_members_v1 m where m.user_id=(select auth.uid()))
);
commit;
