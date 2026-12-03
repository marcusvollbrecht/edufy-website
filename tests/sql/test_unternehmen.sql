-- Unternehmensbereich (U-001…U-006): sql/unternehmen.sql – Registrierung, Pilot, Angebote, RLS, Statistik, Bewerbungsweg, Aufrufzähler.
-- Quelle: QA-Scratchpad sql/test_u006.sql. Aufruf über tests/sql/run.sh.
\set ON_ERROR_STOP 1
set client_min_messages = warning;

-- ---------- Testhelfer ----------
create schema if not exists t;
grant usage on schema t to anon, authenticated, service_role;
create table if not exists t.ergebnis (nr serial, name text, ok boolean, info text);
grant all on t.ergebnis to anon, authenticated, service_role;
grant all on sequence t.ergebnis_nr_seq to anon, authenticated, service_role;
truncate t.ergebnis;

create or replace function t.ok(p_cond boolean, p_name text, p_info text default null) returns void
language plpgsql as $$
begin
  insert into t.ergebnis (name, ok, info) values (p_name, coalesce(p_cond, false), p_info);
end $$;

-- führt SQL aus und erwartet einen Fehler mit p_erwartet im Text
create or replace function t.fehler(p_sql text, p_erwartet text, p_name text) returns void
language plpgsql as $$
declare v_msg text;
begin
  begin
    execute p_sql;
    v_msg := '(kein Fehler)';
  exception when others then
    v_msg := sqlerrm;
  end;
  insert into t.ergebnis (name, ok, info) values (p_name, position(lower(p_erwartet) in lower(v_msg)) > 0, v_msg);
end $$;

-- Anzahl Zeilen, die ein UPDATE/DELETE trifft
create or replace function t.zeilen(p_sql text) returns int
language plpgsql as $$
declare n int;
begin
  execute p_sql;
  get diagnostics n = row_count;
  return n;
end $$;
grant execute on all functions in schema t to anon, authenticated, service_role;

-- ---------- Testdaten (als postgres) ----------
delete from public.offer_aufrufe;
delete from public.school_stats_abrufe;
delete from public.offers;
delete from public.company_members;
delete from public.companies;
delete from public.student_favorites;
delete from public.student_profiles;
delete from public.foerderverein_profiles;
delete from public.foerdervereine;
delete from public.schools;
delete from auth.users;
update public.unternehmen_einstellungen set pilot_max_unternehmen = 20, statistik_interessen_freigegeben = false, statistik_abrufe_pro_tag = 200;

insert into auth.users (id, email) values
  ('a0000000-0000-0000-0000-00000000000a', 'sandra@firma-a.de'),
  ('b0000000-0000-0000-0000-00000000000b', 'mehmet@firma-b.de'),
  ('c0000000-0000-0000-0000-00000000000c', 'x@firma-c.de'),
  ('f0000000-0000-0000-0000-00000000000f', 'petra@fv.de');

insert into public.schools (id, name, schulform, strasse, plz, ort, bundesland) values
  ('51000000-0000-0000-0000-000000000001', 'Goethe-Gymnasium', 'gymnasium', 'Hauptstr. 1', '44135', 'Dortmund', 'NW'),
  ('52000000-0000-0000-0000-000000000002', 'Realschule Süd', 'realschule', 'Südweg 2', '44137', 'Dortmund', 'NW'),
  ('53000000-0000-0000-0000-000000000003', 'Gesamtschule Nord', 'gesamtschule', 'Nordweg 3', '44139', 'Dortmund', 'NW'),
  ('54000000-0000-0000-0000-000000000004', 'Kleine Schule', 'hauptschule', 'Weg 4', '44141', 'Dortmund', 'NW');
insert into public.foerdervereine (school_id, vereinsname, gemeinnuetzig, status) values
  ('51000000-0000-0000-0000-000000000001', 'FV Goethe', true, 'aktiv'),
  ('52000000-0000-0000-0000-000000000002', 'FV Süd', true, 'registriert'),
  ('53000000-0000-0000-0000-000000000003', 'FV Nord', true, 'aktiv'),
  ('54000000-0000-0000-0000-000000000004', 'FV Klein', true, 'aktiv');
insert into public.foerderverein_profiles (id, foerderverein_id, vorname, nachname, funktion, email, vertretung_bestaetigt)
  select 'f0000000-0000-0000-0000-00000000000f', id, 'Petra', 'P', 'kassenwart', 'petra@fv.de', true
    from public.foerdervereine where vereinsname = 'FV Goethe';

-- Schüler anlegen: Schule, Klasse, Status, Anzahl
create or replace function t.schueler(p_school uuid, p_klasse int, p_status text, p_n int, p_prefix text) returns void
language plpgsql as $$
declare i int; v_id uuid;
begin
  for i in 1..p_n loop
    v_id := gen_random_uuid();
    insert into auth.users (id, email) values (v_id, p_prefix || i || '@schueler.test');
    insert into public.student_profiles (id, vorname, geburtsjahr, geburtsmonat, klassenstufe, schule_abgeschlossen,
                                         schulform, school_id, status)
    values (v_id, 'Kind', 2010, 1, case when p_klasse = 0 then null else p_klasse end, p_klasse = 0,
            'gymnasium', p_school, p_status);
  end loop;
end $$;

-- S1: 12 × Kl. 8, 9 × Kl. 9, 4 × Kl. 10 (aktiv) + 30 wartende (dürfen nicht zählen)
select t.schueler('51000000-0000-0000-0000-000000000001', 8, 'aktiv', 12, 's1k8-');
select t.schueler('51000000-0000-0000-0000-000000000001', 9, 'aktiv', 9, 's1k9-');
select t.schueler('51000000-0000-0000-0000-000000000001', 10, 'aktiv', 4, 's1k10-');
select t.schueler('51000000-0000-0000-0000-000000000001', 9, 'wartet_auf_eltern', 30, 's1w-');
-- S3: 15 × Kl. 8, 3 × fertig → sekundäre Unterdrückung nötig
select t.schueler('53000000-0000-0000-0000-000000000003', 8, 'aktiv', 15, 's3k8-');
select t.schueler('53000000-0000-0000-0000-000000000003', 0, 'aktiv', 3, 's3f-');
-- S4: nur 9 aktive → zu wenige
select t.schueler('54000000-0000-0000-0000-000000000004', 9, 'aktiv', 9, 's4-');

