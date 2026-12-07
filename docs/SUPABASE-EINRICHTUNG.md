# Supabase einrichten – Schritt für Schritt (interner Test)

Stand 2026-12-03, nach Sprint 6. Ersetzt die Abschnitte A1/A2 in `docs/SETUP-CHECKLISTE.md` (dort fehlen
Schüler- und Unternehmensbereich, Edge Functions und Aufräumläufe).
Rahmen: **nur interne Tests**, keine echten Nutzer, eigene Test-Adressen. Für den Livegang später ein **neues**
Projekt `edufy-prod` anlegen und alles wiederholen (Phase B).

Benötigt: Supabase-Konto, Supabase CLI (`npm i -g supabase` oder `brew install supabase/tap/supabase`), Terminal im Repo-Ordner.
Dauer: ca. 45–60 Minuten.

---

## 1. Projekt anlegen
1. supabase.com → **New project**, Name `edufy-test`, **Region: Central EU (Frankfurt, eu-central-1)**.
   Die Seiten rufen die Edge Functions mit `region: 'eu-central-1'` auf – eine andere Region passt nicht.
2. Datenbank-Passwort erzeugen und **nur im Passwortmanager** speichern.
3. Bereits angelegt: Testprojekt `https://wfhjsmfqvboqmdxraggr.supabase.co` (Reference ID `wfhjsmfqvboqmdxraggr`). Region unter Project Settings → General prüfen: muss **Frankfurt (eu-central-1)** sein.

## 2. Erweiterungen aktivieren (vor dem SQL!)
Database → Extensions → **pg_cron** und **pg_net** aktivieren.
Grund: `sql/landing_waitlist.sql` legt seinen täglichen Aufräumjob nur an, wenn pg_cron beim Einspielen schon aktiv ist.

## 3. SQL einspielen – genau diese Reihenfolge
SQL Editor → New query → kompletten Dateiinhalt einfügen → **Run**. Jede Datei ist mehrfach ausführbar.

| # | Datei | Inhalt |
|---|---|---|
| 1 | `supabase_schulen_foerdervereine.sql` | Schulen, Fördervereine, Ansprechpersonen, Schulleitungs-Zustimmung, Einladungen, Aufräumen |
| 2 | `supabase_setup.sql` | Schülerkonten, Eltern-Freigabe, Nachweise, Merkliste, Plan, Löschroutinen |
| 3 | `sql/unternehmen.sql` | Unternehmen, Angebote, Schulstatistik, Aufrufzähler, Kennzahlen (bricht bei falscher Reihenfolge ohne Änderung ab) |
| 4 | `sql/landing_waitlist.sql` | Warteliste mit Double-Opt-In |
| 5 | `sql/unternehmen-u009.sql` | Praktikumsbörse (U-009): Termine, Plätze, Ferien/Schulpraktikum, Mindestalter (Jugendarbeitsschutz). **Immer nach Datei 3 – wird Datei 3 erneut eingespielt, danach auch Datei 5 erneut ausführen.** |

Kontrolle danach (SQL Editor):
```sql
-- Jede Tabelle in public muss rls_an = true haben
select tablename, rowsecurity as rls_an from pg_tables where schemaname = 'public' order by 1;
-- Aufräumjob der Warteliste angelegt?
select jobname, schedule from cron.job;
```
Erscheint bei Datei 1 ein NOTICE zu `schools_key_plz_uniq`: ähnliche Testschulen löschen und Datei 1 erneut ausführen.

## 4. Öffentliche Schlüssel ins Repo
Project Settings → API (bzw. „API Keys“):
- Erledigt 2026-12-07: Project URL und Publishable Key stehen in `js/supabase-config.js`.
- Den **service_role / secret key niemals** ins Repo, in Chats oder in die Seiten.

## 5. Authentication
1. **Sign In / Providers → Email**: aktiviert, **„Confirm email“ an**. Andere Anbieter (Google usw.) aus lassen.
2. **Passwort**: Mindestlänge **8** (die Formulare prüfen ebenfalls 8).
3. **URL Configuration**
   - Site URL: `https://edufy.world` (passwortgeschützt per `middleware.js`); für lokale Tests zusätzlich localhost als Redirect URL.
   - Redirect URLs (alle eintragen, die Seiten leiten genau dorthin um):
     ```
     http://localhost:8080/**
     https://edufy.world/**
     ```
     Betroffene Seiten: `dashboard-schueler.html`, `foerderverein-bestaetigung.html`, `unternehmen-bestaetigung.html`
     (Bestätigungs-Link) sowie die Dashboards mit `?modus=passwort` (Passwort vergessen).
