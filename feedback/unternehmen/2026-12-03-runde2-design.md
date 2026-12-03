# Testbericht Unternehmensbereich, Runde 2 (Design „Edufy 2.0“ und U-006) – 2026-12-03

Getestet: `index.html` (aus Unternehmenssicht), `registrierung-unternehmen.html`, `unternehmen-bestaetigung.html`, `dashboard-unternehmen.html`, `angebote.html` (live per Stub und `?beispiel=1`).
Grundlage: Runde 1 (`feedback/unternehmen/2026-12-02-unternehmensbereich.md`), `CLAUDE.md`, `datenschutz.html#registrierung-unternehmen`.

Methode: Playwright (Chromium) mit dem Stub `tests/e2e/stubs/supabase-unternehmen.js` und den Seiten, die per Route aus dem Repo geliefert wurden, wie in `tests/e2e/unternehmen.test.js`. Getestet wurde Mehmet bei 390 px im Dunkelmodus (isMobile, Touch) und Sandra bei 1280 px im Hellmodus. Durchgespielt: Registrierung, E-Mail-Bestätigung, Freischaltung zum Pilot (im Stub gesetzt), erstes Angebot veröffentlichen, öffentliche Liste, Kennzahlen, Schulstatistik. Die vorhandenen Suiten laufen grün: `unternehmen.test.js` 236/0, `unternehmen_design.test.js` 193/0 (mit `EDUFY_TEST_PORT=19900`). Es gab keine JS-Fehler und kein horizontales Scrollen. Bei 390 px liegt auf der Registrierung kein Tippziel unter 44 px.

## Kurzfazit je Persona

**Sandra (39, Ausbildungsleitung, 300 MA, Desktop) – Note 3 (Runde 1: 4)**
Edufy wirkt jetzt professionell genug, um im Pilot mitzumachen. Das Design ist ruhig und hochwertig, die Pilotbedingungen stehen überall gleich da (Kurzfassung [ENTWURF]: 4 Wochen Preisinfo mit konkretem Datum, 7/30 Tage Löschung, keine Verlängerung). Es gibt einen Abschnitt für Unternehmen in der Datenschutzerklärung und eine Restlaufzeit-Anzeige. Für die Erfolgsmessung reicht es aber nur knapp. Sie sieht nur ein rollierendes 30-Tage-Fenster mit „Beschreibung geöffnet“ und „Klick auf Zur Bewerbung“. Eine Summe seit Pilotstart, einen Verlauf und einen Export gibt es nicht, und sie kann nicht zuordnen, welche Bewerbungen von Edufy kommen. Im Bericht an die Geschäftsführung nach 6 Monaten fehlen ihr deshalb die Zahlen.

**Mehmet (52, Elektro-Handwerk, 12 MA, Handy, Dunkelmodus) – Note 2–3 (Runde 1: 3)**
Die Registrierung geht deutlich schneller los. Das Formular beginnt bei y ≈ 737 px statt 1.195 px, es gibt den Sprunglink „Jetzt registrieren (ca. 5 Min.)“, und der Dunkelmodus ist gut lesbar. Registrierung (21 Aktionen) und erstes Angebot (9 Aktionen) schafft er in ungefähr 6–7 Minuten. Mit „Veröffentlichen“ als eigenem Knopf und dem JArbSchG-Kasten bei „ab 14“ ist das Angebot verständlich angelegt. Das Problem: Er kann in derselben Sitzung nicht veröffentlichen, weil erst Edufy freigeben muss, und wie lange das dauert, steht nirgends. Außerdem ist das Angebotsformular mobil etwa 6 Bildschirmhöhen lang.

## Antworten auf die Leitfragen

