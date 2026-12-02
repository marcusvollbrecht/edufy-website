-- Schulzuordnung über Einladungslink (S-015/S-014): fv_schule_kurzinfo, register_student(p_school_id), Entfernen. Quelle: QA-Scratchpad s015/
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
      get diagnostics r = row_count;
      r := 'OK:' || r;
    end if;
  exception when others then
    r := 'ERR:' || sqlerrm;
  end;
  reset role;
  return coalesce(r, 'NULL');
end $$;
create table if not exists t.erg (nr serial, lauf text, name text, ok boolean, ist text);
create or replace function t.pruef(p_name text, p_ist text, p_soll text) returns void language plpgsql as $$
begin
  insert into t.erg (lauf, name, ok, ist) values (current_setting('t.lauf', true), p_name, coalesce(p_ist, 'NULL') like p_soll, coalesce(p_ist, 'NULL'));
end $$;
create or replace function t.u(n int) returns uuid language sql immutable as $$ select ('00000000-0000-0000-0015-' || lpad(n::text, 12, '0'))::uuid $$;
create or replace function t.s(n int) returns uuid language sql immutable as $$ select ('00000000-0000-0000-5c00-' || lpad(n::text, 12, '0'))::uuid $$;
-- register_student als Schüler n (Jahrgang: 17 Jahre bzw. 14 Jahre mit Eltern-Mail)
create or replace function t.reg(n int, p_school uuid, p_u16 boolean default false) returns text language plpgsql as $$
declare y int := extract(year from now())::int - case when p_u16 then 14 else 17 end;
begin
  insert into auth.users (id, email) values (t.u(n), 's' || n || '@test.de') on conflict do nothing;
  return t.als('authenticated', t.u(n), format(
    'select public.register_student(p_vorname => %L, p_geburtsjahr => %s, p_geburtsmonat => 1, p_klassenstufe => 10, p_schule_fertig => false, p_schulform => %L, p_schule_name => null, p_plz => null, p_eltern_email => %L, p_datenschutz_version => %L, p_school_id => %L)::text',
    'Test' || n, y, 'realschule', case when p_u16 then 'eltern' || n || '@test.de' else null end, 'v1', p_school));
end $$;
select set_config('t.lauf', :'lauf', false);
-- Testdaten: A aktiv, B registriert, C ohne Verein (Trigger umgehen)
set session_replication_role = replica;
insert into public.schools (id, name, schulform, strasse, plz, ort, bundesland) values
  (t.s(1), 'Testschule A', 'realschule', 'Weg 1', '12345', 'Aort', 'NW'),
  (t.s(2), 'Testschule B', 'realschule', 'Weg 2', '12346', 'Bort', 'NW'),
  (t.s(3), 'Testschule C', 'realschule', 'Weg 3', '12347', 'Cort', 'NW') on conflict do nothing;
insert into public.foerdervereine (id, school_id, vereinsname, gemeinnuetzig, status) values
  (t.s(11), t.s(1), 'FV A', true, 'aktiv'),
  (t.s(12), t.s(2), 'FV B', true, 'registriert') on conflict do nothing;
set session_replication_role = origin;

select t.pruef('kurzinfo_anon_A', t.als('anon', null, format('select public.fv_schule_kurzinfo(%L)::text', t.s(1))), '%"gueltig": true%Testschule A%');
select t.pruef('kurzinfo_anon_B', t.als('anon', null, format('select public.fv_schule_kurzinfo(%L)::text', t.s(2))), '{"gueltig": false}');
select t.pruef('einladbar_nicht_fuer_authenticated', t.als('authenticated', t.u(20), format('select public.edufy_schule_einladbar(%L)::text', t.s(1))), 'ERR:permission denied%');

select t.pruef('reg_A', t.reg(20, t.s(1)), '%"status": "angelegt"%');
select t.pruef('reg_A_school', (select school_id::text from public.student_profiles where id = t.u(20)), t.s(1)::text);
select t.pruef('reg_B_kein_fehler', t.reg(21, t.s(2)), '%"status": "angelegt"%');
select t.pruef('reg_B_school_null', (select coalesce(school_id::text, 'null') from public.student_profiles where id = t.u(21)), 'null');
select t.pruef('reg_C_kein_fehler', t.reg(22, t.s(3)), '%"status": "angelegt"%');
select t.pruef('reg_C_school_null', (select coalesce(school_id::text, 'null') from public.student_profiles where id = t.u(22)), 'null');
select t.pruef('reg_zufall_kein_fehler', t.reg(23, gen_random_uuid()), '%"status": "angelegt"%');
select t.pruef('reg_zufall_school_null', (select coalesce(school_id::text, 'null') from public.student_profiles where id = t.u(23)), 'null');
select t.pruef('reg_ohne_school', t.reg(24, null), '%"status": "angelegt"%');
select t.pruef('reg_ohne_school_null', (select coalesce(school_id::text, 'null') from public.student_profiles where id = t.u(24)), 'null');
-- alter Client (10 Parameter, ohne p_school_id)
insert into auth.users (id, email) values (t.u(25), 's25@test.de') on conflict do nothing;
select t.pruef('reg_alter_client', t.als('authenticated', t.u(25), format('select public.register_student(p_vorname => %L, p_geburtsjahr => %s, p_geburtsmonat => 1, p_klassenstufe => 10, p_schule_fertig => false, p_schulform => %L, p_schule_name => %L, p_plz => null, p_eltern_email => null, p_datenschutz_version => null)::text', 'Alt', extract(year from now())::int - 17, 'gymnasium', 'Freitextschule')), '%"status": "angelegt"%');
select t.pruef('reg_alter_client_freitext', (select schule_name || '/' || coalesce(school_id::text, 'null') from public.student_profiles where id = t.u(25)), 'Freitextschule/null');
-- Idempotenz: zweiter Aufruf mit anderer Schule ändert nichts
select t.pruef('reg_erneut', t.reg(21, t.s(1)), '%bereits_registriert%');
select t.pruef('reg_erneut_school_null', (select coalesce(school_id::text, 'null') from public.student_profiles where id = t.u(21)), 'null');
-- nur eine Signatur
select t.pruef('eine_signatur', (select count(*)::text from pg_proc where proname = 'register_student'), '1');