4. **Emails → Templates**: „Confirm signup“ und „Reset password“ auf Deutsch umstellen (Betreff + Text,
   `{{ .ConfirmationURL }}` unverändert lassen). Kein Tracking, keine Bilder von fremden Servern.
5. **Wichtig – Mailversand der Anmeldung:** Der eingebaute Supabase-Mailversand schickt nur an Adressen von
   Mitgliedern deines Supabase-Teams und nur wenige Mails pro Stunde. Für den internen Test:
   - entweder nur mit Adressen testen, die im Supabase-Team sind,
   - oder gleich **Authentication → Emails → SMTP Settings** mit dem EU-Postfach (siehe Schritt 6) eintragen –
     dann gehen Bestätigungs- und Passwortmails über denselben Absender wie die Edufy-Mails.

## 6. Mail-Postfach für Edge Functions festlegen
Entscheidung M-6: **EU-Anbieter mit AV-Vertrag, kein Tracking.** Empfohlen: SMTP des Postfach-Anbieters von
hallo@edufy.world. Bis das Postfach existiert, kann für den internen Test ein eigenes EU-Testpostfach dienen.
Notieren: SMTP-Host, Port (465), Benutzer, Passwort, Absenderadresse.

## 7. Edge Functions: Secrets setzen
Im Terminal (Repo-Ordner):
```bash
supabase login
```
```bash
supabase link --project-ref wfhjsmfqvboqmdxraggr
```
Cron-Secret erzeugen (mind. 32 Zeichen):
```bash
openssl rand -hex 32
```
Secrets setzen (Werte ersetzen; nie ins Repo):
```bash
supabase secrets set EDUFY_SITE_URL=http://localhost:8080 EDUFY_MAIL_FROM=hallo@edufy.world EDUFY_MAIL_FROM_NAME=Edufy EDUFY_MAIL_PROVIDER=smtp EDUFY_SMTP_HOST=<smtp-host> EDUFY_SMTP_PORT=465 EDUFY_SMTP_USER=<smtp-benutzer> EDUFY_SMTP_PASS=<smtp-passwort> EDUFY_CRON_SECRET=<cron-secret> EDUFY_ALLOWED_ORIGINS=http://localhost:8080
```
Hinweise:
- `EDUFY_SITE_URL` bestimmt die Links in den Mails (Eltern-Freigabe, Schulleitung, Einladungen, Warteliste).
  Für die Vercel-Preview später auf deren URL ändern (und `EDUFY_ALLOWED_ORIGINS` ergänzen, kommagetrennt).
- Absender anders als hallo@edufy.world? Dann dem PM Bescheid geben: Das Schüler-Dashboard nennt den Absender
  fest (`ELTERN_MAIL_ABSENDER`).
- Optional: `EDUFY_MAIL_REPLY_TO`, `EDUFY_VERANTWORTLICH` (Anbietername für den Mail-Fuß, nach GmbH-Gründung),
  `EDUFY_AUFRAEUMEN_MAX_MAILS` (Standard 200).
- `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` setzt Supabase automatisch.
- US-Anbieter (postmark/resend) nur mit `EDUFY_MAIL_ALLOW_NON_EU=true` – für Edufy **nicht** verwenden.

## 8. Edge Functions deployen
Das Projekt nutzt die neuen API-Schlüssel (`sb_publishable_…`). Diese sind keine JWTs; die eingebaute JWT-Prüfung der
Edge Functions würde Aufrufe ohne Anmeldung (Warteliste, Eltern-Entscheidung, Schulleitung, Beitrittsanfrage) ablehnen.
Deshalb **alle vier** Functions mit `--no-verify-jwt` deployen. Das ist sicher, weil jede Function selbst prüft:
angemeldete Aktionen über `/auth/v1/user` (echtes Login nötig), anonyme Aktionen über Token/Rate-Limit,
`schueler-aufraeumen` über das Cron-Secret.
```bash
supabase functions deploy schueler-eltern-freigabe --no-verify-jwt
```
```bash
supabase functions deploy foerderverein-mails --no-verify-jwt
```
```bash
supabase functions deploy warteliste-doi --no-verify-jwt
```
```bash
supabase functions deploy schueler-aufraeumen --no-verify-jwt
```
Kontrolle: Edge Functions → alle vier „Active“.

## 9. Tägliche Aufräumläufe einrichten
**9a – Probelauf Schüler** (ändert nichts, verschickt nichts):
```bash
curl -s -X POST -H "x-edufy-cron-secret: <cron-secret>" "https://wfhjsmfqvboqmdxraggr.supabase.co/functions/v1/schueler-aufraeumen?dry_run=1"
```
Erwartet: `{"ok":true,"dry_run":true,…,"fehler":[]}`.

