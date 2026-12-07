-- @schemas: +u009
-- Praktikumsbörse (U-009): sql/unternehmen-u009.sql – Angebotsart/Mindestalter/Zeitraum oder Termin/Stunden pro Tag als Pflicht
-- bei Praktikum/Schnuppertag (Runde 2: Zeitraum und Stunden, Obergrenze 7 Std. unter 15/Informationsbesuch),
-- Jugendarbeitsschutz-Regeln (unter 15 nur Schulpraktikum/Informationsbesuch, Ferien), Zeitraum/Termine/Plätze,
-- Sichtbarkeit nach Zeitraum/Terminen, list_public_offers mit neuen Feldern, Zähler, RLS/Rechte, Altbestand-Migration.
-- Aufruf über tests/sql/run.sh (lädt dank Kopfzeile zusätzlich sql/unternehmen-u009.sql).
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

create or replace function t.zeilen(p_sql text) returns int
language plpgsql as $$
declare n int;
begin
  execute p_sql;
  get diagnostics n = row_count;
  return n;
end $$;
-- Datum wie edufy_heute(), aber auch für anon aufrufbar (edufy_heute ist für anon gesperrt)
create or replace function t.heute() returns date language sql stable as $$ select (now() at time zone 'Europe/Berlin')::date $$;
grant execute on all functions in schema t to anon, authenticated, service_role;

-- ---------- Testdaten (als postgres) ----------
delete from public.offer_aufrufe;
delete from public.offers;
delete from public.company_members;
delete from public.companies;
delete from auth.users;
update public.unternehmen_einstellungen set pilot_max_unternehmen = 20, bewerbung_extern_erlaubt = true;

insert into auth.users (id, email) values
  ('a0000000-0000-0000-0000-00000000000a', 'sandra@firma-a.de'),
  ('b0000000-0000-0000-0000-00000000000b', 'mehmet@firma-b.de');

create table if not exists t.ids (name text primary key, id uuid);
grant all on t.ids to anon, authenticated, service_role;
truncate t.ids;

set role authenticated;
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-00000000000a', false);
select t.ok((public.register_company('Muster GmbH','gmbh','industrie','50-249','Weg 1','44135','Dortmund',null,null,'Sandra','S','ausbildungsleitung',null,true))->>'status' = 'angelegt', 'Setup: Firma A angelegt');
insert into t.ids select 'firma_a', public.current_company_id();
select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-00000000000b', false);
select t.ok((public.register_company('Elektro Yilmaz','einzelunternehmen','handwerk','1-9','Werkstattweg 5','44137','Dortmund',null,null,'Mehmet','Y','inhaber',null,true))->>'status' = 'angelegt', 'Setup: Firma B angelegt');
insert into t.ids select 'firma_b', public.current_company_id();
reset role;
select public.admin_set_company_status((select id from t.ids where name = 'firma_a'), 'pilot_aktiv');

-- =====================================================================
-- 1. Schema
-- =====================================================================
select t.ok((select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'offers'
              and column_name in ('angebotsart', 'ende', 'termine', 'plaetze', 'stunden_pro_tag', 'ferien_moeglich', 'schulpraktikum_moeglich')) = 7,
            'Schema: 7 neue Spalten in offers');
select t.ok((select convalidated from pg_constraint where conname = 'offers_jarbschg_pflicht_check'), 'Schema: Pflicht-Regel ohne Altbestand vollständig geprüft (VALIDATE)');
select t.ok((select convalidated from pg_constraint where conname = 'offers_jarbschg_stunden_check'), 'Schema: Stunden-Regel ohne Altbestand vollständig geprüft (VALIDATE)');
select t.ok((select relrowsecurity from pg_class where oid = 'public.offers'::regclass), 'RLS: auf offers aktiv');
select t.ok((select count(*) from pg_policies where schemaname = 'public' and tablename = 'offers') = 4, 'RLS: 4 Policies auf offers');
select t.ok(not exists (select 1 from information_schema.tables where table_schema = 'public' and table_name ilike '%u009%'), 'Schema: keine neue Tabelle');
select t.ok(has_column_privilege('authenticated', 'public.offers', 'angebotsart', 'UPDATE')
            and has_column_privilege('authenticated', 'public.offers', 'termine', 'INSERT')
            and not has_column_privilege('authenticated', 'public.offers', 'company_id', 'UPDATE'), 'Rechte: neue Spalten schreibbar, company_id nicht');