-- Merkliste S1: 11 aktive merken kfz-mechatroniker, 5 aktive merken bwl, 20 wartende merken koch
insert into public.student_favorites (student_id, typ, ref_id)
  select p.id, 'beruf', 'kfz-mechatroniker' from public.student_profiles p
   where p.school_id = '51000000-0000-0000-0000-000000000001' and p.status = 'aktiv' order by p.id limit 11;
insert into public.student_favorites (student_id, typ, ref_id)
  select p.id, 'studium', 'bwl' from public.student_profiles p
   where p.school_id = '51000000-0000-0000-0000-000000000001' and p.status = 'aktiv' order by p.id desc limit 5;
insert into public.student_favorites (student_id, typ, ref_id)
  select p.id, 'beruf', 'koch' from public.student_profiles p
   where p.school_id = '51000000-0000-0000-0000-000000000001' and p.status = 'wartet_auf_eltern' limit 20;

-- Schüler-Konten für Sichtbarkeit „schulen“ merken
create table t.ids (name text primary key, id uuid);
grant all on t.ids to anon, authenticated, service_role;
insert into t.ids select 'schueler_s1', id from public.student_profiles where school_id = '51000000-0000-0000-0000-000000000001' and status = 'aktiv' limit 1;
insert into t.ids select 'schueler_s3', id from public.student_profiles where school_id = '53000000-0000-0000-0000-000000000003' and status = 'aktiv' limit 1;

-- =====================================================================
-- 1. Registrierung (authenticated, Firma A)
-- =====================================================================
set role authenticated;
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-00000000000a', false);

select t.fehler($$select public.register_company('Muster GmbH','gmbh','industrie','50-249','Weg 1','4413','Dortmund',null,null,'Sandra','S','ausbildungsleitung',null,true)$$, 'EDUFY:UNGUELTIGE_PLZ', 'register: PLZ 4-stellig abgelehnt');
select t.fehler($$select public.register_company('Muster GmbH','gmbh','industrie','50-249','Weg 1','44135','Dortmund','keine url',null,'Sandra','S','ausbildungsleitung',null,true)$$, 'EDUFY:UNGUELTIGE_WEBSITE', 'register: Website ungültig abgelehnt');
select t.fehler($$select public.register_company('Muster GmbH','gmbh','industrie','50-249','Weg 1','44135','Dortmund',null,null,'Sandra','S','ausbildungsleitung',null,false)$$, 'EDUFY:VERTRETUNG_FEHLT', 'register: ohne Vertretungsbestätigung abgelehnt');
select t.fehler($$select public.register_company('Muster GmbH','xyz','industrie','50-249','Weg 1','44135','Dortmund',null,null,'Sandra','S','ausbildungsleitung',null,true)$$, 'EDUFY:UNGUELTIGE_RECHTSFORM', 'register: Rechtsform ungültig');
select t.fehler($$select public.register_company('Muster GmbH','gmbh','industrie','riesig','Weg 1','44135','Dortmund',null,null,'Sandra','S','ausbildungsleitung',null,true)$$, 'EDUFY:UNGUELTIGE_GROESSE', 'register: Größe ungültig');
select t.ok((public.register_company('Muster GmbH','gmbh','industrie','50-249','Weg 1','44135','Dortmund','www.muster-gmbh.de','Wir bauen Maschinen.','Sandra','S','ausbildungsleitung','0231 1234',true))->>'status' = 'angelegt', 'register: Firma A angelegt');
select t.ok((public.register_company('egal','gmbh','industrie','50-249','Weg 1','44135','Dortmund',null,null,'Sandra','S','ausbildungsleitung',null,true))->>'status' = 'bereits_registriert', 'register: idempotent (bereits_registriert)');
select t.ok((select website from public.companies) = 'https://www.muster-gmbh.de', 'register: Website mit https:// ergänzt');
select t.ok((select email from public.company_members) = 'sandra@firma-a.de', 'register: E-Mail aus auth.users übernommen');
select t.ok((public.get_my_company())->'company'->>'status' = 'registriert' and (public.get_my_company())->>'pilot_laeuft' = 'false', 'get_my_company: registriert, Pilot läuft nicht');
insert into t.ids select 'firma_a', public.current_company_id();

-- Firma B (Mehmet): Dublette Name+PLZ, dann eigener Name
select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-00000000000b', false);
select t.fehler($$select public.register_company(' muster gmbh ','gmbh','handwerk','1-9','Weg 2','44135','Dortmund',null,null,'Mehmet','M','inhaber',null,true)$$, 'EDUFY:FIRMA_BEREITS_REGISTRIERT', 'register: Dublette Name+PLZ abgelehnt');
select t.ok(public.get_my_company() is null, 'register: nach Dublette kein halbes Unternehmen');
select t.ok((public.register_company('Elektro Yilmaz','einzelunternehmen','handwerk','1-9','Werkstattweg 5','44137','Dortmund',null,null,'Mehmet','Yilmaz','inhaber','0170 123456',true))->>'status' = 'angelegt', 'register: Firma B angelegt');
insert into t.ids select 'firma_b', public.current_company_id();

-- Förderverein-Konto darf kein Unternehmen anlegen
select set_config('request.jwt.claim.sub', 'f0000000-0000-0000-0000-00000000000f', false);
select t.fehler($$select public.register_company('FV Firma','gmbh','handwerk','1-9','Weg 9','44135','Dortmund',null,null,'P','P','inhaber',null,true)$$, 'EDUFY:ANDERE_ROLLE', 'register: Förderverein-Konto → ANDERE_ROLLE');
-- Schüler-Konto ebenso
select set_config('request.jwt.claim.sub', (select id::text from t.ids where name = 'schueler_s1'), false);
select t.fehler($$select public.register_company('Schüler Firma','gmbh','handwerk','1-9','Weg 9','44135','Dortmund',null,null,'K','K','inhaber',null,true)$$, 'EDUFY:ANDERE_ROLLE', 'register: Schüler-Konto → ANDERE_ROLLE');
select t.ok(public.get_my_company() is null, 'get_my_company: Schüler → null');

