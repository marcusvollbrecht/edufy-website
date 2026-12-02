-- Förderverein (F-001…F-012, Schulleitungs-RPC auf F-014-Signatur angepasst): Registrierung, Dashboard, Einladungen, Pilot, Löschen, Kündigung, Aufräumen. Quelle: QA-Scratchpad test.sql + helpers.sql
create schema if not exists t;
grant usage on schema t to anon, authenticated, service_role;
create or replace function t.als(p_role text, p_uid text, p_sql text) returns jsonb language plpgsql as $$
declare r jsonb;
begin
  perform set_config('request.jwt.claim.sub', coalesce(p_uid, ''), true);
  execute 'set local role ' || p_role;
  execute p_sql into r;
  reset role;
  return r;
end $$;
create or replace function t.fehler(p_role text, p_uid text, p_sql text) returns text language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', coalesce(p_uid, ''), true);
  execute 'set local role ' || p_role;
  execute p_sql;
  reset role;
  return 'KEIN FEHLER';
exception when others then
  return sqlerrm;
end $$;
create table if not exists t.erg (nr serial, name text, ok boolean, ist text);
grant all on t.erg to anon, authenticated, service_role;
grant all on sequence t.erg_nr_seq to anon, authenticated, service_role;
-- Prüfung protokollieren (kein Abbruch, damit alle Fehler sichtbar werden)
create or replace function t.ok(p_bed boolean, p_text text) returns void language plpgsql as $$
begin
  insert into t.erg (name, ok, ist) values (p_text, coalesce(p_bed, false), case when p_bed then 'ok' else coalesce(p_bed::text, 'NULL') end);
end $$;
grant execute on all functions in schema t to anon, authenticated, service_role;

\set ON_ERROR_STOP 1
set client_min_messages = notice;
-- Nutzer
insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at) values
 ('00000000-0000-0000-0000-000000000001', 'vorsitz@verein.de', '{"rolle":"foerderverein"}', now()),
 ('00000000-0000-0000-0000-000000000002', 'kasse@verein.de', '{"rolle":"foerderverein","einladung":{"token":"x"}}', now()),
 ('00000000-0000-0000-0000-000000000003', 'fremd@x.de', '{"rolle":"foerderverein"}', now()),
 ('00000000-0000-0000-0000-000000000005', 'solo@zwei.de', '{"rolle":"foerderverein"}', now());

\set u1 '''00000000-0000-0000-0000-000000000001'''
\set u2 '''00000000-0000-0000-0000-000000000002'''
\set u3 '''00000000-0000-0000-0000-000000000003'''
\set u5 '''00000000-0000-0000-0000-000000000005'''

select t.als('authenticated', '00000000-0000-0000-0000-000000000001', $q$select public.register_foerderverein('Goethe-Gymnasium Musterstadt','gymnasium','Schulweg 1','12345','Musterstadt','NW','Förderverein Goethe e.V.',null,null,true,'Maria','Muster','vorsitz',null,true)$q$);
select t.ok((t.als('authenticated', '00000000-0000-0000-0000-000000000001', 'select public.get_my_foerderverein()') -> 'verein' ->> 'status') = 'registriert', 'Dashboard: Status registriert');
select t.ok(t.als('authenticated', '00000000-0000-0000-0000-000000000003', 'select public.get_my_foerderverein()') is null, 'Dashboard: Konto ohne Verein → null');
select t.ok(t.fehler('anon', null, 'select public.get_my_foerderverein()') like '%permission denied%', 'anon darf Dashboard-RPC nicht');

