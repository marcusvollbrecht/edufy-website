-- Nach erneutem Einspielen aller Schemas: Schülerdaten und Nachweise bleiben erhalten (Quelle: run_s009.sh)
\set ON_ERROR_STOP 1
select t.pruef('schema_erneut_daten_bleiben', (select count(*)::text from public.student_profiles where id = t.u(21)) || '/' || (select count(*)::text from public.parental_consent_nachweise where loeschgrund = 'inaktivitaet'), '1/1');
\pset tuples_only on
\pset format unaligned
select 'FEHLGESCHLAGEN ' || name || ': ist=' || coalesce(ist, 'NULL') from t.erg where not ok order by nr;
select 'ERGEBNIS ' || count(*) filter (where ok) || ' ' || count(*) filter (where not ok) from t.erg;