- **Professionell genug für den Pilot?** Ja. Das neue Design (Navy-Kopfband, Karten, Badges, Fortschritt mit 4 Schritten) wirkt seriös. Die Datenschutzerklärung hat jetzt einen Abschnitt für Unternehmen, Bewerbungslink und Aufrufzähler sind dort transparent beschrieben. Wermutstropfen: die Platzhalter `[BITTE AUSFÜLLEN]` bzw. `[BITTE PRÜFEN]` in der Datenschutzerklärung und `[ENTWURF]` überall. Sandras Datenschutzbeauftragter wird vor der Unterschrift nachfragen.
- **Reichen die Kennzahlen für Sandra?** Nur teilweise (siehe P1 unten). Zwei Summen über die letzten 30 Tage sind zu wenig, um den Pilot nach 6 Monaten zu bewerten. Es fehlen die Summe seit Pilotstart, ein Verlauf nach Monat bzw. Woche, die Zahl der Karten-Impressionen (gezählt wird nur das Aufklappen der Beschreibung) und ein Export bzw. Druck. Angebote ohne Link, etwa bei Mehmet „Einfach anrufen“, liefern 0 Bewerbungsklicks. Das sieht nach Misserfolg aus, obwohl Anrufe kommen können.
- **Schafft Mehmet Registrierung und erstes Angebot am Handy in unter 8 Minuten?** Als Eingabe ja, ungefähr 6–7 Minuten (21 + 9 Aktionen, PLZ/Ort vorbelegt, Elektroniker/-in (Handwerk) gleich in der Liste). Den Ablauf schafft er aber nicht in einem Zug: E-Mail bestätigen, dann wartet er auf die Freigabe ohne Zeitangabe. Bis dahin geht nur „Als Entwurf speichern“. Das erklärt die Seite korrekt, aber ohne „Wir melden uns innerhalb von X Werktagen“.
- **Ist klar, was nach 6 Monaten passiert?** Ja, das hat sich gegenüber Runde 1 deutlich verbessert. Dashboard, Bestätigung und Registrierung sagen alle: keine automatische Verlängerung, Preise spätestens 4 Wochen vorher (im Dashboard mit konkretem Datum, z. B. 05.05.2027), Folgevertrag nur ausdrücklich, Offline nach 7 Tagen, Löschung nach 30 Tagen. Offen bleibt nur der Preisrahmen („Preise stehen noch nicht fest“). Für Sandras Budgetplanung reicht das noch nicht, ist aber ehrlich.
- **Angebotsliste aus Schülersicht:** Gut. Der tote Knopf ist weg, jede Karte endet auf „So bewirbst du dich“ mit Text und optional dem orangen Knopf „Zur Bewerbung bei …“ samt Hinweis „Du verlässt Edufy“. Die Vergütung steht als Fakt auf der Karte, der Hinweis zur anonymen Zählung ist verständlich. Die Beschreibung ist aber weiterhin eingeklappt. Bei Mehmets Karte sieht ein Schüler mobil nur Titel, Fakten und „Einfach anrufen“, aber nicht, was er im Praktikum macht.

## Status der Befunde aus Runde 1

| Runde 1 | Befund | Stand 03.12. |
|---|---|---|
| P1 | Kein Rückkanal, toter Knopf „Bewerben/Kontakt – kommt bald“ | **erledigt** (Bewerbungsweg je Angebot, „So bewirbst du dich“, Fallback-Text) |
| P1 | index: Kontaktanfragen als Leistung, CTA auf #waitlist, angebote.html nicht verlinkt | **erledigt** („In Vorbereitung“, CTA auf Registrierung, Links auf angebote.html) |
| P2 | Keine Kennzahlen je Angebot | **teilweise** (Aufrufe/Klicks 30 Tage, KPI-Karten; keine Summe seit Pilotstart, kein Verlauf, kein Export) |
| P2 | Nach 6 Monaten unklar | **erledigt** (4 Wochen mit Datum, 7/30 Tage; Preisrahmen fehlt weiterhin) |
| P2 | Pilotbedingungen nicht nachlesbar | **teilweise** (Kurzfassung [ENTWURF] auf Registrierung und in Schritt 4; Volltext nicht verlinkt) |
| P2 | Datenschutz-Abschnitt Unternehmen fehlt | **erledigt** (`#registrierung-unternehmen`, `#angebote`; enthält noch Platzhalter) |
| P2 | JArbSchG nur ein Satz | **erledigt** (Kasten bei Mindestalter < 15, Hinweise aufklappbar; offizieller Link fehlt noch, Anwaltsfrage 44) |
| P2 | Checkbox „veröffentlichen“ | **erledigt** (zwei Knöpfe, vor Pilot nur Entwurf) |
| P2 | Vergütung fehlt | **erledigt** (Betrag und/oder Text, Hinweis § 17 BBiG, Fakt auf der Karte) |
| P2 | Formular mobil erst bei 1.195 px | **erledigt** (737 px, Sprunglink, Erklärungen eingeklappt) |
| P2 | Nur ein Login pro Unternehmen | **offen** |
| P2 | Kontakt nur per E-Mail | **teilweise** („melden uns per E-Mail oder Telefon“; keine Edufy-Telefonnummer, keine Ansprechperson) |
| P3 | Pilot abgelaufen, aber Bearbeiten möglich | **erledigt** (Dashboard nutzt `pilot_laeuft`) |
| P3 | Anmelde-Links ohne `?weiter=dashboard` | **erledigt** |
| P3 | Abgelehnt ohne Perspektive | **offen** |
| P3 | Lange Zelltexte in der Statistik | **offen** („ausgeblendet (weniger als 10 oder rückrechenbar)“ weiterhin je Zelle) |
| P3 | Kleine Mailto-Tippziele | **erledigt** laut Design-Test (Tippziele geprüft) |
| P3 | Falsche `beruf_id` in Beispieldaten | **erledigt** („Elektroniker/-in (Handwerk)“, „Industriekaufmann/-frau“) |
| P3 | Beschreibung eingeklappt | **offen** |