**9b – Jobs anlegen** (SQL Editor, Werte ersetzen, einmal ausführen):
```sql
select vault.create_secret('https://wfhjsmfqvboqmdxraggr.supabase.co', 'edufy_projekt_url');
select vault.create_secret('<cron-secret>', 'edufy_cron_secret');

select cron.schedule('edufy-schueler-aufraeumen', '15 3 * * *', $job$
  select net.http_post(
    url     := (select decrypted_secret from vault.decrypted_secrets where name = 'edufy_projekt_url')
               || '/functions/v1/schueler-aufraeumen',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-edufy-cron-secret',
               (select decrypted_secret from vault.decrypted_secrets where name = 'edufy_cron_secret')),
    body    := '{}'::jsonb,
    timeout_milliseconds := 120000);
$job$);

select public.foerderverein_aufraeumen(true);   -- Probelauf Förderverein, zählt nur
select cron.schedule('edufy-bereiche-aufraeumen', '25 3 * * *', $$
  select public.foerderverein_aufraeumen();
  select public.edufy_offer_aufrufe_aufraeumen();
$$);
```
Kontrolle:
```sql
select jobname, schedule, active from cron.job order by 1;
-- erwartet: edufy-bereiche-aufraeumen, edufy-schueler-aufraeumen, edufy-warteliste-aufraeumen
```
Fehlt `edufy-warteliste-aufraeumen` (pg_cron war beim Einspielen noch aus): `sql/landing_waitlist.sql` einfach erneut ausführen.
Überwachung und Fehlercodes: `docs/BETRIEB.md` Abschnitte 4–5.

## 10. Einstellungen für den internen Test prüfen (SQL Editor)
```sql
select pilot_max_unternehmen, statistik_interessen_freigegeben, bewerbung_extern_erlaubt, aufrufe_max_pro_tag
  from public.unternehmen_einstellungen;
```
Erwartet: 20 / false / true / 500. `statistik_interessen_freigegeben` bleibt **aus** (offene Entscheidung).
`bewerbung_extern_erlaubt` vor einem echten Pilot ggf. auf `false` (Anwaltsfrage).

## 11. Backups und Logs (für die Datenschutzerklärung notieren)
- Database → Backups: Aufbewahrungsdauer notieren → Platzhalter in `datenschutz.html`.
- Gateway-/API-Log-Aufbewahrung laut Plan notieren → Platzhalter „Speicherdauer der Gateway-Logs“.
- Authentication → Sessions/JWT: Gültigkeitsdauer notieren → Platzhalter „Gültigkeitsdauer des Tokens“.

## 12. Rauchtest (lokal)
```bash
python3 -m http.server 8080
```
Dann `http://localhost:8080` mit eigenen Test-Adressen (z. B. `marcus+lena@…`) durchspielen:
1. **Warteliste** (Eltern/Lehrkräfte): Bestätigungsmail kommt, Link bestätigt den Eintrag.
2. **Förderverein**: Registrierung → Bestätigungsmail → Dashboard; Schulleitung anfragen (zweite eigene Adresse)
   → `schulleitung-zustimmung.html` → zustimmen → Bestätigungsmail an die Schulleitung.
3. **Schüler 15 Jahre**: Registrierung → Bestätigungsmail → Eltern-Mail an dritte eigene Adresse → freigeben → Konto aktiv.
   Merken und Plan speichern auf `berufe.html` / `navigator.html`.
4. **Unternehmen**: Registrierung → Bestätigung → im SQL Editor freischalten:
   ```sql
   select id, name, status from public.companies order by created_at;
   select public.admin_set_company_status('<company-uuid>', 'pilot_aktiv');
   ```
   → Angebot anlegen und veröffentlichen → erscheint auf `angebote.html`; Beschreibung öffnen → Zähler im Dashboard.
5. Gremien-Fall (optional): bei der Schulleitungs-Zustimmung „Gremien: weiß nicht“ → danach
   `select public.fv_admin_gremien_geklaert('<zustimmung-id>', 'Test');`
6. Probelauf der Aufräumjobs (9a) liefert keine Fehler.

Fehler bitte mit Seite, Schritt und angezeigtem Fehlercode (`EDUFY:…`) an den PM.

## Vor dem Livegang (nicht jetzt)
Neues Projekt `edufy-prod` (EU), alles oben wiederholen mit `https://edufy.world`; DPA mit Supabase abschließen;
eigener EU-SMTP mit AV-Vertrag; Platzhalter aus Schritt 11 in `datenschutz.html` füllen. Siehe `docs/SETUP-CHECKLISTE.md` Phase B.