select t.ok(not has_table_privilege('anon', 'public.offers', 'SELECT') and not has_column_privilege('anon', 'public.offers', 'angebotsart', 'INSERT'), 'Rechte: anon ohne Tabellenrechte');

-- =====================================================================
-- 2. Pflichtfelder und Jugendarbeitsschutz (Firma A, authenticated)
-- =====================================================================
set role authenticated;
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-00000000000a', false);

select t.fehler($$insert into public.offers (typ, titel, beschreibung, plz, ort, mindestalter) values ('praktikum', 'Ohne Art', 'Praktikum ohne Angebotsart geht nicht.', '44135', 'Dortmund', 15)$$,
  'offers_jarbschg_pflicht_check', 'Pflicht: Praktikum ohne Angebotsart abgelehnt');
select t.fehler($$insert into public.offers (typ, titel, beschreibung, plz, ort, angebotsart) values ('schnuppertag', 'Ohne Alter', 'Schnuppertag ohne Mindestalter geht nicht.', '44135', 'Dortmund', 'informationsbesuch')$$,
  'offers_jarbschg_pflicht_check', 'Pflicht: Schnuppertag ohne Mindestalter abgelehnt');
select t.fehler($$insert into public.offers (typ, titel, beschreibung, plz, ort, angebotsart, mindestalter) values ('praktikum', 'Falsche Art', 'Unbekannte Angebotsart geht nicht.', '44135', 'Dortmund', 'ferienjob', 15)$$,
  'offers_angebotsart_check', 'Pflicht: unbekannte Angebotsart abgelehnt');
select t.fehler($$insert into public.offers (typ, titel, beschreibung, plz, ort, angebotsart, mindestalter) values ('praktikum', 'Zu jung', 'Freiwilliges Praktikum mit 14 geht nicht.', '44135', 'Dortmund', 'praktikum_freiwillig', 14)$$,
  'offers_jarbschg_alter_check', 'JArbSchG: freiwilliges Praktikum unter 15 abgelehnt');
select t.fehler($$insert into public.offers (typ, titel, beschreibung, plz, ort, angebotsart, mindestalter, ferien_moeglich) values ('praktikum', 'Ferien 14', 'Schulpraktikum mit 14 in den Ferien geht nicht.', '44135', 'Dortmund', 'betriebspraktikum_schule', 14, true)$$,
  'offers_jarbschg_ferien_check', 'JArbSchG: Ferien unter 15 mit Mitarbeit abgelehnt');
select t.fehler($$insert into public.offers (typ, titel, beschreibung, plz, ort, angebotsart, mindestalter) values ('ausbildung', 'Ausbildung mit Art', 'Angebotsart gibt es nur bei Praktika.', '44135', 'Dortmund', 'informationsbesuch', 16)$$,
  'offers_u009_nur_praktikum_check', 'Angebotsart nur bei Praktikum/Schnuppertag');
select t.fehler($$insert into public.offers (typ, titel, beschreibung, plz, ort, ferien_moeglich) values ('ausbildung', 'Ausbildung Ferien', 'Ferien-Kennzeichen nur bei Praktika.', '44135', 'Dortmund', true)$$,
  'offers_u009_nur_praktikum_check', 'Ferien-Kennzeichen nur bei Praktikum/Schnuppertag');

select t.ok(t.zeilen($$insert into public.offers (typ, titel, beschreibung, plz, ort, angebotsart, mindestalter, beginn, ende, plaetze, stunden_pro_tag, veroeffentlicht)
  values ('praktikum', 'Schulpraktikum Werkstatt', 'Zwei Wochen Betriebspraktikum der Schule bei uns.', '44135', 'Dortmund', 'betriebspraktikum_schule', 13, public.edufy_heute() - 10, public.edufy_heute() + 60, 2, 6, true)$$) = 1,
  'Schulpraktikum ab 13 mit Zeitraum (begonnen, läuft noch) veröffentlicht');