-- =====================================================================
-- 2. RLS / Rechte Unternehmen
-- =====================================================================
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-00000000000a', false);
select t.ok((select count(*) from public.companies) = 1, 'RLS: A sieht nur eigenes Unternehmen');
select t.ok((select count(*) from public.company_members) = 1, 'RLS: A sieht nur eigene Mitglieder');
select t.ok(t.zeilen(format($$update public.companies set name = 'gehackt' where id = %L$$, (select id from t.ids where name = 'firma_b'))) = 0, 'RLS: A kann B nicht ändern');
select t.ok(t.zeilen($$update public.companies set kurzbeschreibung = 'Maschinenbau seit 1950.'$$) = 1, 'RLS: A ändert eigenes Profil');
select t.fehler($$update public.companies set status = 'pilot_aktiv'$$, 'permission denied', 'Rechte: A kann Status nicht setzen');
select t.fehler($$update public.companies set pilot_ende = '2099-01-01'$$, 'permission denied', 'Rechte: A kann pilot_ende nicht setzen');
select t.fehler($$insert into public.companies (name, rechtsform, branche, groesse, strasse, plz, ort) values ('X','gmbh','it','1-9','W 1','44135','D')$$, 'permission denied', 'Rechte: kein direktes INSERT in companies');
select t.fehler($$delete from public.companies$$, 'permission denied', 'Rechte: kein DELETE in companies');
select t.fehler($$update public.company_members set email = 'x@y.de'$$, 'permission denied', 'Rechte: E-Mail nicht änderbar');
select t.ok(t.zeilen($$update public.company_members set funktion = 'personal'$$) = 1, 'RLS: eigene Funktion änderbar');
select t.fehler($$select * from public.unternehmen_einstellungen$$, 'permission denied', 'Rechte: Einstellungen nicht lesbar');
select t.fehler($$select * from public.school_stats_abrufe$$, 'permission denied', 'Rechte: Abrufprotokoll nicht lesbar');
select t.ok((select count(*) from public.student_profiles) = 0, 'RLS: Unternehmen sieht keine Schülerprofile');
select t.ok((select count(*) from public.student_favorites) = 0, 'RLS: Unternehmen sieht keine Merklisten');
select t.fehler($$select public.admin_set_company_status(public.current_company_id(), 'pilot_aktiv')$$, 'permission denied', 'Rechte: admin_set_company_status nicht für authenticated');

-- =====================================================================
-- 3. Angebote vor dem Pilot
-- =====================================================================
select t.ok(t.zeilen($$insert into public.offers (typ, titel, beschreibung, beruf_id, plz, ort, dauer, mindestalter) values ('praktikum', 'Schülerpraktikum Mechatronik', 'Zwei Wochen in unserer Werkstatt mitarbeiten.', 'kfz-mechatroniker', '44135', 'Dortmund', '2 Wochen', 14)$$) = 1, 'Angebote: Entwurf vor Pilot anlegbar');
select t.ok((select company_id from public.offers limit 1) = (select id from t.ids where name = 'firma_a'), 'Angebote: company_id automatisch eigenes Unternehmen');
select t.fehler($$insert into public.offers (typ, titel, beschreibung, plz, ort, veroeffentlicht) values ('praktikum', 'Sofort online', 'Das soll sofort veröffentlicht werden.', '44135', 'Dortmund', true)$$, 'EDUFY:PILOT_NICHT_AKTIV', 'Angebote: Veröffentlichen ohne Pilot abgelehnt');
select t.fehler($$update public.offers set veroeffentlicht = true$$, 'EDUFY:PILOT_NICHT_AKTIV', 'Angebote: Veröffentlichen per Update ohne Pilot abgelehnt');
select t.fehler(format($$insert into public.offers (company_id, typ, titel, beschreibung, plz, ort) values (%L, 'praktikum', 'Fremd', 'Für eine andere Firma anlegen.', '44135', 'Dortmund')$$, (select id from t.ids where name = 'firma_b')), 'permission denied', 'Angebote: fremde company_id nicht setzbar');
select t.fehler($$insert into public.offers (typ, titel, beschreibung, plz, ort, sichtbarkeit, sichtbar_plz_bereiche) values ('praktikum', 'Region', 'Nur für die Region gedacht.', '44135', 'Dortmund', 'region', '{abc}')$$, 'offers_sichtbarkeit_check', 'Angebote: ungültiger PLZ-Bereich abgelehnt');
select t.fehler($$insert into public.offers (typ, titel, beschreibung, plz, ort, sichtbarkeit) values ('praktikum', 'Region leer', 'Region ohne Bereiche geht nicht.', '44135', 'Dortmund', 'region')$$, 'offers_sichtbarkeit_check', 'Angebote: Region ohne Bereiche abgelehnt');
select t.fehler($$insert into public.offers (typ, titel, beschreibung, plz, ort, sichtbarkeit, sichtbar_fuer_schulen) values ('praktikum', 'Schule', 'Nur für eine nicht aktive Schule.', '44135', 'Dortmund', 'schulen', '{52000000-0000-0000-0000-000000000002}')$$, 'EDUFY:UNGUELTIGE_SCHULE', 'Angebote: Schule ohne aktiven Förderverein abgelehnt');
select t.fehler($$insert into public.offers (typ, titel, beschreibung, plz, ort) values ('ferienjob', 'Ferienjob', 'Typ gibt es nicht im Angebot.', '44135', 'Dortmund')$$, 'offers_typ_check', 'Angebote: unbekannter Typ abgelehnt');
select t.fehler($$insert into public.offers (typ, titel, beschreibung, plz, ort, mindestalter) values ('praktikum', 'Zu jung', 'Mindestalter zehn geht nicht.', '44135', 'Dortmund', 10)$$, 'check', 'Angebote: Mindestalter < 12 abgelehnt');
select t.fehler($$select * from public.list_partner_schools()$$, 'EDUFY:PILOT_NICHT_AKTIV', 'Schulliste: ohne Pilot gesperrt');
select t.fehler($$select public.school_stats('51000000-0000-0000-0000-000000000001')$$, 'EDUFY:PILOT_NICHT_AKTIV', 'Statistik: ohne Pilot gesperrt');

-- B sieht A's Angebote nicht und kann sie nicht ändern/löschen
select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-00000000000b', false);
select t.ok((select count(*) from public.offers) = 0, 'RLS: B sieht keine Angebote von A');
select t.ok(t.zeilen($$update public.offers set titel = 'gehackt'$$) = 0, 'RLS: B ändert keine Angebote von A');
select t.ok(t.zeilen($$delete from public.offers$$) = 0, 'RLS: B löscht keine Angebote von A');
select t.ok(t.zeilen($$insert into public.offers (typ, titel, beschreibung, plz, ort, beruf_id) values ('ausbildung', 'Ausbildung Elektroniker/-in', 'Drei Jahre Ausbildung im Handwerksbetrieb.', '44137', 'Dortmund', 'elektroniker')$$) = 1, 'Angebote: B legt Entwurf an');

