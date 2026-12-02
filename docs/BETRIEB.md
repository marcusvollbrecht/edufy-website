# Betrieb – Löschroutinen Schülerbereich (S-009)

Stand 2026-12-02. Für Marcus bzw. die Person, die das Supabase-Projekt betreut.
Wichtig: Bis zur GmbH-Gründung gibt es nur interne Tests ohne echte Nutzerdaten. Den täglichen Lauf trotzdem
so einrichten, wie er später live laufen soll, und vorher mit dem Dry-Run prüfen.

## 1. Was wird wann gelöscht?

Die Fristen stehen in `datenschutz.html` (Abschnitte „Schülerkonto“ und „Eltern-Freigabe“) und in
`docs/legal/2026-11-25-review-sprint3-schueler.md` Abschnitt 3.6. Die Umsetzung liegt in `supabase_setup.sql`.

| Schritt (Zähler) | Frist | SQL-Funktion |
|---|---|---|
| `eltern_adressen` | Eltern-Adresse aus nicht erteilten Anfragen **7 Tage** nach Ersetzen, Fehlschlag oder Ablauf des Links löschen. Bei ersetzten/fehlgeschlagenen Links auch den Token-Hash. Der Link einer nur abgelaufenen Anfrage bleibt zum **Ablehnen** nutzbar. | `schueler_aufraeumen_eltern_adressen` |
| `token_ab_16` | `token_hash` erteilter Freigaben, sobald das Kind sicher 16 ist → `null` | `schueler_aufraeumen_token_ab_16` |
| `nachweise` | Freigabe-Nachweise nach `aufbewahren_bis` (Ende des 3. Kalenderjahres) löschen | `schueler_aufraeumen_nachweise` |
| `sperrliste` | Sperrliste („Ich kenne dieses Kind nicht“) nach `gesperrt_bis` (12 Monate) löschen | `schueler_aufraeumen_sperrliste` |
| `unbestaetigte_konten` | Schülerkonten (`rolle = schueler`), deren E-Mail-Adresse nach **7 Tagen** nicht bestätigt ist, löschen (nie Förderverein-Konten) | `schueler_aufraeumen_unbestaetigt` |
| `loeschwarnung_*` | Vorwarnung per Mail, wenn das Konto **24 Monate − 30 Tage** nicht genutzt wurde | `schueler_loeschwarnung_kandidaten`, `schueler_loeschwarnung_gesendet` |
| `inaktive_konten` | Konto löschen, wenn **24 Monate** keine Anmeldung **und** die Vorwarnung mindestens **30 Tage** alt ist | `schueler_aufraeumen_inaktiv` |
| `protokoll_alt` | Einträge in `betrieb_protokoll` nach 13 Monaten löschen | `schueler_aufraeumen_protokoll` |

Regeln:
- Als „Nutzung“ zählt der späteste dieser Zeitpunkte: Aufruf des Dashboards (`letzte_aktivitaet_am`), Anmeldung laut
  Supabase-Auth (`last_sign_in_at`) oder Anlage des Kontos.
- Wer sich nach der Vorwarnung anmeldet, behält sein Konto. Die Warnung wird zurückgesetzt und gilt nicht mehr.
- **Ohne zugestellte Vorwarnung wird nie wegen Inaktivität gelöscht.** Ist der Mailversand nicht eingerichtet oder
  scheitert die Mail an ein Konto dauerhaft, bleibt das Konto bestehen (siehe Abschnitt 6).
- Wartende Konten unter 16 werden nicht nach einer Frist gelöscht (M-2), wohl aber nach 24 Monaten Inaktivität (M-7).
- Wird ein Konto mit erteilter Eltern-Freigabe gelöscht, archiviert die Datenbank den Nachweis
  (Löschgrund `inaktivitaet`) bis zum Ende des dritten Kalenderjahres.
- Alle Schritte sind idempotent: Ein zweiter Lauf direkt danach ändert nichts mehr.