select t.ok((select schulpraktikum_moeglich from public.offers where titel = 'Schulpraktikum Werkstatt'), 'Trigger: Schulpraktikum → „als Schulpraktikum möglich“ gesetzt');
select t.ok(t.zeilen($$insert into public.offers (typ, titel, beschreibung, plz, ort, angebotsart, mindestalter, ferien_moeglich, stunden_pro_tag, termine, veroeffentlicht)
  values ('schnuppertag', 'Infotag Werkstatt', 'Zuschauen ohne Mitarbeit, in den Ferien.', '44137', 'Dortmund', 'informationsbesuch', 12, true, 3,
          array[public.edufy_heute() + 30, public.edufy_heute() - 5, public.edufy_heute() + 30, public.edufy_heute() + 20]::date[], true)$$) = 1,
  'Informationsbesuch ab 12 in den Ferien mit Terminen erlaubt');
select t.ok((select termine = array[public.edufy_heute() - 5, public.edufy_heute() + 20, public.edufy_heute() + 30]::date[]
              and beginn = public.edufy_heute() - 5 from public.offers where titel = 'Infotag Werkstatt'), 'Trigger: Termine sortiert, ohne Doppelte, Beginn = erster Termin');
select t.ok(t.zeilen($$insert into public.offers (typ, titel, beschreibung, plz, ort, angebotsart, mindestalter, ferien_moeglich, schulpraktikum_moeglich, beginn, ende, stunden_pro_tag, veroeffentlicht)
  values ('praktikum', 'Ferienpraktikum ab 15', 'Freiwilliges Praktikum mit Mitarbeit in den Ferien.', '44139', 'Dortmund', 'praktikum_freiwillig', 15, true, true,
          public.edufy_heute() + 30, public.edufy_heute() + 44, 8, true)$$) = 1,
  'Freiwilliges Praktikum ab 15 in den Ferien, auch als Schulpraktikum, 8 Std. pro Tag');
select t.ok(t.zeilen($$insert into public.offers (typ, titel, beschreibung, plz, ort, veroeffentlicht) values ('ausbildung', 'Ausbildung ohne Alter', 'Ausbildung braucht weiter kein Mindestalter.', '44135', 'Dortmund', true)$$) = 1,
  'Ausbildung ohne Mindestalter/Angebotsart weiterhin möglich');

-- Zeitraum/Termine/Plätze
select t.fehler($$insert into public.offers (typ, titel, beschreibung, plz, ort, angebotsart, mindestalter, stunden_pro_tag, beginn, ende) values ('praktikum', 'Ende vor Beginn', 'Ende vor dem Beginn geht nicht.', '44135', 'Dortmund', 'informationsbesuch', 12, 3, '2027-03-10', '2027-03-01')$$,
  'offers_zeitraum_check', 'Zeitraum: Ende vor Beginn abgelehnt');
select t.fehler($$insert into public.offers (typ, titel, beschreibung, plz, ort, ende) values ('ausbildung', 'Ende ohne Beginn', 'Ende ohne Beginn geht nicht.', '44135', 'Dortmund', '2027-03-01')$$,
  'offers_zeitraum_check', 'Zeitraum: Ende ohne Beginn abgelehnt');
select t.fehler($$insert into public.offers (typ, titel, beschreibung, plz, ort, angebotsart, mindestalter, stunden_pro_tag, beginn, ende, termine) values ('praktikum', 'Beides', 'Zeitraum und Termine zugleich geht nicht.', '44135', 'Dortmund', 'informationsbesuch', 12, 3, '2027-03-01', '2027-03-10', '{2027-03-02}')$$,
  'offers_zeitraum_check', 'Zeitraum: Ende und Termine zugleich abgelehnt');
select t.fehler($$insert into public.offers (typ, titel, beschreibung, plz, ort, angebotsart, mindestalter, stunden_pro_tag, termine) values ('schnuppertag', 'Viele Termine', 'Mehr als 20 Termine gehen nicht.', '44135', 'Dortmund', 'informationsbesuch', 12, 3,
  (select array_agg(d::date) from generate_series(date '2027-01-01', date '2027-01-21', interval '1 day') d))$$,
  'offers_zeitraum_check', 'Termine: mehr als 20 abgelehnt');
