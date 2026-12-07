# Edufy – lokale Tests

Alle Tests laufen **ohne echtes Supabase, ohne echten Mailversand und ohne Netz** gegen den Stand im Repo.
Sie stammen aus den Testskripten der Agenten (früher nur im flüchtigen Scratchpad) und wurden in Q-001
zusammengeführt, mit relativen Pfaden versehen und an den aktuellen Stand angepasst.
`tests/` steht in `.vercelignore` und wird nicht ausgeliefert.

## Aufruf

```bash
tests/run-all.sh              # alles: JS-Syntax, SQL, Deno, Playwright – Zusammenfassung + Exit-Code
tests/run-all.sh sql deno     # nur einzelne Bereiche (syntax | sql | deno | e2e)
```

Exit-Code `0` = alles grün (übersprungene Bereiche werden nur gemeldet), `1` = mindestens ein Fehler.
Mit `EDUFY_TEST_STRICT=1` zählen übersprungene Bereiche als Fehler. Logs landen in `$TMPDIR/edufy-tests.*`
(Pfad steht am Ende der Ausgabe).

Einzeln (Postgres muss für SQL/Datenbank-E2E laufen – `run-all.sh` startet eines):

```bash
EDUFY_TEST_START_PG=1 tests/sql/run.sh tests/sql/test_unternehmen.sql   # startet selbst ein temporäres Postgres
deno test --allow-read --allow-env --allow-net --allow-run tests/deno/
node tests/e2e/unternehmen.test.js
python3 -B tests/e2e/schueler_konto.test.py
```

## Voraussetzungen

| Bereich | Werkzeug | fehlt es … |
|---|---|---|
| Syntax | `node` | übersprungen |
| SQL, Datenbank-E2E | PostgreSQL ≥ 14 (`initdb`, `pg_ctl`, `psql`; gesucht im `PATH` und unter `/usr/lib/postgresql/*/bin`) | übersprungen mit Hinweis |
| Deno | `deno` 2.x | übersprungen |
| Playwright (Node) | Node ≥ 18, Paket `playwright` (global oder `EDUFY_TEST_NODE_MODULES`) + Chromium | übersprungen |
| Playwright (Python) | `python3` mit `playwright` (Schülertests) | übersprungen |
| axe/QR-Prüfungen | `axe-core`, `jsqr`, `pngjs` aus `tests/e2e/package.json` – `run-all.sh` ruft bei Bedarf `npm install` auf | diese Einzelprüfungen werden übersprungen |

Das Test-Postgres ist **privat und temporär** (eigenes Datenverzeichnis, nur Unix-Socket, wird danach gelöscht);
ein vorhandenes Postgres wird nicht angefasst. Als root wird es über den Benutzer `postgres` gestartet.
Passen Python- und Node-Playwright nicht zur selben Browser-Version, sucht `lib/edufy_pw.py` einen
passenden Chromium unter `PLAYWRIGHT_BROWSERS_PATH` (oder `EDUFY_TEST_CHROMIUM` setzen).

### Umgebungsvariablen

| Variable | Standard | Zweck |
|---|---|---|
| `EDUFY_TEST_PGPORT` | 54329 | Port des Test-Postgres |
| `EDUFY_TEST_PGBIN` | automatisch | Verzeichnis mit `initdb`/`pg_ctl` |
| `EDUFY_TEST_NO_PG` | – | `1` = kein Postgres starten |
| `EDUFY_TEST_PORT` | 18900 | Basisport der Test-Webserver; je Testdatei ein fester Block à 10 Ports (`tests/e2e/lib/ports.json`), bei belegtem Port nimmt der Test den nächsten freien seines Blocks – zwei Läufe parallel kollidieren nicht |
| `EDUFY_TEST_DENO_PORT` | 18780 | Basisport für Edge-Function-Tests; je Test fester Block à 10 Ports (`tests/deno/ports.json`, Helfer `tests/deno/ports.ts`), belegte Ports → nächster freier im Block |
| `EDUFY_TEST_JOBS` | 3 | parallel laufende Playwright-Dateien |
| `EDUFY_TEST_VERBOSE` | – | `1` = auch bestandene Einzelprüfungen ausgeben |
| `EDUFY_TEST_SHOTS` | `$TMPDIR/edufy-e2e-shots` | Screenshots/PDFs der Playwright-Tests |
| `EDUFY_TEST_KEEP_PG` / `EDUFY_TEST_KEEP_DB` | – | `1` = Postgres-Daten bzw. Test-Datenbanken behalten (Fehlersuche) |