-- =====================================================================
-- 4. anon
-- =====================================================================
reset role;
set role anon;
select set_config('request.jwt.claim.sub', '', false);
select t.fehler($$select * from public.companies$$, 'permission denied', 'anon: companies nicht lesbar');
select t.fehler($$select * from public.offers$$, 'permission denied', 'anon: offers nicht lesbar');
select t.fehler($$select * from public.company_members$$, 'permission denied', 'anon: company_members nicht lesbar');
select t.fehler($$select public.school_stats('51000000-0000-0000-0000-000000000001')$$, 'permission denied', 'anon: school_stats nicht ausführbar');
select t.fehler($$select * from public.list_partner_schools()$$, 'permission denied', 'anon: list_partner_schools nicht ausführbar');
select t.fehler($$select public.register_company('a','gmbh','it','1-9','w','44135','d',null,null,'a','b','inhaber',null,true)$$, 'permission denied', 'anon: register_company nicht ausführbar');
select t.ok((select count(*) from public.list_public_offers()) = 0, 'anon: vor dem Pilot keine öffentlichen Angebote');

-- =====================================================================
-- 5. Pilot-Freigabe + Limit (als Edufy)
-- =====================================================================
reset role;
select t.ok((public.admin_set_company_status((select id from t.ids where name = 'firma_a'), 'pilot_aktiv'))->>'status' = 'pilot_aktiv', 'Pilot: A aufgenommen');
select t.ok((select pilot_start = public.edufy_heute() and pilot_ende = (public.edufy_heute() + interval '6 months')::date - 1
               from public.companies where id = (select id from t.ids where name = 'firma_a')), 'Pilot: Start heute, Ende nach 6 Monaten');
-- 19 weitere Firmen direkt aktivieren → 20 voll, die 21. scheitert
insert into public.companies (name, rechtsform, branche, groesse, strasse, plz, ort)
  select 'Pilotfirma ' || g, 'gmbh', 'it', '10-49', 'Weg ' || g, '10115', 'Berlin' from generate_series(1, 20) g;
update public.companies set status = 'pilot_aktiv' where name in (select 'Pilotfirma ' || g from generate_series(1, 19) g);
select t.ok(public.edufy_pilot_plaetze_belegt(null) = 20, 'Pilot: 20 Plätze belegt');
select t.fehler($$update public.companies set status = 'pilot_aktiv' where name = 'Pilotfirma 20'$$, 'EDUFY:PILOT_LIMIT_ERREICHT', 'Pilot: 21. Unternehmen abgelehnt (Limit 20)');
select t.fehler(format($$select public.admin_set_company_status(%L, 'pilot_aktiv')$$, (select id from t.ids where name = 'firma_b')), 'EDUFY:PILOT_LIMIT_ERREICHT', 'Pilot: auch über admin_set_company_status abgelehnt');
set role service_role;
select t.fehler($$update public.companies set status = 'pilot_aktiv' where name = 'Pilotfirma 20'$$, 'EDUFY:PILOT_LIMIT_ERREICHT', 'Pilot: Limit gilt auch für service_role');
reset role;
-- Abgelaufener Pilot belegt keinen Platz mehr; erneute Aufnahme nur mit neuem Ende
update public.companies set pilot_start = '2026-01-01', pilot_ende = '2026-06-30' where name = 'Pilotfirma 1';
select t.ok(public.edufy_pilot_plaetze_belegt(null) = 19, 'Pilot: abgelaufener Pilot zählt nicht');
update public.companies set status = 'beendet' where name = 'Pilotfirma 1';
select t.fehler($$update public.companies set status = 'pilot_aktiv' where name = 'Pilotfirma 1'$$, 'EDUFY:PILOT_ABGELAUFEN', 'Pilot: keine stille Verlängerung abgelaufener Piloten');
-- Platz für B freimachen
update public.companies set status = 'beendet' where name like 'Pilotfirma %' and status = 'pilot_aktiv';
select t.ok((public.admin_set_company_status((select id from t.ids where name = 'firma_b'), 'pilot_aktiv'))->>'status' = 'pilot_aktiv', 'Pilot: B nach freiem Platz aufgenommen');

-- =====================================================================
-- 6. Angebote im Pilot + öffentliche Liste
-- =====================================================================
set role authenticated;
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-00000000000a', false);
select t.ok((public.get_my_company())->>'pilot_laeuft' = 'true', 'get_my_company: Pilot läuft');
select t.ok(t.zeilen($$update public.offers set veroeffentlicht = true$$) = 1, 'Angebote: A veröffentlicht im Pilot');
select t.ok((select veroeffentlicht_am is not null from public.offers limit 1), 'Angebote: veroeffentlicht_am gesetzt');
select t.ok((select count(*) from public.list_partner_schools()) = 3, 'Schulliste: nur 3 Schulen mit aktivem Förderverein');
select t.ok(not exists (select 1 from public.list_partner_schools() where name = 'Realschule Süd'), 'Schulliste: Schule ohne aktiven FV fehlt');
select t.ok(t.zeilen($$insert into public.offers (typ, titel, beschreibung, plz, ort, veroeffentlicht, sichtbarkeit, sichtbar_fuer_schulen) values ('schnuppertag', 'Schnuppertag nur Goethe', 'Ein Tag bei uns, nur für das Goethe-Gymnasium.', '44135', 'Dortmund', true, 'schulen', '{51000000-0000-0000-0000-000000000001}')$$) = 1, 'Angebote: Sichtbarkeit schulen (aktive Schule)');
select t.ok(t.zeilen($$insert into public.offers (typ, titel, beschreibung, plz, ort, veroeffentlicht, sichtbarkeit, sichtbar_plz_bereiche) values ('duales_studium', 'Duales Studium Maschinenbau', 'Studium und Praxis bei uns im Wechsel.', '44135', 'Dortmund', true, 'region', '{44,45,44}')$$) = 1, 'Angebote: Sichtbarkeit Region');
select t.ok((select sichtbar_plz_bereiche = '{44,45}' from public.offers where typ = 'duales_studium'), 'Angebote: doppelte PLZ-Bereiche entfernt');
select t.ok(t.zeilen($$insert into public.offers (typ, titel, beschreibung, plz, ort, veroeffentlicht, beginn) values ('praktikum', 'Altes Praktikum', 'Hat schon angefangen, nicht mehr zeigen.', '44135', 'Dortmund', true, '2020-01-01')$$) = 1, 'Angebote: Angebot mit Beginn in der Vergangenheit');

