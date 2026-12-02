-- Schüler-Löschroutinen (S-009): Aufräumen mit manipulierten Zeitstempeln, Rechte. Quelle: QA-Scratchpad s009/s009_tests.sql
\set ON_ERROR_STOP 1
-- S-009 Löschroutinen – Tests mit manipulierten Zeitstempeln
create schema if not exists t;
create or replace function t.als(p_role text, p_uid uuid, p_sql text) returns text language plpgsql as $$
declare r text;
begin
  perform set_config('request.jwt.claim.sub', coalesce(p_uid::text, ''), true);
  execute format('set local role %I', p_role);
  begin
    if lower(ltrim(p_sql)) like 'select%' or lower(ltrim(p_sql)) like 'with%' or lower(p_sql) like '%returning%' then
      execute p_sql into r;
    else
      execute p_sql;
    end if;
  exception when others then
    r := 'ERR:' || sqlerrm;
  end;
  reset role;
  return coalesce(r, 'OK');
end $$;
create table if not exists t.erg (nr serial, name text, ok boolean, ist text);
create or replace function t.pruef(p_name text, p_ist text, p_soll text) returns void language plpgsql as $$
begin
  insert into t.erg (name, ok, ist) values (p_name, coalesce(p_ist, 'NULL') like p_soll, coalesce(p_ist, 'NULL'));
end $$;
create or replace function t.u(n int) returns uuid language sql immutable as $$ select ('00000000-0000-0000-0009-' || lpad(n::text, 12, '0'))::uuid $$;
-- Schülerkonto direkt anlegen (Alter in sicheren Jahren ≥ p_alter)
create or replace function t.schueler(n int, p_alter int, p_status text,
                                      p_aktiv timestamptz, p_warn timestamptz default null,
                                      p_login timestamptz default null, p_angelegt timestamptz default null)
returns void language plpgsql as $$
begin
  insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at, last_sign_in_at, created_at)
  values (t.u(n), 'kind' || n || '@x.de', '{"rolle":"schueler"}', now() - interval '3 years', p_login,
          coalesce(p_angelegt, now() - interval '3 years'));
  insert into public.student_profiles (id, vorname, geburtsjahr, geburtsmonat, klassenstufe, schulform,
                                       status, letzte_aktivitaet_am, loeschwarnung_gesendet_am, created_at)
  values (t.u(n), 'Kind' || n, extract(year from now())::int - p_alter - 1, 1, 8, 'gymnasium',
          p_status, p_aktiv, p_warn, coalesce(p_angelegt, now() - interval '3 years'));
end $$;

-- ===================== 1) Eltern-Adressen (7 Tage) =====================
select t.schueler(1, 13, 'wartet_auf_eltern', now());
-- a1: ersetzt vor 8 Tagen (Adresse + Token → weg)
insert into public.parental_consents (id, student_id, eltern_email, token_hash, angefragt_am, mail_gesendet_am, ablauf_am, ersetzt_am)
values (t.u(101), t.u(1), 'alt1@x.de', public.edufy_token_hash('TOKEN-A1-xxxxxxxxxxxxxxxxxxxxx'), now() - interval '20 days', now() - interval '20 days', now() - interval '6 days', now() - interval '8 days');
-- a2: ersetzt vor 6 Tagen (bleibt)
insert into public.parental_consents (id, student_id, eltern_email, token_hash, angefragt_am, mail_gesendet_am, ablauf_am, ersetzt_am)
values (t.u(102), t.u(1), 'alt2@x.de', public.edufy_token_hash('TOKEN-A2-xxxxxxxxxxxxxxxxxxxxx'), now() - interval '10 days', now() - interval '10 days', now() + interval '4 days', now() - interval '6 days');
-- a3: Versand fehlgeschlagen vor 8 Tagen (Token schon null)
insert into public.parental_consents (id, student_id, eltern_email, angefragt_am, versand_fehlgeschlagen_am, ersetzt_am, ablauf_am)
values (t.u(103), t.u(1), 'falsch@x.de', now() - interval '9 days', now() - interval '8 days', now() - interval '8 days', now() + interval '5 days');
-- a4: neueste Anfrage, nur abgelaufen vor 8 Tagen (Adresse weg, Link bleibt zum Ablehnen)
insert into public.parental_consents (id, student_id, eltern_email, token_hash, angefragt_am, mail_gesendet_am, ablauf_am)
values (t.u(104), t.u(1), 'mama1@x.de', public.edufy_token_hash('TOKEN-A4-xxxxxxxxxxxxxxxxxxxxx'), now() - interval '22 days', now() - interval '22 days', now() - interval '8 days');
-- a5: anderes Konto, abgelaufen vor 6 Tagen (bleibt)
select t.schueler(2, 13, 'wartet_auf_eltern', now());
insert into public.parental_consents (id, student_id, eltern_email, token_hash, angefragt_am, mail_gesendet_am, ablauf_am)
values (t.u(105), t.u(2), 'mama2@x.de', public.edufy_token_hash('TOKEN-A5-xxxxxxxxxxxxxxxxxxxxx'), now() - interval '20 days', now() - interval '20 days', now() - interval '6 days');
-- a6: erteilte Freigabe, lange abgelaufen (Nachweis bleibt)
select t.schueler(3, 13, 'aktiv', now());
insert into public.parental_consents (id, student_id, eltern_email, token_hash, angefragt_am, mail_gesendet_am, ablauf_am, bestaetigt_am, eltern_name, sorgeberechtigt_bestaetigt)
values (t.u(106), t.u(3), 'papa3@x.de', public.edufy_token_hash('TOKEN-A6-xxxxxxxxxxxxxxxxxxxxx'), now() - interval '200 days', now() - interval '200 days', now() - interval '186 days', now() - interval '199 days', 'Papa Drei', true);
-- a7: Anfrage aus der Registrierung, noch nie verschickt (bleibt)
select t.schueler(4, 13, 'wartet_auf_eltern', now());
insert into public.parental_consents (id, student_id, eltern_email, angefragt_am)
values (t.u(107), t.u(4), 'mama4@x.de', now() - interval '30 days');