select t.fehler($$insert into public.offers (typ, titel, beschreibung, plz, ort, angebotsart, mindestalter, stunden_pro_tag, termine, plaetze) values ('praktikum', 'Null Plätze', 'Null Plätze gehen nicht.', '44135', 'Dortmund', 'informationsbesuch', 12, 3, '{2027-03-02}', 0)$$,
  'offers_plaetze_check', 'Plätze: 0 abgelehnt');
select t.fehler($$insert into public.offers (typ, titel, beschreibung, plz, ort, angebotsart, mindestalter, termine, stunden_pro_tag) values ('praktikum', 'Elf Stunden', 'Elf Stunden am Tag gehen nicht.', '44135', 'Dortmund', 'praktikum_freiwillig', 16, '{2027-03-02}', 11)$$,
  'offers_plaetze_check', 'Stunden pro Tag: 11 abgelehnt');

-- Runde 2 (Marcus 2026-12-07): Zeitraum bzw. Termin und Stunden pro Tag sind Pflicht; unter 15/Informationsbesuch höchstens 7 Std.
select t.fehler($$insert into public.offers (typ, titel, beschreibung, plz, ort, angebotsart, mindestalter, beginn, ende) values ('praktikum', 'Ohne Stunden', 'Praktikum ohne Stunden pro Tag geht nicht.', '44135', 'Dortmund', 'betriebspraktikum_schule', 14, '2027-03-01', '2027-03-12')$$,
  'offers_jarbschg_pflicht_check', 'Pflicht: Praktikum ohne Stunden pro Tag abgelehnt');
select t.fehler($$insert into public.offers (typ, titel, beschreibung, plz, ort, angebotsart, mindestalter, stunden_pro_tag) values ('schnuppertag', 'Ohne Termin', 'Schnuppertag ohne Termin und Zeitraum geht nicht.', '44135', 'Dortmund', 'informationsbesuch', 12, 3)$$,
  'offers_jarbschg_pflicht_check', 'Pflicht: Schnuppertag ohne Zeitraum/Termin abgelehnt');
select t.fehler($$insert into public.offers (typ, titel, beschreibung, plz, ort, angebotsart, mindestalter, stunden_pro_tag, beginn) values ('praktikum', 'Nur Beginn', 'Nur ein Beginn ist kein Zeitraum.', '44135', 'Dortmund', 'betriebspraktikum_schule', 14, 6, '2027-03-01')$$,
  'offers_jarbschg_pflicht_check', 'Pflicht: nur Beginn ohne Ende reicht nicht');
select t.fehler($$insert into public.offers (typ, titel, beschreibung, plz, ort, angebotsart, mindestalter, stunden_pro_tag, beginn, ende) values ('praktikum', 'Acht Stunden 13', 'Schulpraktikum ab 13 mit 8 Stunden geht nicht.', '44135', 'Dortmund', 'betriebspraktikum_schule', 13, 8, '2027-03-01', '2027-03-12')$$,
  'offers_jarbschg_stunden_check', 'Stunden: unter 15 mehr als 7 abgelehnt');
select t.fehler($$insert into public.offers (typ, titel, beschreibung, plz, ort, angebotsart, mindestalter, stunden_pro_tag, termine) values ('schnuppertag', 'Info acht Stunden', 'Informationsbesuch ab 16 mit 8 Stunden geht nicht.', '44135', 'Dortmund', 'informationsbesuch', 16, 8, '{2027-03-02}')$$,
  'offers_jarbschg_stunden_check', 'Stunden: Informationsbesuch mehr als 7 abgelehnt (auch ab 15)');
select t.ok(t.zeilen($$insert into public.offers (typ, titel, beschreibung, plz, ort, angebotsart, mindestalter, stunden_pro_tag, beginn, ende) values ('praktikum', 'Sieben Stunden 14', 'Schulpraktikum ab 14 mit 7 Stunden geht.', '44135', 'Dortmund', 'betriebspraktikum_schule', 14, 7, '2027-03-01', '2027-03-01')$$) = 1,
  'Stunden: unter 15 genau 7 erlaubt; eintägiger Zeitraum (Beginn = Ende) erlaubt');