-- F-003 Einladung
select t.ok(t.fehler('anon', null, $q$select public.fv_einladung_vorbereiten('00000000-0000-0000-0000-000000000001','kasse@verein.de',repeat('a',64),'v')$q$) like '%permission denied%', 'anon darf Einladung nicht vorbereiten');
select t.ok(t.fehler('authenticated', '00000000-0000-0000-0000-000000000001', $q$select public.fv_einladung_vorbereiten('00000000-0000-0000-0000-000000000001','kasse@verein.de',repeat('a',64),'v')$q$) like '%permission denied%', 'authenticated darf Einladung nicht direkt vorbereiten');
select t.ok(t.fehler('service_role', null, $q$select public.fv_einladung_vorbereiten('00000000-0000-0000-0000-000000000001','vorsitz@verein.de',repeat('a',64),'v')$q$) like '%BEREITS_ANSPRECHPERSON%', 'Einladung an eigene Adresse abgelehnt');
select t.ok(t.fehler('service_role', null, $q$select public.fv_einladung_vorbereiten('00000000-0000-0000-0000-000000000001','keine-adresse',repeat('a',64),'v')$q$) like '%EMAIL_UNGUELTIG%', 'ungültige Adresse abgelehnt');
create temp table ids (k text primary key, v jsonb);
grant all on ids to service_role, authenticated, anon;
insert into ids select 'einl1', t.als('service_role', null, $q$select public.fv_einladung_vorbereiten('00000000-0000-0000-0000-000000000001','Kasse@Verein.de',encode(sha256('token-einladung-aaaaaaaaaaaaaaaa'::bytea),'hex'),'mail-v1')$q$);
select t.ok((select v->>'email' from ids where k='einl1') = 'kasse@verein.de', 'Einladung: Adresse normalisiert');
select t.als('service_role', null, format('select public.fv_mail_ergebnis(%L, %L, true)', 'einladung', (select v->>'id' from ids where k='einl1')));
select t.ok((t.als('anon', null, $q$select public.fv_einladung_info('token-einladung-aaaaaaaaaaaaaaaa')$q$) ->> 'zustand') = 'offen', 'Einladung-Info (anon): offen');
select t.ok((t.als('anon', null, $q$select public.fv_einladung_info('token-einladung-aaaaaaaaaaaaaaaa')$q$) ->> 'email_maskiert') = 'k***@verein.de', 'Einladung-Info: Adresse maskiert');
select t.ok((t.als('anon', null, $q$select public.fv_einladung_info('falsches-token-xxxxxxxxxxxxxxxx')$q$) ->> 'zustand') = 'ungueltig', 'Einladung-Info: falsches Token');
select t.ok(t.fehler('authenticated', '00000000-0000-0000-0000-000000000003', $q$select public.fv_einladung_annehmen('token-einladung-aaaaaaaaaaaaaaaa','Fremd','Person','beisitz',null,true)$q$) like '%EMAIL_PASST_NICHT%', 'Einladung: andere Adresse abgelehnt');
select t.ok(t.fehler('authenticated', '00000000-0000-0000-0000-000000000002', $q$select public.fv_einladung_annehmen('token-einladung-aaaaaaaaaaaaaaaa','Karl','Kasse','beisitz',null,false)$q$) like '%VERTRETUNG_FEHLT%', 'Einladung: Vertretung nötig');
select t.ok((t.als('authenticated', '00000000-0000-0000-0000-000000000002', $q$select public.fv_einladung_annehmen('token-einladung-aaaaaaaaaaaaaaaa','Karl','Kasse','kassenwart','0123',true)$q$) ->> 'status') = 'angenommen', 'Einladung angenommen');
select t.ok((t.als('authenticated', '00000000-0000-0000-0000-000000000002', $q$select public.fv_einladung_annehmen('token-einladung-aaaaaaaaaaaaaaaa','Karl','Kasse','kassenwart','0123',true)$q$) ->> 'status') = 'bereits_ansprechperson', 'Einladung annehmen idempotent');
select t.ok(jsonb_array_length(t.als('authenticated', '00000000-0000-0000-0000-000000000002', 'select public.get_my_foerderverein()') -> 'ansprechpersonen') = 2, 'Dashboard: 2 Ansprechpersonen');
select t.ok(not ((t.als('authenticated', '00000000-0000-0000-0000-000000000001', 'select public.get_my_foerderverein()') -> 'ansprechpersonen' -> 1) ? 'telefon'), 'Kollegen ohne Telefonnummer');
select t.ok(t.fehler('authenticated', '00000000-0000-0000-0000-000000000001', 'select token_hash from public.foerderverein_einladungen') like '%permission denied%', 'token_hash nicht lesbar');
select t.ok((t.als('authenticated', '00000000-0000-0000-0000-000000000003', 'select to_jsonb(count(*)) from public.foerdervereine')) = '0'::jsonb, 'Fremder sieht keinen Verein (RLS)');
select t.ok((t.als('authenticated', '00000000-0000-0000-0000-000000000003', 'select to_jsonb(count(*)) from public.foerderverein_einladungen')) = '0'::jsonb, 'Fremder sieht keine Einladungen (RLS)');
select t.ok(t.fehler('anon', null, 'select count(*) from public.schulleitung_zustimmungen') like '%permission denied%', 'anon: keine Tabellenrechte');
select t.ok(t.fehler('authenticated', '00000000-0000-0000-0000-000000000001', $q$update public.foerdervereine set status = 'aktiv'$q$) like '%permission denied%', 'Status nicht direkt änderbar');
select t.ok(t.fehler('authenticated', '00000000-0000-0000-0000-000000000001', $q$insert into public.pilotvereinbarungen (foerderverein_id, version, angenommen_name, angenommen_funktion, angenommen_email, vertretung_bestaetigt) select id,'x','x','x','x@x.de',true from public.foerdervereine$q$) like '%permission denied%', 'Pilot nicht direkt einfügbar');

