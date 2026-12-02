-- Warteliste der Landingpage (G-002/G-005, sql/landing_waitlist.sql): Rechte, Double-Opt-In, Rate-Limit, Status/Bestätigen/Abmelden, Aufräumen.
-- Neu in Q-001 (im Scratchpad gab es dafür keinen SQL-Test).
\set ON_ERROR_STOP 1
create schema if not exists t;
create or replace function t.als(p_role text, p_uid uuid, p_sql text) returns text language plpgsql as $$
declare r text;
begin
  perform set_config('request.jwt.claim.sub', coalesce(p_uid::text, ''), true);
  execute format('set local role %I', p_role);
  begin
    if lower(ltrim(p_sql)) like 'select%' or lower(p_sql) like '%returning%' then
      execute p_sql into r;
    else
      execute p_sql;
      r := 'OK';
    end if;
  exception when others then
    r := 'ERR:' || sqlerrm;
  end;
  reset role;
  return coalesce(r, 'NULL');
end $$;
create table if not exists t.erg (nr serial, name text, ok boolean, ist text);
create or replace function t.pruef(p_name text, p_ist text, p_soll text) returns void language plpgsql as $$
begin
  insert into t.erg (name, ok, ist) values (p_name, coalesce(p_ist, 'NULL') like p_soll, coalesce(p_ist, 'NULL'));
end $$;
-- Token und Hash wie die Edge Function (SHA-256 hex)
create or replace function t.h(p_token text) returns text language sql immutable as $$ select encode(sha256(convert_to(p_token, 'UTF8')), 'hex') $$;
create or replace function t.vorb(p_typ text, p_email text, p_token text, p_privacy boolean default true, p_age boolean default null, p_rolle text default null) returns text language sql as $$
  select t.als('service_role', null, format('select public.warteliste_doi_vorbereiten(%L, %L, %L, %L, null, null, null, %L, %L, %L, %L)::text',
    p_typ, 'Name ' || p_email, p_email, 'Org', p_rolle, p_privacy, p_age, t.h(p_token))) $$;

-- ---------- Rechte: kein direkter Zugriff für anon/authenticated ----------
select t.pruef('rls_aktiv', (select relrowsecurity::text from pg_class where oid = 'public.waitlist'::regclass), 'true');
select t.pruef('anon_insert_verboten', t.als('anon', null, $q$insert into public.waitlist (typ, name, email, consent_privacy) values ('schule', 'X', 'x@y.de', true)$q$), 'ERR:permission denied%');
select t.pruef('anon_select_verboten', t.als('anon', null, 'select count(*)::text from public.waitlist'), 'ERR:permission denied%');
select t.pruef('auth_select_verboten', t.als('authenticated', gen_random_uuid(), 'select count(*)::text from public.waitlist'), 'ERR:permission denied%');
select t.pruef('anon_view_verboten', t.als('anon', null, 'select count(*)::text from public.waitlist_aktiv'), 'ERR:permission denied%');
select t.pruef('anon_vorbereiten_verboten', t.als('anon', null, format('select public.warteliste_doi_vorbereiten(%L, %L, %L, null, null, null, null, null, true, null, %L)::text', 'schule', 'X', 'x@y.de', t.h('tok-anon-xxxxxxxxxxxxxxxxxxxx'))), 'ERR:permission denied%');
select t.pruef('anon_ergebnis_verboten', t.als('anon', null, format('select public.warteliste_doi_ergebnis(%L, true)::text', gen_random_uuid())), 'ERR:permission denied%');
select t.pruef('anon_aufraeumen_verboten', t.als('anon', null, 'select public.warteliste_aufraeumen()::text'), 'ERR:permission denied%');
select t.pruef('anon_hash_verboten', t.als('anon', null, $q$select public.warteliste_token_hash('x')$q$), 'ERR:permission denied%');
select t.pruef('hash_wie_function', t.als('service_role', null, $q$select public.warteliste_token_hash('abc-token')$q$), t.h('abc-token'));