select t.ok(t.zeilen($$delete from public.offers where titel = 'Sieben Stunden 14'$$) = 1, 'Aufräumen: Testangebot gelöscht');

-- Vergangenes: Zeitraum vorbei, alle Termine vorbei
select t.ok(t.zeilen($$insert into public.offers (typ, titel, beschreibung, plz, ort, angebotsart, mindestalter, stunden_pro_tag, beginn, ende, veroeffentlicht) values ('praktikum', 'Zeitraum vorbei', 'Zeitraum ist schon vorbei.', '44135', 'Dortmund', 'betriebspraktikum_schule', 14, 6, '2020-01-01', '2020-01-31', true)$$) = 1, 'Setup: Angebot mit vergangenem Zeitraum');
select t.ok(t.zeilen($$insert into public.offers (typ, titel, beschreibung, plz, ort, angebotsart, mindestalter, stunden_pro_tag, termine, veroeffentlicht) values ('schnuppertag', 'Termine vorbei', 'Alle Termine sind vorbei.', '44135', 'Dortmund', 'informationsbesuch', 12, 3, '{2020-01-01,2020-02-01}', true)$$) = 1, 'Setup: Angebot mit vergangenen Terminen');

-- Nachträgliche Änderung muss die Regeln einhalten
select t.fehler($$update public.offers set mindestalter = 14 where titel = 'Ferienpraktikum ab 15'$$, 'check', 'Update: freiwilliges Ferienpraktikum auf 14 abgelehnt');
select t.fehler($$update public.offers set angebotsart = null where titel = 'Infotag Werkstatt'$$, 'offers_jarbschg_pflicht_check', 'Update: Angebotsart entfernen abgelehnt');
select t.fehler($$update public.offers set stunden_pro_tag = null where titel = 'Infotag Werkstatt'$$, 'offers_jarbschg_pflicht_check', 'Update: Stunden pro Tag entfernen abgelehnt');
select t.fehler($$update public.offers set ende = null where titel = 'Schulpraktikum Werkstatt'$$, 'offers_jarbschg_pflicht_check', 'Update: Zeitraum-Ende entfernen abgelehnt');
select t.fehler($$update public.offers set stunden_pro_tag = 8 where titel = 'Schulpraktikum Werkstatt'$$, 'offers_jarbschg_stunden_check', 'Update: 8 Std. bei Mindestalter 13 abgelehnt');

-- RLS: B sieht/ändert keine Angebote von A
select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-00000000000b', false);
select t.ok((select count(*) from public.offers) = 0, 'RLS: B sieht keine Angebote von A');
select t.ok(t.zeilen($$update public.offers set plaetze = 99, angebotsart = 'informationsbesuch'$$) = 0, 'RLS: B ändert keine Angebote von A (neue Spalten)');
select t.ok(t.zeilen($$insert into public.offers (typ, titel, beschreibung, plz, ort, angebotsart, mindestalter, stunden_pro_tag, termine) values ('praktikum', 'Entwurf B', 'Entwurf vor dem Pilot mit Pflichtangaben.', '44137', 'Dortmund', 'betriebspraktikum_schule', 14, 6, '{2027-03-02}')$$) = 1, 'B: Entwurf vor Pilot mit Pflichtangaben');
reset role;

-- =====================================================================
-- 3. Öffentliche Liste (anon)
-- =====================================================================
set role anon;
select set_config('request.jwt.claim.sub', '', false);
select t.fehler($$select angebotsart from public.offers$$, 'permission denied', 'anon: offers nicht direkt lesbar');
select t.ok((select count(*) from public.list_public_offers()) = 4, 'öffentlich: 4 aktuelle Angebote', (select string_agg(titel, ', ') from public.list_public_offers()));
select t.ok(exists (select 1 from public.list_public_offers() where titel = 'Schulpraktikum Werkstatt'), 'öffentlich: begonnener Zeitraum, Ende in der Zukunft → sichtbar');
select t.ok(not exists (select 1 from public.list_public_offers() where titel in ('Zeitraum vorbei', 'Termine vorbei')), 'öffentlich: vergangener Zeitraum/Termine ausgeblendet');
select t.ok(not exists (select 1 from public.list_public_offers() where titel = 'Entwurf B'), 'öffentlich: Entwurf unsichtbar');
select t.ok((select termine = array[t.heute() + 20, t.heute() + 30]::date[] and ferien_moeglich and angebotsart = 'informationsbesuch' and mindestalter = 12
               from public.list_public_offers() where titel = 'Infotag Werkstatt'), 'öffentlich: nur künftige Termine, Ferien, Angebotsart, Mindestalter');
