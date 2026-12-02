-- Förderverein F-014: Statusmodell, Schulleitungs-Entscheidung mit Gremien-Frage, Bestätigungsmail, Kurzcode, Einladung. Quelle: QA-Scratchpad t/test_f014.sql
\set ON_ERROR_STOP 1
\set VERBOSITY terse
create schema if not exists t;
create table if not exists t.erg (nr serial, name text, ok boolean, ist text);
grant usage on schema t to anon, authenticated, service_role;
grant all on t.erg to anon, authenticated, service_role;
grant all on sequence t.erg_nr_seq to anon, authenticated, service_role;
-- erwarteten Fehler prüfen und protokollieren (kein Abbruch)
create or replace function pg_temp.fehler(p_sql text, p_code text) returns void language plpgsql as $$
begin
  begin execute p_sql; exception when others then
    insert into t.erg (name, ok, ist) values ('Fehler ' || p_code || ' bei ' || left(p_sql, 80), position(p_code in sqlerrm) > 0, sqlerrm);
    return;
  end;
  insert into t.erg (name, ok, ist) values ('Fehler ' || p_code || ' bei ' || left(p_sql, 80), false, 'kein Fehler');
end $$;
create or replace function pg_temp.pruefe(b boolean, t text) returns void language plpgsql as $$
begin insert into t.erg (name, ok, ist) values (t, coalesce(b, false), coalesce(b::text, 'NULL')); end $$;
grant execute on function public.edufy_fv_token_hash(text) to service_role; -- nur Test-Hilfe
grant execute on function pg_temp.fehler(text,text), pg_temp.pruefe(boolean,text) to anon, authenticated, service_role;

-- Verein anlegen: gibt Verein-ID zurück; Nutzer-ID = übergeben
create or replace function pg_temp.verein(p_user uuid, p_name text, p_plz text) returns uuid language plpgsql as $$
declare v_s uuid; v_f uuid;
begin
  insert into auth.users (id, email, email_confirmed_at) values (p_user, p_name || '@verein.de', now());
  insert into public.schools (name, schulform, strasse, plz, ort, bundesland) values ('Schule ' || p_name, 'gymnasium', 'Weg 1', p_plz, 'Köln', 'NW') returning id into v_s;
  insert into public.foerdervereine (school_id, vereinsname, gemeinnuetzig) values (v_s, 'FV ' || p_name, true) returning id into v_f;
  insert into public.foerderverein_profiles (id, foerderverein_id, vorname, nachname, funktion, email, vertretung_bestaetigt)
  values (p_user, v_f, 'Vor', p_name, 'vorsitz', p_name || '@verein.de', true);
  return v_f;
end $$;
-- Anfrage an die Schulleitung (wie Edge Function), Token = p_token
create or replace function pg_temp.anfrage(p_user uuid, p_token text) returns uuid language plpgsql as $$
declare r jsonb;
begin
  r := public.fv_schulleitung_anfrage_vorbereiten(p_user, 'sl-' || left(p_token, 5) || '@schule.de', public.edufy_fv_token_hash(p_token), 'm');
  perform public.fv_mail_ergebnis('schulleitung', (r->>'id')::uuid, true);
  return (r->>'id')::uuid;
end $$;
create or replace function pg_temp.status(p_f uuid) returns text language sql as $$ select status from public.foerdervereine where id = p_f $$;

select pg_temp.verein('00000000-0000-0000-0000-0000000000c1', 'c', '50001') as fc \gset
select pg_temp.verein('00000000-0000-0000-0000-0000000000d1', 'd', '50002') as fd \gset
select pg_temp.verein('00000000-0000-0000-0000-0000000000e1', 'e', '50003') as fe \gset
select pg_temp.anfrage('00000000-0000-0000-0000-0000000000c1', 'tokenCCCCCCCCCCCCCCCCCCCCCC') as zc \gset
select pg_temp.anfrage('00000000-0000-0000-0000-0000000000d1', 'tokenDDDDDDDDDDDDDDDDDDDDDD') as zd \gset
select pg_temp.anfrage('00000000-0000-0000-0000-0000000000e1', 'tokenEEEEEEEEEEEEEEEEEEEEEE') as ze \gset
select pg_temp.pruefe(pg_temp.status(:'fc') = 'wartet_auf_schulleitung', 'C wartet nach Anfrage');

