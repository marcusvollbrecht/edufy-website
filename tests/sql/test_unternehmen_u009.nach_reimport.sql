-- U-009 nach erneutem Einspielen aller Schemas (sql/unternehmen.sql setzt list_public_offers und Spaltenrechte zurück,
-- sql/unternehmen-u009.sql stellt sie wieder her). Daten der neuen Spalten müssen erhalten bleiben.
\set ON_ERROR_STOP 1
set client_min_messages = warning;
reset role;
select t.ok((select termine = array[public.edufy_heute() - 5, public.edufy_heute() + 20, public.edufy_heute() + 30]::date[] and ferien_moeglich and angebotsart = 'informationsbesuch'
               from public.offers where titel = 'Infotag Werkstatt'), 'Reimport: Termine, Ferien, Angebotsart erhalten');
select t.ok((select plaetze = 2 and stunden_pro_tag = 6 and schulpraktikum_moeglich from public.offers where titel = 'Schulpraktikum Werkstatt'), 'Reimport: Plätze, Stunden, Schulpraktikum erhalten');
select t.ok(exists (select 1 from pg_proc p, unnest(p.proargnames) a where p.proname = 'list_public_offers' and a = 'angebotsart'), 'Reimport: list_public_offers liefert wieder U-009-Felder');
select t.ok(has_column_privilege('authenticated', 'public.offers', 'angebotsart', 'UPDATE'), 'Reimport: Spaltenrechte für neue Spalten wiederhergestellt');
select t.ok((select count(*) from pg_constraint where conrelid = 'public.offers'::regclass and conname in ('offers_jarbschg_pflicht_check', 'offers_jarbschg_alter_check', 'offers_jarbschg_ferien_check', 'offers_u009_nur_praktikum_check', 'offers_zeitraum_check', 'offers_plaetze_check', 'offers_schulpraktikum_check', 'offers_angebotsart_check', 'offers_jarbschg_stunden_check')) = 9, 'Reimport: alle 9 U-009-Regeln vorhanden');
select t.ok((select count(*) from pg_trigger where tgrelid = 'public.offers'::regclass and tgname = 'offers_u009_pruefen') = 1, 'Reimport: Trigger einmal vorhanden');

\pset tuples_only on
\pset format unaligned
select 'FEHLGESCHLAGEN ' || name || ': ' || coalesce(info, '') from t.ergebnis where not ok order by nr;
select 'ERGEBNIS ' || count(*) filter (where ok) || ' ' || count(*) filter (where not ok) from t.ergebnis;
