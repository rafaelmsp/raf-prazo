-- Applied migration raf_current_pauta_public_readonly (2026-11-30).
-- Only a disposable, anonymous projection of the CURRENT workspace is public.
begin;
create schema raf_pauta_projection_private;
revoke all on schema raf_pauta_projection_private from public,anon,authenticated;
create table public.raf_pauta_acompanhamento_v1(
 id smallint primary key check(id=1),
 active boolean not null,
 revision bigint not null check(revision>=0),
 statuses jsonb not null check(jsonb_typeof(statuses)='array' and jsonb_array_length(statuses)<=10000),
 updated_at timestamptz not null
);
alter table public.raf_pauta_acompanhamento_v1 enable row level security;
revoke all on public.raf_pauta_acompanhamento_v1 from public,anon,authenticated;
grant select on public.raf_pauta_acompanhamento_v1 to anon,authenticated;
create policy raf_current_read_only on public.raf_pauta_acompanhamento_v1 for select to anon,authenticated using(id=1);
create function raf_pauta_projection_private.project_statuses(p jsonb) returns jsonb language sql immutable set search_path='' as $$
 select coalesce(jsonb_agg(case when item->>'s' ~ '^[0-7]$' then (item->>'s')::integer else 0 end order by ord),'[]'::jsonb)
 from jsonb_array_elements(case when jsonb_typeof(p->'rows')='array' then p->'rows' else '[]'::jsonb end) with ordinality as r(item,ord) where ord<=10000
$$;
revoke all on function raf_pauta_projection_private.project_statuses(jsonb) from public,anon,authenticated;
create function raf_pauta_projection_private.sync_current() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.raf_pauta_acompanhamento_v1(id,active,revision,statuses,updated_at)
 values (1,new.generation is not null,new.revision,case when new.generation is not null then raf_pauta_projection_private.project_statuses(new.payload) else '[]'::jsonb end,new.updated_at)
 on conflict(id) do update set active=excluded.active,revision=excluded.revision,statuses=excluded.statuses,updated_at=excluded.updated_at;
 return new;
end $$;
revoke all on function raf_pauta_projection_private.sync_current() from public,anon,authenticated;
create trigger raf_current_projection after insert or update of generation,payload,revision,updated_at on public.raf_pauta_publica_v1 for each row execute function raf_pauta_projection_private.sync_current();
insert into public.raf_pauta_acompanhamento_v1(id,active,revision,statuses,updated_at)
select 1,generation is not null,revision,case when generation is not null then raf_pauta_projection_private.project_statuses(payload) else '[]'::jsonb end,updated_at from public.raf_pauta_publica_v1 where id=1
on conflict(id) do update set active=excluded.active,revision=excluded.revision,statuses=excluded.statuses,updated_at=excluded.updated_at;
comment on table public.raf_pauta_acompanhamento_v1 is 'Only current anonymous ordinal classifications; no names, case numbers, PDF, observations, history or user data. Public read-only projection.';
commit;