select t.ok((select plaetze = 2 and stunden_pro_tag = 6 and schulpraktikum_moeglich and not ferien_moeglich and ende = t.heute() + 60
               from public.list_public_offers() where titel = 'Schulpraktikum Werkstatt'), 'öffentlich: Plätze, Stunden, Schulpraktikum, Ende');
select t.ok(not exists (select 1 from pg_proc p, unnest(p.proargnames) a where p.proname = 'list_public_offers' and a in ('status', 'pilot_start', 'pilot_ende', 'company_id', 'created_by', 'sichtbar_fuer_schulen')),
            'öffentlich: keine internen Felder');
select t.ok(not exists (select 1 from public.list_public_offers() where mindestalter < 15 and angebotsart = 'praktikum_freiwillig'), 'öffentlich: kein freiwilliges Praktikum unter 15');
-- Zähler: begonnener Zeitraum zählt, vergangener nicht
select public.offer_view((select id from public.list_public_offers() where titel = 'Schulpraktikum Werkstatt'));
reset role;
select t.ok((select coalesce(sum(anzahl), 0) from public.offer_aufrufe a join public.offers o on o.id = a.offer_id where o.titel = 'Schulpraktikum Werkstatt') = 1, 'Zähler: laufender Zeitraum wird gezählt');
-- (anon darf offers nicht lesen; die ID holt postgres, offer_view prüft die Sichtbarkeit selbst)
select public.offer_view((select id from public.offers where titel = 'Zeitraum vorbei'));
select t.ok(not exists (select 1 from public.offer_aufrufe a join public.offers o on o.id = a.offer_id where o.titel = 'Zeitraum vorbei'), 'Zähler: vergangener Zeitraum wird nicht gezählt');

-- =====================================================================
-- 4. Altbestand: Migration zieht unvollständige Praktika zurück (NOT VALID)
-- =====================================================================
alter table public.offers drop constraint offers_jarbschg_pflicht_check;
alter table public.offers drop constraint offers_jarbschg_stunden_check;
insert into public.offers (company_id, typ, titel, beschreibung, plz, ort, veroeffentlicht)
  values ((select id from t.ids where name = 'firma_a'), 'praktikum', 'Altes Praktikum ohne Art', 'Vor U-009 angelegt, ohne Angebotsart.', '44135', 'Dortmund', true);
-- Stand U-009 Runde 1: Angebotsart und Mindestalter da, aber kein Zeitraum und keine Stunden
insert into public.offers (company_id, typ, titel, beschreibung, plz, ort, angebotsart, mindestalter, veroeffentlicht)
  values ((select id from t.ids where name = 'firma_a'), 'schnuppertag', 'Runde 1 ohne Zeitraum', 'Vor Runde 2 angelegt, ohne Zeitraum und Stunden.', '44135', 'Dortmund', 'informationsbesuch', 12, true);
-- Stand U-009 Runde 1: vollständig, aber 9 Stunden bei Mindestalter 13
insert into public.offers (company_id, typ, titel, beschreibung, plz, ort, angebotsart, mindestalter, beginn, ende, stunden_pro_tag, veroeffentlicht)
  values ((select id from t.ids where name = 'firma_a'), 'praktikum', 'Runde 1 neun Stunden', 'Vor Runde 2 angelegt, 9 Stunden mit 13.', '44135', 'Dortmund', 'betriebspraktikum_schule', 13,
          public.edufy_heute() + 10, public.edufy_heute() + 20, 9, true);