## 2. Einmalige Einrichtung

### 2.1 SQL einspielen
Supabase → SQL Editor → kompletten Inhalt von `supabase_setup.sql` einfügen → „Run“. Die Datei ist mehrfach
ausführbar und migriert den bisherigen Stand (neue Spalte `loeschwarnung_gesendet_am`, Tabelle `betrieb_protokoll`).

### 2.2 Secrets setzen
Ein langes Zufalls-Secret erzeugen, z. B. im Terminal:

```bash
openssl rand -hex 32
```

Dann in Supabase → Edge Functions → Secrets (oder per CLI):

```bash
supabase secrets set EDUFY_CRON_SECRET=<das erzeugte Secret>
# optional: höchstens so viele Vorwarnungen je Lauf (Standard 200)
supabase secrets set EDUFY_AUFRAEUMEN_MAX_MAILS=200
```

Die Mail-Secrets (`EDUFY_SITE_URL`, `EDUFY_MAIL_FROM`, `EDUFY_MAIL_PROVIDER`, SMTP- bzw. API-Zugang) sind dieselben wie
für die Eltern-Mail (Beschreibung im Kopf von `supabase/functions/_shared/mail.ts`). Das Secret nie ins Repo schreiben.

### 2.3 Functions deployen
Beide Functions neu deployen, weil die Mail-Hilfen jetzt gemeinsam in `supabase/functions/_shared/` liegen:

```bash
supabase functions deploy schueler-eltern-freigabe
supabase functions deploy schueler-aufraeumen --no-verify-jwt
```

`--no-verify-jwt`: Der Cron-Aufruf braucht keinen Supabase-Schlüssel. Geschützt ist die Function allein durch das
Secret im Header `x-edufy-cron-secret`. Ohne passendes Secret antwortet sie mit 401 und tut nichts.
Region: Edge Functions in der EU ausführen (wie bei der Eltern-Mail).

### 2.4 Erst testen: Dry-Run
Der Dry-Run zählt nur. Er ändert nichts und verschickt keine Mails:

```bash
curl -s -X POST \
  -H "x-edufy-cron-secret: <EDUFY_CRON_SECRET>" \
  "https://<projekt-ref>.supabase.co/functions/v1/schueler-aufraeumen?dry_run=1"
```

Antwort, z. B.:

```json
{"ok":true,"dry_run":true,"zaehler":{"eltern_adressen":0,"token_ab_16":0,"nachweise":0,"sperrliste":0,
 "unbestaetigte_konten":0,"loeschwarnung_gesendet":0,"loeschwarnung_fehlgeschlagen":0,
 "loeschwarnung_faellig":0,"inaktive_konten":0,"protokoll_alt":0},"fehler":[],"dauer_ms":310}
```

Plausibel? Dann den täglichen Lauf einrichten.

## 3. Täglichen Lauf einrichten (nicht automatisch aktiv)

Das folgende SQL wird **nicht** automatisch ausgeführt. Marcus führt es einmal im SQL Editor aus.
Variante A (empfohlen) nutzt `pg_cron` und `pg_net`, das Secret liegt im Supabase Vault (nicht im Job-Text).
Hinweis: `pg_cron` rechnet in UTC. 03:15 UTC entspricht 04:15 bzw. 05:15 Uhr deutscher Zeit.