-- F-006 Schulleitung
select t.ok(t.fehler('service_role', null, $q$select public.fv_schulleitung_anfrage_vorbereiten('00000000-0000-0000-0000-000000000001','kasse@verein.de',repeat('b',64),'v')$q$) like '%SCHULLEITUNG_EMAIL_EIGEN%', 'Schulleitung: eigene Adresse abgelehnt');
insert into ids select 'sl1', t.als('service_role', null, $q$select public.fv_schulleitung_anfrage_vorbereiten('00000000-0000-0000-0000-000000000001','Leitung@Schule.de',encode(sha256('token-schulleitung-1-bbbbbbbbbbbbbb'::bytea),'hex'),'sl-mail-v1')$q$);
select t.ok((t.als('authenticated', '00000000-0000-0000-0000-000000000001', 'select public.get_my_foerderverein()') -> 'verein' ->> 'status') = 'registriert', 'Status bleibt registriert bis Versand');
select t.als('service_role', null, format('select public.fv_mail_ergebnis(%L, %L, true)', 'schulleitung', (select v->>'id' from ids where k='sl1')));
select t.ok((t.als('authenticated', '00000000-0000-0000-0000-000000000001', 'select public.get_my_foerderverein()') -> 'verein' ->> 'status') = 'wartet_auf_schulleitung', 'Nach Versand: wartet_auf_schulleitung');
-- zweite Anfrage ersetzt die erste
insert into ids select 'sl2', t.als('service_role', null, $q$select public.fv_schulleitung_anfrage_vorbereiten('00000000-0000-0000-0000-000000000001','leitung@schule.de',encode(sha256('token-schulleitung-2-cccccccccccccc'::bytea),'hex'),'sl-mail-v1')$q$);
select t.als('service_role', null, format('select public.fv_mail_ergebnis(%L, %L, true)', 'schulleitung', (select v->>'id' from ids where k='sl2')));
select t.ok((t.als('anon', null, $q$select public.fv_schulleitung_info('token-schulleitung-1-bbbbbbbbbbbbbb')$q$) ->> 'zustand') = 'ersetzt', 'alte Anfrage ersetzt');
select t.ok((t.als('anon', null, $q$select public.fv_schulleitung_info('token-schulleitung-2-cccccccccccccc')$q$) ->> 'zustand') = 'offen', 'neue Anfrage offen');
select t.ok((t.als('anon', null, $q$select public.fv_schulleitung_info('token-schulleitung-2-cccccccccccccc')$q$) ->> 'bundesland') = 'NW', 'Info enthält Bundesland');
select t.ok(t.fehler('anon', null, $q$select public.fv_schulleitung_entscheiden('token-schulleitung-1-bbbbbbbbbbbbbb','zustimmung','Dr. Rektor','schulleitung',true,true,'nein',null,'schulleitung-zustimmung-v2-2026-12-02',false)$q$) like '%TOKEN_ERSETZT%', 'ersetzter Link wirkungslos');
select t.ok(t.fehler('anon', null, $q$select public.fv_schulleitung_entscheiden('token-schulleitung-2-cccccccccccccc','zustimmung','Dr. Rektor','schulleitung',true,true,'nein',null,'alt',false)$q$) like '%TEXT_VERALTET%', 'Textversion geprüft');
select t.ok(t.fehler('anon', null, $q$select public.fv_schulleitung_entscheiden('token-schulleitung-2-cccccccccccccc','zustimmung','Dr. Rektor','schulleitung',true,true,null,null,'schulleitung-zustimmung-v2-2026-12-02',false)$q$) like '%GREMIEN_FEHLT%', 'Gremien-Antwort nötig');
select t.ok(t.fehler('anon', null, $q$select public.fv_schulleitung_entscheiden('token-schulleitung-2-cccccccccccccc','zustimmung','Dr. Rektor','schulleitung',false,true,'nein',null,'schulleitung-zustimmung-v2-2026-12-02',false)$q$) like '%ZEICHNUNGSBEFUGNIS_FEHLT%', 'Zeichnungsbefugnis nötig');
select t.ok((t.als('anon', null, $q$select public.fv_schulleitung_entscheiden('token-schulleitung-2-cccccccccccccc','zustimmung','Dr. Rektor','schulleitung',true,true,'nein',null,'schulleitung-zustimmung-v2-2026-12-02',true)$q$) ->> 'verein_status') = 'zustimmung_liegt_vor', 'Zustimmung ohne Pilot: zustimmung_liegt_vor (F-014), noch nicht aktiv');
select t.ok(t.fehler('anon', null, $q$select public.fv_schulleitung_entscheiden('token-schulleitung-2-cccccccccccccc','ablehnung','Dr. Rektor','schulleitung',true,false,null,null,'schulleitung-zustimmung-v2-2026-12-02',false)$q$) like '%BEREITS_ENTSCHIEDEN%', 'Entscheidung endgültig');
select t.ok(t.fehler('service_role', null, $q$select public.fv_schulleitung_anfrage_vorbereiten('00000000-0000-0000-0000-000000000001','andere@schule.de',repeat('d',64),'v')$q$) like '%BEREITS_ZUGESTIMMT%', 'keine neue Anfrage nach Zustimmung');
select t.ok((select kenntnis_beteiligung_bestaetigt and gremien_antwort = 'nein' and schulkanaele_erlaubt and text_version = 'schulleitung-zustimmung-v2-2026-12-02' from public.schulleitung_zustimmungen where entscheidung = 'zustimmung'), 'Nachweis gespeichert');