select t.pruef('adr_dry', t.als('service_role', null, 'select public.schueler_aufraeumen_eltern_adressen(true)::text'), '3');
select t.pruef('adr_dry_aendert_nichts', (select count(*)::text from public.parental_consents where eltern_email is null), '0');
select t.pruef('adr_lauf', t.als('service_role', null, 'select public.schueler_aufraeumen_eltern_adressen(false)::text'), '3');
select t.pruef('adr_lauf2_idempotent', t.als('service_role', null, 'select public.schueler_aufraeumen_eltern_adressen()::text'), '0');
select t.pruef('adr_a1', (select coalesce(eltern_email, 'null') || '/' || coalesce(token_hash, 'null') from public.parental_consents where id = t.u(101)), 'null/null');
select t.pruef('adr_a2_bleibt', (select eltern_email || '/' || (token_hash is not null) from public.parental_consents where id = t.u(102)), 'alt2@x.de/true');
select t.pruef('adr_a3', (select coalesce(eltern_email, 'null') from public.parental_consents where id = t.u(103)), 'null');
select t.pruef('adr_a4_adresse_weg_link_bleibt', (select coalesce(eltern_email, 'null') || '/' || (token_hash is not null) from public.parental_consents where id = t.u(104)), 'null/true');
select t.pruef('adr_a5_bleibt', (select eltern_email from public.parental_consents where id = t.u(105)), 'mama2@x.de');
select t.pruef('adr_a6_nachweis_bleibt', (select eltern_email || '/' || (token_hash is not null) from public.parental_consents where id = t.u(106)), 'papa3@x.de/true');
select t.pruef('adr_a7_bleibt', (select eltern_email from public.parental_consents where id = t.u(107)), 'mama4@x.de');
-- Eltern können nach dem Löschen der Adresse weiter ablehnen (Link a4)
select t.pruef('adr_a4_ablehnen_moeglich', t.als('anon', null, $q$select (public.get_parental_consent_info('TOKEN-A4-xxxxxxxxxxxxxxxxxxxxx')->'aktionen'->>'ablehnen')$q$), 'true');
select t.pruef('adr_a1_link_tot', t.als('anon', null, $q$select public.get_parental_consent_info('TOKEN-A1-xxxxxxxxxxxxxxxxxxxxx')::text$q$), 'ERR:EDUFY:TOKEN_UNGUELTIG%');
-- Dashboard: Zustand adresse_geloescht, keine Adresse
select t.pruef('adr_dashboard', t.als('authenticated', t.u(1), $q$select (public.get_my_student_account()->'eltern')::text$q$), '%"zustand": "adresse_geloescht"%');
select t.pruef('adr_dashboard_null', t.als('authenticated', t.u(1), $q$select coalesce(public.get_my_student_account()->'eltern'->>'eltern_email', 'null')$q$), 'null');
-- Erneut senden ohne Adresse → ELTERN_EMAIL_FEHLT; mit neuer Adresse geht es
select t.pruef('adr_resend_ohne', t.als('service_role', null, format($q$select public.schueler_eltern_mail_vorbereiten(%L, repeat('c',64), null, 'v')::text$q$, t.u(1))), 'ERR:EDUFY:ELTERN_EMAIL_FEHLT%');
select t.pruef('adr_resend_neu', t.als('service_role', null, format($q$select public.schueler_eltern_mail_vorbereiten(%L, repeat('c',64), 'mama-neu@x.de', 'v')->>'eltern_email'$q$, t.u(1))), 'mama-neu@x.de');

