#!/usr/bin/env bash
# SQL-Tests gegen ein lokales Postgres mit Supabase-Stub.
# Aufruf: tests/sql/run.sh [test_datei.sql ...]   (ohne Argumente: alle tests/sql/test_*.sql)
# Erwartet ein laufendes Postgres über PGHOST/PGPORT/PGUSER (run-all.sh startet eines);
# mit EDUFY_TEST_START_PG=1 startet das Skript selbst ein temporäres Postgres.
#
# Je Testdatei und je Schema-Reihenfolge eine frische Datenbank:
#   setup_zuerst: supabase_setup.sql → supabase_schulen_foerdervereine.sql → sql/unternehmen.sql → sql/landing_waitlist.sql
#   fv_zuerst:    supabase_schulen_foerdervereine.sql → supabase_setup.sql → sql/unternehmen.sql → sql/landing_waitlist.sql
# Jede Reihenfolge wird zweimal eingespielt (Idempotenz). Kopfzeile "-- @schemas: setup" in der Testdatei
# = nur supabase_setup.sql (zweimal). Kopfzeile "-- @schemas: +u009" = zusätzlich sql/unternehmen-u009.sql direkt nach
# sql/unternehmen.sql (U-009; nur für Tests, die die neuen Pflichtregeln für Praktika erwarten). Gibt es <test>.nach_reimport.sql, werden danach alle Schemas
# erneut eingespielt und diese Datei ausgeführt (Daten müssen erhalten bleiben).
# Jede Testdatei gibt am Ende eine Zeile "ERGEBNIS <bestanden> <fehlgeschlagen>" aus (gezählt wird die letzte;
# die .nach_reimport.sql-Datei gibt die Gesamtzahl einschließlich der vorherigen Prüfungen aus).
set -u
HERE=$(cd "$(dirname "$0")" && pwd)
REPO=$(cd "$HERE/../.." && pwd)
. "$HERE/../lib/pg.sh"
export PGOPTIONS="${PGOPTIONS:--c client_min_messages=warning}"

if [ "${EDUFY_TEST_START_PG:-0}" = "1" ]; then
  pg_start || exit 2
  trap pg_stop EXIT
fi
psql -X -Atqc "select 1" >/dev/null 2>&1 || { echo "Kein Postgres erreichbar (PGHOST/PGPORT setzen oder EDUFY_TEST_START_PG=1)"; exit 2; }

files=("$@")
if [ ${#files[@]} -eq 0 ]; then
  for f in "$HERE"/test_*.sql; do case "$f" in *.nach_reimport.sql) ;; *) files+=("$f");; esac; done
fi

SETUP="$REPO/supabase_setup.sql"; FV="$REPO/supabase_schulen_foerdervereine.sql"
UN="$REPO/sql/unternehmen.sql"; WL="$REPO/sql/landing_waitlist.sql"; U9="$REPO/sql/unternehmen-u009.sql"
LOGDIR="${EDUFY_TEST_LOGDIR:-$(mktemp -d "${TMPDIR:-/tmp}/edufy-sql-log.XXXXXX")}"
mkdir -p "$LOGDIR"

gesamt_ok=0; gesamt_fail=0; dateien_fail=0
lade() { # $1 db, $2.. Dateien
  local db=$1; shift
  for f in "$@"; do
    pq -d "$db" -f "$f" >>"$LOGDIR/$db.schema.log" 2>&1 || { echo "    Schema-Fehler beim Einspielen von $(basename "$f") (Log: $LOGDIR/$db.schema.log)"; tail -5 "$LOGDIR/$db.schema.log" | sed 's/^/      /'; return 1; }
  done
}
for t in "${files[@]}"; do
  t="$(cd "$(dirname "$t")" && pwd)/$(basename "$t")"
  name=$(basename "$t" .sql)
  nur_setup=0; grep -q '^-- @schemas: setup' "$t" && nur_setup=1
  un=("$UN"); grep -q '^-- @schemas: +u009' "$t" && un=("$UN" "$U9")
  for ord in setup_zuerst fv_zuerst; do
    if [ $nur_setup = 1 ]; then
      [ $ord = fv_zuerst ] && continue
      schemas=("$SETUP" "$SETUP"); ord=nur_setup
    elif [ $ord = setup_zuerst ]; then
      schemas=("$SETUP" "$FV" "${un[@]}" "$WL" "$SETUP" "$FV" "${un[@]}" "$WL")
    else
      schemas=("$FV" "$SETUP" "${un[@]}" "$WL" "$FV" "$SETUP" "${un[@]}" "$WL")
    fi
    db="t_${name#test_}_$ord"
    dropdb --if-exists "$db" >/dev/null 2>&1; createdb "$db" || { echo "createdb $db fehlgeschlagen"; exit 2; }
    pq -d "$db" -f "$HERE/stub.sql" >"$LOGDIR/$db.schema.log" 2>&1
    out="$LOGDIR/$db.out"
    if ! lade "$db" "${schemas[@]}"; then
      echo "FAIL $name [$ord]: Schemas ließen sich nicht einspielen"; gesamt_fail=$((gesamt_fail+1)); dateien_fail=$((dateien_fail+1)); continue
    fi
    (cd "$HERE" && pq -d "$db" -v lauf="$ord" -f "$t") >"$out" 2>&1; rc=$?
    if [ $rc = 0 ] && [ -f "$HERE/$name.nach_reimport.sql" ]; then
      lade "$db" "${schemas[@]:0:$(( ${#schemas[@]} / 2 ))}" && (cd "$HERE" && pq -d "$db" -v lauf="$ord" -f "$HERE/$name.nach_reimport.sql") >>"$out" 2>&1; rc=$?
    fi
    erg=$(grep -h '^ERGEBNIS ' "$out" | tail -1 | awk '{print $2+0, $3+0}'); [ -z "$erg" ] && erg="0 0"
    b=${erg% *}; f=${erg#* }
    if [ $rc != 0 ] || [ "$f" != 0 ] || [ "$b" = 0 ]; then
      echo "FAIL $name [$ord]: $b bestanden, $f fehlgeschlagen (rc=$rc, Log: $out)"
      grep -iE 'FEHLGESCHLAGEN|^FAIL|ERROR|FEHLER' "$out" | head -15 | sed 's/^/      /'
      [ "$f" = 0 ] && f=1
      dateien_fail=$((dateien_fail+1))
    else
      echo "ok   $name [$ord]: $b bestanden"
    fi
    gesamt_ok=$((gesamt_ok+b)); gesamt_fail=$((gesamt_fail+f))
    [ "${EDUFY_TEST_KEEP_DB:-0}" = "1" ] || dropdb "$db" >/dev/null 2>&1
  done
done
echo "SQL: $gesamt_ok Prüfungen bestanden, $gesamt_fail fehlgeschlagen ($dateien_fail Läufe mit Fehlern)"
echo "SUMMARY sql $gesamt_ok $gesamt_fail"
[ $gesamt_fail = 0 ] && [ $dateien_fail = 0 ]
