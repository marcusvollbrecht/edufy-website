#!/usr/bin/env bash
# E2E: Edge Function warteliste-doi (G-005) → Mini-PostgREST (pgrest_mock.ts) → Postgres mit sql/landing_waitlist.sql, Mail-Mock.
# Neu in Q-001 (im Scratchpad gab es nur einen unvollständigen Stub ohne Testtreiber).
# Braucht ein laufendes Postgres über PGHOST/PGPORT/PGUSER (run-all.sh startet eines) und deno.
# Ports: erste drei freie aus dem Block „warteliste_doi_e2e“ (tests/deno/ports.json, Basis EDUFY_TEST_DENO_PORT 18780):
# Mock, Function mit/ohne Mail-Konfiguration. Paralleler zweiter Lauf → nächste freie Ports des Blocks.
set -u
D=$(cd "$(dirname "$0")" && pwd); REPO=$(cd "$D/../.." && pwd); FN=$REPO/supabase/functions/warteliste-doi/index.ts
PORTS=$(deno run --allow-read --allow-env --allow-net "$D/ports.ts" warteliste_doi_e2e 3) || { echo "FEHLER keine freien Ports: $PORTS"; exit 2; }
read -r MP P1 P2 <<< "$PORTS"
export E2E_DB=t_warteliste_e2e
LOG=$(mktemp -d "${TMPDIR:-/tmp}/edufy-e2e-log.XXXXXX")
Q() { psql -X -q -At -d $E2E_DB <<< "$1" 2>&1; }
dropdb --if-exists $E2E_DB 2>/dev/null; createdb $E2E_DB || { echo "createdb fehlgeschlagen"; exit 2; }
psql -X -q -v ON_ERROR_STOP=1 -d $E2E_DB -f "$D/../sql/stub.sql" >/dev/null
psql -X -q -v ON_ERROR_STOP=1 -d $E2E_DB -f "$REPO/sql/landing_waitlist.sql" >/dev/null 2>&1 || { echo "landing_waitlist.sql ließ sich nicht einspielen"; exit 2; }
FAIL_TO=kaputt@example.org E2E_MOCK_PORT=$MP deno run --allow-net --allow-env --allow-run "$D/pgrest_mock.ts" > $LOG/mock.log 2>&1 & M=$!
start_fn() { local port=$1; shift
  env "$@" SUPABASE_URL=http://127.0.0.1:$MP SUPABASE_ANON_KEY=anon SUPABASE_SERVICE_ROLE_KEY=svc DENO_SERVE_ADDRESS=tcp:127.0.0.1:$port \
    deno run --allow-net --allow-env $FN >> $LOG/fn.log 2>&1 & }
start_fn $P1 EDUFY_SITE_URL=https://edufy.example EDUFY_MAIL_FROM=hallo@edufy.example EDUFY_MAIL_PROVIDER=brevo EDUFY_MAIL_API_KEY=k EDUFY_MAIL_API_URL=http://127.0.0.1:$MP/mail; F1=$!
start_fn $P2 EDUFY_SITE_URL=https://edufy.example; F2=$!   # ohne Absender/Anbieter
for i in $(seq 1 100); do
  curl -s -o /dev/null 127.0.0.1:$MP/rpcs && curl -s -o /dev/null -X OPTIONS 127.0.0.1:$P1/ && curl -s -o /dev/null -X OPTIONS 127.0.0.1:$P2/ && break
  sleep 0.2
done
kill -0 $M $F1 $F2 2>/dev/null || { echo "FEHLER Mock/Function nicht gestartet (Port belegt?) – Logs: $LOG"; kill $M $F1 $F2 2>/dev/null; echo "ERGEBNIS 0 1"; exit 1; }
pass=0; fail=0
chk() { if [[ "$2" == $3 ]]; then pass=$((pass+1)); else fail=$((fail+1)); echo "FEHLER $1: ist=[$2] soll=[$3]"; fi; }
post() { local port=$1; shift; curl -s -w ' %{http_code}' -X POST -H 'content-type: application/json' "127.0.0.1:$port/" -d "$@"; }
mails() { curl -s 127.0.0.1:$MP/mails; }
mailfeld() { # $1 Index, $2 Feld
  mails | deno eval "const m=JSON.parse(await new Response(Deno.stdin.readable).text()); const x=m.at($1); console.log(x ? String(x['$2']).replaceAll('\n',' ') : '')"; }
token() { mailfeld "$1" text | grep -o 'token=[A-Za-z0-9_-]*' | head -1 | cut -d= -f2; }

