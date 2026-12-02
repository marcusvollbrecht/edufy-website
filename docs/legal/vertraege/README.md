# Vertrags- und Informationstexte (L-004)

> **Entwurf, mit KI vorbereitet – keine Rechtsberatung, Prüfung durch Rechtsanwalt erforderlich.**
> Stand 2026-12-02 · erstellt von edufy-legal zu Ticket L-004 (P0) · Owner Ordner: edufy-legal
> **Kein Text in diesem Ordner darf vor der GmbH-Gründung und der Freigabe durch den Anwalt verwendet oder veröffentlicht werden** (Entscheidung Runde 2: bis dahin nur interne Tests, keine echten Nutzer).

## Übersicht und Versionen

| Datei | Inhalt | Version | Freigabe nötig durch | Einsatz frühestens |
|---|---|---|---|---|
| `nutzungsbedingungen-schueler.md` | Nutzungsbedingungen Schülerkonto (Langfassung, Eltern-Abschnitt) + Kurzfassung in einfacher Sprache (179 Wörter) | `nb-schueler-2026-12-02-e1`, `nb-schueler-kurz-2026-12-02-e1` | Anwalt (Briefing 4, 13, 15, 19–22, 29; neu 31–34) | Pilotstart mit echten Schülerkonten (P0-3 aus L-003) |
| `pilotvereinbarung-foerderverein.md` | Kurze, jederzeit kündbare Pilotvereinbarung ohne Vergütung + Anlage „Eckpunkte Jahresvereinbarung“ | `pv-fv-2026-12-02-e1` | Anwalt (1, 2, 6, 8, 13, 16; neu 35–36), Steuerberater (StB-Frage 6) | erster aktiver Förderverein, nach Schulleitungszustimmung |
| `jahresvereinbarung-foerderverein.md` | Jahresvereinbarung: 30 % Vergütung auf Nettoerlöse, Zuordnung, Gutschrift, USt/Kleinunternehmer, keine Zuwendungsbestätigungen, Nachwirkung, 12 Monate, Kündigung, keine Werbeflächen | `jv-fv-2026-12-02-e1` | Anwalt (1, 2, 6, 8, 12, 16, 18; neu 37–40), Steuerberater (StB-Fragen 1, 9–13, 17, 18) | nach der Pilotphase, mit erstem zahlenden Unternehmensvertrag (F-007, U-003) |
| `pilotbedingungen-unternehmen.md` | Pilotbedingungen Unternehmen: 6 Monate kostenlos, max. 20, keine Verlängerung, nur anonyme Schulstatistiken (k-Anonymität), Kontakt-/Datenerhebungsverbot, Inhalte, JArbSchG, Haftung, Kündigung | `pb-un-2026-12-02-e1` | Anwalt (3, 9, 10, 13, 15, 17, 19; neu 41–45) | erstes Pilotunternehmen (U-001) |
| `infoschreiben-schulleitung.md` | Infoschreiben Schulleitung (F-010) + Muster Zustimmungserklärung + Länderbausteine | `is-sl-2026-12-02-e1`, `ze-sl-2026-12-02-e1` | Anwalt (**1, 2 zwingend vorab**, 16; neu 46–49) | erste Schulleitungszustimmung (F-006) |

**Versionsschema:** `<kürzel>-<JJJJ-MM-TT>-e<n>` für Entwürfe; nach Anwaltsfreigabe `-v<n>` (z. B. `pv-fv-2027-01-15-v1`). Jede inhaltliche Änderung erzeugt eine neue Kennung. Die Kennung steht im Text und wird bei jeder Annahme gespeichert (L-003 Abschnitt 6.0). Alte Fassungen bleiben über die Git-Historie wörtlich wiederherstellbar.

**Platzhalter:** `[BITTE AUSFÜLLEN: …]` = Angabe oder Entscheidung von Marcus bzw. nach Gründung; `[BITTE PRÜFEN: …]` = Prüfpunkt für Anwalt/Steuerberater. Vor der Verwendung muss kein Platzhalter mehr übrig sein.

## Wo die Texte im Produkt eingebunden werden (Umsetzung durch die zuständigen Entwickler nach PM-Freigabe)

### Nutzungsbedingungen Schüler – Owner edufy-dev-schueler / edufy-dev-landing
- **Neue Seite** `nutzungsbedingungen-schueler.html` (Kurzfassung oben, darunter Langfassung, darunter „Für Eltern“). Footer-Link auf allen Seiten (mit G-001).
- `registrierung-schueler.html` unmittelbar vor dem Button „Konto kostenlos anlegen“ (heute Z. 314), ohne Checkbox: `Mit „Konto kostenlos anlegen“ gelten unsere <a href="nutzungsbedingungen-schueler.html">Nutzungsbedingungen</a> (<a href="nutzungsbedingungen-schueler.html#kurz">kurz erklärt</a>).` Zusätzlich im Datenschutz-Kasten (Z. 305) neben „Datenschutz kurz erklärt“.
- `eltern-freigabe.html`: Link „Nutzungsbedingungen für Ihr Kind“ **vor** dem Freigabe-Button (Freigabe = Genehmigung nach § 108 BGB).
- `dashboard-schueler.html`: Link im Kontobereich (bei „Konto löschen“).
- `datenschutz.html` Z. 192: Platzhalter „Link zu den Nutzungsbedingungen“ füllen.
- **Schema** (`supabase_setup.sql`): Version und Zeitpunkt der angenommenen NB speichern; bei der Eltern-Freigabe zusätzlich die verlinkte NB-Version.