## Befunde

- [P1] dashboard-unternehmen.html:#offer-kpis / Angebotsliste „Aufrufe letzte 30 Tage“ — Sandra sieht nur ein rollierendes 30-Tage-Fenster. Ältere Werte verschwinden aus der Ansicht, obwohl sie 400 Tage gespeichert werden. Es gibt keine Summe seit Pilotstart, keinen Verlauf und keinen Export. Damit kann sie den Pilot nach 6 Monaten intern nicht belegen, und genau dafür macht sie mit. — Zusätzlich „seit Pilotstart“ je Angebot und gesamt anzeigen, dazu eine einfache Monatstabelle (anonyme Tageswerte gibt es schon). Knopf „Als PDF drucken / CSV“. Den Zeitraum klar beschriften.
- [P1] registrierung-unternehmen.html Schritt 4 „So geht es nach dem Absenden weiter“ / unternehmen-bestaetigung.html:#step-pruefung — Es gibt keine Zeitangabe für die Prüfung durch Edufy. Mehmet registriert sich, legt einen Entwurf an und weiß nicht, ob er morgen oder in 3 Wochen veröffentlichen kann. Er vergisst es, und genau hier verliert der Pilot Handwerksbetriebe. — Eine Zusage nennen („Wir melden uns innerhalb von 3 Werktagen“) und die Bestätigungs-E-Mail bei Freischaltung mit einem Direktlink „Jetzt Entwurf veröffentlichen“ versehen.
- [P2] dashboard-unternehmen.html:Kennzahlen-Definition — „Aufrufe“ zählt nur das Aufklappen von „Beschreibung lesen“, nicht wie oft die Karte in der Liste gezeigt wurde. Bei Angeboten ohne Link (Mehmet: „Einfach anrufen“) bleiben die Bewerbungsklicks immer 0. Beides lässt das Angebot schlechter aussehen, als es ist. — KPI-Beschriftung präzisieren („Beschreibung geöffnet“), einen Hinweis „Ohne Link zählen wir keine Bewerbungsklicks – Anrufe sehen Sie nur selbst“ ergänzen. Optional eine anonyme Impressionszählung (Karte angezeigt) mit denselben Datenschutzregeln, wenn der DSB zustimmt.
- [P2] angebote.html Bewerbungslink / Dashboard — Sandra kann Bewerbungen, die über Edufy kommen, in ihrem Bewerbermanagement nicht zuordnen. Ein Klick auf „Zur Bewerbung“ ist noch keine Bewerbung. — Im Dashboard einen Tipp geben: „Hängen Sie an Ihren Link z. B. `?quelle=edufy` an, dann sehen Sie die Bewerbungen in Ihrem System“. Alternativ setzt Edufy optional selbst einen Parameter, ohne Personenbezug (vorher mit Legal klären).
- [P2] dashboard-unternehmen.html:#offer-form (390 px) — Das Formular ist mobil etwa 6 Bildschirmhöhen lang, „Veröffentlichen“ liegt bei y ≈ 5.030 px. Pflicht sind nur Art, Titel, Beschreibung und PLZ/Ort. Mehmet scrollt an vielen freiwilligen Feldern vorbei (Vergütung, Bewerbung, Sichtbarkeit) und fragt sich, ob er alles ausfüllen muss. — Freiwillige Blöcke („Vergütung“, „Bewerbung“, „Sichtbarkeit“) mobil als `<details>` mit Kurzstatus einklappen, oder einen Hinweis oben: „Pflicht sind nur 4 Angaben – der Rest ist freiwillig.“
- [P2] angebote.html:Karte „Beschreibung lesen“ — Weiterhin eingeklappt (Runde 1, P3, jetzt höher eingestuft). Seit U-006 ist „Beschreibung geöffnet“ die Kennzahl. Sie misst also eine Hürde, die das Design selbst schafft, und Schüler sehen mobil nicht, worum es geht. — Die ersten 2 Zeilen sichtbar machen und weiterhin nur das vollständige Aufklappen zählen (Kennzahl entsprechend benennen).
- [P2] dashboard-unternehmen.html:Konto/Team — Weiterhin nur ein Login. Sandra kann keine Kollegin aus der Personalabteilung hinzunehmen, und die Weitergabe von Zugangsdaten verbieten die Pilotbedingungen. — U-005 „Mitglieder einladen“ vorziehen oder einen Satz ergänzen: „Weitere Person? E-Mail an hallo@edufy.world“.
- [P2] alle Unternehmensseiten:Kontakt — Es gibt keine Telefonnummer und keine namentliche Ansprechperson bei Edufy. Mehmet würde bei der Wartezeit anrufen, Sandra möchte eine feste Ansprechperson für den Pilot. — Im Pilot Name und Telefon bzw. ein Rückrufangebot nennen (spätestens im Dashboard nach der Freischaltung).
- [P2] datenschutz.html#registrierung-unternehmen / #angebote — Sichtbare Platzhalter `[BITTE AUSFÜLLEN: Frist …]` und `[BITTE PRÜFEN: Gateway-Logs …]`. Für die Prüfung durch Sandras DSB vor dem Pilotstart ist das ein Stopper (im internen Test in Ordnung). — Vor dem ersten echten Pilotunternehmen füllen (Legal/U-005).
- [P3] index.html:Preis-Karte „Pilotunternehmen“ — Die neuen Leistungen aus U-006 (Bewerbungslink je Angebot, anonyme Aufrufzahlen) fehlen dort, obwohl sie Sandras wichtigstes Argument sind. Außerdem heißt es „Pilotvereinbarung“, auf den anderen Seiten „Pilotbedingungen“. Auf der Startseite liegt der Unternehmensbereich bei 390 px erst bei y ≈ 13.700 px (von 17.500). — Zwei Häkchen ergänzen („Bewerbungslink zu Ihrer Karriereseite“, „Anonyme Aufrufzahlen je Angebot“) und den Begriff vereinheitlichen. Der Einstieg über Menü und „Registrieren“ ist vorhanden, das reicht mobil.
- [P3] dashboard-unternehmen.html:Status „Nicht aufgenommen“ — Weiterhin ohne Perspektive. — „Für die Zeit nach dem Pilot vormerken“ anbieten und die Auswahlkriterien kurz nennen.
- [P3] dashboard-unternehmen.html:Statistik-Tabelle — Der Zelltext „ausgeblendet (weniger als 10 oder rückrechenbar)“ ist weiterhin lang und wiederholt sich. — In der Zelle „–*“, die Erklärung einmal als Fußnote.
- [P3] dashboard-unternehmen.html:#o-jarbsch — Der Kasten erscheint nur bei Mindestalter 12–14. Bei „Kein Mindestalter“ und Art Praktikum, also dem Normalfall, wenn Mehmet das Feld überspringt, sieht er keinen Hinweis. Der offizielle Link fehlt noch (Anwaltsfrage 44). — Den Kasten auch bei leerem Mindestalter und Typ Praktikum/Schnuppertag zeigen, den Link nach Freigabe ergänzen.
- [P3] Registrierung, Bestätigung, Dashboard — `[ENTWURF]` steht in jeder Box mehrfach. Im internen Test richtig, im Pilot wirkt es unfertig. — Vor dem Pilotstart durch die finale Fassung und einen Link zum Volltext ersetzen (Volltext-Link fehlt weiterhin, Runde 1, P2).

