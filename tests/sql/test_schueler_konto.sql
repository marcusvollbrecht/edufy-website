-- Schülerkonto (S-005 u. a.): register_student, Eltern-Freigabe, Sperrliste, Löschen, RLS. Quelle: QA-Scratchpad s009/s005_tests.sql
\set ON_ERROR_STOP 1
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

-- Hilfen: Geburtsjahr/-monat für ein Alter in vollen Jahren (sicher)
create or replace function t.gj(p_alter int) returns int language sql as $$ select extract(year from now())::int - p_alter - 1 $$;

-- Nutzer
insert into auth.users (id, email, raw_user_meta_data) values
 ('00000000-0000-0000-0000-00000000000a', 'kind11@x.de', '{"rolle":"schueler"}'),
 ('00000000-0000-0000-0000-00000000000b', 'kind12@x.de', '{"rolle":"schueler"}'),
 ('00000000-0000-0000-0000-00000000000c', 'jonas@x.de', '{"rolle":"schueler"}'),
 ('00000000-0000-0000-0000-00000000000d', 'lena@x.de', '{"rolle":"schueler"}'),
 ('00000000-0000-0000-0000-00000000000e', 'mia@x.de', '{"rolle":"schueler"}'),
 ('00000000-0000-0000-0000-00000000000f', 'tom@x.de', '{"rolle":"schueler"}');

-- M-1 Mindestalter 12 (alter_max: 11 Jahre alt, Geburtsmonat = nächster Monat → max 11)
select t.pruef('zu_jung_11', t.als('authenticated', '00000000-0000-0000-0000-00000000000a',
  format($q$select public.register_student('Ali', %s, %s, 6, false, 'gymnasium', null, null, 'eltern@x.de', 'v1')::text$q$,
         extract(year from now() + interval '1 month')::int - 12, extract(month from now() + interval '1 month')::int)), 'ERR:EDUFY:ZU_JUNG%');
-- (Monat nach aktuellem → noch 11; bei Dezember Jahr+1 nötig – einfache Variante: 11 Jahre + 6 Monate)
select t.pruef('zu_jung_11b', t.als('authenticated', '00000000-0000-0000-0000-00000000000a',
  format($q$select public.register_student('Ali', %s, 1, 6, false, 'gymnasium', null, null, 'eltern@x.de', 'v1')::text$q$, extract(year from now())::int - 11)), 'ERR:EDUFY:ZU_JUNG%');
select t.pruef('alter_12_ok', t.als('authenticated', '00000000-0000-0000-0000-00000000000b',
  format($q$select public.register_student('Bea', %s, 1, 7, false, 'gymnasium', null, null, 'mama-b@x.de', 'schueler-dsh-v1-2026-11-29')::text$q$, extract(year from now())::int - 12)), '%wartet_auf_eltern%');
select t.pruef('dsh_version_gespeichert', (select datenschutzhinweis_version from public.student_profiles where id='00000000-0000-0000-0000-00000000000b'), 'schueler-dsh-v1-2026-11-29');
-- ab 16, Schule fertig
select t.pruef('jonas_fertig_aktiv', t.als('authenticated', '00000000-0000-0000-0000-00000000000c',
  format($q$select public.register_student('Jonas', %s, 1, 13, true, 'gymnasium', null, null, null, 'v1')::text$q$, t.gj(18))), '%"konto_status": "aktiv"%');
select t.pruef('jonas_klasse_null', coalesce((select klassenstufe::text from public.student_profiles where id='00000000-0000-0000-0000-00000000000c'), 'NULL') || '/' || (select schule_abgeschlossen::text from public.student_profiles where id='00000000-0000-0000-0000-00000000000c'), 'NULL/true');
select t.pruef('jonas_keine_eltern', (select count(*)::text from public.parental_consents where student_id='00000000-0000-0000-0000-00000000000c'), '0');
select t.pruef('neue_schulform', t.als('authenticated', '00000000-0000-0000-0000-00000000000f',
  format($q$select public.register_student('Tom', %s, 1, 11, false, 'fachoberschule', null, null, 'tom-eltern@x.de', 'v1')::text$q$, t.gj(14))), '%angelegt%');
select t.pruef('klasse_fehlt', t.als('authenticated', '00000000-0000-0000-0000-00000000000a',
  format($q$select public.register_student('Ali', %s, 1, null, false, 'gymnasium', null, null, 'e@x.de', 'v1')::text$q$, t.gj(14))), 'ERR:EDUFY:PFLICHTFELD%');
