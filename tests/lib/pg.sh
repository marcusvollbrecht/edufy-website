# Hilfsfunktionen für ein privates, temporäres Postgres (wird von run-all.sh und sql/run.sh eingebunden).
# Umgebungsvariablen:
#   EDUFY_TEST_PGPORT   Port des Test-Postgres (Standard 54329)
#   EDUFY_TEST_PGBIN    Verzeichnis mit initdb/pg_ctl/psql (Standard: automatisch suchen)
#   EDUFY_TEST_KEEP_PG  1 = Datenverzeichnis nach dem Lauf nicht löschen (Fehlersuche)
#   EDUFY_TEST_NO_PG    1 = kein Postgres starten (SQL- und Datenbank-Tests werden übersprungen)
# Nach pg_start sind PGHOST/PGPORT/PGUSER exportiert; psql/createdb/dropdb funktionieren ohne weitere Angaben.

pg_find_bin() {
  if [ -n "${EDUFY_TEST_PGBIN:-}" ]; then
    [ -x "$EDUFY_TEST_PGBIN/initdb" ] && { echo "$EDUFY_TEST_PGBIN"; return 0; }
    return 1
  fi
  local d
  d=$(dirname "$(command -v initdb 2>/dev/null)" 2>/dev/null)
  if [ -n "$d" ] && [ -x "$d/initdb" ]; then echo "$d"; return 0; fi
  for d in $(ls -d /usr/lib/postgresql/*/bin /usr/local/pgsql/bin /opt/homebrew/opt/postgresql*/bin /usr/local/opt/postgresql*/bin 2>/dev/null | sort -rV); do
    [ -x "$d/initdb" ] && { echo "$d"; return 0; }
  done
  return 1
}

# als Nicht-root ausführen (initdb/postgres verweigern root)
pg_as() {
  if [ "$(id -u)" = "0" ]; then runuser -u "$PG_OSUSER" -- "$@"; else "$@"; fi
}

pg_start() {
  [ "${EDUFY_TEST_NO_PG:-0}" = "1" ] && { echo "Postgres abgeschaltet (EDUFY_TEST_NO_PG=1)"; return 1; }
  PG_BIN=$(pg_find_bin) || { echo "Postgres-Binärdateien (initdb) nicht gefunden"; return 1; }
  export PATH="$PG_BIN:$PATH"
  PG_OSUSER=$(id -un)
  if [ "$(id -u)" = "0" ]; then
    id postgres >/dev/null 2>&1 || { echo "läuft als root, aber kein Benutzer 'postgres' vorhanden"; return 1; }
    PG_OSUSER=postgres
  fi
  PG_DIR=$(mktemp -d "${TMPDIR:-/tmp}/edufy-pg.XXXXXX")
  chmod 755 "$PG_DIR"
  [ "$(id -u)" = "0" ] && chown "$PG_OSUSER" "$PG_DIR"
  export PGPORT="${EDUFY_TEST_PGPORT:-54329}" PGHOST="$PG_DIR" PGUSER=postgres PGDATABASE=postgres
  pg_as "$PG_BIN/initdb" -D "$PG_DIR/data" -U postgres --auth=trust -E UTF8 --locale=C.UTF-8 >"$PG_DIR/initdb.log" 2>&1 \
    || pg_as "$PG_BIN/initdb" -D "$PG_DIR/data" -U postgres --auth=trust -E UTF8 --locale=C >"$PG_DIR/initdb.log" 2>&1 \
    || { echo "initdb fehlgeschlagen (siehe $PG_DIR/initdb.log)"; return 1; }
  pg_as "$PG_BIN/pg_ctl" -D "$PG_DIR/data" -l "$PG_DIR/server.log" -w \
    -o "-p $PGPORT -k $PG_DIR -c listen_addresses='' -c fsync=off -c full_page_writes=off -c synchronous_commit=off" start >/dev/null \
    || { echo "Postgres-Start fehlgeschlagen (Port $PGPORT belegt? EDUFY_TEST_PGPORT setzen; Log: $PG_DIR/server.log)"; return 1; }
  PG_STARTED=1
}

pg_stop() {
  [ "${PG_STARTED:-0}" = "1" ] || return 0
  pg_as "$PG_BIN/pg_ctl" -D "$PG_DIR/data" -m fast stop >/dev/null 2>&1
  PG_STARTED=0
  if [ "${EDUFY_TEST_KEEP_PG:-0}" != "1" ]; then rm -rf "$PG_DIR"; else echo "Postgres-Daten behalten: $PG_DIR"; fi
}

# psql mit Stopp bei Fehler, still
pq() { psql -X -q -v ON_ERROR_STOP=1 "$@"; }