## Aufbau

```
tests/
  run-all.sh                 Gesamtlauf
  lib/pg.sh                  temporäres Postgres starten/stoppen
  sql/
    stub.sql                 Supabase-Stub: Rollen anon/authenticated/service_role (BYPASSRLS), auth.users,
                             auth.uid()/role()/jwt() aus request.jwt.claim.sub, Supabase-Standardrechte
    run.sh                   je Testdatei und Schema-Reihenfolge eine frische DB (siehe unten)
    test_*.sql               eine Datei je Bereich, eigene Hilfsfunktionen (Schema t), Ausgabe „ERGEBNIS b f“
    *.nach_reimport.sql      Prüfungen nach erneutem Einspielen aller Schemas (Daten bleiben erhalten)
    migration_f014.sh        Altstand des FV-Schemas (git show 7238ea9) + Altdaten → aktuelles Schema
  deno/
    *_test.ts                Logik der Edge Functions (Mocks im Test) und schueler-eltern-freigabe über HTTP
    pgrest_mock.ts           Mini-PostgREST (/rest/v1/rpc → psql als service_role) + Mail-Mock (Brevo-Format)
    aufraeumen_e2e.sh        schueler-aufraeumen → Mock → Postgres (Fristen, Mails, Protokoll)
    warteliste_doi_e2e.sh    warteliste-doi → Mock → Postgres (Double-Opt-In, Limit, Abmelden)
  daten/
    arbeitsmarkt_schema.test.js  data/arbeitsmarkt*.json gegen docs/content/arbeitsmarkt*.schema.json + Fachregeln (läuft im Bereich syntax)
  e2e/
    lib/common.js, lib/edufy_pw.py   Server-Start im Skript, Modulsuche, Prüf-/Ergebnis-Helfer
    lib/ports.json           feste Port-Blöcke je Testdatei (neue Testdatei = neuer Block eintragen)
    stubs/supabase-*.js      ersetzen js/vendor/supabase-js im Browser (Szenario über window.__STUB)
    *.test.js / *.test.py    Playwright, Chromium 390 px und 1280 px
```

**SQL-Ablauf je Testdatei:** frische Datenbank → `stub.sql` → Schemas in der Reihenfolge
`supabase_setup.sql → supabase_schulen_foerdervereine.sql → sql/unternehmen.sql → sql/landing_waitlist.sql`
**und** in einer zweiten Datenbank `supabase_schulen_foerdervereine.sql → supabase_setup.sql → …`;
jede Reihenfolge wird **zweimal** eingespielt (Idempotenz). Kopfzeile `-- @schemas: setup` = nur
`supabase_setup.sql`; Kopfzeile `-- @schemas: +u009` = zusätzlich `sql/unternehmen-u009.sql` direkt nach
`sql/unternehmen.sql`. Die Testdateien sind dadurch voneinander und von der Reihenfolge unabhängig.

## Was abgedeckt ist