-- Lena 14, Mia 14
select t.pruef('lena_reg', t.als('authenticated', '00000000-0000-0000-0000-00000000000d',
  format($q$select public.register_student('Lena', %s, 3, 9, false, 'realschule', 'RS Nord', '12345', 'mama-l@x.de', 'v1')::text$q$, t.gj(14))), '%angelegt%');
select t.pruef('mia_reg', t.als('authenticated', '00000000-0000-0000-0000-00000000000e',
  format($q$select public.register_student('Mia', %s, 3, 9, false, 'realschule', null, null, 'papa-m@x.de', 'v1')::text$q$, t.gj(14))), '%angelegt%');

-- Statusänderung durch Schüler verboten
select t.pruef('status_update_verboten', t.als('authenticated', '00000000-0000-0000-0000-00000000000d',
  $q$update public.student_profiles set status = 'aktiv' where id = auth.uid()$q$), 'ERR:%permission denied%');
select t.pruef('klasse_update_erlaubt', t.als('authenticated', '00000000-0000-0000-0000-00000000000d',
  $q$update public.student_profiles set klassenstufe = 10 where id = auth.uid()$q$), 'OK');

-- ===== student_plans =====
select t.pruef('plan1', t.als('authenticated', '00000000-0000-0000-0000-00000000000d',
  $q$insert into public.student_plans (titel, weg_id, auswahl, schritte) values ('Plan A', 'msa-ausbildung', '{"schulform":"realschule","klasse":"9","bereich":null}', '[{"titel":"Praktikum suchen","erledigt":false,"faellig_am":"2027-03-01","notiz":"Tierarzt fragen"}]') returning id::text$q$), '________-%');
select t.pruef('plan2', t.als('authenticated', '00000000-0000-0000-0000-00000000000d',
  $q$insert into public.student_plans (titel, weg_id) values ('Plan B', 'msa-fos-studium') returning id::text$q$), '________-%');
select t.pruef('plan3', t.als('authenticated', '00000000-0000-0000-0000-00000000000d',
  $q$insert into public.student_plans (titel, weg_id) values ('Plan C', 'esa-ausbildung') returning id::text$q$), '________-%');
select t.pruef('plan4_limit', t.als('authenticated', '00000000-0000-0000-0000-00000000000d',
  $q$insert into public.student_plans (titel, weg_id) values ('Plan D', 'esa-ausbildung') returning id::text$q$), 'ERR:EDUFY:PLAN_LIMIT%');
select t.pruef('plan_notiz_281', t.als('authenticated', '00000000-0000-0000-0000-00000000000e',
  format($q$insert into public.student_plans (titel, weg_id, schritte) values ('X', 'esa-ausbildung', '[{"titel":"a","erledigt":false,"faellig_am":null,"notiz":"%s"}]')$q$, repeat('x', 281))), 'ERR:%student_plans_schritte_check%');
select t.pruef('plan_notiz_280', t.als('authenticated', '00000000-0000-0000-0000-00000000000e',
  format($q$insert into public.student_plans (titel, weg_id, schritte) values ('X', 'esa-ausbildung', '[{"titel":"a","erledigt":true,"faellig_am":null,"notiz":"%s"}]')$q$, repeat('x', 280))), 'OK');
select t.pruef('plan_datum_ungueltig', t.als('authenticated', '00000000-0000-0000-0000-00000000000e',
  $q$insert into public.student_plans (titel, weg_id, schritte) values ('X', 'esa-ausbildung', '[{"titel":"a","erledigt":false,"faellig_am":"2027-02-30"}]')$q$), 'ERR:%schritte_check%');
select t.pruef('plan_fremder_schluessel', t.als('authenticated', '00000000-0000-0000-0000-00000000000e',
  $q$insert into public.student_plans (titel, weg_id, schritte) values ('X', 'esa-ausbildung', '[{"titel":"a","erledigt":false,"foto":"x"}]')$q$), 'ERR:%schritte_check%');
select t.pruef('plan_auswahl_ungueltig', t.als('authenticated', '00000000-0000-0000-0000-00000000000e',
  $q$insert into public.student_plans (titel, weg_id, auswahl) values ('X', 'esa-ausbildung', '{"name":"Mia"}')$q$), 'ERR:%auswahl_check%');