-- ===================== 2) token_hash ab 16 =====================
select t.schueler(5, 16, 'aktiv', now());
insert into public.parental_consents (id, student_id, eltern_email, token_hash, angefragt_am, mail_gesendet_am, ablauf_am, bestaetigt_am, eltern_name, sorgeberechtigt_bestaetigt)
values (t.u(108), t.u(5), 'mama5@x.de', public.edufy_token_hash('TOKEN-T5-xxxxxxxxxxxxxxxxxxxxx'), now() - interval '2 years', now() - interval '2 years', now() - interval '2 years', now() - interval '2 years', 'Mama Fünf', true);
select t.schueler(6, 16, 'wartet_auf_eltern', now());
insert into public.parental_consents (id, student_id, eltern_email, token_hash, angefragt_am, mail_gesendet_am, ablauf_am)
values (t.u(109), t.u(6), 'mama6@x.de', public.edufy_token_hash('TOKEN-T6-xxxxxxxxxxxxxxxxxxxxx'), now() - interval '2 days', now() - interval '2 days', now() + interval '12 days');
select t.pruef('t16_dry', t.als('service_role', null, 'select public.schueler_aufraeumen_token_ab_16(true)::text'), '1');
select t.pruef('t16_lauf', t.als('service_role', null, 'select public.schueler_aufraeumen_token_ab_16()::text'), '1');
select t.pruef('t16_lauf2', t.als('service_role', null, 'select public.schueler_aufraeumen_token_ab_16()::text'), '0');
select t.pruef('t16_bestaetigt_null', (select coalesce(token_hash, 'null') || '/' || eltern_email from public.parental_consents where id = t.u(108)), 'null/mama5@x.de');
select t.pruef('t16_unter16_bleibt', (select (token_hash is not null)::text from public.parental_consents where id = t.u(106)), 'true');
select t.pruef('t16_offen_bleibt', (select (token_hash is not null)::text from public.parental_consents where id = t.u(109)), 'true');

-- ===================== 3) Nachweise bis aufbewahren_bis =====================
insert into public.parental_consent_nachweise (konto_ref, consent_ref, eltern_name, eltern_email, sorgeberechtigt_bestaetigt, bestaetigt_am, konto_geloescht_am, loeschgrund, aufbewahren_bis) values
 (t.u(901), t.u(911), 'A', 'a@x.de', true, now() - interval '4 years', now() - interval '4 years', 'konto_selbst', (now() at time zone 'Europe/Berlin')::date - 1),
 (t.u(902), t.u(912), 'B', 'b@x.de', true, now() - interval '4 years', now() - interval '4 years', 'konto_selbst', (now() at time zone 'Europe/Berlin')::date),
 (t.u(903), t.u(913), 'C', 'c@x.de', true, now() - interval '1 year', now() - interval '1 year', 'widerruf_eltern', (now() at time zone 'Europe/Berlin')::date + 400);
select t.pruef('nw_dry', t.als('service_role', null, 'select public.schueler_aufraeumen_nachweise(true)::text'), '1');
select t.pruef('nw_lauf', t.als('service_role', null, 'select public.schueler_aufraeumen_nachweise()::text'), '1');
select t.pruef('nw_lauf2', t.als('service_role', null, 'select public.schueler_aufraeumen_nachweise()::text'), '0');
select t.pruef('nw_rest', (select string_agg(eltern_name, ',' order by eltern_name) from public.parental_consent_nachweise where konto_ref in (t.u(901), t.u(902), t.u(903))), 'B,C');

