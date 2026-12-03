#!/usr/bin/env bash
# E2E: Edge Function schueler-aufraeumen (S-009) → Mini-PostgREST (pgrest_mock.ts) → Postgres, Mail-Mock.
# Quelle: QA-Scratchpad s009/e2e.sh. Braucht ein laufendes Postgres über PGHOST/PGPORT/PGUSER (run-all.sh startet eines)
# und deno. Ports: erste vier freie aus dem Block „aufraeumen_e2e“ (tests/deno/ports.json, Basis EDUFY_TEST_DENO_PORT 18780):
# Mock, drei Function-Instanzen. Paralleler zweiter Lauf → nächste freie Ports des Blocks.
set -u
D=$(cd "$(dirname "$0")" && pwd); REPO=$(cd "$D/../.." && pwd); FN=$REPO/supabase/functions/schueler-aufraeumen/index.ts
PORTS=$(deno run --allow-read --allow-env --allow-net "$D/ports.ts" aufraeumen_e2e 4) || { echo "FEHLER keine freien Ports: $PORTS"; exit 2; }
read -r MP P1 P2 P3 <<< "$PORTS"
export E2E_DB=t_aufraeumen_e2e
LOG=$(mktemp -d "${TMPDIR:-/tmp}/edufy-e2e-log.XXXXXX")
P="psql -X -q -v ON_ERROR_STOP=1 -d $E2E_DB"; Q() { psql -X -At -d $E2E_DB <<< "$1"; }
SECRET=0123456789abcdef0123456789abcdef-test
dropdb --if-exists $E2E_DB 2>/dev/null; createdb $E2E_DB || { echo "createdb fehlgeschlagen"; exit 2; }
$P -f "$D/../sql/stub.sql" >/dev/null; $P -f "$REPO/supabase_setup.sql" >/dev/null 2>&1; $P -f "$D/aufraeumen_e2e_seed.sql" >/dev/null
FAIL_TO=kind32@x.de E2E_MOCK_PORT=$MP deno run --allow-net --allow-env --allow-run "$D/pgrest_mock.ts" > $LOG/mock.log 2>&1 & M=$!
start_fn() { # $1 port, rest env
  local port=$1; shift
  env "$@" SUPABASE_URL=http://127.0.0.1:$MP SUPABASE_ANON_KEY=anon SUPABASE_SERVICE_ROLE_KEY=svc DENO_SERVE_ADDRESS=tcp:127.0.0.1:$port \
    deno run --allow-net --allow-env $FN >> $LOG/fn.log 2>&1 &
}
: > $LOG/fn.log
start_fn $P1 EDUFY_CRON_SECRET=$SECRET EDUFY_SITE_URL=https://edufy.example EDUFY_MAIL_FROM=hallo@edufy.example EDUFY_MAIL_PROVIDER=brevo EDUFY_MAIL_API_KEY=k EDUFY_MAIL_API_URL=http://127.0.0.1:$MP/mail; F1=$!
start_fn $P2 EDUFY_CRON_SECRET=$SECRET; F2=$!          # ohne Mail-Konfiguration
start_fn $P3 EDUFY_CRON_SECRET=zu-kurz; F3=$!          # Secret zu kurz
for i in $(seq 1 100); do
  curl -s -o /dev/null 127.0.0.1:$MP/rpcs && curl -s -o /dev/null 127.0.0.1:$P1/ && curl -s -o /dev/null 127.0.0.1:$P2/ && curl -s -o /dev/null 127.0.0.1:$P3/ && break
  sleep 0.2
