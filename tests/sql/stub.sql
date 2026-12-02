-- =====================================================================
-- Supabase-Stub für lokale SQL-Tests (idempotent, vor den Schemas einspielen)
-- Nachgebildet: Rollen anon/authenticated/service_role (service_role mit BYPASSRLS),
-- Schema auth mit auth.users (Spalten wie GoTrue, soweit die Schemas sie nutzen),
-- auth.uid() / auth.role() / auth.jwt() aus request.jwt.claim.sub,
-- Supabase-Standardrechte (alle API-Rollen bekommen Rechte auf neue Objekte in public –
-- die Edufy-Skripte müssen sie selbst entziehen, genau wie auf Supabase).
-- Nicht nachgebildet: GoTrue-Logik (Mailbestätigung, Passwörter), PostgREST, pg_cron.
-- Abweichung: auth.users.email_confirmed_at hat den Standard now() (bestätigtes Konto),
-- damit Testnutzer ohne Angabe als bestätigt gelten; unbestätigte Konten explizit null setzen.
-- =====================================================================
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
end $$;

create schema if not exists auth;
create table if not exists auth.users (
  id                 uuid primary key default gen_random_uuid(),
  email              text,
  raw_user_meta_data jsonb default '{}'::jsonb,
  raw_app_meta_data  jsonb default '{}'::jsonb,
  email_confirmed_at timestamptz default now(),
  last_sign_in_at    timestamptz,
  created_at         timestamptz default now(),
  updated_at         timestamptz default now()
);

create or replace function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create or replace function auth.role() returns text language sql stable as $$
  select current_user::text $$;
create or replace function auth.jwt() returns jsonb language sql stable as $$
  select jsonb_build_object('sub', auth.uid(), 'role', current_user::text) $$;

grant usage on schema auth to anon, authenticated, service_role;
grant execute on all functions in schema auth to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