-- ===================== 4) Sperrliste nach gesperrt_bis =====================
insert into public.parental_email_sperrliste (email_hash, gesperrt_am, gesperrt_bis) values
 (public.edufy_email_hash('alt-gesperrt@x.de'), now() - interval '13 months', now() - interval '1 minute'),
 (public.edufy_email_hash('neu-gesperrt@x.de'), now() - interval '1 month', now() + interval '11 months');
select t.pruef('sp_dry', t.als('service_role', null, 'select public.schueler_aufraeumen_sperrliste(true)::text'), '1');
select t.pruef('sp_lauf', t.als('service_role', null, 'select public.schueler_aufraeumen_sperrliste()::text'), '1');
select t.pruef('sp_lauf2', t.als('service_role', null, 'select public.schueler_aufraeumen_sperrliste()::text'), '0');
select t.pruef('sp_rest', (select public.edufy_eltern_email_gesperrt('alt-gesperrt@x.de')::text || '/' || public.edufy_eltern_email_gesperrt('neu-gesperrt@x.de')::text), 'false/true');

-- ===================== 5) Unbestätigte Schülerkonten (7 Tage) =====================
insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at, created_at) values
 (t.u(201), 'unb8@x.de', '{"rolle":"schueler","registrierung":{"eltern_email":"e@x.de"}}', null, now() - interval '8 days'),
 (t.u(202), 'unb6@x.de', '{"rolle":"schueler"}', null, now() - interval '6 days'),
 (t.u(203), 'best8@x.de', '{"rolle":"schueler"}', now() - interval '8 days', now() - interval '8 days'),
 (t.u(204), 'fv8@x.de', '{"rolle":"foerderverein"}', null, now() - interval '8 days'),
 (t.u(205), 'ohne8@x.de', '{}', null, now() - interval '8 days');
select t.pruef('unb_dry', t.als('service_role', null, 'select public.schueler_aufraeumen_unbestaetigt(true)::text'), '1');
select t.pruef('unb_lauf', t.als('service_role', null, 'select public.schueler_aufraeumen_unbestaetigt()::text'), '1');
select t.pruef('unb_lauf2', t.als('service_role', null, 'select public.schueler_aufraeumen_unbestaetigt()::text'), '0');
select t.pruef('unb_rest', (select string_agg(email, ',' order by email) from auth.users where id in (t.u(201), t.u(202), t.u(203), t.u(204), t.u(205))), 'best8@x.de,fv8@x.de,ohne8@x.de,unb6@x.de');

-- ===================== 6) Vorwarnung (24 Monate − 30 Tage) =====================
select t.schueler(10, 17, 'aktiv', now() - interval '24 months' + interval '29 days');           -- warnfällig (1 Tag drüber)
select t.schueler(11, 17, 'aktiv', now() - interval '24 months' + interval '31 days');           -- noch nicht
select t.schueler(12, 17, 'aktiv', null, null, null, now() - interval '24 months' + interval '20 days'); -- Altbestand ohne Aktivität: created_at zählt
select t.schueler(13, 17, 'aktiv', now() - interval '25 months', null, now() - interval '1 day'); -- Login laut Auth vor 1 Tag → nicht
select t.pruef('w_zaehlen', t.als('service_role', null, $q$select public.schueler_loeschwarnung_kandidaten(200, true)::text$q$), '{"anzahl": 2, "kandidaten": []}');
select t.pruef('w_liste', t.als('service_role', null, $q$select (select string_agg(e->>'vorname' || ':' || (e->>'email'), ',' order by e->>'vorname') from jsonb_array_elements(public.schueler_loeschwarnung_kandidaten(200, false)->'kandidaten') e)$q$), 'Kind10:kind10@x.de,Kind12:kind12@x.de');
select t.pruef('w_loeschung_ab', t.als('service_role', null, format($q$select ((select (e->>'loeschung_ab')::timestamptz from jsonb_array_elements(public.schueler_loeschwarnung_kandidaten(200, false)->'kandidaten') e where e->>'id' = %L) between now() + interval '30 days' - interval '1 minute' and now() + interval '30 days' + interval '1 minute')::text$q$, t.u(10))), 'true');
select t.pruef('w_limit', t.als('service_role', null, $q$select jsonb_array_length(public.schueler_loeschwarnung_kandidaten(1, false)->'kandidaten')::text$q$), '1');
select t.pruef('w_gesendet', t.als('service_role', null, format('select public.schueler_loeschwarnung_gesendet(%L)::text', t.u(10))), '1');
select t.pruef('w_gesendet2_idempotent', t.als('service_role', null, format('select public.schueler_loeschwarnung_gesendet(%L)::text', t.u(10))), '0');
select t.pruef('w_gesendet_nicht_faellig', t.als('service_role', null, format('select public.schueler_loeschwarnung_gesendet(%L)::text', t.u(11))), '0');
select t.pruef('w_danach_nur_12', t.als('service_role', null, $q$select public.schueler_loeschwarnung_kandidaten(200, true)->>'anzahl'$q$), '1');
select t.pruef('w_frisch_nicht_loeschen', t.als('service_role', null, 'select public.schueler_aufraeumen_inaktiv(true)::text'), '0');
-- Anmeldung setzt die Warnung zurück
select t.pruef('w_reset_anmeldung', t.als('authenticated', t.u(10), $q$select public.get_my_student_account()->>'vorname'$q$), 'Kind10');
select t.pruef('w_reset_spalte', (select coalesce(loeschwarnung_gesendet_am::text, 'null') || '/' || (letzte_aktivitaet_am > now() - interval '1 minute') from public.student_profiles where id = t.u(10)), 'null/true');