reset role;
set role anon;
select set_config('request.jwt.claim.sub', '', false);
select t.ok((select count(*) from public.list_public_offers()) = 2, 'öffentlich: anon sieht 2 Angebote (alle + region)', (select string_agg(titel, ', ') from public.list_public_offers()));
select t.ok(not exists (select 1 from public.list_public_offers() where titel like 'Schnuppertag%'), 'öffentlich: Schul-Angebot für anon unsichtbar');
select t.ok(not exists (select 1 from public.list_public_offers() where titel = 'Altes Praktikum'), 'öffentlich: vergangener Beginn ausgeblendet');
select t.ok(not exists (select 1 from public.list_public_offers() where firma_name = 'Elektro Yilmaz'), 'öffentlich: Entwurf von B unsichtbar');
select t.ok((select firma_name from public.list_public_offers() where typ = 'praktikum') = 'Muster GmbH', 'öffentlich: Firmenname enthalten');
select t.ok((select array_agg(column_name::text order by column_name::text) from information_schema.columns where false) is null
            and not exists (select 1 from pg_proc p, unnest(p.proargnames) a where p.proname = 'list_public_offers' and a in ('status', 'pilot_start', 'pilot_ende', 'company_id', 'created_by', 'sichtbar_fuer_schulen')),
            'öffentlich: keine internen Felder in der Rückgabe');

reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', (select id::text from t.ids where name = 'schueler_s1'), false);
select t.ok((select count(*) from public.list_public_offers()) = 3, 'öffentlich: Schüler der Goethe-Schule sieht zusätzlich Schul-Angebot');
select set_config('request.jwt.claim.sub', (select id::text from t.ids where name = 'schueler_s3'), false);
select t.ok((select count(*) from public.list_public_offers()) = 2, 'öffentlich: Schüler anderer Schule sieht Schul-Angebot nicht');
select t.ok((select count(*) from public.offers) = 0, 'RLS: Schüler liest offers-Tabelle nicht direkt');