select t.pruef('plan_fremde_student_id', t.als('authenticated', '00000000-0000-0000-0000-00000000000e',
  $q$insert into public.student_plans (student_id, titel, weg_id) values ('00000000-0000-0000-0000-00000000000d', 'X', 'esa-ausbildung')$q$), 'ERR:%permission denied%');
select t.pruef('plan_fremd_lesen', t.als('authenticated', '00000000-0000-0000-0000-00000000000e',
  $q$select count(*)::text from public.student_plans where student_id = '00000000-0000-0000-0000-00000000000d'$q$), '0');
select t.pruef('plan_fremd_update', t.als('authenticated', '00000000-0000-0000-0000-00000000000e',
  $q$with u as (update public.student_plans set titel = 'gehackt' where student_id = '00000000-0000-0000-0000-00000000000d' returning 1) select count(*)::text from u$q$), '0');
select t.pruef('plan_fremd_delete', t.als('authenticated', '00000000-0000-0000-0000-00000000000e',
  $q$with u as (delete from public.student_plans where student_id = '00000000-0000-0000-0000-00000000000d' returning 1) select count(*)::text from u$q$), '0');
select t.pruef('plan_eigen_update', t.als('authenticated', '00000000-0000-0000-0000-00000000000d',
  $q$with u as (update public.student_plans set schritte = '[{"titel":"Praktikum suchen","erledigt":true,"faellig_am":null,"notiz":""}]' where titel = 'Plan A' returning 1) select count(*)::text from u$q$), '1');
select t.pruef('plan_student_id_update_verboten', t.als('authenticated', '00000000-0000-0000-0000-00000000000d',
  $q$update public.student_plans set student_id = '00000000-0000-0000-0000-00000000000e'$q$), 'ERR:%permission denied%');
select t.pruef('plan_anon', t.als('anon', null, $q$select count(*)::text from public.student_plans$q$), 'ERR:%permission denied%');
select t.pruef('plan_eigen_delete', t.als('authenticated', '00000000-0000-0000-0000-00000000000d',
  $q$with u as (delete from public.student_plans where titel = 'Plan C' returning 1) select count(*)::text from u$q$), '1');

-- Merkliste
select t.pruef('fav_insert', t.als('authenticated', '00000000-0000-0000-0000-00000000000d',
  $q$insert into public.student_favorites (typ, ref_id) values ('beruf', 'tiermedizinische-fachangestellte')$q$), 'OK');
select t.pruef('fav_doppelt', t.als('authenticated', '00000000-0000-0000-0000-00000000000d',
  $q$insert into public.student_favorites (typ, ref_id) values ('beruf', 'tiermedizinische-fachangestellte')$q$), 'ERR:%student_favorites_uniq%');
select t.pruef('fav_fremd', t.als('authenticated', '00000000-0000-0000-0000-00000000000e',
  $q$select count(*)::text from public.student_favorites$q$), '0');

-- Nachweise/Sperrliste: kein Zugriff
select t.pruef('nachweise_auth', t.als('authenticated', '00000000-0000-0000-0000-00000000000d', $q$select count(*)::text from public.parental_consent_nachweise$q$), 'ERR:%permission denied%');
select t.pruef('sperrliste_anon', t.als('anon', null, $q$select count(*)::text from public.parental_email_sperrliste$q$), 'ERR:%permission denied%');
-- Service-Funktionen nicht für Schüler/anon
select t.pruef('vorbereiten_auth', t.als('authenticated', '00000000-0000-0000-0000-00000000000d', $q$select public.schueler_eltern_mail_vorbereiten('00000000-0000-0000-0000-00000000000d', repeat('a',64), null, 'v')::text$q$), 'ERR:%permission denied%');
select t.pruef('ausfuehren_anon', t.als('anon', null, $q$select public.schueler_eltern_entscheidung_ausfuehren('x', true)::text$q$), 'ERR:%permission denied%');
select t.pruef('ausfuehren_auth', t.als('authenticated', '00000000-0000-0000-0000-00000000000d', $q$select public.schueler_eltern_entscheidung_ausfuehren('x', true)::text$q$), 'ERR:%permission denied%');
select t.pruef('revoke_alt_weg', (select count(*)::text from pg_proc where proname = 'revoke_parental_consent'), '0');