-- Pilot
select t.ok(t.fehler('authenticated', '00000000-0000-0000-0000-000000000002', $q$select public.fv_pilot_annehmen('alt', true)$q$) like '%TEXT_VERALTET%', 'Pilot: Version geprüft');
select t.ok(t.fehler('authenticated', '00000000-0000-0000-0000-000000000002', $q$select public.fv_pilot_annehmen('pilotvereinbarung-entwurf-v0-2026-12-02', false)$q$) like '%VERTRETUNG_FEHLT%', 'Pilot: Vertretung nötig');
select t.ok((t.als('authenticated', '00000000-0000-0000-0000-000000000002', $q$select public.fv_pilot_annehmen('pilotvereinbarung-entwurf-v0-2026-12-02', true)$q$) ->> 'verein_status') = 'aktiv', 'Pilot + Zustimmung → aktiv');
select t.ok((t.als('authenticated', '00000000-0000-0000-0000-000000000001', $q$select public.fv_pilot_annehmen('pilotvereinbarung-entwurf-v0-2026-12-02', true)$q$) ->> 'status') = 'bereits_angenommen', 'Pilot idempotent');
select t.ok((select angenommen_name = 'Karl Kasse' and angenommen_funktion = 'kassenwart' and angenommen_email = 'kasse@verein.de' from public.pilotvereinbarungen), 'Pilot-Nachweis: Person');
insert into ids select 'dash', t.als('authenticated', '00000000-0000-0000-0000-000000000001', 'select public.get_my_foerderverein()');
select t.ok((select v->>'einladungscode' ~ '^[ACDEFHJKMNPQRTUVWXY34679]{8}$' from ids where k='dash'), 'aktiv: Einladungscode vorhanden (8-stelliger Kurzcode, F-014)');