```sql
-- 1) Erweiterungen (alternativ: Dashboard → Database → Extensions → pg_cron und pg_net aktivieren)
create extension if not exists pg_cron;
create extension if not exists pg_net;

-- 2) Projekt-URL und Secret im Vault ablegen (Werte ersetzen; nur einmal ausführen)
select vault.create_secret('https://<projekt-ref>.supabase.co', 'edufy_projekt_url');
select vault.create_secret('<EDUFY_CRON_SECRET>', 'edufy_cron_secret');

-- 3) Täglicher Job
select cron.schedule(
  'edufy-schueler-aufraeumen',
  '15 3 * * *',
  $job$
  select net.http_post(
    url     := (select decrypted_secret from vault.decrypted_secrets where name = 'edufy_projekt_url')
               || '/functions/v1/schueler-aufraeumen',
    headers := jsonb_build_object(
                 'Content-Type', 'application/json',
                 'x-edufy-cron-secret',
                 (select decrypted_secret from vault.decrypted_secrets where name = 'edufy_cron_secret')),
    body    := '{}'::jsonb,
    timeout_milliseconds := 120000
  );
  $job$
);
```

Dry-Run über denselben Weg, z. B. als einmaliger Test vor dem Job:

```sql
select net.http_post(
  url     := (select decrypted_secret from vault.decrypted_secrets where name = 'edufy_projekt_url')
             || '/functions/v1/schueler-aufraeumen?dry_run=1',
  headers := jsonb_build_object('Content-Type', 'application/json', 'x-edufy-cron-secret',
             (select decrypted_secret from vault.decrypted_secrets where name = 'edufy_cron_secret')),
  body    := '{}'::jsonb);
```

Variante B: Supabase Dashboard → Integrations → Cron → „Create job“ → Typ „Supabase Edge Function“, Methode POST,
Function `schueler-aufraeumen`, Zeitplan `15 3 * * *`, Header `x-edufy-cron-secret` mit dem Secret.
Das Dashboard legt dabei denselben `pg_cron`-Job an. Nachteil: Das Secret steht im Klartext im Job.

Wenn das Secret gewechselt wird: neues Secret per `supabase secrets set` setzen und im Vault aktualisieren
(`select vault.update_secret((select id from vault.secrets where name = 'edufy_cron_secret'), '<neu>');`).

Abschalten:

```sql
select cron.unschedule('edufy-schueler-aufraeumen');
```

## 4. Kontrolle

```sql
-- Letzte Läufe (nur Zähler und Fehlercodes, keine personenbezogenen Daten)
select lauf_am, dry_run, zaehler, fehler, dauer_ms
  from public.betrieb_protokoll
 where bereich = 'schueler'
 order by lauf_am desc
 limit 14;

-- Lief der Job überhaupt? (pg_cron)
select start_time, status, return_message
  from cron.job_run_details
 where jobid = (select jobid from cron.job where jobname = 'edufy-schueler-aufraeumen')
 order by start_time desc limit 7;

-- HTTP-Antworten der Function (pg_net hält sie nur kurz vor)
select created, status_code, left(content::text, 300) from net._http_response order by created desc limit 7;
```

Pro Tag sollte genau ein Eintrag mit `dry_run = false` und leerem `fehler` erscheinen.

## 5. Fehlercodes im Protokoll

| Code | Bedeutung | Was tun |
|---|---|---|
| `MAIL_NICHT_KONFIGURIERT` | Vorwarnungen fällig, aber Mail-Secrets fehlen | Mail-Secrets setzen. Bis dahin wird kein Konto wegen Inaktivität gelöscht. |
| `MAIL_VERSAND_FEHLGESCHLAGEN` | Mindestens eine Vorwarnung kam beim Anbieter nicht an (`loeschwarnung_fehlgeschlagen`) | Anbieter prüfen. Der nächste Lauf versucht es erneut (Abschnitt 6). |
| `WARNUNG_SPEICHERN:<CODE>` | Mail verschickt, Zeitpunkt nicht gespeichert | Folge: evtl. eine zweite Mail am nächsten Tag. Datenbank-Logs prüfen. |
| `<SCHRITT>:<CODE>` (z. B. `NACHWEISE:INTERN`) | Ein Schritt ist fehlgeschlagen, die anderen liefen | SQL neu einspielen bzw. Datenbank-Logs prüfen |
| `PROTOKOLL:<CODE>` | Protokoll konnte nicht geschrieben werden | Steht nur in der HTTP-Antwort und im Function-Log |

