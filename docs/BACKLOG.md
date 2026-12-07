# Edufy Backlog

Format je Eintrag:
`- [ ] <ID> | <Bereich: S/F/U/G> | <Prio: P0–P3> | <Titel> — Akzeptanz: <…> — Quelle: <Marcus/feedback-Pfad>`

Bereiche: S = Schüler & Content, F = Förderverein, U = Unternehmen, G = Gemeinsam (PM entscheidet)

## Aktueller Sprint
Sprint 1 (2026-11-25) — Ziel: Förderverein-Onboarding Ende-zu-Ende + Landingpage launchfähig (technisch/a11y)
Status: abgeschlossen 2026-11-25 – siehe Erledigt.

Sprint 2 (2026-11-25) — Ziel: Website-Texte rechtlich entschärft und auf Edufy umgestellt, Förderverein-Seiten an Entscheidungen angepasst
- G-007 + G-003 → edufy-dev-landing (Freigabe: index.html, impressum.html, datenschutz.html)
- F-008 → edufy-dev-foerderverein (Freigabe: eigene Seiten + supabase_schulen_foerdervereine.sql)
- G-006 → PM (erledigt, Datenschutz-Absatz streicht edufy-dev-landing)
- danach: Review edufy-legal, Testrunde edufy-test-foerderverein
Status: abgeschlossen 2026-11-25. Website-Texte rechtlich vorgeprüft und umgesetzt; Livegang blockiert nur noch durch Punkte bei Marcus (Impressum, Datenschutz-Platzhalter, AV-Verträge, Postfach, Zahlenprüfung docs/ZAHLEN-PRUEFEN.md).

## Entschiedene Punkte (Marcus, 2026-11-25)
- Marke: **Edufy** (edufy.world) überall; Kontakt künftig hallo@edufy.world.
- Förderverein-Beteiligung: **30 % fix** auf Unternehmensverträge über ihre Schule.
- Kommunikation: öffentlich nur „Beteiligung an den Einnahmen“, **kein Prozentsatz** auf Website/Registrierung; Details im persönlichen Gespräch.
- Steuer/Gemeinnützigkeit: Vorprüfung durch Agent **edufy-steuer**, Ergebnis zur Bestätigung an echten Steuerberater.
- Werbeaussagen Landingpage: **erst Prüfung durch Agent edufy-legal**, dann Umsetzung (G-003).
- Schülerdaten: Unternehmen sehen **nur Statistiken je Schule**; Details zu Schülern erst, wenn der Schüler **aktiv Kontakt** zum Unternehmen aufnimmt.
- Schulleitung: **formale Zustimmung** der Schulleitung, bevor ein Förderverein aktiv wird.
- Förderverein-Laufzeit: **Jahresvertrag** (Registrierung selbst bleibt kostenlos/unverbindlich; Vertrag bei Aktivierung).
- Schüler unter 16: **Eltern-Freigabe per E-Mail-Link**; bis dahin eingeschränktes Konto (keine Unternehmenskontakte).
- Preise Unternehmen: **Pilotphase kostenlos**, Preise danach anhand Feedback.
- Zahlung: **Stripe** (Billing, SEPA, Rechnung); Auszahlung an Fördervereine per Gutschrift.

## Entschiedene Punkte (Marcus, 2026-11-25, Runde 2)
- Rechtsträger: **GmbH**, Gründung erst, wenn alles steht und getestet ist.
- PM 2026-12-02: `.vercelignore` schließt docs/, feedback/, sql/, supabase/, .claude/ aus; `vercel.json` setzt `X-Robots-Tag: noindex` für alle Seiten – **beim öffentlichen Start entfernen**.
- Bis zur Gründung: **komplett intern testen** – keine echten Nutzer, kein öffentlicher Livegang, keine echten Daten (nur lokale/Agenten-Tests, ggf. Supabase-Testprojekt mit Testdaten).
- Pilotphase Unternehmen: **6 Monate kostenlos, max. 20 Pilotunternehmen** (Website angepasst).
- Jahresvereinbarung Förderverein: **beginnt erst nach der Pilotphase** (mit dem ersten zahlenden Unternehmen); in der Pilotphase nur kurze, jederzeit kündbare Pilotvereinbarung.
- Nachwirkung: Beteiligung läuft für während der Laufzeit geschlossene Unternehmensverträge **bis zu deren aktuellem Laufzeitende** weiter, nicht für Verlängerungen.
- Datenschutzbeauftragte/r: **interne Person** (mit Fachkundeschulung, nicht Geschäftsführung).
- Landingpage „Vier Zielgruppen“: bleibt ohne Pilot-Zusatz.
- **Schülerkonten und gut aufbereiteter Schüler-Content sind Voraussetzung für den Pilot** – ohne sie kein Pilotstart. Minderjährigen-Fragen an den Anwalt bleiben in Gruppe „vor Pilotstart zwingend“.

## Entschiedene Punkte (Marcus, 2026-11-29, Schülerbereich)
- Vergütungen im **internen Test vorläufig anzeigen** (Kennzeichnung „vorläufig – Prüfung läuft“), vor öffentlichem Start prüfen und Schalter umlegen.
- Kontonutzen im Pilot: **Merkliste + Vergleich, persönlicher Plan, Praktikums-/Kontaktanfrage** (Kontakt erst nach Anwaltsantwort und eigener Eltern-Freigabe).
- M-1 Mindestalter **12**. M-2 Wartende U16-Konten bleiben eingeschränkt; **Löschung nur bei Ablehnung/Widerruf der Eltern** (Kind vorher informiert). M-3 Eltern geben **jetzt nur das Konto frei**, Kontaktfunktion braucht später eigene Freigabe + Info-Mail je Kontakt. M-4 **Ab 16 entscheidet das Kind selbst** (Eltern-Link wirkungslos, Eltern vorab informiert). M-5 **Keine Eltern-Info bei 16/17**. M-6 **EU-Mail-Anbieter** mit AV-Vertrag, kein Tracking. M-7 **Löschung nach 24 Monaten Inaktivität**, Vorwarnung 30 Tage.

## Design-Entscheidung Marcus (2026-12-02, ersetzt den ersten Wunsch)
- Richtung **„Edufy 2.0“**: Dunkelblau #0B2D5C (Primär, Vertrauen), Orange #FF7A00 (Akzent, Dynamik), Blau #2563EB (Links/Aktionen), Hellgrau #F3F5F8 (Flächen), Anthrazit #374151 (Text), Weiß. Montserrat (Headlines, Bold/SemiBold) + Inter (Text, Regular/Medium) – **lokal ausliefern**.
- Logo: Kompass, links dunkelblau mit Dokument + Mauszeiger (White-Collar), rechts orange mit Schraubenschlüssel + Zahnrad (Blue-Collar), Wortmarke „Edufy.“ mit orangem Punkt, Claim „BILDUNG · BERUF · PERSPEKTIVE“. App-Icon und Logo hell/dunkel.
- Icons: Linien-Icons in Dunkelblau mit orangen Akzenten (Orientierung, Bildung, Beruf, White-Collar, Blue-Collar, Praxis, Unternehmen, Perspektive …).
- Website: Navigation Entdecken / Orientieren / Lernen / Jobs & Ausbildung, Suche, „Login“ (Rahmen) + „Registrieren“ (orange); Hero dunkelblau „Dein Kompass für Bildung und Beruf.“ mit orangen Schlüsselwörtern, orange Primär-CTA; Leiste „Berufe entdecken · Stärken erkennen · Weg finden · Durchstarten“.
- **Freigabe Marcus 2026-12-03:** Designsystem „Edufy 2.0“ (docs/design/vorschau.html) freigegeben. „Lernen“ ausblenden bis Inhalte existieren; Dark Mode Standard „wie System“; SVG-Illustration bis Fotos mit Bildrechten vorliegen; Logo vor Start markenrechtlich prüfen (mit Markenrecherche „Edufy“).
- Vorschlag A (Grau/Gelb/Pink) ist verworfen; css/edufy-*.css und assets/icons/ werden auf B umgebaut.