-- F-002 Schüler-Einladung
select t.ok((t.als('anon', null, format('select public.fv_schueler_einladung_info(%L)', (select v->>'einladungscode' from ids where k='dash'))) ->> 'schulname') = 'Goethe-Gymnasium Musterstadt', 'Einladungscode → Schule (anon)');
select t.ok((t.als('anon', null, format('select public.fv_schule_kurzinfo(%L)', (select v->'schule'->>'id' from ids where k='dash'))) ->> 'gueltig') = 'true', 'Schule-Kurzinfo (anon)');
select t.ok((t.als('anon', null, $q$select public.fv_schueler_einladung_info('abcdefghjkmn')$q$) ->> 'gueltig') = 'false', 'unbekannter Code');
select t.ok((t.als('anon', null, $q$select public.fv_schueler_einladung_info('<script>')$q$) ->> 'gueltig') = 'false', 'ungültiges Codeformat');
insert into ids select 'neu', t.als('authenticated', '00000000-0000-0000-0000-000000000001', 'select public.fv_einladungscode_erneuern()');
select t.ok((t.als('anon', null, format('select public.fv_schueler_einladung_info(%L)', (select v->>'einladungscode' from ids where k='dash'))) ->> 'gueltig') = 'false', 'alter Code nach Erneuern ungültig');
select t.ok((t.als('anon', null, format('select public.fv_schueler_einladung_info(%L)', (select v->>'code' from ids where k='neu'))) ->> 'gueltig') = 'true', 'neuer Code gültig');

-- Widerruf → pausiert → neue Anfrage → aktiv
select t.ok((t.als('anon', null, $q$select public.fv_schulleitung_widerrufen('token-schulleitung-2-cccccccccccccc','Dr. Rektor')$q$) ->> 'zustand') = 'widerrufen', 'Widerruf');
select t.ok((select status = 'pausiert' and status_grund = 'schulleitung_widerruf' from public.foerdervereine where vereinsname like 'Förderverein Goethe%'), 'Widerruf → pausiert');
select t.ok((t.als('anon', null, format('select public.fv_schueler_einladung_info(%L)', (select v->>'code' from ids where k='neu'))) ->> 'gueltig') = 'false', 'pausiert: Code wirkungslos');
insert into ids select 'sl3', t.als('service_role', null, $q$select public.fv_schulleitung_anfrage_vorbereiten('00000000-0000-0000-0000-000000000001','leitung@schule.de',encode(sha256('token-schulleitung-3-dddddddddddddd'::bytea),'hex'),'sl-mail-v1')$q$);
select t.als('service_role', null, format('select public.fv_mail_ergebnis(%L, %L, true)', 'schulleitung', (select v->>'id' from ids where k='sl3')));
select t.ok((select status = 'wartet_auf_schulleitung' from public.foerdervereine where vereinsname like 'Förderverein Goethe%'), 'neue Anfrage → wartet');
select t.ok((t.als('anon', null, $q$select public.fv_schulleitung_entscheiden('token-schulleitung-3-dddddddddddddd','zustimmung','Frau Stellv.','stellv_schulleitung',true,true,'nein',null,'schulleitung-zustimmung-v2-2026-12-02',false)$q$) ->> 'verein_status') = 'aktiv', 'erneute Zustimmung → aktiv');