-- ===================== 7) Inaktive Konten löschen (24 Monate) =====================
select t.schueler(20, 17, 'aktiv', now() - interval '25 months', now() - interval '31 days');    -- löschen
select t.schueler(21, 17, 'aktiv', now() - interval '25 months', now() - interval '29 days');    -- Warnung zu frisch
select t.schueler(22, 17, 'aktiv', now() - interval '25 months');                                  -- nie gewarnt
select t.schueler(23, 17, 'aktiv', now() - interval '25 months', now() - interval '31 days', now() - interval '2 days'); -- danach angemeldet
select t.schueler(24, 17, 'aktiv', now() - interval '25 months', now() - interval '26 months');  -- Warnung älter als Aktivität
select t.schueler(25, 13, 'wartet_auf_eltern', now() - interval '25 months', now() - interval '40 days'); -- wartendes Konto: auch löschen
select t.schueler(26, 17, 'aktiv', now() - interval '23 months' - interval '20 days', now() - interval '40 days'); -- Warnung alt, aber < 24 Monate inaktiv
insert into public.parental_consents (id, student_id, eltern_email, token_hash, angefragt_am, mail_gesendet_am, ablauf_am, bestaetigt_am, eltern_name, sorgeberechtigt_bestaetigt, text_version)
values (t.u(120), t.u(20), 'mama20@x.de', null, now() - interval '4 years', now() - interval '4 years', now() - interval '4 years', now() - interval '4 years', 'Mama Zwanzig', true, 'v1');
insert into public.student_plans (student_id, titel, weg_id) values (t.u(20), 'Plan', 'esa-ausbildung');
insert into public.student_favorites (student_id, typ, ref_id) values (t.u(20), 'beruf', 'koch');
select t.pruef('ia_dry', t.als('service_role', null, 'select public.schueler_aufraeumen_inaktiv(true)::text'), '2');
select t.pruef('ia_dry_aendert_nichts', (select count(*)::text from auth.users where id in (t.u(20), t.u(25))), '2');
select t.pruef('ia_lauf', t.als('service_role', null, 'select public.schueler_aufraeumen_inaktiv()::text'), '2');
select t.pruef('ia_lauf2', t.als('service_role', null, 'select public.schueler_aufraeumen_inaktiv()::text'), '0');
select t.pruef('ia_geloescht', (select count(*)::text from auth.users where id in (t.u(20), t.u(25))) || (select count(*)::text from public.student_profiles where id = t.u(20)) || (select count(*)::text from public.student_plans where student_id = t.u(20)) || (select count(*)::text from public.student_favorites where student_id = t.u(20)) || (select count(*)::text from public.parental_consents where student_id = t.u(20)), '00000');
select t.pruef('ia_bleiben', (select string_agg(vorname, ',' order by vorname) from public.student_profiles where id in (t.u(21), t.u(22), t.u(23), t.u(24), t.u(26))), 'Kind21,Kind22,Kind23,Kind24,Kind26');
select t.pruef('ia_nachweis', (select loeschgrund || '/' || kind_informiert || '/' || eltern_name || '/' || (aufbewahren_bis = make_date(extract(year from now())::int + 3, 12, 31)) from public.parental_consent_nachweise where konto_ref = t.u(20)), 'inaktivitaet/true/Mama Zwanzig/true');
-- Nie gewarnt / Warnung veraltet → bekommen jetzt eine Warnung
select t.pruef('ia_warnung_noetig', t.als('service_role', null, $q$select (select string_agg(e->>'vorname', ',' order by e->>'vorname') from jsonb_array_elements(public.schueler_loeschwarnung_kandidaten(200, false)->'kandidaten') e)$q$), 'Kind12,Kind22,Kind24');