## Was gut funktioniert (beibehalten)

- Der mobile Einstieg: „Kurz gesagt“ plus orangener Sprunglink, Erklärungen eingeklappt, Fortschritt in 4 Schritten. Der Dunkelmodus ist durchgehend gut lesbar.
- Zwei Knöpfe „Als Entwurf speichern“ und „Veröffentlichen“ mit erklärendem Hinweis. Vor dem Pilot gibt es nur den Entwurf. Die Bestätigung „ist auf der öffentlichen Angebotsseite sichtbar“ ist eindeutig.
- Die Validierung ist verständlich: http-Links werden abgelehnt (nur https), die Vergütung muss in Euro angegeben werden, PLZ-Bereiche werden geprüft, ein Passwort unter 8 Zeichen erzeugt eine Sammelbox und einen Fehlertext direkt am Feld.
- Restlaufzeit-Balken und das konkrete Datum für die Preisinfo („bis 05.05.2027“) beantworten die Frage „Was passiert nach 6 Monaten?“ sehr greifbar.
- Aus Schülersicht: ehrlicher Fallback „Kontakt über Edufy kommt im Pilot – vorerst direkt beim Unternehmen bewerben“, ein Hinweis beim Verlassen von Edufy und eine verständliche Erklärung der anonymen Zählung.

---

Hinweis: Dies ist ein simulierter Test mit Personas und einem Supabase-Stub (kein echter E-Mail-Versand, keine echte Freigabe, kein echtes RLS). Er ersetzt keine Tests mit echten Ausbildungsverantwortlichen, Handwerksbetrieben und Schülerinnen und Schülern auf echten Geräten.