-- ===== anon: Schulleitung =====
begin;
set local role anon;
select pg_temp.pruefe(public.fv_schulleitung_info('tokenCCCCCCCCCCCCCCCCCCCCCC')->>'zustand' = 'offen', 'Info offen');
select pg_temp.pruefe(public.fv_schulleitung_info('tokenCCCCCCCCCCCCCCCCCCCCCC')->>'angefragt_von_funktion' = 'vorsitz', 'Info mit Funktion der anfragenden Person');
select pg_temp.pruefe(public.fv_schulleitung_info('tokenCCCCCCCCCCCCCCCCCCCCCC')->>'text_version' = 'schulleitung-zustimmung-v2-2026-12-02', 'Textversion v2');
select pg_temp.fehler($$select public.fv_schulleitung_entscheiden('tokenCCCCCCCCCCCCCCCCCCCCCC','zustimmung','Dr. K','schulleitung',true,true,true,'schulleitung-zustimmung-v2-2026-12-02',false)$$, 'does not exist');
select pg_temp.fehler($$select public.fv_schulleitung_entscheiden('tokenCCCCCCCCCCCCCCCCCCCCCC','zustimmung','Dr. K','schulleitung',true,true,null,null,'schulleitung-zustimmung-v2-2026-12-02',false)$$, 'EDUFY:GREMIEN_FEHLT');
select pg_temp.fehler($$select public.fv_schulleitung_entscheiden('tokenCCCCCCCCCCCCCCCCCCCCCC','zustimmung','Dr. K','schulleitung',true,true,'vielleicht',null,'schulleitung-zustimmung-v2-2026-12-02',false)$$, 'EDUFY:GREMIEN_FEHLT');
select pg_temp.fehler($$select public.fv_schulleitung_entscheiden('tokenCCCCCCCCCCCCCCCCCCCCCC','zustimmung','Dr. K','schulleitung',true,true,'nein',null,'schulleitung-zustimmung-v1-2026-12-02',false)$$, 'EDUFY:TEXT_VERALTET');
select pg_temp.fehler($$select public.fv_schulleitung_entscheiden('tokenCCCCCCCCCCCCCCCCCCCCCC','zustimmung','Dr. K','schulleitung',true,false,'nein',null,'schulleitung-zustimmung-v2-2026-12-02',false)$$, 'EDUFY:BESTAETIGUNG_FEHLT');
select pg_temp.pruefe(public.fv_schulleitung_entscheiden('tokenCCCCCCCCCCCCCCCCCCCCCC','zustimmung','Dr. K','schulleitung',true,true,'nein','wird ignoriert','schulleitung-zustimmung-v2-2026-12-02',true)->>'verein_status' = 'zustimmung_liegt_vor', 'C: Zustimmung ohne Pilot → zustimmung_liegt_vor (Bugfix)');
select pg_temp.pruefe(public.fv_schulleitung_entscheiden('tokenDDDDDDDDDDDDDDDDDDDDDD','zustimmung','Fr. D','stellv_schulleitung',true,true,'weiss_nicht',null,'schulleitung-zustimmung-v2-2026-12-02',false)->>'verein_status' = 'gremien_in_klaerung', 'D: weiß nicht → gremien_in_klaerung');
select pg_temp.pruefe(public.fv_schulleitung_entscheiden('tokenEEEEEEEEEEEEEEEEEEEEEE','zustimmung','Hr. E','schulleitung',true,true,'ja','  Schulkonferenz  ','schulleitung-zustimmung-v2-2026-12-02',false)->>'verein_status' = 'gremien_in_klaerung', 'E: ja → gremien_in_klaerung');
select pg_temp.pruefe(public.fv_schulleitung_info('tokenEEEEEEEEEEEEEEEEEEEEEE')->>'gremien_details' = 'Schulkonferenz', 'E: Details getrimmt gespeichert');
select pg_temp.pruefe(public.fv_schulleitung_info('tokenCCCCCCCCCCCCCCCCCCCCCC')->>'gremien_details' is null, 'C: Details bei nein verworfen');
select pg_temp.fehler($$select public.fv_admin_gremien_geklaert('00000000-0000-0000-0000-000000000000','x')$$, 'permission denied');
select pg_temp.fehler($$select public.fv_schulleitung_bestaetigung_vorbereiten(repeat('a',64),'entscheidung')$$, 'permission denied');
commit;