HTTP-Status: 200 = ok, 401 = Secret falsch, 405 = keine POST-Anfrage, 500 = mindestens ein Fehlercode,
503 = `EDUFY_CRON_SECRET` fehlt oder ist kürzer als 32 Zeichen.

## 6. Manuelle Fälle

**Vorwarnung kommt dauerhaft nicht an.** Taucht `loeschwarnung_fehlgeschlagen > 0` an vielen Tagen hintereinander auf
(z. B. weil das Postfach nicht mehr existiert), bleibt das Konto bestehen. Das ist so gewollt:
Die Datenschutzerklärung verspricht eine Nachricht vor der Löschung. Die DSB entscheidet im Einzelfall.
Betroffene Konten (nur im SQL Editor als Projekt-Owner):

```sql
select k.id, k.aktivitaet
  from public.edufy_aufr_loeschwarnung_kandidaten() k
 where k.aktivitaet < now() - interval '24 months';
```

Ein so ausgewähltes Konto löscht man mit:
`begin; select set_config('edufy.loeschgrund', 'inaktivitaet', true); delete from auth.users where id = '<id>'; commit;`

**Datensicherungen.** Gelöschte Daten bleiben bis zum Ablauf der Supabase-Backups dort gespeichert. Die Backup-Dauer
steht noch als Platzhalter in `datenschutz.html` (Projekteinstellungen → Database → Backups prüfen).

## 7. Tests (für Entwickler)

Getestet am 2026-12-02 gegen ein lokales PostgreSQL 16 mit Supabase-Stubs (Rollen `anon`, `authenticated`,
`service_role`, `auth.users`, `auth.uid()`):
- SQL: jede Frist mit manipulierten Zeitstempeln knapp vor und knapp nach der Grenze, Dry-Run ändert nichts,
  zweiter Lauf = 0, Rechte (anon/authenticated ohne Zugriff, interne Funktionen auch nicht für service_role),
  RLS von `betrieb_protokoll`, Protokoll nimmt nur Zahlen und Codes an, Migration vom Stand S-005 mit Daten.
- Edge Function: `deno check`, `deno lint`, End-to-End mit Mock für PostgREST (leitet RPCs als `service_role` an
  Postgres weiter) und Mail-API: Secret, Dry-Run, Versand, Fehlschlag, ohne Mail-Konfiguration, keine Adressen in Logs.
- Regression `schueler-eltern-freigabe` nach dem Auslagern der Mail-Hilfen: Antworten und Mails Byte für Byte gleich.

Förderverein (F-004): `betrieb_protokoll` akzeptiert schon `bereich = 'foerderverein'`. Die Aufräumroutine dafür
fehlt noch.

## 8. Weitere tägliche Aufräumläufe (andere Bereiche)

Zusätzlich zur Schüler-Routine täglich per pg_cron als service_role ausführen (jeweils vorher einmal mit Probelauf ansehen):

```sql
select public.foerderverein_aufraeumen(true);   -- Probelauf, zählt nur
select public.foerderverein_aufraeumen();       -- Förderverein: unbestätigte Konten, Einladungen, Anfragen
select public.warteliste_aufraeumen();          -- Warteliste: unbestätigt > 30 Tage, Abmeldungen
select public.edufy_offer_aufrufe_aufraeumen(); -- Unternehmen: Aufrufzähler älter als 400 Tage
```

Beispiel-Job (nachdem pg_cron aktiv ist):

```sql
select cron.schedule('edufy-bereiche-aufraeumen', '25 3 * * *', $$
  select public.foerderverein_aufraeumen();
  select public.edufy_offer_aufrufe_aufraeumen();
$$);
```
`warteliste_aufraeumen()` legt sein eigenes Cron-Job an, wenn pg_cron beim Einspielen von `sql/landing_waitlist.sql` schon aktiv war.