-- =====================================================================
-- 6b. U-006: Bewerbungsweg, Vergütung, anonymer Aufrufzähler
-- =====================================================================
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-00000000000a', false);
select t.ok((public.get_my_company())->>'bewerbung_extern_erlaubt' = 'true', 'U-006 get_my_company: Schalter bewerbung_extern_erlaubt = true (Default)');
select t.fehler($$update public.offers set bewerbung_url = 'http://karriere.muster-gmbh.de' where typ = 'praktikum'$$, 'offers_bewerbung_url_check', 'U-006 Bewerbungslink: http abgelehnt');
select t.fehler($$update public.offers set bewerbung_url = 'javascript:alert(1)' where typ = 'praktikum'$$, 'offers_bewerbung_url_check', 'U-006 Bewerbungslink: javascript: abgelehnt');
select t.fehler($$update public.offers set bewerbung_url = 'https://keine domain.de' where typ = 'praktikum'$$, 'offers_bewerbung_url_check', 'U-006 Bewerbungslink: Leerzeichen abgelehnt');
select t.fehler($$update public.offers set bewerbung_hinweis = repeat('x', 301) where typ = 'praktikum'$$, 'offers_bewerbung_hinweis_check', 'U-006 Hinweis: 301 Zeichen abgelehnt');
select t.fehler($$update public.offers set verguetung_euro_monat = 0 where typ = 'praktikum'$$, 'offers_verguetung_check', 'U-006 Vergütung: 0 € abgelehnt');
select t.fehler($$update public.offers set verguetung_text = repeat('x', 101) where typ = 'praktikum'$$, 'offers_verguetung_check', 'U-006 Vergütung: Text > 100 abgelehnt');
select t.ok(t.zeilen($$update public.offers set bewerbung_url = ' https://karriere.muster-gmbh.de/praktikum?quelle=edufy ', bewerbung_hinweis = repeat('y', 300), verguetung_euro_monat = 1000, verguetung_text = '  ' where typ = 'praktikum' and titel = 'Schülerpraktikum Mechatronik'$$) = 1, 'U-006 Bewerbungsweg + Vergütung speicherbar');
select t.ok((select bewerbung_url = 'https://karriere.muster-gmbh.de/praktikum?quelle=edufy' and verguetung_text is null from public.offers where titel = 'Schülerpraktikum Mechatronik'), 'U-006 Leerzeichen getrimmt, leerer Text → null');
select t.ok(t.zeilen($$update public.offers set bewerbung_hinweis = '' where titel = 'Duales Studium Maschinenbau'$$) = 1 and (select bewerbung_hinweis is null from public.offers where titel = 'Duales Studium Maschinenbau'), 'U-006 leerer Hinweis → null');
reset role;
set role anon;
select set_config('request.jwt.claim.sub', '', false);
select t.ok((select bewerbung_url = 'https://karriere.muster-gmbh.de/praktikum?quelle=edufy' and verguetung_euro_monat = 1000 and char_length(bewerbung_hinweis) = 300 from public.list_public_offers() where typ = 'praktikum'), 'U-006 öffentlich: Bewerbungsweg + Vergütung in Liste');
-- Zähler
select public.offer_view((select id from public.list_public_offers() where typ = 'praktikum'));
select public.offer_view((select id from public.list_public_offers() where typ = 'praktikum'));
select public.offer_view((select id from public.list_public_offers() where typ = 'praktikum'));
select public.offer_bewerbung_klick((select id from public.list_public_offers() where typ = 'praktikum'));
select public.offer_bewerbung_klick((select id from public.list_public_offers() where typ = 'duales_studium'));  -- ohne Bewerbungsweg → nicht gezählt
select public.offer_view(gen_random_uuid());   -- unbekannt → still nichts
select public.offer_view(null);
select t.fehler($$select * from public.offer_aufrufe$$, 'permission denied', 'U-006 Zähler: anon liest Tabelle nicht');
select t.fehler($$insert into public.offer_aufrufe (offer_id, tag, art, anzahl) values (gen_random_uuid(), current_date, 'detail', 99999)$$, 'permission denied', 'U-006 Zähler: anon schreibt nicht direkt');
select t.fehler($$select public.edufy_offer_zaehlen(gen_random_uuid(), 'detail')$$, 'permission denied', 'U-006 Zähler: interne Funktion für anon gesperrt');
select t.fehler($$select * from public.offer_stats()$$, 'permission denied', 'U-006 offer_stats: anon gesperrt');
-- Schul-Angebot und Entwurf zählen für anon nicht
reset role;
create temp table ids6 as select id, titel from public.offers;
grant select on ids6 to anon, authenticated;
set role anon;
select public.offer_view((select id from ids6 where titel = 'Schnuppertag nur Goethe'));
select public.offer_view((select id from ids6 where titel = 'Altes Praktikum'));
reset role;
select t.ok((select anzahl from public.offer_aufrufe a join ids6 i on i.id = a.offer_id where i.titel = 'Schülerpraktikum Mechatronik' and art = 'detail' and tag = public.edufy_heute()) = 3, 'U-006 Zähler: 3 Detail-Aufrufe gezählt');
select t.ok((select anzahl from public.offer_aufrufe a join ids6 i on i.id = a.offer_id where i.titel = 'Schülerpraktikum Mechatronik' and art = 'bewerbung') = 1, 'U-006 Zähler: Bewerbungsklick getrennt gezählt');
select t.ok(not exists (select 1 from public.offer_aufrufe a join ids6 i on i.id = a.offer_id where i.titel = 'Duales Studium Maschinenbau' and art = 'bewerbung'), 'U-006 Zähler: Klick ohne Bewerbungsweg nicht gezählt');
select t.ok(not exists (select 1 from public.offer_aufrufe a join ids6 i on i.id = a.offer_id where i.titel in ('Schnuppertag nur Goethe', 'Altes Praktikum')), 'U-006 Zähler: Schul-Angebot (anon) und vergangener Beginn nicht gezählt');
select t.ok((select count(*) from public.offer_aufrufe) = 2, 'U-006 Zähler: unbekannte ID legt nichts an');
select t.ok((select array_agg(column_name::text order by column_name::text) from information_schema.columns where table_schema = 'public' and table_name = 'offer_aufrufe') = '{anzahl,art,offer_id,tag}', 'U-006 Zähler: nur Angebot/Tag/Art/Anzahl (keine IP, Sitzung, Konto, Uhrzeit)');
select t.ok((select relrowsecurity from pg_class where oid = 'public.offer_aufrufe'::regclass), 'U-006 Zähler: RLS aktiv');
-- Schüler der Goethe-Schule darf Schul-Angebot zählen
set role authenticated;
select set_config('request.jwt.claim.sub', (select id::text from t.ids where name = 'schueler_s1'), false);
select public.offer_view((select id from ids6 where titel = 'Schnuppertag nur Goethe'));
select t.fehler($$select * from public.offer_stats()$$, 'EDUFY:KEIN_UNTERNEHMEN', 'U-006 offer_stats: Schüler → KEIN_UNTERNEHMEN');
reset role;
select t.ok((select anzahl from public.offer_aufrufe a join ids6 i on i.id = a.offer_id where i.titel = 'Schnuppertag nur Goethe') = 1, 'U-006 Zähler: Schul-Angebot für Schüler der Schule gezählt');
-- Rate-Limit je Angebot/Art/Tag
update public.unternehmen_einstellungen set aufrufe_max_pro_tag = 5;
set role anon;
select set_config('request.jwt.claim.sub', '', false);
select public.offer_view((select id from ids6 where titel = 'Duales Studium Maschinenbau')) from generate_series(1, 12);
reset role;
select t.ok((select anzahl from public.offer_aufrufe a join ids6 i on i.id = a.offer_id where i.titel = 'Duales Studium Maschinenbau' and art = 'detail') = 5, 'U-006 Rate-Limit: höchstens 5 je Angebot/Tag', (select string_agg(anzahl::text, ',') from public.offer_aufrufe));
-- alter Tag zählt nicht in 30 Tagen
insert into public.offer_aufrufe (offer_id, tag, art, anzahl) select id, public.edufy_heute() - 30, 'detail', 100 from ids6 where titel = 'Schülerpraktikum Mechatronik';
insert into public.offer_aufrufe (offer_id, tag, art, anzahl) select id, public.edufy_heute() - 29, 'detail', 10 from ids6 where titel = 'Schülerpraktikum Mechatronik';
insert into public.offer_aufrufe (offer_id, tag, art, anzahl) select id, public.edufy_heute() - 500, 'detail', 7 from ids6 where titel = 'Schülerpraktikum Mechatronik';
select t.ok(public.edufy_offer_aufrufe_aufraeumen() = 1, 'U-006 Aufräumen: Tage > 400 gelöscht');
set role authenticated;
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-00000000000a', false);
select t.ok((select aufrufe = 13 and bewerbung_klicks = 1 from public.offer_stats() s join ids6 i on i.id = s.offer_id where i.titel = 'Schülerpraktikum Mechatronik'), 'U-006 offer_stats: 30 Tage (heute + 29 zurück), Klicks getrennt', (select string_agg(aufrufe || '/' || bewerbung_klicks, ',') from public.offer_stats()));
select t.ok((select count(*) from public.offer_stats()) = (select count(*) from public.offers), 'U-006 offer_stats: alle eigenen Angebote, auch ohne Aufrufe');
select t.fehler($$select * from public.offer_aufrufe$$, 'permission denied', 'U-006 Zähler: Unternehmen liest Tabelle nicht direkt');
select t.fehler($$select public.edufy_offer_aufrufe_aufraeumen()$$, 'permission denied', 'U-006 Aufräumen nur Edufy');
select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-00000000000b', false);
select t.ok(not exists (select 1 from public.offer_stats() s join ids6 i on i.id = s.offer_id where i.titel = 'Schülerpraktikum Mechatronik'), 'U-006 offer_stats: B sieht Zahlen von A nicht');
-- U-008: Monatssummen seit Pilotstart (offer_stats_monate)
select t.ok(not exists (select 1 from public.offer_stats_monate() s join ids6 i on i.id = s.offer_id where i.titel = 'Schülerpraktikum Mechatronik'), 'U-008 offer_stats_monate: B sieht Zahlen von A nicht');
reset role;
-- Pilotstart von A vorübergehend 29 Tage zurück: Tag −30 liegt davor (zählt nicht), Tag −29 zählt
update public.companies set pilot_start = public.edufy_heute() - 29 where id = (select id from t.ids where name = 'firma_a');
set role anon;
select set_config('request.jwt.claim.sub', '', false);
select t.fehler($$select * from public.offer_stats_monate()$$, 'permission denied', 'U-008 offer_stats_monate: anon gesperrt');
set role authenticated;
select set_config('request.jwt.claim.sub', (select id::text from t.ids where name = 'schueler_s1'), false);
select t.fehler($$select * from public.offer_stats_monate()$$, 'EDUFY:KEIN_UNTERNEHMEN', 'U-008 offer_stats_monate: Schüler → KEIN_UNTERNEHMEN');
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-00000000000a', false);
select t.ok((select sum(aufrufe) = 13 and sum(bewerbung_klicks) = 1 from public.offer_stats_monate() s join ids6 i on i.id = s.offer_id where i.titel = 'Schülerpraktikum Mechatronik'),
  'U-008 offer_stats_monate: Summe seit Pilotstart (Tag vor Pilotstart nicht gezählt)', (select string_agg(monat || ':' || aufrufe || '/' || bewerbung_klicks, ',') from public.offer_stats_monate()));
