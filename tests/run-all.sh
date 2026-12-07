#!/usr/bin/env bash
# =====================================================================
# Edufy – alle lokalen Tests: JS-Syntax, SQL (Supabase-Stub), Deno (Edge Functions), Playwright (E2E)
# Aufruf:  tests/run-all.sh [syntax] [sql] [deno] [e2e]      (ohne Argumente: alles)
# Umgebungsvariablen (alle optional):
#   EDUFY_TEST_PGPORT      Port des temporären Postgres (Standard 54329)
#   EDUFY_TEST_PGBIN       Verzeichnis mit initdb/pg_ctl (Standard: automatisch)
#   EDUFY_TEST_PORT        Basisport der Test-Webserver (Standard 18900; je Testdatei fester Block à 10 Ports, tests/e2e/lib/ports.json)
#   EDUFY_TEST_DENO_PORT   Basisport für Edge-Function-Tests (Standard 18780; je Test fester Block à 10 Ports, tests/deno/ports.json)
#   EDUFY_TEST_JOBS        parallele Playwright-Dateien (Standard 3)
#   EDUFY_TEST_STRICT=1    übersprungene Bereiche zählen als Fehler (Exit-Code 1)
#   EDUFY_TEST_VERBOSE=1   auch bestandene Einzelprüfungen ausgeben
#   EDUFY_TEST_SHOTS       Ablage für Screenshots/PDFs (Standard: $TMPDIR/edufy-e2e-shots)
#   EDUFY_TEST_KEEP_PG=1   Postgres-Datenverzeichnis nach dem Lauf behalten
#   EDUFY_TEST_NO_PG=1     kein Postgres starten (SQL und Datenbank-E2E werden übersprungen)
# Exit-Code: 0 = alles grün (übersprungene Bereiche nur mit Hinweis), 1 = Fehler, 2 = Aufruffehler
# =====================================================================
set -u
T=$(cd "$(dirname "$0")" && pwd); REPO=$(cd "$T/.." && pwd)
cd "$REPO"
. "$T/lib/pg.sh"
LOG=$(mktemp -d "${TMPDIR:-/tmp}/edufy-tests.XXXXXX")
export EDUFY_TEST_LOGDIR="$LOG/sql"
bereiche=("$@"); [ ${#bereiche[@]} -eq 0 ] && bereiche=(syntax sql deno e2e)
will() { local b; for b in "${bereiche[@]}"; do [ "$b" = "$1" ] && return 0; done; return 1; }

ZEILEN=(); GESAMT_FAIL=0; GESAMT_SKIP=0
zeile() { # bereich bestanden fehlgeschlagen status [hinweis]
  ZEILEN+=("$(printf '%-42s %10s %15s   %s' "$1" "$2" "$3" "$4${5:+ – $5}")")
  [ "$4" = "FEHLER" ] && GESAMT_FAIL=$((GESAMT_FAIL+1))
  [ "$4" = "übersprungen" ] && GESAMT_SKIP=$((GESAMT_SKIP+1))
  return 0
}
# letzte "ERGEBNIS b f"-Zeile einer Ausgabe auswerten und eintragen
ergebnis() { # name logdatei rc
  local e b f
  e=$(grep -h '^ERGEBNIS ' "$2" 2>/dev/null | tail -1)
  b=$(echo "$e" | awk '{print $2+0}'); f=$(echo "$e" | awk '{print $3+0}')
  if [ -z "$e" ]; then zeile "$1" 0 1 FEHLER "keine Auswertung (Log: $2)"; tail -15 "$2" | sed 's/^/    /'
  elif [ "$3" != 0 ] || [ "$f" != 0 ]; then zeile "$1" "$b" "$f" FEHLER "Log: $2"; grep -E 'FAIL|FEHLER|Error|error:' "$2" | head -20 | sed 's/^/    /'
  else zeile "$1" "$b" 0 ok; fi
}
abschnitt() { echo; echo "== $1"; }

# ---------- 1) JS-Syntax der Seiten (docs/validate.sh) ----------
if will syntax; then
  abschnitt "JS-Syntax (docs/validate.sh)"
  if command -v node >/dev/null; then
    bash docs/validate.sh > "$LOG/syntax.log" 2>&1; rc=$?
    n=$(grep -c '^OK ' "$LOG/syntax.log"); f=$(grep -c '^FEHLER' "$LOG/syntax.log")
    [ $rc = 0 ] && zeile "Syntax: Inline-Skripte (*.html)" "$n" 0 ok || { zeile "Syntax: Inline-Skripte (*.html)" "$n" "$f" FEHLER "Log: $LOG/syntax.log"; grep -A3 '^FEHLER' "$LOG/syntax.log" | head -20; }
    for js in js/*.js tests/e2e/stubs/*.js; do node --check "$js" >>"$LOG/syntax.log" 2>&1 || { zeile "Syntax: $js" 0 1 FEHLER; }; done
    node tests/middleware/middleware.test.mjs > "$LOG/middleware.log" 2>&1; ergebnis "Middleware: Zugangsschutz" "$LOG/middleware.log" $?
    node tests/daten/arbeitsmarkt_schema.test.js > "$LOG/daten-arbeitsmarkt.log" 2>&1; ergebnis "Daten: Arbeitsmarkt-Schema (S-019)" "$LOG/daten-arbeitsmarkt.log" $?
  else zeile "Syntax" - - übersprungen "node fehlt"; fi
fi

# ---------- Postgres (für SQL und Datenbank-E2E der Edge Functions) ----------
PG_OK=0
if will sql || will deno; then
  abschnitt "Postgres starten"
  if pg_start > "$LOG/pg.log" 2>&1; then PG_OK=1; echo "Postgres läuft (Port $PGPORT, $(postgres --version 2>/dev/null || echo ?))"; trap pg_stop EXIT
  else PG_GRUND=$(tail -1 "$LOG/pg.log"); echo "Kein lokales Postgres: $PG_GRUND → SQL-Tests und Datenbank-E2E werden übersprungen"; fi
fi

# ---------- 2) SQL ----------
if will sql; then
  abschnitt "SQL-Tests (Supabase-Stub, beide Schema-Reihenfolgen, je zweimal eingespielt)"
  if [ $PG_OK = 1 ]; then
    for f in "$T"/sql/test_*.sql; do
      case "$f" in *.nach_reimport.sql) continue;; esac
      n=$(basename "$f" .sql)
      bash "$T/sql/run.sh" "$f" > "$LOG/sql-$n.log" 2>&1; rc=$?
      grep -E '^(ok|FAIL) ' "$LOG/sql-$n.log"
      b=$(grep -h '^SUMMARY sql' "$LOG/sql-$n.log" | awk '{print $3}'); fl=$(grep -h '^SUMMARY sql' "$LOG/sql-$n.log" | awk '{print $4}')
      echo "ERGEBNIS ${b:-0} ${fl:-1}" >> "$LOG/sql-$n.log"
      ergebnis "SQL: ${n#test_}" "$LOG/sql-$n.log" $rc
    done
    bash "$T/sql/migration_f014.sh" > "$LOG/sql-migration_f014.log" 2>&1; rc=$?
    cat "$LOG/sql-migration_f014.log" | grep -v '^ERGEBNIS'
    ergebnis "SQL: migration_f014" "$LOG/sql-migration_f014.log" $rc
  else zeile "SQL" - - übersprungen "kein Postgres (${PG_GRUND:-})"; fi
fi

# ---------- 3) Deno (Edge Functions) ----------
if will deno; then
  abschnitt "Deno-Tests (Edge Functions)"
  if command -v deno >/dev/null; then
    deno test --allow-read --allow-env --allow-net --allow-run "$T/deno/" > "$LOG/deno.log" 2>&1; rc=$?
    zl=$(sed 's/\x1b\[[0-9;]*m//g' "$LOG/deno.log" | grep -E '^(ok|FAILED) \|' | tail -1)
    p=$(echo "$zl" | grep -oE '[0-9]+ passed' | grep -oE '[0-9]+'); s=$(echo "$zl" | grep -oE '[0-9]+ steps' | head -1 | grep -oE '[0-9]+'); fl=$(echo "$zl" | grep -oE '[0-9]+ failed' | grep -oE '[0-9]+')
    echo "$zl"
    echo "ERGEBNIS $(( ${p:-0} + ${s:-0} )) ${fl:-1}" >> "$LOG/deno.log"
    ergebnis "Deno: Logik + HTTP (Tests+Schritte)" "$LOG/deno.log" $rc
    if [ $PG_OK = 1 ]; then
      for e in aufraeumen_e2e warteliste_doi_e2e; do
        bash "$T/deno/$e.sh" > "$LOG/deno-$e.log" 2>&1; rc=$?
        grep -E '^(FEHLER|Aufräumen|Warteliste)' "$LOG/deno-$e.log"
        ergebnis "Deno: $e (mit Postgres)" "$LOG/deno-$e.log" $rc
      done
    else zeile "Deno: Datenbank-E2E" - - übersprungen "kein Postgres"; fi
  else zeile "Deno" - - übersprungen "deno fehlt"; fi
fi

# ---------- 4) Playwright ----------
if will e2e; then
  abschnitt "Playwright-Tests (Chromium, 390/1280 px, Supabase-Stub)"
  if ! command -v node >/dev/null; then zeile "E2E" - - übersprungen "node fehlt"
  elif ! node -e "require('$T/e2e/lib/common').mod('playwright')" >/dev/null 2>&1; then zeile "E2E (Node)" - - übersprungen "Playwright für Node fehlt (npm i -g playwright)"
  else
    if [ ! -d "$T/e2e/node_modules/axe-core" ] && command -v npm >/dev/null; then
      (cd "$T/e2e" && npm install --no-audit --no-fund --silent) > "$LOG/npm.log" 2>&1 || echo "Hinweis: npm install in tests/e2e fehlgeschlagen – axe-/QR-Prüfungen werden übersprungen"
    fi
    PY_OK=0; python3 -c 'import playwright.sync_api' >/dev/null 2>&1 && PY_OK=1
    jobs_max=${EDUFY_TEST_JOBS:-3}; laeufe=()
    for f in "$T"/e2e/*.test.js "$T"/e2e/*.test.py; do
      [ -e "$f" ] || continue
      case "$f" in *.py) [ $PY_OK = 1 ] || { zeile "E2E: $(basename "$f")" - - übersprungen "Python-Playwright fehlt"; continue; }; cmd=(python3 -B "$f");; *) cmd=(node "$f");; esac
      n=$(basename "$f"); laeufe+=("$n")
      ( timeout 1200 "${cmd[@]}" > "$LOG/e2e-$n.log" 2>&1; echo $? > "$LOG/e2e-$n.rc" ) &
      while [ "$(jobs -rp | wc -l)" -ge "$jobs_max" ]; do sleep 0.5; done
    done
    wait
    for n in "${laeufe[@]}"; do
      grep -E '^  FAIL|bestanden, [0-9]+ fehlgeschlagen' "$LOG/e2e-$n.log" | head -25
      ergebnis "E2E: ${n%.test.*}" "$LOG/e2e-$n.log" "$(cat "$LOG/e2e-$n.rc" 2>/dev/null || echo 1)"
    done
  fi
fi

# ---------- Zusammenfassung ----------
echo
echo "======================================================================================"
printf '%-42s %10s %15s   %s\n' "Bereich" "bestanden" "fehlgeschlagen" "Status"
echo "--------------------------------------------------------------------------------------"
for z in "${ZEILEN[@]}"; do echo "$z"; done
echo "======================================================================================"
echo "Logs: $LOG"
if [ $GESAMT_FAIL -gt 0 ]; then echo "ERGEBNIS: FEHLER in $GESAMT_FAIL Bereich(en)"; exit 1; fi
if [ $GESAMT_SKIP -gt 0 ] && [ "${EDUFY_TEST_STRICT:-0}" = "1" ]; then echo "ERGEBNIS: $GESAMT_SKIP Bereich(e) übersprungen (EDUFY_TEST_STRICT=1)"; exit 1; fi
[ $GESAMT_SKIP -gt 0 ] && echo "ERGEBNIS: alles grün, $GESAMT_SKIP Bereich(e) übersprungen (siehe Hinweise)" || echo "ERGEBNIS: alles grün"
exit 0