-- ===== authenticated: Pilot =====
begin;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
select pg_temp.pruefe((public.get_my_foerderverein()->'verein'->>'status') = 'zustimmung_liegt_vor', 'Dashboard C: zustimmung_liegt_vor');
select pg_temp.pruefe((public.get_my_foerderverein()->'schulleitung'->>'gremien_antwort') = 'nein', 'Dashboard C: gremien_antwort');
select pg_temp.pruefe((public.get_my_foerderverein()->>'schulleitung_version_aktuell') = 'schulleitung-zustimmung-v2-2026-12-02', 'Dashboard: Version Schulleitung');
select pg_temp.pruefe(public.fv_pilot_annehmen('pilotvereinbarung-entwurf-v0-2026-12-02', true)->>'verein_status' = 'aktiv', 'C: Pilot → aktiv');
select pg_temp.pruefe(char_length(public.get_my_foerderverein()->>'einladungscode') = 8, 'C: Kurzcode 8 Zeichen');
select pg_temp.fehler($$select gremien_geklaert_notiz from public.schulleitung_zustimmungen$$, 'permission denied');
select pg_temp.pruefe((select count(*) from public.schulleitung_zustimmungen) = 1, 'RLS: nur eigene Zustimmung sichtbar');
commit;
begin;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000d1';
select pg_temp.pruefe(public.fv_pilot_annehmen('pilotvereinbarung-entwurf-v0-2026-12-02', true)->>'verein_status' = 'gremien_in_klaerung', 'D: Pilot bei offenen Gremien → bleibt gremien_in_klaerung');
select pg_temp.pruefe(public.get_my_foerderverein()->>'einladungscode' is null, 'D: kein Code solange Gremien offen');
select pg_temp.fehler($$select public.fv_admin_gremien_geklaert('00000000-0000-0000-0000-000000000000','x')$$, 'permission denied');
commit;

-- Kurzcode: Schüler-Einladung (anon), Normalisierung
select code as kc from public.foerderverein_einladungscodes where foerderverein_id = :'fc' \gset
begin;
set local role anon;
select pg_temp.pruefe((public.fv_schueler_einladung_info(:'kc')->>'gueltig')::boolean, 'Code gültig');
select pg_temp.pruefe((public.fv_schueler_einladung_info(lower(left(:'kc',4)) || '-' || lower(right(:'kc',4)))->>'gueltig')::boolean, 'Code klein + Bindestrich gültig');
select pg_temp.pruefe((public.fv_schueler_einladung_info(' ' || left(:'kc',4) || ' ' || right(:'kc',4) || ' ')->>'gueltig')::boolean, 'Code mit Leerzeichen gültig');
select pg_temp.pruefe(not (public.fv_schueler_einladung_info('ABCDEFGH')->>'gueltig')::boolean, 'Code mit B/G ungültig');
select pg_temp.pruefe(not (public.fv_schueler_einladung_info('')->>'gueltig')::boolean, 'leerer Code ungültig');
commit;
select pg_temp.pruefe((select bool_and(code ~ '^[ACDEFHJKMNPQRTUVWXY34679]{8}$') from (select public.edufy_fv_neuer_code() code from generate_series(1,2000)) t), '2000 Kurzcodes im Alphabet');
select pg_temp.pruefe((select count(distinct c) = 24 from (select substr(public.edufy_fv_neuer_code(), 1, 1) c from generate_series(1,3000)) t), 'alle 24 Zeichen kommen vor');