select t.ok((select count(*) from public.offer_stats_monate() s join ids6 i on i.id = s.offer_id where i.titel = 'Schülerpraktikum Mechatronik')
            = case when date_trunc('month', (public.edufy_heute() - 29)::timestamp) = date_trunc('month', public.edufy_heute()::timestamp) then 1 else 2 end,
  'U-008 offer_stats_monate: eine Zeile je Angebot und Monat');
select t.ok(not exists (select 1 from public.offer_stats_monate() where extract(day from monat) <> 1), 'U-008 offer_stats_monate: Monat = erster Tag des Monats');
select t.ok((select aufrufe >= 3 and bewerbung_klicks = 1 from public.offer_stats_monate() s join ids6 i on i.id = s.offer_id
             where i.titel = 'Schülerpraktikum Mechatronik' and s.monat = date_trunc('month', public.edufy_heute()::timestamp)::date), 'U-008 offer_stats_monate: laufender Monat enthält heutige Zählungen');
select t.ok((select pg_get_function_result('public.offer_stats_monate()'::regprocedure)) = 'TABLE(offer_id uuid, monat date, aufrufe integer, bewerbung_klicks integer)',
  'U-008 offer_stats_monate: nur Angebot, Monat und zwei Zähler (keine Personendaten)');
select t.ok((select prosecdef and proconfig::text like '%search_path=%' from pg_proc where oid = 'public.offer_stats_monate()'::regprocedure), 'U-008 offer_stats_monate: security definer mit festem search_path');
reset role;
-- ohne Einschränkung durch den Pilotstart zählt auch Tag −30
update public.companies set pilot_start = public.edufy_heute() - 40 where id = (select id from t.ids where name = 'firma_a');
set role authenticated;
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-00000000000a', false);
select t.ok((select sum(aufrufe) = 113 from public.offer_stats_monate() s join ids6 i on i.id = s.offer_id where i.titel = 'Schülerpraktikum Mechatronik'), 'U-008 offer_stats_monate: früherer Pilotstart → ältere Tage zählen');
reset role;
update public.companies set pilot_start = public.edufy_heute() where id = (select id from t.ids where name = 'firma_a');
set role authenticated;
select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-00000000000b', false);
-- Schalter aus
reset role;
update public.unternehmen_einstellungen set bewerbung_extern_erlaubt = false, aufrufe_max_pro_tag = 500;
set role anon;
select set_config('request.jwt.claim.sub', '', false);
select t.ok((select bewerbung_url is null and bewerbung_hinweis is null and verguetung_euro_monat = 1000 from public.list_public_offers() where typ = 'praktikum'), 'U-006 Schalter aus: Bewerbungsweg nicht öffentlich, Vergütung schon');
select public.offer_bewerbung_klick((select id from ids6 where titel = 'Schülerpraktikum Mechatronik'));
reset role;
select t.ok((select anzahl from public.offer_aufrufe a join ids6 i on i.id = a.offer_id where i.titel = 'Schülerpraktikum Mechatronik' and art = 'bewerbung') = 1, 'U-006 Schalter aus: Klick nicht gezählt');
set role authenticated;
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-00000000000a', false);
select t.ok((public.get_my_company())->>'bewerbung_extern_erlaubt' = 'false', 'U-006 get_my_company: Schalter aus sichtbar');
reset role;
update public.unternehmen_einstellungen set bewerbung_extern_erlaubt = true;
drop table ids6;
-- Ende 6b

-- =====================================================================
-- 7. Schulstatistik (k-Anonymität)
-- =====================================================================
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-00000000000a', false);
create temp table st as select public.school_stats('51000000-0000-0000-0000-000000000001') as j;
select t.ok((select (j->>'schueler_aktiv')::int from st) = 25, 'Statistik S1: 25 aktive (wartende nicht gezählt)', (select j::text from st));
select t.ok((select (e->>'anzahl')::int from st, jsonb_array_elements(j->'klassenstufen') e where e->>'gruppe' = '8') = 12, 'Statistik S1: Kl. 8 = 12 sichtbar');
select t.ok((select e->'anzahl' = 'null'::jsonb and (e->>'unterdrueckt')::boolean from st, jsonb_array_elements(j->'klassenstufen') e where e->>'gruppe' = '9'), 'Statistik S1: Kl. 9 (9) unterdrückt');
select t.ok((select e->'anzahl' = 'null'::jsonb from st, jsonb_array_elements(j->'klassenstufen') e where e->>'gruppe' = '10'), 'Statistik S1: Kl. 10 (4) unterdrückt');
select t.ok((select (e->>'anzahl')::int from st, jsonb_array_elements(j->'klassenstufen') e where e->>'gruppe' = '11-13') = 0, 'Statistik S1: leere Gruppe = 0');
select t.ok((select j->'interessen' = 'null'::jsonb from st), 'Statistik S1: Interessen ohne Freigabe nicht enthalten');
select t.ok(not exists (select 1 from st, jsonb_array_elements(j->'klassenstufen') e where (e->>'anzahl')::int between 1 and 9), 'Statistik S1: keine Zelle 1–9 sichtbar');
drop table st;

