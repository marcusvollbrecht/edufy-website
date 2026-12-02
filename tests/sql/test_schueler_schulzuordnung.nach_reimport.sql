-- Nach erneutem Einspielen aller Schemas: Zuordnung und Fremdschlüssel bleiben (Quelle: run_s015.sh)
\set ON_ERROR_STOP 1
select t.pruef('nach_reimport_school', (select school_id::text from public.student_profiles where id = t.u(30)), t.s(1)::text);
select t.pruef('fk_vorhanden', (select count(*)::text from pg_constraint where conname = 'student_profiles_school_id_fkey'), '1');
-- ---------- Auswertung ----------
\pset tuples_only on
\pset format unaligned
select 'FEHLGESCHLAGEN ' || name || ': ist=' || coalesce(ist, 'NULL') from t.erg where not ok order by nr;
select 'ERGEBNIS ' || count(*) filter (where ok) || ' ' || count(*) filter (where not ok) from t.erg;