-- Beitrittsanfrage
select t.ok((t.als('service_role', null, $q$select public.fv_beitritt_anfrage_vorbereiten('Goethe Gymnasium','12345','neu@verein.de')$q$) -> 'empfaenger') = '["vorsitz@verein.de","kasse@verein.de"]'::jsonb, 'Beitritt: Empfänger nur an Function');
select t.ok((t.als('service_role', null, $q$select public.fv_beitritt_anfrage_vorbereiten('Schiller Schule','12345','neu@verein.de')$q$) ->> 'gefunden') = 'false', 'Beitritt: keine Schule');
select t.als('service_role', null, $q$select public.fv_beitritt_anfrage_vorbereiten('Goethe Gymnasium','12345','neu2@verein.de')$q$);
select t.als('service_role', null, $q$select public.fv_beitritt_anfrage_vorbereiten('Goethe Gymnasium','12345','neu3@verein.de')$q$);
select t.ok(t.fehler('service_role', null, $q$select public.fv_beitritt_anfrage_vorbereiten('Goethe Gymnasium','12345','neu4@verein.de')$q$) like '%LIMIT_ERREICHT%', 'Beitritt: Rate-Limit je Verein');

-- Ablehnung (zweiter Verein)
select t.als('authenticated', '00000000-0000-0000-0000-000000000005', $q$select public.register_foerderverein('Realschule Am Park','realschule','Parkweg 2','54321','Beispielort','BY','FV Realschule',null,null,false,'Sam','Solo','vorsitz',null,true)$q$);
insert into ids select 'sl5', t.als('service_role', null, $q$select public.fv_schulleitung_anfrage_vorbereiten('00000000-0000-0000-0000-000000000005','rektor@rs.de',encode(sha256('token-schulleitung-5-eeeeeeeeeeeeee'::bytea),'hex'),'sl-mail-v1')$q$);
select t.als('service_role', null, format('select public.fv_mail_ergebnis(%L, %L, true)', 'schulleitung', (select v->>'id' from ids where k='sl5')));
select t.ok((t.als('anon', null, $q$select public.fv_schulleitung_entscheiden('token-schulleitung-5-eeeeeeeeeeeeee','ablehnung','Herr Rektor','schulleitung',true,null,null,null,'schulleitung-zustimmung-v2-2026-12-02',null)$q$) ->> 'verein_status') = 'registriert', 'Ablehnung → registriert');
select t.ok((t.als('authenticated', '00000000-0000-0000-0000-000000000005', 'select public.get_my_foerderverein()') -> 'schulleitung' ->> 'zustand') = 'abgelehnt', 'Dashboard zeigt Ablehnung');

-- Löschen
select t.ok(t.fehler('authenticated', '00000000-0000-0000-0000-000000000005', 'select public.delete_my_foerderverein_account(false)') like '%BESTAETIGUNG_FEHLT%', 'Löschen braucht Bestätigung');
select t.ok((t.als('authenticated', '00000000-0000-0000-0000-000000000005', 'select public.delete_my_foerderverein_account(true)') ->> 'status') = 'verein_geloescht', 'letzte Person ohne Pilot: Verein gelöscht');
select t.ok(not exists (select 1 from public.schools where name = 'Realschule Am Park'), 'Schule mitgelöscht');
select t.ok(not exists (select 1 from auth.users where id = '00000000-0000-0000-0000-000000000005'), 'Konto gelöscht');
select t.ok((t.als('authenticated', '00000000-0000-0000-0000-000000000001', 'select public.delete_my_foerderverein_account(true)') ->> 'status') = 'konto_geloescht', 'weitere Person vorhanden: nur Konto gelöscht');
select t.ok(t.fehler('authenticated', '00000000-0000-0000-0000-000000000002', 'select public.delete_my_foerderverein_account(true)') like '%NUR_PER_SUPPORT%', 'mit Pilotvereinbarung: nur per Support');
select t.ok((select angenommen_name from public.pilotvereinbarungen) = 'Karl Kasse', 'Pilot-Nachweis bleibt');