-- ===== Eltern-Mail (service_role) =====
select t.pruef('mail_lena', t.als('service_role', null, $q$select public.schueler_eltern_mail_vorbereiten('00000000-0000-0000-0000-00000000000d', public.edufy_token_hash('TOKEN-LENA-1-xxxxxxxxxxxxxxxx'), null, 'eltern-mail-v2-2026-11-29')->>'consent_id'$q$), '________-%');
select public.schueler_eltern_mail_ergebnis((select id from public.parental_consents where token_hash = public.edufy_token_hash('TOKEN-LENA-1-xxxxxxxxxxxxxxxx')), true);
select t.pruef('mail_version_gespeichert', (select mail_text_version from public.parental_consents where token_hash = public.edufy_token_hash('TOKEN-LENA-1-xxxxxxxxxxxxxxxx')), 'eltern-mail-v2-2026-11-29');
select t.pruef('info_offen', t.als('anon', null, $q$select public.get_parental_consent_info('TOKEN-LENA-1-xxxxxxxxxxxxxxxx')::text$q$), '%"zustand": "offen"%"freigeben": true%');
-- Freigeben
select t.pruef('confirm', t.als('anon', null, $q$select public.confirm_parental_consent('TOKEN-LENA-1-xxxxxxxxxxxxxxxx', 'Maria Muster', true, 'eltern-freigabe-v2-2026-11-29')::text$q$), '%bestaetigt%');
select t.pruef('lena_aktiv', (select status || '/' || freigabe_art from public.student_profiles where id = '00000000-0000-0000-0000-00000000000d'), 'aktiv/eltern');
select t.pruef('info_bestaetigt', t.als('anon', null, $q$select public.get_parental_consent_info('TOKEN-LENA-1-xxxxxxxxxxxxxxxx')::text$q$), '%"zustand": "bestaetigt"%"widerrufen": true%');
-- Widerruf → Löschung + Nachweis
select t.pruef('widerruf_vorbereiten', t.als('service_role', null, $q$select public.schueler_eltern_entscheidung_vorbereiten('TOKEN-LENA-1-xxxxxxxxxxxxxxxx')::text$q$), '%"art": "widerruf"%lena@x.de%');
select t.pruef('widerruf_ausfuehren', t.als('service_role', null, $q$select public.schueler_eltern_entscheidung_ausfuehren('TOKEN-LENA-1-xxxxxxxxxxxxxxxx', true)::text$q$), '%konto_geloescht%');
select t.pruef('lena_geloescht', (select count(*)::text from auth.users where id = '00000000-0000-0000-0000-00000000000d') || (select count(*)::text from public.student_plans where student_id = '00000000-0000-0000-0000-00000000000d') || (select count(*)::text from public.student_favorites where student_id = '00000000-0000-0000-0000-00000000000d') || (select count(*)::text from public.parental_consents where student_id = '00000000-0000-0000-0000-00000000000d'), '0000');
select t.pruef('nachweis_archiviert', (select loeschgrund || '/' || kind_informiert || '/' || eltern_name || '/' || text_version || '/' || mail_text_version || '/' || (widerrufen_am is not null) || '/' || (aufbewahren_bis = make_date(extract(year from now())::int + 3, 12, 31)) from public.parental_consent_nachweise where konto_ref = '00000000-0000-0000-0000-00000000000d'), 'widerruf_eltern/true/Maria Muster/eltern-freigabe-v2-2026-11-29/eltern-mail-v2-2026-11-29/true/true');
select t.pruef('token_danach_ungueltig', t.als('anon', null, $q$select public.get_parental_consent_info('TOKEN-LENA-1-xxxxxxxxxxxxxxxx')::text$q$), 'ERR:EDUFY:TOKEN_UNGUELTIG%');