| Datei | Inhalt |
|---|---|
| sql/test_schueler_konto.sql | register_student (Mindestalter, U16/Ü16, Pflichtfelder), Eltern-Freigabe (Token, ersetzt, ab 16, Widerruf), Sperrliste, Rate-Limits, Löschen mit Nachweis, RLS/Rechte |
| sql/test_schueler_aufraeumen.sql | S-009 Löschroutinen mit manipulierten Zeitstempeln (Eltern-Adressen 7 Tage, Token ab 16, Nachweise, Sperrliste, unbestätigte Konten – nie mit FV-Profil –, Inaktivität/Warnung, Protokoll), Rechte, Idempotenz |
| sql/test_schueler_schulzuordnung*.sql | S-015/S-014: fv_schule_kurzinfo, p_school_id nur bei einladbarer Schule, ohne FV-Schema still ignoriert, Entfernen, adresse_geloescht |
| sql/test_foerderverein.sql | F-001…F-012: Registrierung, Dashboard-RPC, Einladungen, Schulleitungs-Anfrage/-Entscheidung, Pilot, Einladungscode, Löschen, Kündigung, Aufräumen |
| sql/test_foerderverein_f014.sql | F-014: Statusmodell, Gremien-Frage, Bestätigungsmail vorbereiten, Widerruf, Kurzcode, Einladung mit Adresse |
| sql/test_unternehmen.sql | U-001…U-006: Registrierung, Pilot (max. 20, Ablauf), Angebote + RLS, anonyme Schulstatistik (k-Anonymität, Abrufbremse), Bewerbungsweg, Vergütung, Aufrufzähler |
| sql/test_unternehmen_u009.sql (+ .nach_reimport) | U-009: Angebotsart/Mindestalter Pflicht bei Praktikum/Schnuppertag, JArbSchG-Regeln (unter 15, Ferien), Zeitraum/Termine/Plätze/Stunden, Sichtbarkeit nach Zeitraum-Ende/Terminen, list_public_offers + Zähler, RLS/Rechte, Altbestand (Zurückziehen, NOT VALID), erneutes Einspielen |
| sql/test_warteliste.sql | G-002/G-005: keine Rechte für anon, Double-Opt-In, Rate-Limit, Status/Bestätigen/Abmelden, Ablauf 30 Tage, Aufräumen |
| sql/migration_f014.sh | Migration Altstand → F-014 (Status-Bugfix, 12→8-stellige Codes) |
| deno/foerderverein_mails*_test.ts | Einladung, Schulleitungs-Mail (v2), Bestätigungsmail, Beitritt, Fehlercodes; SL-Texte identisch in Seite, Dashboard, Mail und SQL |
| deno/schueler_aufraeumen_test.ts | Secret-Prüfung, Dry-Run, Warnmail |
| deno/eltern_freigabe_http_test.ts | schueler-eltern-freigabe über HTTP: Login, Eltern-Mail (nur Hash an DB), Entscheidung, Kind-Mail scheitert, CORS, Log ohne Daten |
| deno/aufraeumen_e2e.sh, warteliste_doi_e2e.sh | Edge Function + Postgres Ende-zu-Ende mit Mail-Mock |
| e2e/schueler_konto.test.py | Registrierung, Dashboard (Merkliste, Vergleich, Pläne, ab 16, unbekannt, gelöscht), Eltern-Freigabe-Seite, edufyKonto-API |
| e2e/schueler_schulzuordnung.test.py | Einladungslink in der Registrierung, Zuordnung im Dashboard, adresse_geloescht |
| e2e/schueler_inhalte.test.py | Berufe, Studium, Förderungen/Selbstcheck, Navigator, Vergleich; Merken/Plan; echte js/schueler-konto.js; Schalter vorläufige Werte |
| e2e/foerderverein*.test.js | Registrierung + Bestätigungsseite (echte supabase-js gegen nachgebildetes Backend), Dashboard in allen Status, Schulleitungsseite, Einladung, QR, Druck/PDF |
| e2e/unternehmen.test.js | Registrierung, Bestätigung, Dashboard (Pilot, Angebote, Statistik), öffentliche Angebote |
| e2e/unternehmen_u009.test.js | U-009: Dashboard-Formular (Pflichtfelder, JArbSchG-Prüfungen, Zeitraum/Termine, Payload), Altbestand, Rückfall ohne U-009-SQL; angebote.html Filter Umkreis/Alter/Zeitraum/Ferien/Schulpraktikum, nichts gespeichert oder gesendet, axe 390/1280 hell/dunkel |
| e2e/landing.test.js | Landingpage, Warteliste über Edge Function (Stub), Bestätigungsseite, Navigation, lokale Schriften, Rechtsseiten |
| e2e/*_design.test.* | Design „Edufy 2.0“ je Bereich: axe hell/dunkel, 320/390/1280, Tippziele, Fokus, Druck |
| e2e/shell.test.js | Header/Footer = Vorlage (`tools/shell.py --check`), Menüs, Mobilmenü, Darstellung inkl. theme-color, axe |
| e2e/design_konsistenz.test.js | D-004 über alle 21 Seiten: keine Hex-Farben/`<style>`/`style="…"` in *.html, CSP `style-src 'self'`, Bereichs-CSS nach `ED-SHELL:HEAD:END`, keine DM-Schriften, keine Hex-Werte in Basis-/Bereichs-CSS; Browser: 390/1280 × hell/dunkel ohne horizontales Scrollen und ohne CSP-/JS-Fehler, genau eine h1, Druck aus dem Dunkelmodus hell; Proben Ghost-/Danger-Hover, Hinweis ohne Symbol, Fehlertext per JS, Felder auf Navy, Fokus programmatisch. Screenshots + Druck-PDFs aller Seiten in `$EDUFY_TEST_SHOTS/design_konsistenz` |
| e2e/seitenkopf.test.js | D-005: alle Seiten außer Startseite × 390/1280 × hell/dunkel: genau eine h1 in `<main>` im Band `.ed-pagehead` (einladung.html: Hero in `<main>`, Titel 52 px), Band Navy, erstes Kind von `<main>`, direkt unter dem Header, Pixelprobe beide Fensterränder, Kontraste h1/Lead/Eyebrow ≥ 4,5, mobil kompakt; Druck ohne Fläche, forced-colors mit Linie; statisch: keine alten Kopf-Klassen, Apple-Touch-Icon/og-image, Schülerkonto-Hinweise mit Symbol. Screenshots in `$EDUFY_TEST_SHOTS/seitenkopf` |

Die Playwright-Tests prüfen zusätzlich kein horizontales Scrollen und keine JS-/Konsolenfehler; die meisten auch
keine externen Requests. Förderverein- und Unternehmenstests laufen außerdem mit axe-core (WCAG 2.1 AA).

## Bekannte Lücken

- **Kein echtes Supabase:** GoTrue (Mailbestätigung, Passwörter, Sessions), PostgREST und das echte
  RLS-Zusammenspiel mit JWTs sind nur nachgebildet (`auth.uid()` aus `request.jwt.claim.sub`, Rollen per
  `set role`). Die Browser-Stubs bilden nur die von den Seiten genutzten Aufrufe nach.
- **Kein echter Mailversand:** Mails gehen an Mocks (Brevo-Format); SMTP, Zustellbarkeit und Darstellung in
  Mailprogrammen sind ungetestet.
- **Kein pg_cron:** Die Aufräumfunktionen werden direkt bzw. über die Edge Function aufgerufen; Zeitpläne nicht.
- Edge Functions laufen lokal unter Deno, nicht in der Supabase-Edge-Runtime (Secrets, Region, JWT-Prüfung
  am Gateway ungetestet).
- `foerderverein-mails` und `schueler-eltern-freigabe` sind nicht gegen eine echte Datenbank Ende-zu-Ende
  getestet (nur Logik bzw. HTTP mit Mock-Antworten).
- Nur Chromium; kein Firefox/Safari, keine echten Mobilgeräte.
- `stubs/supabase-schueler.js` wurde in Q-001 neu geschrieben (das Original im Scratchpad war überschrieben).
- Der Supabase-Stub setzt `auth.users.email_confirmed_at` standardmäßig auf `now()` (bestätigt).