-- ===================== 8) Protokoll =====================
select t.pruef('pr_schreiben', t.als('service_role', null, $q$select (public.betrieb_protokoll_schreiben('schueler', true, '{"eltern_adressen": 3, "inaktiv_geloescht": 0}', array['MAIL_NICHT_KONFIGURIERT'], 120) > 0)::text$q$), 'true');
select t.pruef('pr_leere_fehler_null', (select coalesce(array_length(fehler, 1)::text, 'null') from public.betrieb_protokoll order by id desc limit 1), '1');
select t.pruef('pr_keine_texte', t.als('service_role', null, $q$select public.betrieb_protokoll_schreiben('schueler', false, '{"email": "kind@x.de"}', null, 1)::text$q$), 'ERR:EDUFY:PROTOKOLL_UNGUELTIG%');
select t.pruef('pr_keine_adresse_im_code', t.als('service_role', null, $q$select public.betrieb_protokoll_schreiben('schueler', false, '{"a": 1}', array['kind@x.de'], 1)::text$q$), 'ERR:EDUFY:PROTOKOLL_UNGUELTIG%');
select t.pruef('pr_direkt_check', t.als('service_role', null, $q$insert into public.betrieb_protokoll (bereich, zaehler) values ('schueler', '{"vorname": "Lena"}') returning id::text$q$), 'ERR:%betrieb_protokoll_zaehler_check%');
select t.pruef('pr_anon', t.als('anon', null, 'select count(*)::text from public.betrieb_protokoll'), 'ERR:%permission denied%');
select t.pruef('pr_auth', t.als('authenticated', t.u(21), 'select count(*)::text from public.betrieb_protokoll'), 'ERR:%permission denied%');
select t.pruef('pr_auth_insert', t.als('authenticated', t.u(21), $q$insert into public.betrieb_protokoll (bereich) values ('schueler')$q$), 'ERR:%permission denied%');
select t.pruef('pr_auth_rpc', t.als('authenticated', t.u(21), $q$select public.betrieb_protokoll_schreiben('schueler', false, '{}', null, 1)::text$q$), 'ERR:%permission denied%');
insert into public.betrieb_protokoll (lauf_am, bereich, zaehler) values (now() - interval '14 months', 'schueler', '{}'), (now() - interval '12 months', 'schueler', '{}');
select t.pruef('pr_alt_dry', t.als('service_role', null, 'select public.schueler_aufraeumen_protokoll(true)::text'), '1');
select t.pruef('pr_alt_lauf', t.als('service_role', null, 'select public.schueler_aufraeumen_protokoll()::text'), '1');
select t.pruef('pr_alt_lauf2', t.als('service_role', null, 'select public.schueler_aufraeumen_protokoll()::text'), '0');
select t.pruef('pr_rls_an', (select relrowsecurity::text from pg_class where oid = 'public.betrieb_protokoll'::regclass), 'true');
select t.pruef('pr_policies', (select string_agg(policyname || ':' || array_to_string(roles, '+'), ',' order by policyname) from pg_policies where tablename = 'betrieb_protokoll'), 'betrieb_protokoll_kein_zugriff:anon+authenticated,betrieb_protokoll_service_role:service_role');