### Pilotvereinbarung Förderverein – Owner edufy-dev-foerderverein
- `dashboard-foerderverein.html` (F-012): Schritt „Pilotvereinbarung annehmen“, erst **nach** Eingang der Schulleitungszustimmung aktiv schaltbar; Text anzeigen, Bestätigung der Vertretungsbefugnis (§ 26 BGB), Annahme speichern mit Version, Zeitpunkt, Name, Funktion; PDF/Druckansicht.
- `foerderverein-bestaetigung.html:166–167` und `registrierung-foerderverein.html:153, 358`: Link „Pilotvereinbarung lesen“.
- Status im Schema: `pilotvereinbarung_version`, `…_angenommen_am`, `…_gekuendigt_am`.

### Jahresvereinbarung Förderverein – Owner edufy-dev-foerderverein (F-007), Zahlungsteil U-003
- Erst nach der Pilotphase im Dashboard als gesondertes Angebot mit ausdrücklicher Annahme; davor nur die Anlage der Pilotvereinbarung.
- Vor Annahme: Hinweisblatt Steuern (nach Steuerberater), Abfrage der Gutschrift-Pflichtangaben (T-001 6.4).
- Schema: Felder nach T-001 6.4 (Anschrift, Steuernummer/USt-IdNr., Kleinunternehmer + Bestätigungsdatum, Vertragsbeginn/-ende, Gutschriftnummer, Netto/USt/Brutto, Leistungszeitraum, Korrekturbezug); Partnerschul-Auswahl im Unternehmensvertrag (Zuordnung § 6).

### Pilotbedingungen Unternehmen – Owner edufy-dev-unternehmen (U-001)
- Unternehmens-Registrierung: Bestätigung „Ich handle als Unternehmer (§ 14 BGB) und darf das Unternehmen vertreten“, Link auf die Bedingungen vor dem Absenden, Speicherung von Version und Zeitpunkt; Freischaltung durch Edufy (max. 20).
- `index.html:733` („Details in der Pilotvereinbarung“): verlinken, sobald die Seite veröffentlicht ist.
- Technische Voraussetzung vor Verwendung: k-Anonymität (k = 10, Sekundärunterdrückung, kleine Schulen ausgeblendet) in den Schulstatistiken.

### Infoschreiben Schulleitung und Zustimmungserklärung – Owner edufy-dev-foerderverein (F-006/F-010)
- Seite hinter dem persönlichen Zustimmungslink (z. B. `schulleitung-zustimmung.html`): Infoschreiben, darunter Formular nach Muster `ze-sl-…`; PDF-Fassung zum Weitergeben an Gremien.
- `foerderverein-bestaetigung.html:162` (Badge „Infoschreiben kommt bald“): ersetzen durch Link, **erst nach Anwaltsantwort zu Briefing-Fragen 1 und 2**.
- `datenschutz.html` Nr. 13 (Empfänger Schulleitung) und neuer Unterabschnitt „Zustimmung der Schulleitung“ mit dem Datenschutzhinweis aus Abschnitt B.

## Entscheidungen für Marcus (gesammelt)

| # | Frage | Datei | Vorschlag |
|---|---|---|---|
| E-V1 | Prozentsatz in nicht öffentlichen Dokumenten (Pilot-Anlage, Infoschreiben, Zustimmungserklärung) nennen? | pv-fv, is-sl, ze-sl | **ja** (Transparenz § 331 StGB, § 5a UWG) |
| E-V2 | Festes Enddatum der Pilotphase für alle | pv-fv 1.2, pb-un § 2 | festes Datum festlegen |
| E-V3 | Beginn Jahresvereinbarung: erster zahlender Vertrag der **Schule** oder der **Plattform** | jv-fv § 2 | Schule |
| E-V4 | Stripe-Gebühren von Bemessungsgrundlage abziehen | jv-fv § 6 | nein |
| E-V5 | Zuordnung bei mehreren Partnerschulen | jv-fv § 6 | gleiche Teile |
| E-V6 | Kündigungsfrist Jahresvereinbarung zum Laufzeitende | jv-fv § 9 | 1 Monat |
| E-V7 | Upgrades und Beanstandung durch Schulaufsicht in der Nachwirkung | jv-fv § 14 | Upgrades ja; bei Beanstandung entfällt Nachwirkung |
| E-V8 | Fristen Pilot Förderverein (Zustimmung 3 Monate, Auslauf 6 Monate nach Pilot) | pv-fv 2.3, 8.2 | wie vorgeschlagen |
| E-V9 | Löschfrist Kontaktdaten bei Unternehmen | pb-un § 6 | 6 Monate nach letzter Kommunikation |
| E-V10 | k-Wert für Statistiken | pb-un § 5, pv-fv 6.2, jv-fv § 11 | 10 |