-- ---------- Validierung ----------
select t.pruef('typ_ungueltig', t.vorb('presse', 'a@b.de', 'tok-typ-xxxxxxxxxxxxxxxxxxxxxx'), 'ERR:EDUFY:UNGUELTIGE_ANFRAGE%');
select t.pruef('email_ungueltig', t.vorb('schule', 'ohne-at', 'tok-mail-xxxxxxxxxxxxxxxxxxxxx'), 'ERR:EDUFY:UNGUELTIGE_ANFRAGE%');
select t.pruef('hash_ungueltig', t.als('service_role', null, $q$select public.warteliste_doi_vorbereiten('schule', 'X', 'x@y.de', null, null, null, null, null, true, null, 'ABC')::text$q$), 'ERR:EDUFY:UNGUELTIGE_ANFRAGE%');
select t.pruef('einwilligung_fehlt', t.vorb('schule', 'a@b.de', 'tok-ew-xxxxxxxxxxxxxxxxxxxxxxx', false), 'ERR:EDUFY:EINWILLIGUNG_FEHLT%');
select t.pruef('eltern_alter_fehlt', t.vorb('eltern', 'e@b.de', 'tok-age-xxxxxxxxxxxxxxxxxxxxxx', true, null, 'elternteil'), 'ERR:EDUFY:EINWILLIGUNG_FEHLT%');
select t.pruef('nichts_angelegt', (select count(*)::text from public.waitlist), '0');