-- ===================== 9) Ausführungsrechte =====================
select t.pruef('grants_anon_auth_keine', (select coalesce(string_agg(p.oid::regprocedure::text, ','), 'keine')
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and (p.proname like 'schueler_aufraeumen_%' or p.proname like 'edufy_aufr_%' or p.proname like 'schueler_loeschwarnung_%'
         or p.proname in ('betrieb_protokoll_schreiben', 'edufy_schueler_letzte_aktivitaet', 'edufy_betrieb_nur_zaehler', 'edufy_betrieb_nur_codes'))
    and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute'))), 'keine');
select t.pruef('grants_service_role', (select count(*)::text
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and (p.proname like 'schueler_aufraeumen_%' or p.proname like 'schueler_loeschwarnung_%' or p.proname = 'betrieb_protokoll_schreiben')
    and has_function_privilege('service_role', p.oid, 'execute')), '10');
select t.pruef('grants_kandidaten_intern', (select count(*)::text from pg_proc p where p.proname like 'edufy_aufr_%' and has_function_privilege('service_role', p.oid, 'execute')), '0');
select t.pruef('security_definer', (select count(*)::text from pg_proc p where (p.proname like 'schueler_aufraeumen_%' or p.proname like 'schueler_loeschwarnung_%') and not p.prosecdef), '0');
select t.pruef('anon_aufraeumen', t.als('anon', null, 'select public.schueler_aufraeumen_inaktiv(true)::text'), 'ERR:%permission denied%');
select t.pruef('auth_aufraeumen', t.als('authenticated', t.u(21), 'select public.schueler_aufraeumen_unbestaetigt(false)::text'), 'ERR:%permission denied%');
select t.pruef('auth_kandidaten', t.als('authenticated', t.u(21), 'select public.schueler_loeschwarnung_kandidaten(10, false)::text'), 'ERR:%permission denied%');
select t.pruef('auth_warnung_setzen', t.als('authenticated', t.u(21), format('select public.schueler_loeschwarnung_gesendet(%L)::text', t.u(21))), 'ERR:%permission denied%');
select t.pruef('auth_spalte_warnung', t.als('authenticated', t.u(21), $q$update public.student_profiles set loeschwarnung_gesendet_am = null where id = auth.uid()$q$), 'ERR:%permission denied%');
select t.pruef('auth_spalte_lesen', t.als('authenticated', t.u(21), $q$select coalesce(loeschwarnung_gesendet_am::text, 'null') from public.student_profiles where id = auth.uid()$q$), '20%');

-- ===================== 10) Gesamtlauf zweimal: zweiter Lauf 0 =====================
select t.pruef('gesamt_lauf2', t.als('service_role', null, $q$select concat_ws(',', public.schueler_aufraeumen_eltern_adressen(), public.schueler_aufraeumen_token_ab_16(),
  public.schueler_aufraeumen_nachweise(), public.schueler_aufraeumen_sperrliste(), public.schueler_aufraeumen_unbestaetigt(),
  public.schueler_aufraeumen_inaktiv(), public.schueler_aufraeumen_protokoll())$q$), '0,0,0,0,0,0,0');

-- ===================== 11) Mit Förderverein-Schema: unbestätigtes Konto mit Förderverein-Profil nie löschen =====================
-- (Quelle: s009_fv_tests.sql; dort mit Ersatztabelle, hier mit dem echten Förderverein-Schema)
insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at, created_at) values
 (t.u(301), 'fv-als-schueler@x.de', '{"rolle":"schueler"}', null, now() - interval '9 days'),
 (t.u(302), 'nur-schueler@x.de', '{"rolle":"schueler"}', null, now() - interval '9 days');
set session_replication_role = replica;
insert into public.schools (id, name, schulform, strasse, plz, ort, bundesland) values (t.u(303), 'Testschule S009', 'gymnasium', 'Weg 1', '12345', 'Ort', 'NW');
insert into public.foerdervereine (id, school_id, vereinsname, gemeinnuetzig) values (t.u(304), t.u(303), 'FV S009', true);
insert into public.foerderverein_profiles (id, foerderverein_id, vorname, nachname, funktion, email, vertretung_bestaetigt)
values (t.u(301), t.u(304), 'Fv', 'Person', 'vorsitz', 'fv-als-schueler@x.de', true);
set session_replication_role = origin;
select t.pruef('fv_zweig_dry', t.als('service_role', null, 'select public.schueler_aufraeumen_unbestaetigt(true)::text'), '1');
select t.pruef('fv_zweig_lauf', t.als('service_role', null, 'select public.schueler_aufraeumen_unbestaetigt()::text'), '1');
select t.pruef('fv_zweig_rest', (select string_agg(email, ',') from auth.users where id in (t.u(301), t.u(302))), 'fv-als-schueler@x.de');

-- ---------- Auswertung ----------
\pset tuples_only on
\pset format unaligned
select 'FEHLGESCHLAGEN ' || name || ': ist=' || coalesce(ist, 'NULL') from t.erg where not ok order by nr;
select 'ERGEBNIS ' || count(*) filter (where ok) || ' ' || count(*) filter (where not ok) from t.erg;