SCHULE='{"typ":"schule","name":"Frau Test","email":"Test@Schule.example","organisation":"GS Test","bundesland":"Bayern","consent_privacy":true}'
chk get_405 "$(curl -s -w ' %{http_code}' 127.0.0.1:$P1/)" '*METHODE* 405'
chk ohne_konfig_503 "$(post $P2 "$SCHULE")" '*MAIL_NICHT_KONFIGURIERT* 503'
chk typ_ungueltig "$(post $P1 '{"typ":"presse","name":"X","email":"x@y.de","consent_privacy":true}')" '*UNGUELTIGE_ANFRAGE* 400'
chk mail_ungueltig "$(post $P1 '{"typ":"schule","name":"X","email":"x@y","organisation":"O","consent_privacy":true}')" '*UNGUELTIGE_ANFRAGE* 400'
chk organisation_fehlt "$(post $P1 '{"typ":"schule","name":"X","email":"x@y.de","consent_privacy":true}')" '*UNGUELTIGE_ANFRAGE* 400'
chk einwilligung_fehlt "$(post $P1 '{"typ":"schule","name":"X","email":"x@y.de","organisation":"O"}')" '*EINWILLIGUNG_FEHLT* 400'
chk eltern_alter_fehlt "$(post $P1 '{"typ":"eltern","name":"X","email":"x@y.de","rolle":"elternteil","consent_privacy":true}')" '*EINWILLIGUNG_FEHLT* 400'
chk unbekannte_aktion "$(post $P1 '{"aktion":"loeschen"}')" '*UNGUELTIGE_ANFRAGE* 400'
chk nichts_gespeichert "$(Q 'select count(*) from public.waitlist')" '0'
chk keine_mail "$(mails)" '[]'
# Eintragen
chk eintragen "$(post $P1 "$SCHULE")" '{"ok":true} 200'
chk eintrag_unbestaetigt "$(Q 'select typ||'"'/'"'||(bestaetigt_am is null)||'"'/'"'||(doi_gesendet_am is not null) from public.waitlist')" 'schule/true/true'
chk mail_an "$(mailfeld -1 to)" 'Test@Schule.example'
chk mail_betreff_sie "$(mailfeld -1 subject)" 'Bitte bestätigen Sie Ihre Anmeldung bei Edufy'
chk mail_link "$(mailfeld -1 text)" '*https://edufy.example/warteliste-bestaetigt.html#token=*&aktion=abmelden*datenschutz.html#warteliste*'
T1=$(token -1)
chk token_43 "${#T1}" '43'
chk nur_hash_gespeichert "$(Q "select count(*) from public.waitlist where doi_token_hash = encode(sha256(convert_to('$T1','UTF8')),'hex')")" '1'
chk token_nicht_im_klartext "$(Q "select count(*) from public.waitlist where row_to_json(waitlist)::text like '%$T1%'")" '0'
chk status_offen "$(Q "set role anon; select public.warteliste_status('$T1')->>'zustand'")" 'offen'
chk bestaetigen "$(Q "set role anon; select public.warteliste_bestaetigen('$T1')->>'zustand'")" 'bestaetigt'
# erneut eintragen: gleiche Antwort, Info-Mail „bereits eingetragen“, Angaben unverändert
chk erneut_gleiche_antwort "$(post $P1 '{"typ":"schule","name":"Anderer Name","email":"test@schule.example","organisation":"Neu","consent_privacy":true}')" '{"ok":true} 200'
chk bereits_mail "$(mailfeld -1 subject)" 'Sie stehen schon auf der Edufy-Warteliste'
chk angaben_unveraendert "$(Q 'select name from public.waitlist')" 'Frau Test'
T2=$(token -1)
chk abmelden "$(Q "set role anon; select public.warteliste_abmelden('$T2')->>'zustand'")" 'geloescht'
chk abgemeldet_leer "$(Q 'select count(*) from public.waitlist')" '0'
# Schüler (Eltern-Tab, Rolle schueler) → Du-Form
chk schueler_eintragen "$(post $P1 '{"typ":"eltern","name":"Lena","email":"lena@schule.example","rolle":"schueler","consent_privacy":true,"consent_age":true}')" '{"ok":true} 200'
chk schueler_du "$(mailfeld -1 subject)" 'Bitte bestätige deine Anmeldung bei Edufy'
# Versand scheitert → 502, neuer Eintrag wieder gelöscht
chk versand_fehler "$(post $P1 '{"typ":"unternehmen","name":"K","email":"kaputt@example.org","organisation":"Firma","consent_privacy":true}')" '*MAIL_VERSAND_FEHLGESCHLAGEN* 502'
chk versand_fehler_geloescht "$(Q "select count(*) from public.waitlist where lower(email) = 'kaputt@example.org'")" '0'
# Rate-Limit je Adresse: 3 Mails/24 h
post $P1 '{"typ":"eltern","name":"Lena","email":"lena@schule.example","rolle":"schueler","consent_privacy":true,"consent_age":true}' >/dev/null
post $P1 '{"typ":"eltern","name":"Lena","email":"lena@schule.example","rolle":"schueler","consent_privacy":true,"consent_age":true}' >/dev/null
chk limit_429 "$(post $P1 '{"typ":"eltern","name":"Lena","email":"lena@schule.example","rolle":"schueler","consent_privacy":true,"consent_age":true}')" '*LIMIT_ERREICHT* 429'
chk fn_log_ohne_daten "$(grep -c -E '@|Lena|Frau Test|token=' $LOG/fn.log)" '0'
kill $M $F1 $F2 2>/dev/null; wait 2>/dev/null
dropdb $E2E_DB 2>/dev/null
echo "Warteliste-DOI-E2E: $pass bestanden, $fail fehlgeschlagen (Logs: $LOG)"
echo "ERGEBNIS $pass $fail"
[ $fail = 0 ]