-- ===== service_role: Gremien geklärt, Bestätigungsmail =====
begin;
set local role service_role;
select pg_temp.fehler($$select public.fv_admin_gremien_geklaert('$$ || :'zd' || $$', '  ')$$, 'EDUFY:PFLICHTFELD');
select pg_temp.pruefe(public.fv_admin_gremien_geklaert(:'zd', 'Schulkonferenz am 12.01. zugestimmt')->>'verein_status' = 'aktiv', 'D: geklärt + Pilot → aktiv');
select pg_temp.pruefe(public.fv_admin_gremien_geklaert(:'zd', 'nochmal')->>'verein_status' = 'aktiv', 'D: idempotent');
select pg_temp.pruefe((select gremien_geklaert_notiz from public.schulleitung_zustimmungen where id = :'zd') = 'Schulkonferenz am 12.01. zugestimmt', 'D: Notiz nicht überschrieben');
select pg_temp.pruefe(public.fv_admin_gremien_geklaert(:'ze', 'Schulträger informiert')->>'verein_status' = 'zustimmung_liegt_vor', 'E: geklärt ohne Pilot → zustimmung_liegt_vor');
select pg_temp.pruefe((public.fv_schulleitung_bestaetigung_vorbereiten(public.edufy_fv_token_hash('tokenCCCCCCCCCCCCCCCCCCCCCC'), 'entscheidung')->>'senden')::boolean, 'Bestätigung C: erste Mail');
select pg_temp.pruefe(not (public.fv_schulleitung_bestaetigung_vorbereiten(public.edufy_fv_token_hash('tokenCCCCCCCCCCCCCCCCCCCCCC'), 'entscheidung')->>'senden')::boolean, 'Bestätigung C: keine zweite Mail');
select pg_temp.pruefe(public.fv_mail_ergebnis('schulleitung_bestaetigung', :'zc', false)->>'ok' = 'true', 'Mail fehlgeschlagen gemeldet');
select pg_temp.pruefe((public.fv_schulleitung_bestaetigung_vorbereiten(public.edufy_fv_token_hash('tokenCCCCCCCCCCCCCCCCCCCCCC'), 'entscheidung')->>'senden')::boolean, 'Bestätigung C: nach Fehlschlag erneut möglich');
select pg_temp.fehler($$select public.fv_schulleitung_bestaetigung_vorbereiten(public.edufy_fv_token_hash('tokenCCCCCCCCCCCCCCCCCCCCCC'), 'widerruf')$$, 'EDUFY:NOCH_NICHT_ENTSCHIEDEN');
select pg_temp.fehler($$select public.fv_schulleitung_bestaetigung_vorbereiten(public.edufy_fv_token_hash('gibtsnichtgibtsnichtgibtsnicht'), 'entscheidung')$$, 'EDUFY:TOKEN_UNGUELTIG');
select pg_temp.fehler($$select public.fv_schulleitung_bestaetigung_vorbereiten('xyz', 'entscheidung')$$, 'EDUFY:TOKEN_UNGUELTIG');
select pg_temp.pruefe((public.fv_schulleitung_bestaetigung_vorbereiten(public.edufy_fv_token_hash('tokenEEEEEEEEEEEEEEEEEEEEEE'), 'entscheidung')->>'gremien_antwort') = 'ja', 'Bestätigung E enthält Gremien-Antwort');
commit;

-- ===== Widerruf =====
begin;
set local role anon;
select pg_temp.pruefe(public.fv_schulleitung_widerrufen('tokenEEEEEEEEEEEEEEEEEEEEEE', 'Hr. E')->>'zustand' = 'widerrufen', 'E widerrufen');
select pg_temp.pruefe(public.fv_schulleitung_widerrufen('tokenCCCCCCCCCCCCCCCCCCCCCC', 'Dr. K')->>'zustand' = 'widerrufen', 'C widerrufen');
commit;
select pg_temp.pruefe(pg_temp.status(:'fe') = 'registriert', 'E: zustimmung_liegt_vor + Widerruf → registriert');
select pg_temp.pruefe(pg_temp.status(:'fc') = 'pausiert', 'C: aktiv + Widerruf → pausiert');
begin;
set local role service_role;
select pg_temp.pruefe((public.fv_schulleitung_bestaetigung_vorbereiten(public.edufy_fv_token_hash('tokenCCCCCCCCCCCCCCCCCCCCCC'), 'widerruf')->>'senden')::boolean, 'Widerrufsbestätigung C');
select pg_temp.pruefe(not (public.fv_schulleitung_bestaetigung_vorbereiten(public.edufy_fv_token_hash('tokenCCCCCCCCCCCCCCCCCCCCCC'), 'widerruf')->>'senden')::boolean, 'Widerrufsbestätigung C nur einmal');
select pg_temp.fehler($$select public.fv_admin_gremien_geklaert('$$ || :'ze' || $$', 'x')$$, 'EDUFY:KEINE_ZUSTIMMUNG');
commit;