-- ---------- Eintragen, Versand, Status, Bestätigen ----------
select t.pruef('neu', t.vorb('schule', ' Anna@Schule.de ', 'tok-anna-1-xxxxxxxxxxxxxxxxxxx'), '%"art": "bestaetigen"%"typ": "schule"%');
select t.pruef('email_normalisiert_gespeichert', (select email || '/' || (bestaetigt_am is null)::text from public.waitlist), 'Anna@Schule.de/true');
select t.pruef('token_nur_hash', (select (doi_token_hash = t.h('tok-anna-1-xxxxxxxxxxxxxxxxxxx'))::text from public.waitlist), 'true');
select t.pruef('versand_ok', t.als('service_role', null, format('select public.warteliste_doi_ergebnis(%L, true)::text', (select id from public.waitlist))), '%');
select t.pruef('gesendet_am', (select (doi_gesendet_am is not null)::text from public.waitlist), 'true');
select t.pruef('status_offen', t.als('anon', null, $q$select public.warteliste_status('tok-anna-1-xxxxxxxxxxxxxxxxxxx')::text$q$), '{"typ": "schule", "rolle": null, "zustand": "offen"}');
select t.pruef('status_ohne_kontaktdaten', (position('@' in t.als('anon', null, $q$select public.warteliste_status('tok-anna-1-xxxxxxxxxxxxxxxxxxx')::text$q$)) = 0)::text, 'true');
select t.pruef('status_kurz_ungueltig', t.als('anon', null, $q$select public.warteliste_status('kurz')::text$q$), '{"zustand": "ungueltig"}');
select t.pruef('aktiv_view_leer', (select count(*)::text from public.waitlist_aktiv), '0');
-- erneut eintragen (unbestätigt): neues Token, alter Link ungültig
select t.pruef('erneut_unbestaetigt', t.vorb('schule', 'anna@schule.de', 'tok-anna-2-xxxxxxxxxxxxxxxxxxx'), '%"art": "bestaetigen"%');
select t.pruef('alter_link_ungueltig', t.als('anon', null, $q$select public.warteliste_bestaetigen('tok-anna-1-xxxxxxxxxxxxxxxxxxx')::text$q$), 'ERR:EDUFY:TOKEN_UNGUELTIG%');
select t.pruef('kein_duplikat', (select count(*)::text from public.waitlist), '1');
select t.pruef('bestaetigen', t.als('anon', null, $q$select public.warteliste_bestaetigen('tok-anna-2-xxxxxxxxxxxxxxxxxxx')::text$q$), '%"zustand": "bestaetigt"%');
select t.pruef('bestaetigen_idempotent', t.als('anon', null, $q$select public.warteliste_bestaetigen('tok-anna-2-xxxxxxxxxxxxxxxxxxx')::text$q$), '%"zustand": "bestaetigt"%');
select t.pruef('aktiv_view_1', (select count(*)::text from public.waitlist_aktiv), '1');
-- bereits bestätigt: Angaben bleiben, Antwort art=bereits_bestaetigt (Info-Mail)
select t.pruef('bereits_bestaetigt', t.vorb('schule', 'ANNA@schule.de', 'tok-anna-3-xxxxxxxxxxxxxxxxxxx'), '%"art": "bereits_bestaetigt"%');
select t.pruef('bleibt_bestaetigt', (select (bestaetigt_am is not null)::text from public.waitlist), 'true');
-- Rate-Limit: höchstens 3 Mails je Adresse und Typ in 24 h (3 schon verbraucht)
select t.pruef('limit_adresse', t.vorb('schule', 'anna@schule.de', 'tok-anna-4-xxxxxxxxxxxxxxxxxxx'), 'ERR:EDUFY:LIMIT_ERREICHT%');
update public.waitlist set doi_fenster_beginn = now() - interval '25 hours';
select t.pruef('limit_neues_fenster', t.vorb('schule', 'anna@schule.de', 'tok-anna-5-xxxxxxxxxxxxxxxxxxx'), '%"art": "bereits_bestaetigt"%');
-- gleiche Adresse, anderer Typ = eigener Eintrag
select t.pruef('anderer_typ', t.vorb('unternehmen', 'anna@schule.de', 'tok-anna-u-xxxxxxxxxxxxxxxxxxx'), '%"art": "bestaetigen"%"typ": "unternehmen"%');
-- Eltern mit Rolle
select t.pruef('eltern_rolle', t.vorb('eltern', 'mama@x.de', 'tok-mama-1-xxxxxxxxxxxxxxxxxxx', true, true, 'elternteil'), '%"rolle": "elternteil"%');
-- Versand fehlgeschlagen bei neuem Eintrag → Eintrag gelöscht
select t.pruef('versand_fehler_loescht', t.als('service_role', null, format('select public.warteliste_doi_ergebnis(%L, false)::text', (select id from public.waitlist where email = 'mama@x.de'))), '%');
select t.pruef('versand_fehler_weg', (select count(*)::text from public.waitlist where email = 'mama@x.de'), '0');
-- Abmelden löscht sofort
select t.pruef('abmelden', t.als('anon', null, $q$select public.warteliste_abmelden('tok-anna-5-xxxxxxxxxxxxxxxxxxx')::text$q$), '%"zustand": "geloescht"%');
select t.pruef('abmelden_weg', (select count(*)::text from public.waitlist where typ = 'schule'), '0');
select t.pruef('abmelden_erneut', t.als('anon', null, $q$select public.warteliste_abmelden('tok-anna-5-xxxxxxxxxxxxxxxxxxx')::text$q$), 'ERR:EDUFY:TOKEN_UNGUELTIG%');
-- Ablauf nach 30 Tagen
update public.waitlist set created_at = now() - interval '31 days' where typ = 'unternehmen';
select t.pruef('status_abgelaufen', t.als('anon', null, $q$select public.warteliste_status('tok-anna-u-xxxxxxxxxxxxxxxxxxx')->>'zustand'$q$), 'abgelaufen');
select t.pruef('bestaetigen_abgelaufen', t.als('anon', null, $q$select public.warteliste_bestaetigen('tok-anna-u-xxxxxxxxxxxxxxxxxxx')::text$q$), 'ERR:EDUFY:LINK_ABGELAUFEN%');
select t.pruef('aufraeumen', t.als('service_role', null, 'select public.warteliste_aufraeumen()::text'), '1');
select t.pruef('aufraeumen_leer', (select count(*)::text from public.waitlist), '0');

-- ---------- Auswertung ----------
\pset tuples_only on
\pset format unaligned
select 'FEHLGESCHLAGEN ' || name || ': ist=' || coalesce(ist, 'NULL') from t.erg where not ok order by nr;
select 'ERGEBNIS ' || count(*) filter (where ok) || ' ' || count(*) filter (where not ok) from t.erg;