## Neue Anwaltsfragen 31–49 (Fortsetzung des Briefings)

| Nr. | Thema | Datei |
|---|---|---|
| 31–34 | Änderungsklausel, Sperre/Ausschluss Minderjähriger, Kurzfassung, Kündigungsfrist | nutzungsbedingungen-schueler.md |
| 35–36 | Haftung des Vereins, Prozentsatz im Dokument | pilotvereinbarung-foerderverein.md |
| 37–40 | Zuordnung/Gleichbehandlung, Steuerstatus-Risiko, Exklusivität, Rückforderung | jahresvereinbarung-foerderverein.md |
| 41–45 | Haftungsausschluss B2B, Vertragsstrafe, Information bei Sperrung, JArbSchG-Hinweis, Vorteilsverbot § 333 StGB | pilotbedingungen-unternehmen.md |
| 46–49 | „kein Sponsoring“-Satz, Zuständigkeit Schulleitung/Schulträger, Schulleitungswechsel, Art. 14 DSGVO | infoschreiben-schulleitung.md |

Zusätzlich verweist jede Datei auf die bestehenden Briefing-Fragen 1–18 (`docs/legal/2026-11-25-anwalts-briefing.md`) und 19–30 (`docs/legal/2026-11-25-review-sprint3-schueler.md`). Empfehlung: Die Entwürfe als Anlage 11–15 zum Briefing nachreichen (Liefergegenstände 4 und 5 des Briefings), damit der Anwalt prüft statt neu entwirft.

## Quellen (Abruf 2026-12-02 über die Websuche; gesetze-im-internet.de nicht direkt geprüft)

- JArbSchG § 2 Abs. 3, § 5 Abs. 2 (Betriebspraktikum während der Vollzeitschulpflicht), § 28a: [gesetze-im-internet.de/jarbschg/__5.html](https://www.gesetze-im-internet.de/jarbschg/__5.html) · [buzer.de § 5 JArbSchG](https://www.buzer.de/5_JArbSchG.htm) · [Bundesagentur für Arbeit, Broschüre Jugendarbeitsschutz](https://www.arbeitsagentur.de/vor-ort/datei/broschuere_fuer_arbeitgeberinnen_und_beratende_ba107467.pdf) · [MAGS NRW, Leitfaden Schülerbetriebspraktikum](https://www.mags.NRW/system/files/media/document/file/leitfaden_schuelerbetriebspraktikum.pdf) – Wortlaut am Gesetz prüfen.
- Einstellung der OS-Plattform zum 20.07.2025 (VO (EU) 2024/3228): [IHK Osnabrück](https://www.ihk.de/osnabrueck/recht-und-fair-play/recht/internetrecht/einstellung-os-plattform-6474562) · [IHK Fulda](https://www.ihk.de/fulda/handel-dienstleistungen/eu-plattform-zur-streitbeilegung-wird-abgeschafft-6503696) · [IHK Karlsruhe](https://www.ihk.de/karlsruhe/fachthemen/recht/internetrecht/fallback1433495812828/online-streitbeilegungsplattform-6426580) – Verordnungstext nicht selbst geprüft.
- Interne Grundlagen: `CLAUDE.md`, `docs/BACKLOG.md` (alle „Entschiedene Punkte“), `docs/legal/2026-11-25-vorpruefung-landingpage-und-onboarding.md` (4.3, 4.4, 4.7, 4.8), `docs/legal/2026-11-25-review-sprint2.md` (K-3, K-4, A14–A18), `docs/legal/2026-11-25-review-sprint3-schueler.md` (3.1–3.7, M-1–M-7, Fragen 19–30), `docs/legal/2026-11-25-anwalts-briefing.md`, `docs/steuer/2026-11-25-vorpruefung-foerdervereinsmodell.md` (4.1, 4.2, 6.1, 6.4, 6.5), `datenschutz.html`, `feedback/foerderverein/2026-11-25-onboarding-runde2.md`.
- Normen aus Vorwissen, Wortlaut zu prüfen: BGB §§ 14, 26, 31a, 107, 108, 305–309, 314, 521, 599; ZPO § 38; StGB §§ 331, 333; UWG § 5a; DSGVO Art. 6, 8, 13, 14, 26, 28; DSA Art. 12, 14, 16, 17, 19, 20; UStG §§ 14, 14c, 19; AGG §§ 1, 7, 11, 15; MiLoG § 22; BBiG § 17; VO (EU) 2019/1150 (P2B).