select t.ok((select count(*) from public.offers where veroeffentlicht and titel in ('Altes Praktikum ohne Art', 'Runde 1 ohne Zeitraum', 'Runde 1 neun Stunden')) = 3, 'Altbestand: vor dem Einspielen veröffentlicht');
\i ../../sql/unternehmen-u009.sql
select t.ok((select not veroeffentlicht from public.offers where titel = 'Altes Praktikum ohne Art'), 'Altbestand: beim Einspielen zurückgezogen');
select t.ok((select not veroeffentlicht from public.offers where titel = 'Runde 1 ohne Zeitraum'), 'Altbestand: ohne Zeitraum/Stunden zurückgezogen (Runde 2)');
select t.ok((select not veroeffentlicht from public.offers where titel = 'Runde 1 neun Stunden'), 'Altbestand: mehr als 7 Std. unter 15 zurückgezogen (Runde 2)');
select t.ok((select not convalidated from pg_constraint where conname = 'offers_jarbschg_pflicht_check'), 'Altbestand: Pflicht-Regel NOT VALID (Altbestand bleibt erhalten)');
select t.ok((select not convalidated from pg_constraint where conname = 'offers_jarbschg_stunden_check'), 'Altbestand: Stunden-Regel NOT VALID (Altbestand bleibt erhalten)');
select t.ok((select veroeffentlicht from public.offers where titel = 'Schulpraktikum Werkstatt'), 'Altbestand: vollständiges Schulpraktikum bleibt veröffentlicht');
select t.ok((select veroeffentlicht from public.offers where titel = 'Infotag Werkstatt'), 'Altbestand: vollständige Angebote bleiben veröffentlicht');
set role authenticated;
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-00000000000a', false);
select t.fehler($$update public.offers set veroeffentlicht = true where titel = 'Altes Praktikum ohne Art'$$, 'offers_jarbschg_pflicht_check', 'Altbestand: erneutes Veröffentlichen ohne Angaben abgelehnt');
select t.fehler($$update public.offers set veroeffentlicht = true where titel = 'Runde 1 ohne Zeitraum'$$, 'offers_jarbschg_pflicht_check', 'Altbestand: Veröffentlichen ohne Zeitraum/Stunden abgelehnt');
select t.fehler($$update public.offers set veroeffentlicht = true where titel = 'Runde 1 neun Stunden'$$, 'offers_jarbschg_stunden_check', 'Altbestand: Veröffentlichen mit 9 Std. unter 15 abgelehnt');
select t.ok(t.zeilen($$update public.offers set termine = array[public.edufy_heute() + 7]::date[], stunden_pro_tag = 3 where titel = 'Runde 1 ohne Zeitraum'$$) = 1, 'Altbestand: nach Ergänzen speicherbar');
select t.ok(t.zeilen($$update public.offers set stunden_pro_tag = 6 where titel = 'Runde 1 neun Stunden'$$) = 1, 'Altbestand: Stunden auf 6 gesenkt speicherbar');
reset role;
-- Pilotende zieht alles zurück, auch mit Altbestand
select public.admin_set_company_status((select id from t.ids where name = 'firma_a'), 'beendet');
select t.ok((select count(*) from public.offers where veroeffentlicht) = 0, 'Altbestand: Pilotende zieht Angebote trotz Altbestand zurück');
set role authenticated;
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-00000000000a', false);
select t.ok(t.zeilen($$delete from public.offers where titel = 'Altes Praktikum ohne Art'$$) = 1, 'Altbestand: löschbar');
reset role;
\i ../../sql/unternehmen-u009.sql
select t.ok((select convalidated from pg_constraint where conname = 'offers_jarbschg_pflicht_check'), 'Altbestand: nach Bereinigung erneut eingespielt → Regel vollständig geprüft');
select t.ok((select convalidated from pg_constraint where conname = 'offers_jarbschg_stunden_check'), 'Altbestand: nach Bereinigung erneut eingespielt → Stunden-Regel vollständig geprüft');

-- ---------- Ergebnis ----------
reset role;
\pset tuples_only on
\pset format unaligned
select 'FEHLGESCHLAGEN ' || name || ': ' || coalesce(info, '') from t.ergebnis where not ok order by nr;
select 'ERGEBNIS ' || count(*) filter (where ok) || ' ' || count(*) filter (where not ok) from t.ergebnis;
