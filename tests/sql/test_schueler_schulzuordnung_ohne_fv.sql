-- @schemas: setup
-- Schulzuordnung ohne Förderverein-Schema: p_school_id wird still ignoriert (S-015). Quelle: QA-Scratchpad s015/tests_ohne_fv.sql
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
select set_config('t.lauf', 'ohne_fv', false);
select t.pruef('ohneFV_register_mit_school', t.reg(1, t.s(1)), '%"status": "angelegt"%');
select t.pruef('ohneFV_school_id_null', (select coalesce(school_id::text, 'null') from public.student_profiles where id = t.u(1)), 'null');
select t.pruef('ohneFV_get_my', t.als('authenticated', t.u(1), 'select (public.get_my_student_account()->''schule_zuordnung'')::text'), 'null');
select t.pruef('ohneFV_entfernen', t.als('authenticated', t.u(1), 'select public.schueler_schulzuordnung_entfernen()::text'), '%"entfernt": false%');
-- Schema-Wiederholung ohne FV-Schema: Daten bleiben (Aufrufer spielt danach FV-Schema ein)

-- ---------- Auswertung ----------
\pset tuples_only on
\pset format unaligned
select 'FEHLGESCHLAGEN ' || name || ': ist=' || coalesce(ist, 'NULL') from t.erg where not ok order by nr;
select 'ERGEBNIS ' || count(*) filter (where ok) || ' ' || count(*) filter (where not ok) from t.erg;