-- Mia: erster Link, dann neuer Link an andere Adresse → erster ist ersetzt
select public.schueler_eltern_mail_vorbereiten('00000000-0000-0000-0000-00000000000e', public.edufy_token_hash('TOKEN-MIA-1-xxxxxxxxxxxxxxxxxx'), null, 'v2');
select public.schueler_eltern_mail_ergebnis((select id from public.parental_consents where token_hash = public.edufy_token_hash('TOKEN-MIA-1-xxxxxxxxxxxxxxxxxx')), true);
select public.schueler_eltern_mail_vorbereiten('00000000-0000-0000-0000-00000000000e', public.edufy_token_hash('TOKEN-MIA-2-xxxxxxxxxxxxxxxxxx'), 'papa-richtig@x.de', 'v2');
select public.schueler_eltern_mail_ergebnis((select id from public.parental_consents where token_hash = public.edufy_token_hash('TOKEN-MIA-2-xxxxxxxxxxxxxxxxxx')), true);
select t.pruef('ersetzt_info', t.als('anon', null, $q$select public.get_parental_consent_info('TOKEN-MIA-1-xxxxxxxxxxxxxxxxxx')::text$q$), '%"kind": null%"zustand": "ersetzt"%');
select t.pruef('ersetzt_aktionen', t.als('anon', null, $q$select (public.get_parental_consent_info('TOKEN-MIA-1-xxxxxxxxxxxxxxxxxx')->'aktionen')::text$q$), '{"ablehnen": false, "freigeben": false, "unbekannt": true, "widerrufen": false}');
select t.pruef('ersetzt_kein_loeschen', t.als('service_role', null, $q$select public.schueler_eltern_entscheidung_ausfuehren('TOKEN-MIA-1-xxxxxxxxxxxxxxxxxx', true)::text$q$), 'ERR:EDUFY:TOKEN_ERSETZT%');
select t.pruef('ersetzt_kein_confirm', t.als('anon', null, $q$select public.confirm_parental_consent('TOKEN-MIA-1-xxxxxxxxxxxxxxxxxx', 'Fremd', true, 'v')::text$q$), 'ERR:EDUFY:TOKEN_ERSETZT%');
-- Ich kenne das Kind nicht
select t.pruef('unbekannt', t.als('anon', null, $q$select public.parental_consent_unbekannt('TOKEN-MIA-1-xxxxxxxxxxxxxxxxxx')::text$q$), '%unbekannt%');
select t.pruef('unbekannt_adresse_weg', (select count(*)::text from public.parental_consents where lower(eltern_email) = 'papa-m@x.de'), '0');
select t.pruef('sperrliste_eintrag', (select count(*)::text from public.parental_email_sperrliste where email_hash = public.edufy_email_hash('Papa-M@x.de') and gesperrt_bis > now() + interval '11 months'), '1');
select t.pruef('mia_konto_bleibt', (select status from public.student_profiles where id = '00000000-0000-0000-0000-00000000000e'), 'wartet_auf_eltern');
select t.pruef('gesperrt_neue_mail', t.als('service_role', null, $q$select public.schueler_eltern_mail_vorbereiten('00000000-0000-0000-0000-00000000000e', repeat('b',64), 'papa-m@x.de', 'v2')::text$q$), 'ERR:EDUFY:ELTERN_EMAIL_GESPERRT%');
-- Mia: aktueller Link (papa-richtig) → Ablehnung = Löschung, kein Nachweis
select t.pruef('ablehnung_vorbereiten', t.als('service_role', null, $q$select public.schueler_eltern_entscheidung_vorbereiten('TOKEN-MIA-2-xxxxxxxxxxxxxxxxxx')->>'art'$q$), 'ablehnung');
select t.pruef('ablehnung_ausfuehren', t.als('service_role', null, $q$select public.schueler_eltern_entscheidung_ausfuehren('TOKEN-MIA-2-xxxxxxxxxxxxxxxxxx', false)::text$q$), '%ablehnung%konto_geloescht%');
select t.pruef('mia_geloescht', (select count(*)::text from public.student_profiles where id = '00000000-0000-0000-0000-00000000000e') || (select count(*)::text from public.parental_consent_nachweise where konto_ref = '00000000-0000-0000-0000-00000000000e'), '00');