done
# Antworten müssen von unseren Prozessen kommen – ist einer beendet (Port doch belegt), lieber laut abbrechen
kill -0 $M $F1 $F2 $F3 2>/dev/null || { echo "FEHLER Mock/Function nicht gestartet (Port belegt?) – Logs: $LOG"; kill $M $F1 $F2 $F3 2>/dev/null; echo "ERGEBNIS 0 1"; exit 1; }
pass=0; fail=0
chk() { if [[ "$2" == $3 ]]; then pass=$((pass+1)); else fail=$((fail+1)); echo "FEHLER $1: ist=[$2] soll=[$3]"; fi; }
call() { curl -s -w ' %{http_code}' -X "${METHOD:-POST}" "$@"; }
chk ohne_secret "$(call 127.0.0.1:$P1/)" '*NICHT_BERECHTIGT* 401'
chk falsches_secret "$(call -H "x-edufy-cron-secret: ${SECRET}x" 127.0.0.1:$P1/)" '*NICHT_BERECHTIGT* 401'
chk secret_als_bearer "$(call -H "authorization: Bearer $SECRET" 127.0.0.1:$P1/)" '*NICHT_BERECHTIGT* 401'
chk get_405 "$(METHOD=GET call -H "x-edufy-cron-secret: $SECRET" 127.0.0.1:$P1/)" '*METHODE* 405'
chk secret_zu_kurz_503 "$(call -H "x-edufy-cron-secret: zu-kurz" 127.0.0.1:$P3/)" '*NICHT_KONFIGURIERT* 503'
chk keine_rpc_ohne_secret "$(curl -s 127.0.0.1:$MP/rpcs)" '[]'
# Dry-Run
R=$(call -H "x-edufy-cron-secret: $SECRET" "127.0.0.1:$P1/?dry_run=1"); echo "dry: $R"
chk dry_status "$R" '*"ok":true,"dry_run":true*200'
chk dry_zaehler "$R" '*"eltern_adressen":1,"token_ab_16":0,"nachweise":1,"sperrliste":1,"unbestaetigte_konten":1,"loeschwarnung_gesendet":0,"loeschwarnung_fehlgeschlagen":0,"loeschwarnung_faellig":3,"inaktive_konten":1,"protokoll_alt":0*'
chk dry_keine_mails "$(curl -s 127.0.0.1:$MP/mails)" '[]'
chk dry_db_unveraendert "$(Q "select (select count(*) from auth.users)||'/'||(select count(*) from public.parental_consents where eltern_email is not null)||'/'||(select count(*) from public.student_profiles where loeschwarnung_gesendet_am > now() - interval '1 hour')")" '7/1/0'
chk dry_protokoll "$(Q "select dry_run||'/'||(zaehler->>'inaktive_konten') from public.betrieb_protokoll order by id desc limit 1")" 'true/1'
# Echter Lauf (Versand an kind32 scheitert)
R=$(call -H "x-edufy-cron-secret: $SECRET" 127.0.0.1:$P1/); echo "lauf: $R"
chk lauf_status "$R" '*"ok":false,"dry_run":false*"fehler":?"MAIL_VERSAND_FEHLGESCHLAGEN"?*500'
chk lauf_zaehler "$R" '*"eltern_adressen":1,"token_ab_16":0,"nachweise":1,"sperrliste":1,"unbestaetigte_konten":1,"loeschwarnung_gesendet":2,"loeschwarnung_fehlgeschlagen":1,"loeschwarnung_faellig":3,"inaktive_konten":1,"protokoll_alt":0*'
chk lauf_db "$(Q "select (select count(*) from auth.users)||'/'||(select count(*) from public.parental_consents where eltern_email is not null)||'/'||(select string_agg(vorname, ',' order by vorname) from public.student_profiles where loeschwarnung_gesendet_am > now() - interval '1 hour')||'/'||(select count(*) from auth.users where id = t.u(34))")" '5/0/Jo<script>,Lena/0'
MAILS=$(curl -s 127.0.0.1:$MP/mails)
chk mails_empfaenger "$(echo "$MAILS" | deno eval 'const m=JSON.parse(await new Response(Deno.stdin.readable).text()); console.log(m.map(x=>x.to).sort().join(","))')" 'kind30@x.de,kind31@x.de'
chk mail_text "$(echo "$MAILS" | deno eval 'const m=JSON.parse(await new Response(Deno.stdin.readable).text()); const x=m.find(x=>x.to=="kind30@x.de"); console.log(x.subject+"|"+x.text.replaceAll("\n"," "))')" 'Dein Edufy-Konto wird bald gelöscht|Hallo Lena,*ab dem *20*Merkliste*https://edufy.example/dashboard-schueler.html#anmelden*datenschutz.html#registrierung-schueler*loeschwarnung-v1-2026-12-02*'
chk mail_du_form "$(echo "$MAILS" | deno eval 'const m=JSON.parse(await new Response(Deno.stdin.readable).text()); console.log(m.some(x=>/ Sie | Ihr(en)? /.test(x.text+x.html))?"Sie":"du")')" 'du'
chk mail_html_escaped "$(echo "$MAILS" | deno eval 'const m=JSON.parse(await new Response(Deno.stdin.readable).text()); const x=m.find(x=>x.to=="kind31@x.de"); console.log(x.html.includes("<script>")?"roh":"escaped")')" 'escaped'
chk protokoll_nur_zahlen "$(Q "select count(*) from public.betrieb_protokoll where zaehler::text like '%@%' or zaehler::text like '%Lena%' or array_to_string(fehler, ',') like '%@%'")" '0'
chk protokoll_fehler "$(Q "select array_to_string(fehler, ',') from public.betrieb_protokoll order by id desc limit 1")" 'MAIL_VERSAND_FEHLGESCHLAGEN'
chk fn_log_ohne_daten "$(grep -c -E '@|Lena|kind3' $LOG/fn.log)" '0'
# Zweiter Lauf: idempotent, nur die gescheiterte Warnung ist noch fällig
R=$(call -H "x-edufy-cron-secret: $SECRET" 127.0.0.1:$P1/); echo "lauf2: $R"
chk lauf2_zaehler "$R" '*"eltern_adressen":0,"token_ab_16":0,"nachweise":0,"sperrliste":0,"unbestaetigte_konten":0,"loeschwarnung_gesendet":0,"loeschwarnung_fehlgeschlagen":1,"loeschwarnung_faellig":1,"inaktive_konten":0,"protokoll_alt":0*'
chk lauf2_keine_neuen_mails "$(curl -s 127.0.0.1:$MP/mails | deno eval 'console.log(JSON.parse(await new Response(Deno.stdin.readable).text()).length)')" '2'
# Ohne Mail-Konfiguration: andere Schritte laufen, Warnungen nicht, Fehlercode
Q "update public.student_profiles set letzte_aktivitaet_am = now() - interval '25 months', loeschwarnung_gesendet_am = null where id = t.u(33)" >/dev/null
R=$(call -H "x-edufy-cron-secret: $SECRET" 127.0.0.1:$P2/); echo "ohne mail: $R"
chk ohne_mail "$R" '*"loeschwarnung_gesendet":0*"loeschwarnung_faellig":2,"inaktive_konten":0*"fehler":?"MAIL_NICHT_KONFIGURIERT"?*500'
chk ohne_mail_nicht_geloescht "$(Q "select count(*) from public.student_profiles where id in (t.u(32), t.u(33))")" '2'
chk protokoll_anzahl "$(Q "select count(*) from public.betrieb_protokoll")" '4'
kill $M $F1 $F2 $F3 2>/dev/null; wait 2>/dev/null
dropdb $E2E_DB 2>/dev/null
echo "Aufräumen-E2E: $pass bestanden, $fail fehlgeschlagen (Logs: $LOG)"
echo "ERGEBNIS $pass $fail"
[ $fail = 0 ]