## Design-Wunsch Marcus (2026-12-02, verworfen)
- Neues Farbschema: **helle Grautöne, Gelbtöne, Pink/Lila-Akzente**. **Eigene Icons im neuen CI** statt Standard-Icons/Emojis.
- [x] D-001 | G | P1 | Designsystem: css/edufy-tokens.css, css/edufy-base.css, assets/icons/*.svg, docs/design/README.md, Vorschau docs/design/vorschau.html — Owner: edufy-design
- [x] D-003 | G | P1 | ENTSCHIEDEN 2026-12-02: **Vorschlag B „Edufy 2.0“** (Moodboard von Marcus). Vorher offen: Vorschlag A (D-001: warme Grautöne, Gelb, Pink/Lila, eigene Icons – docs/design/vorschau.html) vs. Vorschlag B „Edufy 2.0“ von Marcus (Navy/Orange/Blau, Montserrat/Inter, Kompass-Logo, Dark Mode – docs/design/vorschlag-b-edufy-2.html). Bei B: Schriften lokal ausliefern (kein Google-Request), Icons im B-Stil neu zeichnen — Entscheidung Marcus
- [x] D-002 | G | P1 | Rollout des Designsystems auf alle Seiten (nach Freigabe D-001 durch Marcus und nach Abschluss Sprint 4) — Owner: edufy-design + Bereichsentwickler

## Sprint 5 (2026-12-03) — Ziel: gemeinsame Navigation + Design „Edufy 2.0“ auf allen Seiten
1. G-001 gemeinsamer Header/Footer (Rollen-Login, Navigation Entdecken/Orientieren/Jobs & Ausbildung, Theme) → edufy-design, berührt alle Seiten (allein)
2. D-002 Rollout parallel je Bereich: Landing + Rechtsseiten (edufy-dev-landing), Schüler-Inhaltsseiten (edufy-dev-schueler „Seiten“), Schüler-Konto (edufy-dev-schueler „Konto“), Förderverein (edufy-dev-foerderverein), Unternehmen (edufy-dev-unternehmen)
2b. Sammelliste Wünsche an edufy-design (D-004): ed-note ohne Icon (Block), neutrale ed-pill, ed-steps `done`/`is-done` dokumentieren, Hex-Prüfmuster in README 8.2 schlägt bei `#ed-i-…` an; shell.test.js-Prüfung „alte Seite bleibt light“ nach Rollout entfernen; Rechtsseiten-Stile (.ph, Entwurfsbanner, Lesetypo) + ed-btn--danger in Basis übernehmen; theme-color ohne Hex festlegen; .ed-on-dark-Felder prüfen; Icon „Nachhilfe/Lernen“; nach Rollout DM-Schriften aus fonts/ entfernen und datenschutz.html Nr. 4 (Schriften) auf Montserrat/Inter ändern; feste Test-Ports pro Testdatei (Kollisionen bei parallelen Läufen); helle Druck-Tokens in Basis; .ed-error:empty + Icon; senkrechte ed-steps; Reihenfolge Bereichs-CSS nach ED-SHELL:HEAD in README 6a; .ed-card__meta li flex-start; theme-color per edufy-shell.js an manuellen Umschalter koppeln; Fokusrahmen auf Detail-Überschrift bestätigen; CSP style-src 'unsafe-inline' auf Inhaltsseiten entfernen; Ghost-Button-Hover-Bug in Basis (betrifft alle); Zwischenschritt-Variante ed-steps
3. Design-Review edufy-design (D-004 erledigt 2026-12-03, Gesamtlauf grün: SQL 1.130, Deno 91, E2E 4.216), Testrunden
Status: Design-Rollout abgeschlossen.
4. D-005 Seitenköpfe (edufy-design), danach Testrunden Schüler, Förderverein+Schulleitung, Unternehmen auf dem neuen Design
Status: abgeschlossen 2026-12-03. Testrunden: Schüler Lena 2 (vorher 2−), Jonas 2− (vorher 3+); Förderverein Petra 2, Thomas 2, Dr. Krüger 2–3 (vorher 2–3/2–3/3); Unternehmen Sandra 3 (vorher 4), Mehmet 2–3 (vorher 3). Keine neuen P0 außer Anbieterangaben (nach GmbH). Folgearbeit S-017, F-015, U-008, G-010, G-011.

## Sprint 6 (2026-12-03) — Ziel: Befunde der Testrunden auf dem neuen Design abarbeiten
1. parallel: S-017 → edufy-dev-schueler, F-015 → edufy-dev-foerderverein, U-008 → edufy-dev-unternehmen
2. danach (berührt alle Seiten über die Shell): G-010 → edufy-design (Menü/Header) + edufy-dev-landing (index.html)
3. G-011 wartet auf GmbH-Gründung
4. G-012 Datenschutz-Nachtrag (edufy-dev-landing)
Status: abgeschlossen 2026-12-03 (S-017, F-015, U-008, G-010, G-012). Gesamtlauf nach G-010 grün. PM-Prüfung: angebote.html zählt mit persistSession:false ohne Token – Aussage „kein Anmelde-Token“ in datenschutz.html stimmt. Offen: G-011 (GmbH), Entscheidungen Marcus.

## Sprint 4 (2026-12-02) — Ziel: so weit bauen wie ohne Marcus möglich (interner Test)
Status: abgeschlossen 2026-12-02. Tests: `tests/run-all.sh` (1.064 SQL-Prüfungen, Deno, ~1.530 Playwright-Prüfungen) grün. Offen: G-001 + D-002 nach Design-Freigabe.
- S-011 + S-012 + S-013 → edufy-dev-schueler „Seiten“ (Inhaltsseiten, data/, Texte in Konto-Seiten nur für GESPERRT/Plan)
- S-009 Löschroutinen Schüler + F-004 Aufräumen Förderverein → edufy-dev-schueler „Betrieb“ (supabase_setup.sql, sql/foerderverein_cleanup.sql, supabase/functions/aufraeumen)
- F-002 + F-003 + F-006 + Förderverein-Dashboard → edufy-dev-foerderverein
- U-001 + U-002 (nur Schulstatistiken, keine Schülerdaten, Pilot kostenlos) → edufy-dev-unternehmen, danach edufy-test-unternehmen
- G-005 Double-Opt-In Warteliste + G-004 SEO → edufy-dev-landing
- L-004 Entwürfe Nutzungsbedingungen Schüler, Pilotvereinbarung Förderverein, Pilotbedingungen Unternehmen, Infoschreiben Schulleitung (F-010) → edufy-legal
- danach: Tests (Förderverein, Unternehmen), Legal-Review Sprint 4, G-001 gemeinsame Navigation (zuletzt, berührt alle Seiten)

## Sprint 3 (2026-11-25) — Ziel: Schülerbereich aufbauen (Content + Schülerkonto)
Entscheidung Marcus: kein Bestandscode, neu aufbauen; Pilot-Content = Berufsbibliothek (Top 50), Bildungsweg-Navigator, Förderungen, Studiumsbibliothek.
- [x] S-003 | S | P0 | Content-Datenbasis nach docs/content/SCHEMA.md: data/berufe.json (Top 50), data/studium.json, data/foerderungen.json, data/bildungswege.json, docs/content/QUELLEN.md — Owner: Content-Redaktion (edufy-dev-schueler, Recherche mit Websuche)
- [x] S-004 | S | P0 | Content-Seiten ohne Login: berufe.html, studium.html, foerderungen.html, navigator.html (lesen data/*.json) — Owner: edufy-dev-schueler (Instanz „Seiten“)
- [x] S-002 | S | P0 | Schülerkonto + U16-Eltern-Freigabe: supabase_setup.sql, registrierung-schueler.html, eltern-freigabe.html, dashboard-schueler.html (Merkliste), Supabase Edge Function für Eltern-Mail — Owner: edufy-dev-schueler (Instanz „Konto“)
Status: abgeschlossen 2026-11-29 – Testrunde 2: Lena 2− (vorher 4+), Jonas 3+ (vorher 3−). Folgearbeit S-011..S-013.
- danach: edufy-legal (Minderjährige, U16-Flow, Content-Aussagen), edufy-test-schueler (Lena 15, Jonas 18) — erledigt, Berichte: docs/legal/2026-11-25-review-sprint3-schueler.md, feedback/schueler/2026-11-25-schuelerbereich.md
- [x] S-005 | S | P0 | Korrekturrunde Konto: Entscheidungen M-1..M-7, E-SK-1..E-SK-6, R-S4..R-S15, Fortschrittsanzeige, „mit der Schule fertig“, Merkliste-/Plan-API (js/schueler-konto.js), Tabelle student_plans — Owner: edufy-dev-schueler „Konto“
- [x] S-006 | S | P0 | Korrekturrunde Seiten: E-SC-1..E-SC-9, hinweis_oeffentlich anzeigen, vorläufige Werte (Schalter), Merken-Buttons, Suche mit Stichworten/Synonymen, Navigator (Klasse 9, Abitur→Ausbildung, Fachbegriffe), Selbstcheck kürzen/Zukunft, vergleich.html, Links zu Registrierung/Anmeldung, Förder-Anker, offizielle Links — Owner: edufy-dev-schueler „Seiten“ (+ Recht auf data/*.json für stichworte/Links/Selbstcheck)
- [x] S-007 | S | P1 | Datenschutzerklärung Schülerbereich E-DS-9..E-DS-18, Nr. 12 neu, kindgerechte Kurzinfo verlinken — Owner: edufy-dev-landing
- [ ] S-008 | S | P1 | Praktikums-/Kontaktanfrage an Pilotunternehmen (nur aktive Konten, U16 mit eigener Eltern-Freigabe + Info-Mail je Kontakt) — blockiert durch Anwalt (Briefing-Fragen 3–5, 19–30) und Unternehmensbereich U-001
- [x] S-009 | S | P1 | Löschroutinen: 24 Monate Inaktivität (Vorwarnung 30 Tage), abgelaufene Eltern-Anfragen, Nachweisdaten-Fristen (Legal 3.6) — Edge Function/Cron

## Entschiedene Punkte (Marcus, 2026-12-07, nach Prüfaufträgen L-005/T-002/K-002/A-001)
- D-006 Hero-Hintergrund: live stellen (freigegeben).
- **Vision/Mission: Marcus' Fassung bleibt (docs/VISION.md), nicht abschwächen.** Marketing-/Legal-Varianten werden nicht übernommen.
  Hinweis Legal L-005 (dokumentiert, keine Änderung): vor externer Verwendung durch den Anwalt prüfen lassen; bis zur GmbH ohnehin keine
  öffentliche Kommunikation.
- Reihenfolge Ideen (PM-Vorschlag angenommen): 1) U-009 Praktikumsbörse + S-019 Arbeitsmarkt-Statistiken, 2) S-018 KI-Zukunftsfähigkeit
  + F-017 Leitfäden Schulgebäude, 3) Spendenfunktionen F-016, U-010, F-018, G-013 erst nach Anwalt, Steuerberater und GmbH-Gründung.
- Spenden: Geld fließt nur direkt an den Verein (Vereinskonto oder Zahlungsanbieter mit dem Verein als Vertragspartner) – Edufy nimmt nie
  Spendengeld an; im Pilot keine Gebühr für Edufy; Spenden erst ab 18; Spenden und Vergütung strikt getrennt.

## Entschiedene Punkte (Marcus, 2026-12-07, Runde 2)
- U-009 Praktikumsbörse live stellen (main), SQL `sql/unternehmen-u009.sql` spielt Marcus ein.
- Arbeitsmarkt (A-001 E-1…E-9) wie empfohlen: Start Bund + Land; nur Kategorie, kein Prozentwert; nur Detailseite; IAB-Werte bis zur
  Zustimmung nur verlinken (E-7 b); Freigabe: PM für nicht signifikante, Marcus für signifikante Änderungen und Texte. → S-019 starten.
- U-009: zusätzlich auf Kammer-Börsen verlinken (Lehrstellenradar Handwerk, „Meine Ausbildung in Deutschland“ u. a.), statt nachzubauen.
- U-009: Zeitraum (bzw. Termine) und Stunden pro Tag werden ebenfalls Pflichtfelder (Empfehlung Legal).
- IAB-Anfrage (Job-Futuromat): später – Entwurf liegt in docs/arbeitsmarkt/2026-12-07-nachpruefung-primaerquellen.md.
- [x] S-020 | S | P2 | Navigator: Mehrfachauswahl Interessen (Wunsch Marcus 2026-12-07) — Owner: edufy-dev-schueler — erledigt 2026-12-07: Checkboxen in Schritt 3 (max. 3), Sortierung nach Zahl der Treffer, Fragment `interesse=a,b` (alte Links bleiben gültig), Plan speichert IDs; Tests in tests/e2e/schueler_inhalte.test.py

## Ideen-Backlog (Marcus, Brainstorming 04.–07.12.2026) — freigegeben in obiger Reihenfolge (Stufe 3 erst nach Anwalt/Steuerberater/GmbH)
Quelle: `edufy-ideen-2026-12.md` (Google Drive, docs). Vision/Mission: `docs/VISION.md` (Arbeitsstand).
Umsetzung erst nach Freigabe durch Marcus (Reihenfolge offen, siehe Offene Entscheidungen). Vorher laufen nur die
Prüfaufträge L-005, T-002, K-002, A-001 (reine Berichte, kein Code) – ebenfalls erst nach Freigabe.

- [ ] F-016 | F | P2 | **Spendentool**: Förderverein startet lokale Spendenaufrufe für konkrete Projekte (Ziel, Betrag, Fortschritt, Projektseite zum Teilen) — Nutzer: Fördervereine (anlegen), Eltern/Unternehmen/Öffentlichkeit (spenden) — Offene Fragen: Wer nimmt das Geld an (direkt Konto des Vereins vs. Zahlungsanbieter mit Verein als Empfänger; Edufy darf kein fremdes Geld annehmen/weiterleiten → ZAG/Erlaubnispflicht prüfen), Zuwendungsbestätigungen (macht der Verein), Gebühr für Edufy ja/nein, strikte Trennung von der 30-%-Vergütung, Spenden von Minderjährigen ausschließen, Schulleitungs-Zustimmung nötig? — Abhängigkeiten: L-005, T-002, Zahlungsanbieter-Entscheidung, U-003 — Owner: edufy-dev-foerderverein + edufy-test-foerderverein
- [ ] G-013 | G | P3 | **Social-Media-Funktion**: Inhalte (Posts, Bilder, Texte) für Spendenprojekte und lokale Anliegen direkt aus Edufy erstellen, Traffic auf Spendenaufrufe lenken; Kontoinhaber ist der **Förderverein, nicht die Schule** — Nutzer: Fördervereine — Offene Fragen: nur Inhalte erstellen + Teilen-Links oder echte Konto-Anbindung (Plattform-APIs, Nutzungsbedingungen), gemeinsame Verantwortlichkeit (EuGH Fanpage) für den Verein, Fotos von Kindern (Einwilligung Eltern), Bundesland-Unterschiede — Abhängigkeiten: F-016, L-005, K-002 — Owner: edufy-marketing + edufy-design (Umsetzung UI: edufy-dev-foerderverein)
- [ ] F-017 | F | P2 | **Leitfäden „Spenden für das Schulgebäude“**: fertige Konzepte für die vier Modelle (zweckgebundene Spende an den Schulträger; Sach-/Eigenleistung von Eltern und Handwerksbetrieben; Co-Finanzierung des Eigenanteils bei Förderprogrammen; Unternehmenssponsoring für Mensa/Werkraum/Sportplatz) – Grundsatz: Gebäude gehört dem Schulträger, ohne dessen Zustimmung nichts — Nutzer: Fördervereine, Schulleitungen — Offene Fragen: Haftung/Versicherung bei Eigenleistung, Vergaberecht/Annahme von Spenden durch Kommunen je Land, Förderprogramm-Übersicht (Quellen, Pflege) — Abhängigkeiten: L-005, T-002 — Owner: edufy-dev-foerderverein (Seiten) + edufy-legal (Inhalt)
- [ ] F-018 | F | P2 | **Transparenz-Dashboard**: zeigt, wie viel Geld über Edufy eingegangen ist (Vergütung aus Unternehmensverträgen und – getrennt – Spenden) und wofür es verwendet wurde — Nutzer: Fördervereine (pflegen), Eltern/Schule/Unternehmen/Öffentlichkeit (lesen) — Offene Fragen: „Echtzeit“ erst mit Zahlungsdaten (Stripe/Spenden) möglich, bis dahin manuell gepflegt; öffentlich oder nur für die Schulgemeinschaft; Verwendungsnachweis durch den Verein (Belege?) — Abhängigkeiten: U-003, F-016 — Owner: edufy-dev-foerderverein + edufy-design
- [x] U-009 | U | P2 | **Praktikumsbörse** ausbauen: regionale Unternehmen bieten Praktika und Schnuppertage an – Grundlage existiert (U-002/U-006: Angebotsarten Praktikum/Schnuppertag, angebote.html mit Filtern); fehlt: Zeiträume/Termine, Plätze, Suche nach Ferienzeiten/Pflichtpraktikum, Umkreis — Nutzer: Schüler, Unternehmen — Offene Fragen: Bewerbung/Kontakt hängt an S-008 (Anwalt), Pflichtpraktika je Land/Schulform — Abhängigkeiten: S-008 — Owner: edufy-dev-unternehmen + edufy-test-unternehmen
- [ ] U-010 | U | P3 | **Matching-Spenden**: Unternehmen verdoppelt Spenden für ein Schulprojekt bis zu einem festen Betrag (Zusage, Fortschritt, Anzeige am Spendenaufruf) — Nutzer: Unternehmen, Fördervereine, Spender — Offene Fragen: Spende vs. Sponsoring beim Unternehmen (Gegenleistung Sichtbarkeit → Sponsoring), Abrechnung/Zahlungsfluss, was passiert bei nicht erreichtem Betrag — Abhängigkeiten: F-016, T-002, L-005 — Owner: edufy-dev-unternehmen + edufy-test-unternehmen
- [ ] S-018 | S | P2 | **Zukunftsfähigkeit von Berufen (KI)**: je Ausbildungsberuf Einschätzung, wie stark Tätigkeiten durch KI/Automatisierung ersetzt oder ergänzt werden – immer als **Einschätzung** gekennzeichnet, mit **Datum und Quelle**, Änderungshistorie („aktualisiert am …, früher eingeschätzt als …“) — Nutzer: Schüler, Eltern — Offene Fragen: Datenquelle und Nutzungsrechte (IAB Job-Futuromat/Substituierbarkeitspotenziale: Lizenz prüfen), Darstellung für 12–17-Jährige ohne Abschreckung, Prüfrhythmus, Schwelle „signifikant“, Freigabeprozess, optional Benachrichtigung bei gemerkten Berufen — Abhängigkeiten: A-001, L-005 (Haftung/Kennzeichnung) — Owner: edufy-dev-schueler + edufy-test-schueler + edufy-arbeitsmarkt
- [ ] S-019 | S | P2 | **Arbeitsmarkt-Statistiken**: offene Stellen und Engpässe nach Branche, Wirtschaftszweig und Region (BA-Statistik, BA-Engpassanalyse, **Kammern**: IHK, HWK, Landwirtschafts-, Ärzte-/Zahnärzte-/Tierärzte-, Rechtsanwalts-/Notar-/Steuerberater-, Apothekerkammern, zuständige Stellen öffentlicher Dienst – Wunsch Marcus 2026-12-07), damit sich die Berufsorientierung am Bedarf ausrichtet — Nutzer: Schüler, Eltern, Fördervereine/Schulen (regional) — Offene Fragen: Regionsebene (Agenturbezirk/Kreis), Nutzungsbedingungen BA-Daten, Aktualisierung, Verknüpfung mit Berufsbibliothek (data/berufe.json) — Abhängigkeiten: A-001 — Owner: edufy-dev-schueler + edufy-arbeitsmarkt

Prüf- und Konzeptaufträge zu den Ideen (Berichte, kein Code):
- [x] L-005 | G | P1 | Rechtliche Vorprüfung neue Funktionen: Social Media für **Fördervereine** (nicht Schulen) je Bundesland, EuGH-Fanpage-Urteil (C-210/16, gemeinsame Verantwortlichkeit), Foto-Einwilligungen (Minderjährige, KUG/DSGVO), Haftung/Versicherung bei Eigenleistung am Schulgebäude, Spendenabwicklung (ZAG/Zahlungsdienste, Treuhand), Haftung und Kennzeichnung bei KI-/Arbeitsmarkt-Einschätzungen, UWG-Prüfung Vision/Mission und KfW-Beleg — Owner: edufy-legal → docs/legal/
- [x] T-002 | G | P1 | Steuerliche Vorprüfung neue Funktionen: Zuwendungsbestätigungen, Gemeinnützigkeit und Einordnung der Spendenflüsse (ideeller Bereich, Zweckbetrieb, wirtschaftlicher Geschäftsbetrieb), Abgrenzung zur 30-%-Vergütung, Matching-Spenden und Sponsoring beim Unternehmen (BMF-Sponsoringerlass), Spenden an den Schulträger — Owner: edufy-steuer → docs/steuer/
- [x] K-002 | G | P2 | Marketing-Konzept: Varianten für Vision/Mission (mit Leitplanken), Social-Media-Strategie für Fördervereine, Content-Vorlagen für Spendenkampagnen – erst nach L-005-Leitplanken veröffentlichen — Owner: edufy-marketing → docs/marketing/
- [x] A-001 | S | P2 | Arbeitsmarkt-Datenkonzept + Operating Model: Quellen (IAB Job-Futuromat, BA-Statistik, BA-Engpassanalyse) mit Nutzungsrechten, Datenmodell je Beruf (Einschätzung, Datum, Quelle, Historie), Prüfrhythmus, Schwelle „signifikante Änderung“, Freigabeprozess — Owner: edufy-arbeitsmarkt → docs/arbeitsmarkt/

## Offene Entscheidungen für Marcus
- [ ] GmbH gründen (nach internem Test) – danach Impressumsangaben ausfüllen, Datenschutzerklärung finalisieren (nach Legal-Vorprüfung, mit Anwalt)
- [x] Supabase-Projekt-URL + Publishable Key für `js/supabase-config.js` (2026-12-07, Testprojekt edufy-test; Rest der Einrichtung: docs/SUPABASE-EINRICHTUNG.md)
- [ ] Postfach hallo@edufy.world einrichten
- [ ] Anwalt beauftragen: Vorprüfung docs/legal/2026-11-25-… bestätigen lassen (A1–A13), vorrangig A1 (§ 331 StGB Schulleitung/Förderverein) und A2 (zulässige Bundesländer, Bayern Art. 84 BayEUG, NRW § 99 SchulG)
- [ ] Interne Person als Datenschutzbeauftragte/n bestimmen und schulen lassen (nicht Geschäftsführung; DSFA für Daten Minderjähriger voraussichtlich Pflicht → § 38 BDSG)
- [ ] Auftragsverarbeitungsverträge mit Vercel und Supabase abschließen
- [ ] Anwalt: zusätzlich Fragen A14–A18 aus docs/legal/2026-11-25-review-sprint2.md
- [ ] Hinweisblatt Steuern für Fördervereine (nach Steuerberater)
- [ ] Vertragsentscheidungen E-V1..E-V10 (docs/legal/vertraege/README.md), u. a. 30 % in nicht öffentlichen Dokumenten nennen, festes Pilot-Enddatum, Stripe-Gebühren, Zuordnung mehrerer Schulen
- [ ] Vertragsentwürfe docs/legal/vertraege/ als Anlagen 11–15 an den Anwalt, Jahresvereinbarung zusätzlich an den Steuerberater
- [ ] Bestätigte Schülerkonten ohne abgeschlossene Registrierung (Metadaten inkl. Eltern-Adresse): Löschfrist festlegen – Vorschlag 7 Tage wie unbestätigte Konten
- [ ] Schulstatistik für Unternehmen: Darf die Merkliste (aggregiert, k=10) für Interessen-Statistiken genutzt werden? Heute in der Datenschutzerklärung ausgeschlossen, technisch vorbereitet aber AUS. Zählt das Pilot-Limit 20 gleichzeitig aktive oder alle jemals aufgenommenen Unternehmen?
- [ ] Widerruf der Schulleitung: Pilotvereinbarung „pausiert“ (heute technisch) oder „beendet“ (so im Vertragsentwurf pv-fv Nr. 2.3)?
- [ ] Höhe der Beteiligung (30 %) gegenüber der Schulleitung nennen? (Test: Schulleiterin würde ohne Zahl nicht zustimmen; Legal empfiehlt Ja, E-V1)
- [ ] Anwalt: neue Frage zum externen Bewerbungslink für Minderjährige auf angebote.html (Pilotbedingungen § 7/§ 8 Abs. 4) – Schalter bewerbung_extern_erlaubt vor echtem Pilot ggf. aus
- [ ] Unternehmen: Welche Prüfdauer nach der Registrierung sagen wir zu? Vorschlag „innerhalb von 2 Werktagen“ (Test: Mehmet vergisst sonst seinen Entwurf) — Quelle: feedback/unternehmen/2026-12-03-runde2-design.md
- [ ] Förderverein: Wie und in welcher Frist klärt Edufy den Status „Gremien in Klärung“ (heute nur per SQL-Adminfunktion)? Konflikt mit 3-Monats-Frist Pilotvereinbarung Nr. 2.3 — Vorschlag: Edufy meldet sich binnen 10 Werktagen, Frist der Pilotvereinbarung beginnt erst nach Klärung
- [ ] Förderverein: Pilotdauer für Vereine nennen? Vorschlag: gleich der Unternehmens-Pilotphase (6 Monate ab Pilotstart)
- [ ] Eltern auf einladung.html/Aushang informieren, dass der Förderverein später eine Beteiligung erhält? Vorschlag: ja, ein Satz ohne Prozentsatz (Transparenz, Legal prüft Text)
- [x] **Ideen 2026-12:** Freigabe und Reihenfolge der Funktionen F-016, G-013, F-017, F-018, U-009, U-010, S-018, S-019 (PM-Vorschlag: Bericht an Marcus 2026-12-07); vorher Prüfaufträge L-005, T-002, A-001, K-002 freigeben?
- [x] Vision/Mission final formulieren (Arbeitsstand docs/VISION.md) → entschieden 2026-12-07, siehe oben
- [x] Spenden: Zahlungsweg (direkt an Vereinskonto vs. Anbieter mit Verein als Empfänger), Gebühr für Edufy ja/nein → entschieden 2026-12-07, siehe oben
- [ ] KI-/Arbeitsmarkt-Daten: Prüfrhythmus und Schwelle für „signifikante Änderung“
- [ ] Steuerberater beauftragen: Vorprüfung docs/steuer/2026-11-25-vorpruefung-foerdervereinsmodell.md bestätigen lassen (20 Fragen)

## Backlog
- [x] S-001 | S | P0 | Schülerbereich: Es existiert im Repo noch kein Schüler-Code/Schema (`supabase_setup.sql` fehlt) → statt Bestandsaufnahme Konzept + Aufbau: Content-Konzept (Berufs-/Studiumsbibliothek, Förderungen), Datenquellen, Schülerkonto inkl. U16-Eltern-Freigabe (S-002) — pilotkritisch laut Entscheidung — Quelle: Marcus — Umsetzung über S-002..S-009
- [x] F-002 | F | P1 | Einladungslink/QR-Code für Schüler im Förderverein-Dashboard — Quelle: Marcus
- [x] U-001 | U | P0 | Unternehmens-Registrierung + Firmenprofil (inkl. Supabase-Schema `companies` mit RLS) — Quelle: Marcus
- [x] U-002 | U | P2 | Angebot anlegen (Praktikum/Ausbildung) und Sichtbarkeit für Schüler einer Schule — Quelle: Marcus
- [x] G-001 | G | P1 | Gemeinsame Navigation mit Rollen-Login (Schüler/Förderverein/Unternehmen) — Quelle: Marcus

- [x] G-003 | G | P1 | Landingpage-Texte überarbeiten: Rechtschreibung/Typografie, Pitch-Deck-Ton raus, einheitliche CTAs/Begriffe, „Sechs Zielgruppen“ vs. 4 Karten — Quelle: Lektorats-Audit 2026-11-25 (blockiert durch Marcus-Entscheidungen zu Werbeaussagen)
- [x] G-004 | G | P2 | SEO: JSON-LD, robots.txt, sitemap.xml, og-image.jpg, Title/Description mit Suchbegriffen — Quelle: SEO-Audit 2026-11-25
- [x] G-005 | G | P2 | Datenschutz Warteliste: Double-Opt-In und Abmeldeweg — Quelle: SEO-Audit 2026-11-25
- [x] F-003 | F | P1 | Mehrere Ansprechpersonen pro Förderverein (Einladung in bestehenden Verein statt Fehlermeldung bei zweiter Registrierung) — Quelle: Bericht edufy-dev-foerderverein 2026-11-25
- [x] F-004 | F | P2 | Aufräumen unbestätigter/verwaister Konten und Metadaten (Edge-/Cron-Function mit Service-Role, Frist laut Datenschutz) — Quelle: Bericht F-001b
- [ ] F-005 | F | P2 | Schulauswahl über amtliche Schulnummer statt Freitext (robuste Dublettenerkennung) + Rate-Limit für check_school_registered — Quelle: Bericht F-001b
- [x] F-006 | F | P1 | Formale Zustimmung der Schulleitung (Einladungslink an Schulleitung, Status „wartet auf Schulleitung“, Verein erst danach aktiv) — Quelle: Entscheidung Marcus
- [ ] F-007 | F | P1 | Förderverein-Jahresvertrag bei Aktivierung (Vertragstext von edufy-legal, Annahme im Dashboard, Laufzeit/Kündigung im Schema) — blockiert durch L-001/T-001
- [ ] U-003 | U | P2 | Stripe-Integration (Billing/SEPA/Rechnung) nach Pilotphase, Gutschriften an Fördervereine — Quelle: Entscheidung Marcus



- [ ] F-009 | F | P3 | Trust-Liste: „Bankverbindung brauchen wir jetzt noch nicht“ — Quelle: feedback/foerderverein/2026-11-25-onboarding-runde2.md
- [ ] F-010 | F | P1 | Infoschreiben für die Schulleitung (länderspezifisch nach Anwaltsantwort A1/A2) — Quelle: Legal-Review Sprint 2

- [x] F-011 | F | P1 | Texte an Entscheidung Runde 2: in der Pilotphase kurze, jederzeit kündbare Pilotvereinbarung, Jahresvereinbarung erst nach Pilot (registrierung-foerderverein.html ~153/358, foerderverein-bestaetigung.html ~166–167, index.html ~746) — Quelle: Anwalts-Briefing 2026-11-25

- [x] S-010 | S | P1 | Datenschutzerklärung Nr. 9 an S-006 anpassen (Inhaltsseiten laden supabase-js + schueler-konto.js, Merkliste-Abfrage für Angemeldete, Plan speichern) — Owner: edufy-dev-landing
- [x] S-011 | S | P2 | Handy: Filterfeld kompakter, Navigator-Schritt 3 weniger Interessen, Vergleich Spalte Abschluss/DQR, Profilabfrage in js/schueler-konto.js erst bei Bedarf (Datensparsamkeit) — Quelle: Bericht S-006

- [x] S-012 | S | P1 | Navigator: Interessen auf gemeinsame Oberbegriffe für Berufe und Studium mappen; bis dahin nach Interesse sortieren statt filtern (Abitur→Ausbildung/Studium fallen bei IT/Wirtschaft heraus) — Quelle: feedback/schueler/2026-11-29-schuelerbereich-runde2.md
- [x] S-013 | S | P2 | Schüler-Feinschliff aus Testrunde 2: GESPERRT-Text korrigieren (wartende Konten dürfen merken), Plan mit abhakbaren Schritten statt Notiz, „Start ab Klasse 10“ bei Kl. 13/fertig, Vergleich (Abschluss, Bewerbungszeitpunkt, Zeilen bündig), Mindestvergütung statt „keine Angabe“, Pflege/Erzieher (schulische Ausbildungen) ergänzen, Vergütungshinweise nicht mehrfach — Quelle: feedback/schueler/2026-11-29-schuelerbereich-runde2.md

- [x] L-004 | G | P0 | Vertrags- und Textentwürfe: Nutzungsbedingungen Schülerkonto, Pilotvereinbarung Förderverein, Pilotbedingungen Unternehmen, Infoschreiben Schulleitung — Owner: edufy-legal → docs/legal/vertraege/
- [x] F-012 | F | P1 | Förderverein-Dashboard (dashboard-foerderverein.html): Status, nächste Schritte, Ansprechpersonen, Einladungen — Owner: edufy-dev-foerderverein

- [x] S-014 | S | P2 | Nachzüge S-009: dashboard-schueler.html Zustand `adresse_geloescht` (Text + „andere Adresse angeben“ statt „erneut senden“); datenschutz.html Platzhalter „technische Umsetzung S-009“ entfernen — Quelle: Bericht S-009

- [x] U-004 | U | P1 | Datenschutzerklärung: Abschnitt #registrierung-unternehmen, Schulstatistik (k=10, Abrufprotokoll), Angebotsliste; Links der Unternehmensseiten darauf umstellen — Owner: edufy-dev-landing (+ Freigabe 4 Unternehmensseiten nur für Links)
- [ ] U-005 | U | P2 | Unternehmen: Konto löschen per Knopf, weitere Mitglieder einladen, Löschroutine Abrufprotokoll 90 Tage — Quelle: Bericht U-001

- [x] S-015 | S | P1 | Schüler-Registrierung wertet Einladungslink aus: `#schule=<uuid>` → Schulname via rpc fv_schule_kurzinfo, register_student setzt school_id nur nach edufy_schule_einladbar() — Owner: edufy-dev-schueler „Konto“
- [ ] F-013 | F | P2 | Benachrichtigungsmails an Verein nach Entscheidung/Widerruf der Schulleitung, Bestätigung bei Kündigung; Plausibilitätsprüfung der Schulleitungs-Adresse (bis F-005) — Quelle: Bericht Sprint 4 FV

- [x] U-006 | U | P1 | Nachbesserung Unternehmen (Testrunde 1): optionales Feld „So bewirbst du dich“ (Link zur Karriereseite, Schalter, ANWALT-Frage 4 markiert) statt totem Kontakt-Knopf, Zeitangabe zur Kontaktfunktion, Pilotbedingungen vor Absenden verlinken, Infos „nach dem Pilot“, Jugendarbeitsschutz-Hinweis bei Mindestalter < 15, Vergütungsfeld, Veröffentlichen klarer, Formular am Handy früher, abgelaufener Pilot ohne Bearbeiten, Beispiel-IDs korrigieren, Aufrufzähler je Angebot (anonym) — Quelle: feedback/unternehmen/2026-12-02-unternehmensbereich.md
- [x] G-008 | G | P1 | Landingpage: Unternehmens-Karte ehrlich (keine Kontaktanfragen versprechen), „Pilot anfragen“ → registrierung-unternehmen.html, Links zu angebote.html, Förderverein-Registrierung und Schüler-Konto — Quelle: feedback/unternehmen/2026-12-02-unternehmensbereich.md

- [x] F-014 | F | P1 | Nachbesserung Testrunde 3: Status nach Schulleitungs-Zustimmung korrekt („Zustimmung liegt vor – Pilotvereinbarung fehlt“), Gremien-Checkbox ersetzen durch Abfrage (ja/nein/weiß nicht) + Status „Gremien in Klärung“ ohne Pflicht für die Schule, Nachweis für die Schulleitung (Bestätigungsmail + Druckansicht), Vorschau der Schulleitungsseite im Dashboard, QR-Texte widerspruchsfrei je Schulkanal-Erlaubnis, Druckvorlage Aushang/Elternbrief + Kurzcode, einladung.html auch für Eltern, Sätze zu Schülerdaten präzise (Rückfall), Dashboard mobil einklappbar, Einladungs-Annahme mit vorausgefüllter Adresse, Rückfrage-Option für die Schulleitung — Quelle: feedback/foerderverein/2026-12-02-dashboard-schulleitung.md

- [ ] S-016 | S | P2 | Schulzuordnung: in datenschutz.html (Schülerkonto) erwähnen; Verhalten bei pausiertem/beendetem Verein (Zuordnung ausblenden/entfernen); nachträgliche Zuordnung bestehender Konten per Einladungslink; (test_all.py erledigt in Q-001) — Quelle: Bericht S-015

- [x] G-009 | G | P1 | Datenschutz-Sammelnachtrag: Schulzuordnung (S-016), Aufrufzähler + externer Bewerbungslink + Vergütungsfeld (U-006), Bestätigungsmail an Schulleitung + neue Status (F-014) — Owner: edufy-dev-landing, nach Abschluss F-014

- [x] Q-001 | G | P1 | Testskripte aus dem Scratchpad ins Repo (`tests/`): SQL-Tests mit Supabase-Stub, Deno-Tests, Playwright-Tests mit Stubs, ein Runner `tests/run-all.sh`, Doku in tests/README.md — Scratchpad ist flüchtig — Owner: general (QA)

- [ ] U-007 | U | P3 | Status „zurückgezogen“ für Angebote unterscheidbar machen (Datenfeld, SQL) — Quelle: Bericht D-002 Unternehmen

- [x] D-005 | G | P1 | Seitenköpfe vereinheitlichen – Entscheidung Marcus 2026-12-03: überall schmales dunkelblaues Band (Navy-Band vs. schlichte h1 vs. Eyebrow), einladung.html h1 in main, Konto-Hinweise mit Symbol, Deno-Ports bei parallelen Läufen, og-image.png + Apple-Touch-Icon im neuen CI — Quelle: Bericht D-004

- [x] S-017 | S | P1 | Nachbesserung Schüler-Testrunde 3: Registrierung am Handy – erstes Feld unter 900 px (Datenschutzkasten als `<details>`, Konfig-Hinweis kompakt); Plan im Dashboard am Handy kompakt (Datum/Notiz erst auf Klick); erledigter Schritt mit Haken-Badge statt durchgestrichener fetter Überschrift; Vergleichsauswahl mit Suche/Gruppen statt `<select>` mit 87 Einträgen; Friseur-„Achtung“-Kasten dezenter (ed-note); Selbstcheck-Fragen BAB/BAföG/Einkommen vereinfachen; Absender + Betreff der Eltern-Mail im Dashboard nennen; Navigator: Förderschule ergänzen, Klassenstufen je Schulform plausibel (Realschule nicht 5–13) — Quelle: feedback/schueler/2026-12-03-schuelerbereich-runde3-design.md
- [x] F-015 | F | P1 | Nachbesserung Förderverein-Testrunde 4: Status „Gremien in Klärung“ zeigt nicht gleichzeitig „Offen“ und „Zugestimmt am …“; technischen Versionsnamen der Pilotvereinbarung nicht anzeigen; bei 150 % Zoom nächste Schritte im ersten Bildschirm; Texte für Pilotdauer/Gremienklärung/Eltern-Info vorbereiten (Platzhalter bis Entscheidung Marcus) — Quelle: feedback/foerderverein/2026-12-03-runde4-design.md
- [x] U-008 | U | P1 | Nachbesserung Unternehmen-Testrunde 2: Kennzahlen seit Pilotstart + Monatsverlauf + Druck/CSV-Export; „Aufrufe“ verständlich benennen, Angebote ohne Bewerbungslink nicht mit „0 Klicks“ abwerten; Tipp `?quelle=edufy` am Bewerbungslink; Angebotsformular am Handy kürzer (Optionales einklappen, Veröffentlichen erreichbar); Prüfdauer-Hinweis auf Registrierung/Bestätigung vorbereiten (Wert nach Entscheidung Marcus) — Quelle: feedback/unternehmen/2026-12-03-runde2-design.md — erledigt 2026-12-03 (SQL einspielen: offer_stats_monate; Prüfdauer-Zusage offen, Marker PRUEFDAUER)
- [x] G-010 | G | P2 | Navigation/Startseite: Menü „Jobs & Ausbildung“ ohne doppelte „Angebote“, „Für Unternehmen“ an passende Stelle; Kacheln „Stärken erkennen“/„Weg finden“ auf richtige Ziele; Widerspruch Warteliste „ab 16“ vs. Schülerkonto ab 12 auflösen; Startseite mobil kürzen (~17.500 px), du/Sie je Zielgruppe einheitlich; Nur-Icon-Knöpfe im Header (Abmelden mobil, Darstellung) mit sichtbarem Text/Tooltip — Owner: edufy-design (Shell) + edufy-dev-landing (index.html) — Quelle: feedback/schueler/2026-12-03-schuelerbereich-runde3-design.md — erledigt 2026-12-03 (offen: Datenschutz Nr. 5/Nr. 14 Warteliste „ab 16“ anpassen → edufy-dev-landing)
- [ ] G-011 | G | P0 vor erstem echten Kontakt | Anbieterangaben: Impressum/Datenschutz-Platzhalter füllen; Zeile „Anbieter: … GmbH, Anschrift“ auf schulleitung-zustimmung.html, im Ausdruck, in der Bestätigungsmail und auf eltern-freigabe.html — blockiert durch GmbH-Gründung — Quelle: feedback/foerderverein/2026-12-03-runde4-design.md, feedback/schueler/2026-12-03-…
- [x] G-012 | G | P2 | Datenschutzerklärung nach U-008: #angebote/#registrierung-unternehmen um Aufbewahrung der anonymen Zähler bis 400 Tage, Sicht seit Pilotstart, Monatsverlauf, Druck/CSV-Export ergänzen; außerdem nach G-010 Nr. 5 Warteliste (keine Rolle „Schüler ab 16“ mehr, Überschrift „Eltern / Lehrkräfte“) und Nr. 14 (Warteliste ab 16 veraltet) anpassen (Legal kurz prüfen) — Owner: edufy-dev-landing — Quelle: Bericht U-008 — erledigt 2026-12-03 (datenschutz.html; Legal-Prüfpunkt als ANWALT-Kommentar)
- [x] D-006 | G | P1 | Startseite: Hero mit szenischem Hintergrundbild nach Moodboard Marcus 2026-12-07 (links Glas-Bürogebäude/White-Collar, rechts Baustelle/Blue-Collar, Weg teilt sich in blau/orange leuchtende Pfade, Sonnenaufgang, Kompass-Logo zentral, Schilder Laptop/Bagger) – zunächst als eigene SVG-Illustration (keine Bildrechte-Frage), später ggf. Rasterbild von Marcus ohne Text — Owner: edufy-design — Quelle: Marcus — erledigt 2026-12-07: assets/hero/hero-szene.svg (eigene Vektorillustration, ~28 KB), Kontrast Text über Bild gemessen ≥ 4,99 : 1, Test tests/e2e/landing_hero.test.js

## Erledigt
- [x] F-001 | F | P0 | Förderverein-Onboarding Ende-zu-Ende lauffähig inkl. Bestätigungsseite — Akzeptanz: Registrierung legt Profil in Supabase an, Nutzer sieht nächste Schritte — Quelle: Marcus — Owner: edufy-dev-foerderverein (+ Freigabe `js/supabase-config.js`, `js/supabase-client.js`) — erledigt 2026-11-25 (live ungetestet: Supabase noch nicht konfiguriert)
- [x] F-001b | F | P1 | Nachbesserung F-001 aus Testrunde: Bestätigungsseite im Fehlerfall konsistent, Dubletten-Prüfung schon in Schritt 1 (unscharf), Metadaten bei Fehler aufräumen, Erneut-senden/Anmelden geräteübergreifend, Passwort vergessen, Datenschutz Abschnitt Registrierung (Entwurf) — Quelle: feedback/foerderverein/2026-11-25-onboarding.md — Owner: edufy-dev-foerderverein (+ Freigabe Abschnitt Förderverein-Registrierung in `datenschutz.html`) — erledigt 2026-11-25 (live ungetestet: Supabase noch nicht konfiguriert)
- [x] G-002 | G | P0 | Landingpage: Wartelisten-Formular funktionsfähig, Impressum/Datenschutz-Seiten (Gerüst), mobile Navigation, Kontraste/Labels/Fokus (WCAG AA), Google Fonts lokal statt Google-Server, reduced-motion, SEO-Basis (OG, Canonical, Favicon) — Akzeptanz: keine leeren `href="#"`-Pflichtlinks, Formular speichert in Supabase-Tabelle `waitlist` (RLS: nur insert für anon), validate.sh grün, kein Request an Google beim Laden — Quelle: Audits 2026-11-25 — Owner: edufy-dev-landing (Sprint-Freigabe für `index.html`, `impressum.html`, `datenschutz.html`, `fonts/`, `sql/landing_waitlist.sql`) — erledigt 2026-11-25 (live ungetestet: Supabase noch nicht konfiguriert)
- [x] G-006 | G | P1 | supabase-js lokal ausliefern statt über jsDelivr-CDN (IP-Übertragung an Dritte, wie Google Fonts) — Quelle: Bericht edufy-dev-landing 2026-11-25 — erledigt 2026-11-25 (js/vendor/supabase-js-2.45.4.js, kein externer Request mehr)
- [x] L-001 | G | P0 | Rechtliche Vorprüfung Landingpage (Werbeaussagen, Statistiken, Förderbeträge, Marken, Schulrecht), Datenschutz-Entwurf, Förderverein-Seiten — Owner: edufy-legal → docs/legal/2026-11-25-vorpruefung-landingpage-und-onboarding.md — Vorprüfung erledigt 2026-11-25; Ersetzungstexte E-1..E-18, E-F1..E-F6, E-DS-1..E-DS-8; Fragen A1–A13 an Anwalt
- [x] T-001 | G | P0 | Steuerliche Vorprüfung Fördervereinsmodell (30 % Beteiligung, Sponsoring, wirtschaftl. Geschäftsbetrieb, USt, Gutschriften) inkl. Fragenkatalog Steuerberater — Owner: edufy-steuer → docs/steuer/2026-11-25-vorpruefung-foerdervereinsmodell.md — Vorprüfung erledigt 2026-11-25; Ergebnis: wirtschaftl. Geschäftsbetrieb beim Verein wahrscheinlich, 19 % USt bzw. Kleinunternehmer, Gutschriften mit USt-Status; 20 Fragen an Steuerberater
- [x] G-007 | G | P0 | Rebranding Landingpage, Impressum, Datenschutz auf „Edufy“, Kontakt hallo@edufy.world; Prozentsatz der Beteiligung von der Landingpage entfernen; Preis-Tiers durch „Pilotphase kostenlos“ ersetzen — Ersetzungstexte aus docs/legal/2026-11-25-… (E-1..E-18, E-DS-1..8) und docs/steuer/2026-11-25-…; gemeinsam mit G-003 umsetzen
- [x] F-008 | F | P1 | Förderverein-Seiten nach Legal E-F1..E-F6: Jahresvertrag + Schulleitungszustimmung vor Absenden nennen, Datenschutz-Checkbox → Hinweis (Art. 6 Abs. 1 lit. b), Pilotphase ohne Vergütung, Kontakt hallo@edufy.world; RPC anpassen — Quelle: docs/legal/2026-11-25-…
- [x] K-001 | G | P0 | Korrekturen aus Legal-Review Sprint 2: K-1 (index Vollzeit/Fußnote, „begrenzte Zahl“ neutral, „nach der für Unternehmen kostenlosen Pilotphase“, TODO-Kommentare raus) + K-5..K-8 (Datenschutz: lit. f für freiwillige Angaben, localStorage-Token, Empfängerliste, Eltern-Verfahren als „geplant“) → edufy-dev-landing; K-2..K-4 (+K-12) (Förderverein-Seiten: Schülerdaten präzise, Schulleitungstext § 331, Steuerhinweis ohne Hinweisblatt-Satz) → edufy-dev-foerderverein — Quelle: docs/legal/2026-11-25-review-sprint2.md