reset role;
update public.unternehmen_einstellungen set statistik_interessen_freigegeben = true;
set role authenticated;
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-00000000000a', false);
create temp table st as select public.school_stats('51000000-0000-0000-0000-000000000001') as j;
select t.ok((select jsonb_array_length(j->'interessen') from st) = 1, 'Statistik S1: genau 1 Interesse ≥ 10', (select (j->'interessen')::text from st));
select t.ok((select (j->'interessen'->0->>'ref_id') = 'kfz-mechatroniker' and (j->'interessen'->0->>'anzahl')::int = 11 from st), 'Statistik S1: kfz-mechatroniker = 11');
select t.ok((select (j->>'interessen_weitere_unterdrueckt')::boolean from st), 'Statistik S1: bwl (5) unterdrückt, Hinweis gesetzt');
select t.ok(not exists (select 1 from st, jsonb_array_elements(j->'interessen') e where e->>'ref_id' = 'koch'), 'Statistik S1: Merkliste wartender Konten zählt nicht');
drop table st;

create temp table st as select public.school_stats('53000000-0000-0000-0000-000000000003') as j;
select t.ok((select e->'anzahl' = 'null'::jsonb from st, jsonb_array_elements(j->'klassenstufen') e where e->>'gruppe' = 'fertig'), 'Statistik S3: fertig (3) unterdrückt', (select j::text from st));
select t.ok((select e->'anzahl' = 'null'::jsonb from st, jsonb_array_elements(j->'klassenstufen') e where e->>'gruppe' = '8'), 'Statistik S3: Kl. 8 (15) sekundär unterdrückt (sonst 18−15=3 rückrechenbar)');
drop table st;

select t.ok((public.school_stats('54000000-0000-0000-0000-000000000004'))->>'status' = 'zu_wenige', 'Statistik S4: 9 aktive → zu_wenige');
select t.ok((public.school_stats('54000000-0000-0000-0000-000000000004'))->'schueler_aktiv' = 'null'::jsonb, 'Statistik S4: keine Gesamtzahl');
select t.fehler($$select public.school_stats('52000000-0000-0000-0000-000000000002')$$, 'EDUFY:SCHULE_NICHT_VERFUEGBAR', 'Statistik: Schule ohne aktiven FV gesperrt');
select t.fehler($$select public.school_stats(gen_random_uuid())$$, 'EDUFY:SCHULE_NICHT_VERFUEGBAR', 'Statistik: unbekannte Schule gesperrt');

-- Schüler bekommt keine Statistik
select set_config('request.jwt.claim.sub', (select id::text from t.ids where name = 'schueler_s1'), false);
select t.fehler($$select public.school_stats('51000000-0000-0000-0000-000000000001')$$, 'EDUFY:KEIN_UNTERNEHMEN', 'Statistik: Schüler → KEIN_UNTERNEHMEN');
-- Förderverein auch nicht (eigenes Dashboard kommt in F-012)
select set_config('request.jwt.claim.sub', 'f0000000-0000-0000-0000-00000000000f', false);
select t.fehler($$select public.school_stats('51000000-0000-0000-0000-000000000001')$$, 'EDUFY:KEIN_UNTERNEHMEN', 'Statistik: Förderverein → KEIN_UNTERNEHMEN');

-- Rate-Limit
reset role;
update public.unternehmen_einstellungen set statistik_abrufe_pro_tag = 5;
set role authenticated;
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-00000000000a', false);
select t.fehler($$select public.school_stats('51000000-0000-0000-0000-000000000001')$$, 'EDUFY:ZU_VIELE_ABFRAGEN', 'Statistik: Rate-Limit greift');
reset role;
update public.unternehmen_einstellungen set statistik_abrufe_pro_tag = 200, statistik_interessen_freigegeben = false;
select t.fehler($$update public.unternehmen_einstellungen set statistik_k = 5$$, 'check', 'Einstellungen: k < 10 nicht möglich');

-- =====================================================================
-- 8. Pilot endet
-- =====================================================================
-- B: Pilot abgelaufen (Datum), Status noch pilot_aktiv
update public.companies set pilot_start = '2026-01-01', pilot_ende = '2026-06-30' where id = (select id from t.ids where name = 'firma_b');
set role authenticated;
select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-00000000000b', false);
select t.ok((public.get_my_company())->>'pilot_laeuft' = 'false', 'Pilot abgelaufen: pilot_laeuft = false trotz Status');
select t.ok(t.zeilen($$update public.offers set veroeffentlicht = true$$) = 0, 'Pilot abgelaufen: Ändern/Veröffentlichen gesperrt (RLS nach Datum, U-006)');
select t.fehler($$insert into public.offers (typ, titel, beschreibung, plz, ort) values ('praktikum', 'Nach Ablauf', 'Nach Ablauf keine neuen Angebote.', '44137', 'Dortmund')$$, 'row-level security', 'Pilot abgelaufen: keine neuen Angebote (U-006)');
select t.ok(t.zeilen($$delete from public.offers where false$$) = 0, 'Pilot abgelaufen: Löschen bleibt erlaubt (Policy)');
select t.fehler($$select * from public.list_partner_schools()$$, 'EDUFY:PILOT_NICHT_AKTIV', 'Pilot abgelaufen: Schulliste gesperrt');

-- A: beendet → Angebote zurückgezogen, keine neuen Angebote
reset role;
select public.admin_set_company_status((select id from t.ids where name = 'firma_a'), 'beendet');
select t.ok((select count(*) from public.offers where company_id = (select id from t.ids where name = 'firma_a') and veroeffentlicht) = 0, 'Beendet: alle Angebote zurückgezogen');
select t.ok((select pilot_ende = public.edufy_heute() from public.companies where id = (select id from t.ids where name = 'firma_a')), 'Beendet: pilot_ende auf heute gekürzt');
set role anon;
select set_config('request.jwt.claim.sub', '', false);
select t.ok((select count(*) from public.list_public_offers()) = 0, 'Beendet: öffentlich nichts mehr sichtbar');
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-00000000000a', false);
select t.fehler($$insert into public.offers (typ, titel, beschreibung, plz, ort) values ('praktikum', 'Nach Ende', 'Nach dem Ende keine neuen Angebote.', '44135', 'Dortmund')$$, 'row-level security', 'Beendet: keine neuen Angebote');
select t.ok(t.zeilen($$delete from public.offers where titel = 'Altes Praktikum'$$) = 1, 'Beendet: eigene Angebote löschbar');
select t.ok((select status from public.companies) = 'beendet', 'Beendet: Status für Firma sichtbar');
reset role;

-- ---------- Ergebnis ----------
reset role;
\pset tuples_only on
\pset format unaligned
select 'FEHLGESCHLAGEN ' || name || ': ' || coalesce(info, '') from t.ergebnis where not ok order by nr;
select 'ERGEBNIS ' || count(*) filter (where ok) || ' ' || count(*) filter (where not ok) from t.ergebnis;
