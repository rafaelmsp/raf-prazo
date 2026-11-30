-- Dedicated PUBLIC workspace, intentionally available without authentication.
-- Only publish documents and notes explicitly authorized for public disclosure.
-- The existing project tables and permissions are not modified.
create table public.raf_pauta_publica_v1 (
 id smallint primary key check (id = 1),
 revision bigint not null default 0 check (revision >= 0 and revision < 9007199254740991),
 generation uuid,
 payload jsonb,
 pdf_name text,
 pdf_base64 text,
 updated_at timestamptz not null default now(),
 constraint raf_pauta_payload_limit check (payload is null or (jsonb_typeof(payload)='object' and octet_length(payload::text) <= 1048576)),
 constraint raf_pauta_pdf_limit check (pdf_base64 is null or (length(pdf_base64) <= 6990508 and length(pdf_base64)%4=0 and pdf_base64 like 'JVBERi0%')),
 constraint raf_pauta_name_limit check (pdf_name is null or char_length(pdf_name)<=255),
 constraint raf_pauta_consistent check (
  (generation is null and payload is null and pdf_name is null and pdf_base64 is null)
  or (generation is not null and payload is not null and ((pdf_name is null and pdf_base64 is null) or (pdf_name is not null and pdf_base64 is not null)))
 )
);
insert into public.raf_pauta_publica_v1(id) values (1);
alter table public.raf_pauta_publica_v1 enable row level security;
revoke all on table public.raf_pauta_publica_v1 from public, anon, authenticated;
grant select on table public.raf_pauta_publica_v1 to anon, authenticated;
grant update(revision,generation,payload,pdf_name,pdf_base64,updated_at) on table public.raf_pauta_publica_v1 to anon, authenticated;
create policy raf_pauta_public_read on public.raf_pauta_publica_v1 for select to anon, authenticated using (id=1);
create policy raf_pauta_public_update on public.raf_pauta_publica_v1 for update to anon, authenticated using (id=1) with check (id=1);
comment on table public.raf_pauta_publica_v1 is 'Intentionally public single temporary workspace; only data authorized for unrestricted publication. No credentials or other project data.';
