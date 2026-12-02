-- Testdaten für aufraeumen_e2e.sh (Quelle: QA-Scratchpad s009/e2e_seed.sql)
\set ON_ERROR_STOP 1
create schema if not exists t;
create or replace function t.u(n int) returns uuid language sql immutable as $$ select ('00000000-0000-0000-0009-' || lpad(n::text, 12, '0'))::uuid $$;
create or replace function t.schueler(n int, p_alter int, p_status text, p_aktiv timestamptz, p_warn timestamptz default null, p_vorname text default null)
returns void language plpgsql as $$
begin
  insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at, created_at)
  values (t.u(n), 'kind' || n || '@x.de', '{"rolle":"schueler"}', now() - interval '3 years', now() - interval '3 years');
  insert into public.student_profiles (id, vorname, geburtsjahr, geburtsmonat, klassenstufe, schulform, status, letzte_aktivitaet_am, loeschwarnung_gesendet_am, created_at)
  values (t.u(n), coalesce(p_vorname, 'Kind' || n), extract(year from now())::int - p_alter - 1, 1, 8, 'gymnasium', p_status, p_aktiv, p_warn, now() - interval '3 years');
end $$;
-- Vorwarnung fällig: 3 (kind32 scheitert beim Versand)
select t.schueler(30, 17, 'aktiv', now() - interval '23 months' - interval '5 days', null, 'Lena');
select t.schueler(31, 13, 'wartet_auf_eltern', now() - interval '25 months', null, 'Jo<script>');
select t.schueler(32, 17, 'aktiv', now() - interval '24 months');
-- nicht fällig
select t.schueler(33, 17, 'aktiv', now() - interval '1 month');
-- löschen: Warnung vor 31 Tagen
select t.schueler(34, 17, 'aktiv', now() - interval '25 months', now() - interval '31 days');
-- Eltern-Adresse: ersetzt vor 8 Tagen
select t.schueler(35, 13, 'wartet_auf_eltern', now());
insert into public.parental_consents (student_id, eltern_email, token_hash, angefragt_am, ablauf_am, ersetzt_am)
values (t.u(35), 'alt@x.de', repeat('a', 64), now() - interval '20 days', now() - interval '6 days', now() - interval '8 days');
-- Sperrliste abgelaufen, Nachweis abgelaufen, unbestätigtes Konto
insert into public.parental_email_sperrliste values (repeat('b', 64), now() - interval '13 months', now() - interval '1 day');
insert into public.parental_consent_nachweise (konto_ref, consent_ref, bestaetigt_am, loeschgrund, aufbewahren_bis)
values (t.u(990), t.u(991), now() - interval '5 years', 'konto_selbst', current_date - 400);
insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at, created_at) values (t.u(36), 'unb@x.de', '{"rolle":"schueler"}', null, now() - interval '10 days');