-- ===== ab 16: Link wirkungslos (M-4) =====
-- Tom (14) bekommt Link, wird dann (per Datenänderung) 16
select public.schueler_eltern_mail_vorbereiten('00000000-0000-0000-0000-00000000000f', public.edufy_token_hash('TOKEN-TOM-1-xxxxxxxxxxxxxxxxxx'), null, 'v2');
select public.schueler_eltern_mail_ergebnis((select id from public.parental_consents where token_hash = public.edufy_token_hash('TOKEN-TOM-1-xxxxxxxxxxxxxxxxxx')), true);
update public.student_profiles set geburtsjahr = t.gj(16) where id = '00000000-0000-0000-0000-00000000000f';
select t.pruef('ab16_info', t.als('anon', null, $q$select public.get_parental_consent_info('TOKEN-TOM-1-xxxxxxxxxxxxxxxxxx')::text$q$), '%"kind": null%"zustand": "ab_16"%');
select t.pruef('ab16_confirm', t.als('anon', null, $q$select public.confirm_parental_consent('TOKEN-TOM-1-xxxxxxxxxxxxxxxxxx', 'Eltern Tom', true, 'v')::text$q$), 'ERR:EDUFY:AB_16%');
select t.pruef('ab16_loeschen', t.als('service_role', null, $q$select public.schueler_eltern_entscheidung_ausfuehren('TOKEN-TOM-1-xxxxxxxxxxxxxxxxxx', true)::text$q$), 'ERR:EDUFY:AB_16%');
select t.pruef('ab16_selbst', t.als('authenticated', '00000000-0000-0000-0000-00000000000f', $q$select public.self_activate_student_at_16()::text$q$), '%aktiv%');
select t.pruef('tom_existiert', (select status || '/' || freigabe_art from public.student_profiles where id = '00000000-0000-0000-0000-00000000000f'), 'aktiv/selbst_ab_16');
-- Bea (12) von Eltern freigegeben, wird 16: Widerruf wirkungslos, freigabe_art → selbst_ab_16
select public.schueler_eltern_mail_vorbereiten('00000000-0000-0000-0000-00000000000b', public.edufy_token_hash('TOKEN-BEA-1-xxxxxxxxxxxxxxxxxx'), null, 'v2');
select public.schueler_eltern_mail_ergebnis((select id from public.parental_consents where token_hash = public.edufy_token_hash('TOKEN-BEA-1-xxxxxxxxxxxxxxxxxx')), true);
select public.confirm_parental_consent('TOKEN-BEA-1-xxxxxxxxxxxxxxxxxx', 'Mama Bea', true, 'v2');
update public.student_profiles set geburtsjahr = t.gj(16) where id = '00000000-0000-0000-0000-00000000000b';
select t.pruef('bea_widerruf_wirkungslos', t.als('service_role', null, $q$select public.schueler_eltern_entscheidung_vorbereiten('TOKEN-BEA-1-xxxxxxxxxxxxxxxxxx')::text$q$), 'ERR:EDUFY:AB_16%');
select t.pruef('bea_info_ab16', t.als('anon', null, $q$select (public.get_parental_consent_info('TOKEN-BEA-1-xxxxxxxxxxxxxxxxxx')->'aktionen')::text$q$), '{"ablehnen": false, "freigeben": false, "unbekannt": false, "widerrufen": false}');
select t.pruef('bea_dashboard', t.als('authenticated', '00000000-0000-0000-0000-00000000000b', $q$select public.get_my_student_account()::text$q$), '%"freigabe_art": "selbst_ab_16"%"gerade_16_geworden": true%');
select t.pruef('bea_aktivitaet', (select (letzte_aktivitaet_am is not null)::text from public.student_profiles where id = '00000000-0000-0000-0000-00000000000b'), 'true');
-- Bea löscht selbst → Nachweis konto_selbst
select t.pruef('bea_selbst_loeschen', t.als('authenticated', '00000000-0000-0000-0000-00000000000b', $q$select public.delete_my_student_account()::text$q$), '%geloescht%');
select t.pruef('bea_nachweis', (select loeschgrund || '/' || coalesce(kind_informiert::text, 'null') from public.parental_consent_nachweise where konto_ref = '00000000-0000-0000-0000-00000000000b'), 'konto_selbst/null');

-- Gesperrte Adresse bei Registrierung
insert into auth.users (id, email, raw_user_meta_data) values ('00000000-0000-0000-0000-000000000010', 'neu@x.de', '{"rolle":"schueler"}');
select t.pruef('reg_gesperrt', t.als('authenticated', '00000000-0000-0000-0000-000000000010',
  format($q$select public.register_student('Neu', %s, 1, 8, false, 'gymnasium', null, null, 'papa-m@x.de', 'v1')::text$q$, t.gj(13))), 'ERR:EDUFY:ELTERN_EMAIL_GESPERRT%');


-- ---------- Auswertung ----------
\pset tuples_only on
\pset format unaligned
select 'FEHLGESCHLAGEN ' || name || ': ist=' || coalesce(ist, 'NULL') from t.erg where not ok order by nr;
select 'ERGEBNIS ' || count(*) filter (where ok) || ' ' || count(*) filter (where not ok) from t.erg;