-- Kündigung
select t.ok((t.als('authenticated', '00000000-0000-0000-0000-000000000002', 'select public.fv_pilot_kuendigen(true)') ->> 'verein_status') = 'beendet', 'Kündigung → beendet');
select t.ok(t.fehler('service_role', null, $q$select public.fv_einladung_vorbereiten('00000000-0000-0000-0000-000000000002','x@y.de',repeat('f',64),'v')$q$) like '%VEREIN_BEENDET%', 'beendet: keine Einladungen');

-- F-004 Aufräumen
insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at, created_at) values
 ('00000000-0000-0000-0000-000000000010', 'alt@x.de', '{"rolle":"foerderverein","registrierung":{"vorname":"A"}}', null, now() - interval '40 days'),
 ('00000000-0000-0000-0000-000000000011', 'ohne@x.de', '{"rolle":"foerderverein"}', now() - interval '39 days', now() - interval '40 days'),
 ('00000000-0000-0000-0000-000000000012', 'neu@x.de', '{"rolle":"foerderverein"}', null, now() - interval '2 days'),
 ('00000000-0000-0000-0000-000000000013', 'schueler@x.de', '{"rolle":"schueler"}', null, now() - interval '40 days');
update public.foerderverein_einladungen set ablauf_am = now() - interval '31 days', angenommen_am = null, zurueckgezogen_am = null where email = 'kasse@verein.de';
insert into ids select 'probe', t.als('service_role', null, 'select public.foerderverein_aufraeumen(true)');
select t.ok((select (v->>'konten_unbestaetigt')::int = 1 and (v->>'konten_ohne_verein')::int = 1 and (v->>'einladungen')::int = 1 and (v->>'metadaten_bereinigt')::int = 1 from ids where k='probe'), 'Probelauf zählt richtig');
select t.ok((select count(*) from auth.users where id in ('00000000-0000-0000-0000-000000000010','00000000-0000-0000-0000-000000000011')) = 2, 'Probelauf löscht nichts');
select t.als('service_role', null, 'select public.foerderverein_aufraeumen()');
select t.ok((select count(*) from auth.users where id in ('00000000-0000-0000-0000-000000000010','00000000-0000-0000-0000-000000000011')) = 0, 'alte Konten ohne Verein gelöscht');
select t.ok((select count(*) from auth.users where id in ('00000000-0000-0000-0000-000000000012','00000000-0000-0000-0000-000000000013')) = 2, 'neue Konten und Schülerkonten bleiben');
select t.ok(not exists (select 1 from public.foerderverein_einladungen where email = 'kasse@verein.de'), 'alte Einladung gelöscht');
select t.ok(not exists (select 1 from auth.users where raw_user_meta_data ? 'einladung'), 'Metadaten bereinigt');
select t.ok(t.fehler('authenticated', '00000000-0000-0000-0000-000000000002', 'select public.foerderverein_aufraeumen()') like '%permission denied%', 'Aufräumen nur Service-Role');


-- ---------- Auswertung ----------
\pset tuples_only on
\pset format unaligned
select 'FEHLGESCHLAGEN ' || name || ': ist=' || coalesce(ist, 'NULL') from t.erg where not ok order by nr;
select 'ERGEBNIS ' || count(*) filter (where ok) || ' ' || count(*) filter (where not ok) from t.erg;
