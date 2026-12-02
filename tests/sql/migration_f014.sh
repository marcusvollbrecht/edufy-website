#!/usr/bin/env bash
# Migrationstest F-014: Altstand des Förderverein-Schemas (Commit 7238ea9, vor F-014) mit Altdaten einspielen,
# danach das aktuelle supabase_schulen_foerdervereine.sql. Prüft Status-Ableitung (Bugfix „wartet“ trotz Zustimmung)
# und Umstellung 12-stelliger Einladungscodes auf 8-stellige Kurzcodes. Quelle: QA-Scratchpad t/seed_alt.sql.
# Braucht git (Altstand per "git show") und ein laufendes Postgres (PGHOST/PGPORT/PGUSER). Ohne git: übersprungen.
set -u
D=$(cd "$(dirname "$0")" && pwd); REPO=$(cd "$D/../.." && pwd)
ALT=7238ea9; DB=t_migration_f014
alt_sql=$(git -C "$REPO" show "$ALT:supabase_schulen_foerdervereine.sql" 2>/dev/null) || { echo "übersprungen: Altstand $ALT nicht per git verfügbar"; echo "ERGEBNIS 0 0"; exit 0; }
dropdb --if-exists $DB >/dev/null 2>&1; createdb $DB || exit 2
P="psql -X -q -v ON_ERROR_STOP=1 -d $DB"
export PGOPTIONS="${PGOPTIONS:--c client_min_messages=warning}"
$P -f "$D/stub.sql" >/dev/null || exit 2
$P <<< "$alt_sql" >/dev/null 2>&1 || { echo "Altstand ließ sich nicht einspielen"; echo "ERGEBNIS 0 1"; exit 1; }
$P -f "$D/migration_f014_seed.sql" >/dev/null || { echo "Altdaten ließen sich nicht einspielen"; echo "ERGEBNIS 0 1"; exit 1; }
$P -f "$REPO/supabase_schulen_foerdervereine.sql" >/dev/null 2>&1 || { echo "aktuelles Schema scheitert auf Altdaten"; echo "ERGEBNIS 0 1"; exit 1; }
$P -f "$REPO/supabase_schulen_foerdervereine.sql" >/dev/null 2>&1 || { echo "aktuelles Schema scheitert beim zweiten Einspielen"; echo "ERGEBNIS 0 1"; exit 1; }
pass=0; fail=0
Q() { psql -X -q -At -d $DB <<< "$1" 2>&1; }
chk() { if [[ "$2" == $3 ]]; then pass=$((pass+1)); else fail=$((fail+1)); echo "FEHLER $1: ist=[$2] soll=[$3]"; fi; }
chk status_a_zustimmung_liegt_vor "$(Q "select status from public.foerdervereine where id = '00000000-0000-0000-0000-0000000000fa'")" 'zustimmung_liegt_vor'
chk status_b_bleibt_aktiv "$(Q "select status from public.foerdervereine where id = '00000000-0000-0000-0000-0000000000fb'")" 'aktiv'
chk code_b_8_stellig "$(Q "select code ~ '^[ACDEFHJKMNPQRTUVWXY34679]{8}\$' from public.foerderverein_einladungscodes where foerderverein_id = '00000000-0000-0000-0000-0000000000fb'")" 't'
chk alter_code_weg "$(Q "select count(*) from public.foerderverein_einladungscodes where code = 'abcdefghjkmn'")" '0'
chk zustimmung_altfeld_bleibt "$(Q "select coalesce(gremien_bestaetigt::text,'null') || '/' || coalesce(gremien_antwort,'null') || '/' || text_version from public.schulleitung_zustimmungen")" 'true/null/schulleitung-zustimmung-v1-2026-12-02'
chk profile_bleiben "$(Q "select count(*) from public.foerderverein_profiles")" '2'
dropdb $DB >/dev/null 2>&1
echo "Migration F-014: $pass bestanden, $fail fehlgeschlagen"
echo "ERGEBNIS $pass $fail"
[ $fail = 0 ]