-- RLS / Spaltenrechte: school_id nicht direkt setzbar
select t.pruef('update_school_id_eigen', t.als('authenticated', t.u(21), format('update public.student_profiles set school_id = %L where id = %L', t.s(1), t.u(21))), 'ERR:permission denied%');
select t.pruef('update_school_id_null_eigen', t.als('authenticated', t.u(20), format('update public.student_profiles set school_id = null where id = %L', t.u(20))), 'ERR:permission denied%');
select t.pruef('update_school_id_fremd', t.als('authenticated', t.u(21), format('update public.student_profiles set school_id = %L where id = %L', t.s(1), t.u(20))), 'ERR:permission denied%');
select t.pruef('update_vorname_ok', t.als('authenticated', t.u(21), format('update public.student_profiles set vorname = %L where id = %L', 'Neu', t.u(21))), 'OK:1');
select t.pruef('update_vorname_fremd_0', t.als('authenticated', t.u(21), format('update public.student_profiles set vorname = %L where id = %L', 'Hack', t.u(20))), 'OK:0');
select t.pruef('insert_profil_verboten', t.als('authenticated', t.u(26), format('insert into public.student_profiles (id, vorname, school_id) values (%L, %L, %L)', t.u(26), 'X', t.s(1))), 'ERR:permission denied%');
select t.pruef('anon_register', t.als('anon', null, 'select public.register_student(''a'',2010,1,9,false,''realschule'',null,null,null,null,null)::text'), 'ERR:permission denied%');
select t.pruef('school_id_unveraendert', (select coalesce(school_id::text, 'null') from public.student_profiles where id = t.u(21)), 'null');

-- Dashboard-Daten
select t.pruef('get_my_zuordnung', t.als('authenticated', t.u(20), 'select (public.get_my_student_account()->''schule_zuordnung'')::text'), '{"ort": "Aort", "schulname": "Testschule A"}');
select t.pruef('get_my_ohne', t.als('authenticated', t.u(21), 'select (public.get_my_student_account()->''schule_zuordnung'')::text'), 'null');
-- Entfernen
select t.pruef('entfernen_anon', t.als('anon', null, 'select public.schueler_schulzuordnung_entfernen()::text'), 'ERR:permission denied%');
select t.pruef('entfernen_kein_konto', t.als('authenticated', t.u(99), 'select public.schueler_schulzuordnung_entfernen()::text'), 'ERR:EDUFY:KEIN_SCHUELERKONTO');
select t.pruef('entfernen', t.als('authenticated', t.u(20), 'select public.schueler_schulzuordnung_entfernen()::text'), '{"entfernt": true}');
select t.pruef('entfernen_null', (select coalesce(school_id::text, 'null') from public.student_profiles where id = t.u(20)), 'null');
select t.pruef('entfernen_2x', t.als('authenticated', t.u(20), 'select public.schueler_schulzuordnung_entfernen()::text'), '{"entfernt": false}');
select t.pruef('get_my_nach_entfernen', t.als('authenticated', t.u(20), 'select (public.get_my_student_account()->''schule_zuordnung'')::text'), 'null');

-- S-014: adresse_geloescht
select t.pruef('reg_u16_A', t.reg(30, t.s(1), true), '%wartet_auf_eltern%');
select t.pruef('reg_u16_A_school', (select school_id::text from public.student_profiles where id = t.u(30)), t.s(1)::text);
update public.parental_consents set eltern_email = null, ersetzt_am = now() - interval '8 days' where student_id = t.u(30);
select t.pruef('adresse_geloescht', t.als('authenticated', t.u(30), 'select (public.get_my_student_account()->''eltern''->>''zustand'')'), 'adresse_geloescht');

-- Schulzuordnung bleibt bei Verein später beendet (nur Anzeige), FK on delete set null

-- ---------- Auswertung ----------
\pset tuples_only on
\pset format unaligned
select 'FEHLGESCHLAGEN ' || name || ': ist=' || coalesce(ist, 'NULL') from t.erg where not ok order by nr;
select 'ERGEBNIS ' || count(*) filter (where ok) || ' ' || count(*) filter (where not ok) from t.erg;