-- ===== Ablehnung =====
select pg_temp.verein('00000000-0000-0000-0000-0000000000f1', 'f', '50004') as ff \gset
select pg_temp.anfrage('00000000-0000-0000-0000-0000000000f1', 'tokenFFFFFFFFFFFFFFFFFFFFFF') as zf \gset
begin;
set local role anon;
select pg_temp.pruefe(public.fv_schulleitung_entscheiden('tokenFFFFFFFFFFFFFFFFFFFFFF','ablehnung','Fr. F','schulleitung',true,null,null,null,'schulleitung-zustimmung-v2-2026-12-02',null)->>'verein_status' = 'registriert', 'F: Ablehnung ohne Gremienangabe → registriert');
commit;
select pg_temp.pruefe((select gremien_antwort is null and kenntnis_beteiligung_bestaetigt = false from public.schulleitung_zustimmungen where id = :'zf'), 'F: Ablehnung speichert keine Gremien');

-- Constraint: Zustimmung ohne Gremienangabe direkt geht nicht
select pg_temp.fehler($$update public.schulleitung_zustimmungen set entscheidung = 'zustimmung', kenntnis_beteiligung_bestaetigt = true, gremien_bestaetigt = null, gremien_antwort = null where id = '$$ || :'zf' || $$'$$, 'schulleitung_zustimmung_inhalt');
select pg_temp.fehler($$update public.foerdervereine set status = 'quatsch' where id = '$$ || :'ff' || $$'$$, 'foerdervereine_status_check');

-- Aufräumen läuft (Probelauf + echt)
select pg_temp.pruefe((public.foerderverein_aufraeumen(true)->>'probelauf')::boolean, 'Aufräumen Probelauf');
update public.foerdervereine set status = 'gremien_in_klaerung' where id = :'ff';
select pg_temp.pruefe((public.foerderverein_aufraeumen(false)->>'status_zurueckgesetzt')::int >= 1, 'Aufräumen: gremien_in_klaerung ohne Zustimmung zurückgesetzt');
select pg_temp.pruefe(pg_temp.status(:'ff') = 'registriert', 'F wieder registriert');
-- Einladung Ansprechperson: volle Adresse nur bei offener Einladung
select (public.fv_einladung_vorbereiten('00000000-0000-0000-0000-0000000000d1', 'Petra@Example.org', public.edufy_fv_token_hash('einladungPPPPPPPPPPPPPPPPPP'), 'm')->>'id') as eid \gset
begin;
set local role anon;
select pg_temp.pruefe(public.fv_einladung_info('einladungPPPPPPPPPPPPPPPPPP')->>'email' = 'petra@example.org', 'Einladung offen: Adresse zum Vorausfüllen');
select pg_temp.pruefe(public.fv_einladung_info('einladungPPPPPPPPPPPPPPPPPP')->>'email_maskiert' = 'p***@example.org', 'Einladung: maskierte Adresse');
commit;
update public.foerderverein_einladungen set ablauf_am = now() - interval '1 day' where id = :'eid';
begin;
set local role anon;
select pg_temp.pruefe(public.fv_einladung_info('einladungPPPPPPPPPPPPPPPPPP')->>'email' is null, 'Einladung abgelaufen: keine Adresse');
commit;

-- ---------- Auswertung ----------
\pset tuples_only on
\pset format unaligned
select 'FEHLGESCHLAGEN ' || name || ': ist=' || coalesce(ist, 'NULL') from t.erg where not ok order by nr;
select 'ERGEBNIS ' || count(*) filter (where ok) || ' ' || count(*) filter (where not ok) from t.erg;
