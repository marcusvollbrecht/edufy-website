# S-019 – Datenlieferung BA-Ausbildungsmarkt und KldB-Abgleich (Protokoll)

Stand: 2026-12-07 · Rolle: edufy-arbeitsmarkt · Status der Daten: **Entwurf** (nichts wird angezeigt, Freigabe durch Marcus bzw. PM nach A-001 4.3)

Dateien: `data/arbeitsmarkt.json` (Werte), `data/arbeitsmarkt-zuordnung.json` (KldB-Abgleich). Grundlage: A-001
(`2026-12-07-datenkonzept-operating-model.md`, Abschnitte 1.2, 3.2, 4.2, 5.3), Lizenz laut
`2026-12-07-nachpruefung-primaerquellen.md`.

## Kurzfazit

- **KldB-Abgleich an der Primärquelle:** 26 Codes bestätigt, 3 korrigiert, 27 bisher offene Codes ergänzt (alle 56 Berufe haben jetzt amtliche 5-Steller).
- **Ausbildungsmarkt:** BA-Tabelle „Der Ausbildungsmarkt“, Berichtsjahr 2025/26, Bilanz 30.09.2026, für Deutschland und alle 16 Länder.
  **Wichtige Abweichung:** Die statischen BA-Tabellen gliedern nur nach **Berufsgruppen (KldB 3-Steller)**, nicht nach Berufsgattungen
  (5-Steller). Die 5-Steller-Auswertung gibt es nur in der dynamischen Tabelle der BA (MicroStrategy auf `statistik-dr.arbeitsagentur.de`),
  die hier nicht abrufbar war. Eingetragen sind deshalb die Werte der Berufsgruppe, mit `gilt_fuer_berufsgruppe` bei jedem Beruf.
- **49 Berufe mit Daten** (je 17 Regionen, 833 Regionswerte), 7 Berufe ohne Daten (Gründe unten).
- **Engpassanalyse:** nicht übernommen (`engpass: null`), nur als interaktive Anwendung verfügbar.
- **Zuständige Stelle:** nicht an einer BIBB-Quelle geprüft → in der Zuordnung bleibt `geprueft: false` (siehe „Offen“, Punkt 2).

## 1. Quellen

| Quelle | URL | Stand | Abgerufen |
|---|---|---|---|
| Statistik der BA: Der Ausbildungsmarkt – Bewerber und Berufsausbildungsstellen (Monatszahlen), Berichtsjahr 2025/2026, September 2026, **Tabelle 3.1** „nach Berufen“ (Berufsgruppen KldB 2010), Deutschland | https://statistik.arbeitsagentur.de/Statistikdaten/Detail/202609/iiia5/ausb-ausbildungsstellenmarkt-mit-zkt/ausbildungsstellenmarkt-mit-zkt-d-0-202609-xlsx.xlsx?__blob=publicationFile&v=1 | Bilanz 30.09.2026, Erstellungsdatum 19.10.2026 (revidierte Stellendaten) | 2026-12-07 |
| dasselbe Produkt je Land (16 Dateien, Ländercode `01` … `16` statt `d`) | https://statistik.arbeitsagentur.de/Statistikdaten/Detail/202609/iiia5/ausb-ausbildungsstellenmarkt-mit-zkt/ausbildungsstellenmarkt-mit-zkt-{01…16}-0-202609-xlsx.xlsx?__blob=publicationFile&v=1 | wie oben | 2026-12-07 |
| Produktübersicht Ausbildungsmarkt (Einstieg, Einzelheftsuche) | https://statistik.arbeitsagentur.de/DE/Navigation/Statistiken/Fachstatistiken/Ausbildungsmarkt/Produkte/Produkte-Nav.html | – | 2026-12-07 |
| KldB 2010 – überarbeitete Fassung 2020, **Alphabetisches Verzeichnis der Berufsbenennungen** (xlsx) | https://statistik.arbeitsagentur.de/DE/Statischer-Content/Grundlagen/Klassifikationen/Klassifikation-der-Berufe/KldB2010-Fassung2020/Systematik-Verzeichnisse/Generische-Publikationen/Alphabetisches-Verzeichnis-Berufsbenennungen.xlsx?__blob=publicationFile&v=1 | Erstellungsdatum 20.01.2026 | 2026-12-07 |
| KldB 2010 – überarbeitete Fassung 2020, **Systematisches Verzeichnis** (xlsx, Namen der Berufsgruppen) | https://statistik.arbeitsagentur.de/DE/Statischer-Content/Grundlagen/Klassifikationen/Klassifikation-der-Berufe/KldB2010-Fassung2020/Systematik-Verzeichnisse/Generische-Publikationen/Systematisches-Verzeichnis-KldB-2020.xlsx?__blob=publicationFile&v=1 | Erstellungsdatum 01.12.2020 | 2026-12-07 |

Nutzungsbedingungen laut Impressum der Tabellen: Daten und Tabellen dürfen mit Quellenangabe verwendet werden, Inhalte dürfen nicht
verändert werden, eigene Berechnungen sind zu kennzeichnen, im Internet mit Link auf die Startseite der BA-Statistik.
Zitierhinweis der Tabelle: „Statistik der Bundesagentur für Arbeit, Der Ausbildungsmarkt, Nürnberg, September 2026“; Quellenvermerk
„© Statistik der Bundesagentur für Arbeit“. Übernommen sind nur Zahlen; Texte und Grafiken der BA wurden nicht übernommen.

Gesucht und nicht verwendet:
- Dynamische Tabelle „Bewerber und Berufsausbildungsstellen“ (BB-Tabelle) und „Berufe auf einen Blick“: Daten kommen aus
  `statistik-dr.arbeitsagentur.de` (MicroStrategy), nicht erreichbar → **5-Steller-Werte fehlen**.
- „Analysedaten“ (Produkt `analyse`): keine Gliederung nach Berufen.
- Engpassanalyse: nur interaktiv, keine Download-Tabelle gefunden → nicht übernommen.

## 2. Abgleich der KldB-Codes (Alphabetisches Verzeichnis, Stand 20.01.2026)

Bestätigt (26): kfz-mechatroniker 25212, kaufmann-buero 71402, verkaeufer 62102, kaufmann-einzelhandel 62102,
medizinische-fachangestellte 81102, zahnmedizinische-fachangestellte 81112, industriekaufmann 71302, elektroniker-handwerk 26212,
anlagenmechaniker-shk 34212, industriemechaniker 25102, fachkraft-lagerlogistik 51312, fachlagerist 51312, steuerfachangestellte 72302,
bankkaufmann 72112, mechatroniker 26112, tischler 22342, verwaltungsfachangestellte 73202, friseur 82312, koch 29302, metallbauer 24412,
land-baumaschinenmechatroniker 25222, maurer 32122, landwirt 11102, zerspanungsmechaniker 24232, pflegefachmann 81302,
notfallsanitaeter 81342.

Korrigiert (3):

| Beruf | vorher | jetzt | Grund laut Verzeichnis |
|---|---|---|---|
| kaufmann-versicherungen | 72122 | **72132** | „Kaufmann/-frau – Versicherungen und Finanzanlagen“ = Versicherungskaufleute; nur die Variante „Finanzberatung“ liegt in 72122 |
| erzieher | 83112 | **83113** | amtlich Anforderungsniveau 3 (komplexe Spezialistentätigkeiten), nicht 2 |
| physiotherapeut | 81712 | **81713** | amtlich Anforderungsniveau 3 |

Damit stimmt die Annahme in A-001 2.1 („alle Ausbildungsberufe auf Niveau 2“) für Erzieher/-in und Physiotherapeut/-in nicht.

Berufsgruppen korrigiert: fachinformatiker 432 → **431** (Systemintegration 43102, Daten- und Prozessanalyse 43112; dazu 433, 434),
kaufmann-gesundheitswesen 713/714 → **732** (73222), automobilkaufmann 622/612 → **622**, kaufmann-e-commerce 612/611 → **612**.

Ergänzt (27, vorher ohne 5-Steller): fachinformatiker 43412/43102/43312/43112 (L2), kaufmann-gross-aussenhandel 61212,
elektroniker-betriebstechnik 26252, maler-lackierer 33212, kaufmann-spedition 51622, zimmerer 33322, hotelfachmann 63222,
fachverkaeufer-lebensmittelhandwerk 62312/62322 (L2), gaertner 12112/12122/12132/12142 (L2), elektroniker-geraete-systeme 26302,
strassenbauer 32222, dachdecker 32142, immobilienkaufmann 61312, automobilkaufmann 62272, kaufmann-e-commerce 61282,
tiermedizinische-fachangestellte 81142, pharmazeutisch-kaufmaennische-angestellte 62412, rechtsanwaltsfachangestellte 73112,
berufskraftfahrer 52122/52132 (L2), mediengestalter 23212, augenoptiker 82522, kaufmann-gesundheitswesen 73222, chemikant 41312,
elektroniker-automatisierungstechnik 26122, fachmann-systemgastronomie 63312, sozialassistent 83142, polizei-mittlerer-dienst 53212.

Fachrichtungen in anderen Gattungen (im internen `hinweis` je Beruf vermerkt, Code bleibt der Hauptbereich): Kfz Motorradtechnik 25252 und
Fahrzeugkommunikationstechnik 26332; Elektroniker (Handwerk) Automatisierungs- und Systemtechnik 26122, Informations- und
Telekommunikationstechnik 26312; Industriemechaniker Produktionstechnik 24202, Geräte- und Feinwerktechnik 24512; Metallbauer
Nutzfahrzeugbau 25222; Verwaltungsfachangestellte Kirchen/Kammern 73282; Maler Dämmarbeiten 33312; Mediengestalter Beratung und Planung
61122; Pflege Vertiefung Altenpflege 82102; Zerspanung Schleiftechnik 24222.

**Zuständige Stelle:** nicht geprüft (keine BIBB-Quelle abgeglichen). Weil `berufe.html` mit `geprueft: true` die Stelle ohne
Prüfvermerk zeigt, bleibt `geprueft: false` bei allen 56 Einträgen; der KldB-Abgleich steht mit Datum im internen `hinweis`.

## 3. Daten in `data/arbeitsmarkt.json`

- Kopf: `status: "daten"`, `stand: 2026-12-07`, eine Quelle; Regionen unverändert (DE + 16 Länder).
- Je Beruf: `kldb2010` = 5-Steller aus der Zuordnung, `gilt_fuer_berufsgruppe` = amtlicher Name der Berufsgruppe (3-Steller), deren Zahlen eingetragen sind.
- Je Region: `gemeldete_stellen` = gemeldete **betriebliche** Berufsausbildungsstellen, `unbesetzte_stellen`, `gemeldete_bewerber`,
  `unversorgte_bewerber` (Werte unverändert aus Tabelle 3.1; anonymisierte Werte „*“ → `null`), `stellen_je_bewerber` und `kategorie`
  als **eigene Berechnung** (`eigene_berechnung: true`), Schwellen E-3: ≥ 1,10 viele Plätze, 0,90 bis < 1,10 ausgeglichen, < 0,90 mehr
  Bewerbungen; unter 20 Stellen oder ohne berechenbare Relation „zu wenige Daten“.
- `geprueft: true` (Werte per Skript aus der Primärquelle gelesen, Spaltenzuordnung in allen 1.819 Zeilen geprüft), `freigabe.status: "entwurf"`, `engpass: null`, keine Historie.
- Berufe ohne Daten (7): fachinformatiker (Fachrichtungen in drei Berufsgruppen), pflegefachmann, erzieher, sozialassistent,
  physiotherapeut, notfallsanitaeter (L4, nicht BBiG – Tabelle 3.1 enthält nur BBiG-Berufe), polizei-mittlerer-dienst (L6).
- Kategorien über alle Länderwerte (784): viele Plätze 390, ausgeglichen 67, mehr Bewerbungen 304, zu wenige Daten 23.

## 4. Auffälligkeiten

1. **Berufsgruppe statt Berufsgattung.** Mehrere Edufy-Berufe teilen sich eine Berufsgruppe und damit dieselben Werte: 252 (Kfz,
   Land- und Baumaschinen), 811 (MFA, ZFA, TFA), 621 (Verkäufer, Einzelhandel), 513 (Lagerlogistik, Fachlagerist), 262 (Elektroniker
   Handwerk, Betriebstechnik), 261 (Mechatroniker, Automatisierungstechnik), 721 (Bank, Versicherungen), 732 (Verwaltung, Kaufmann
   Gesundheitswesen), 321 (Maurer, Dachdecker), 612 (Groß- und Außenhandel, E-Commerce). Eine Berufsgruppe enthält auch Berufe, die Edufy
   nicht führt. **Entscheidung nötig**, ob Berufsgruppen-Werte überhaupt gezeigt werden (Anzeige dann „Zahlen gelten für die Berufsgruppe …“).
2. **Überzeichnete Stellen 2025/26.** Laut Fußnote der BA sind die betrieblichen Stellen bundesweit überzeichnet (geschätzt bis zu 7.500,
   Übermittlungsproblem eines großen Arbeitgebers im Einzelhandel). Betrifft vor allem Berufsgruppe 621 (Verkäufer/-in, Kaufmann/-frau im
   Einzelhandel: 2,44 Stellen je Bewerber). Im internen `hinweis` vermerkt; Empfehlung: diese beiden Berufe nicht freigeben oder mit Hinweis.
3. **Bewerber sind unvollständiger gemeldet als Stellen** (Methodenhinweis der BA zu den Meldequoten). Die Relation überschätzt eher die
   Chancen. Bewerber werden nur mit dem Hauptberufswunsch gezählt.
4. **Sehr hohe/niedrige Relationen:** Fachverkäufer Lebensmittelhandwerk 8,13; Groß-/Außenhandel und E-Commerce 3,23; Immobilien 0,17;
   Mediengestalter 0,17; Friseur 0,19. Grenznah (Hysterese aus A-001 4.2 noch nicht angewendet): Koch 0,89, Industriekaufmann 1,08,
   Steuerfachangestellte 1,13, Pharmazeutisch-kaufmännische Angestellte 1,15.
5. **Kleine Länder:** 23 Länderwerte „zu wenige Daten“ (unter 20 Stellen bzw. Relation nicht berechenbar), vor allem Bremen (6), Saarland (4) und Thüringen (4).
6. **Nicht-BBiG-Berufe:** Die Tabelle hat ab 2025/26 ein eigenes Blatt 9 zu Nicht-BBiG-Berufen (u. a. Pflege). Nicht übernommen, weil L4
   laut A-001 keine Ausbildungsplatzzahlen zeigt; bei Bedarf prüfen.

## 5. Offen

1. 5-Steller-Werte: Abruf der dynamischen BA-Tabelle (Host `statistik-dr.arbeitsagentur.de` freigeben) oder Anfrage beim Zentralen
   Statistik-Service der BA; danach Werte je Berufsgattung ersetzen (Historie nur bei Kategoriewechsel nach Freigabe).
2. Zuständige Stellen im BIBB-Verzeichnis abgleichen; danach `geprueft: true` + `geprueft_am` in der Zuordnung (dann zeigt die Seite die
   Stelle ohne Prüfvermerk; der E2E-Test „Friseur: Zuordnung als ungeprüft gekennzeichnet“ muss dann angepasst werden).
3. Engpassanalyse 2025 (Bund/Länder) beschaffen.
4. Freigabe: Entscheidung Berufsgruppen-Werte (Auffälligkeit 1), Umgang mit Gruppe 621 (Auffälligkeit 2), grenznahe Fälle.

## 6. Tabelle zur Freigabe (Kategorie Deutschland)

Länder: Anzahl der 16 Länder mit P = viele freie Plätze, A = ausgeglichen, B = mehr Bewerbungen als Plätze, D = zu wenige Daten.
Zahlen: Statistik der BA, Tabelle 3.1, Bilanz 30.09.2026; Relation und Kategorie: eigene Berechnung Edufy.

| Beruf | KldB (5-Steller) | Daten gelten für Berufsgruppe | betriebl. Stellen DE | Bewerber DE | Stellen je Bewerber DE (eigene Berechnung) | **Kategorie Deutschland** | Länder P/A/B/D |
|---|---|---|---:|---:|---:|---|---|
| Kraftfahrzeugmechatroniker/-in | 25212 | 252 Fahrzeug-, Luft-, Raumfahrt- und Schiffbautechnik | 16.715 | 37.001 | 0,45 | **mehr Bewerbungen als Plätze** | 0/0/16/0 |
| Kaufmann/-frau für Büromanagement | 71402 | 714 Büro und Sekretariat | 16.895 | 31.589 | 0,53 | **mehr Bewerbungen als Plätze** | 0/0/16/0 |
| Verkäufer/-in | 62102 | 621 Verkauf (ohne Produktspezialisierung) | 85.743 | 35.101 | 2,44 | **viele freie Plätze** | 16/0/0/0 |
| Kaufmann/-frau im Einzelhandel | 62102 | 621 Verkauf (ohne Produktspezialisierung) | 85.743 | 35.101 | 2,44 | **viele freie Plätze** | 16/0/0/0 |
| Medizinische/-r Fachangestellte/-r | 81102 | 811 Arzt- und Praxishilfe | 21.145 | 32.617 | 0,65 | **mehr Bewerbungen als Plätze** | 0/1/15/0 |
| Zahnmedizinische/-r Fachangestellte/-r | 81112 | 811 Arzt- und Praxishilfe | 21.145 | 32.617 | 0,65 | **mehr Bewerbungen als Plätze** | 0/1/15/0 |
| Industriekaufmann/-frau | 71302 | 713 Unternehmensorganisation und -strategie | 11.948 | 11.030 | 1,08 | **ausgeglichen** | 9/5/2/0 |
| Elektroniker/-in (Handwerk) | 26212 | 262 Energietechnik | 17.764 | 18.792 | 0,95 | **ausgeglichen** | 10/0/6/0 |
| Anlagenmechaniker/-in für Sanitär-, Heizungs- und Klimatechnik | 34212 | 342 Klempnerei, Sanitär-, Heizungs- und Klimatechnik | 9.974 | 13.431 | 0,74 | **mehr Bewerbungen als Plätze** | 7/1/8/0 |
| Industriemechaniker/-in | 25102 | 251 Maschinenbau- und Betriebstechnik | 14.737 | 10.009 | 1,47 | **viele freie Plätze** | 16/0/0/0 |
| Fachkraft für Lagerlogistik | 51312 | 513 Lagerwirtschaft, Post und Zustellung, Güterumschlag | 20.288 | 15.826 | 1,28 | **viele freie Plätze** | 9/3/4/0 |
| Kaufmann/-frau für Groß- und Außenhandelsmanagement | 61212 | 612 Handel | 19.294 | 5.972 | 3,23 | **viele freie Plätze** | 16/0/0/0 |
| Steuerfachangestellte/-r | 72302 | 723 Steuerberatung | 3.913 | 3.467 | 1,13 | **viele freie Plätze** | 10/2/4/0 |
| Bankkaufmann/-frau | 72112 | 721 Versicherungs- und Finanzdienstleistungen | 12.055 | 10.139 | 1,19 | **viele freie Plätze** | 12/3/1/0 |
| Elektroniker/-in für Betriebstechnik | 26252 | 262 Energietechnik | 17.764 | 18.792 | 0,95 | **ausgeglichen** | 10/0/6/0 |
| Mechatroniker/-in | 26112 | 261 Mechatronik und Automatisierungstechnik | 10.779 | 7.118 | 1,51 | **viele freie Plätze** | 15/1/0/0 |
| Tischler/-in | 22342 | 223 Holzbe- und -verarbeitung | 4.253 | 9.107 | 0,47 | **mehr Bewerbungen als Plätze** | 0/1/15/0 |
| Fachlagerist/-in | 51312 | 513 Lagerwirtschaft, Post und Zustellung, Güterumschlag | 20.288 | 15.826 | 1,28 | **viele freie Plätze** | 9/3/4/0 |
| Verwaltungsfachangestellte/-r | 73202 | 732 Verwaltung | 11.222 | 15.526 | 0,72 | **mehr Bewerbungen als Plätze** | 2/1/13/0 |
| Friseur/-in | 82312 | 823 Körperpflege | 2.564 | 13.610 | 0,19 | **mehr Bewerbungen als Plätze** | 0/0/15/1 |
| Maler/-in und Lackierer/-in | 33212 | 332 Maler- und Lackierer-, Stuckateurarbeiten, Bauwerksabdichtung, Holz- und Bautenschutz | 4.685 | 8.309 | 0,56 | **mehr Bewerbungen als Plätze** | 1/1/14/0 |
| Koch/Köchin | 29302 | 293 Speisenzubereitung | 6.030 | 6.759 | 0,89 | **mehr Bewerbungen als Plätze** | 5/4/7/0 |
| Kaufmann/-frau für Spedition und Logistikdienstleistung | 51622 | 516 Kaufleute - Verkehr und Logistik | 3.948 | 2.176 | 1,81 | **viele freie Plätze** | 15/0/1/0 |
| Metallbauer/-in | 24412 | 244 Metallbau und Schweißtechnik | 7.981 | 4.307 | 1,85 | **viele freie Plätze** | 14/1/1/0 |
| Zimmerer/Zimmerin | 33322 | 333 Aus- und Trockenbau, Isolierung, Zimmerei, Glaserei, Rollladen- und Jalousiebau | 4.008 | 3.110 | 1,29 | **viele freie Plätze** | 6/5/5/0 |
| Hotelfachmann/-frau | 63222 | 632 Hotellerie | 3.945 | 4.914 | 0,80 | **mehr Bewerbungen als Plätze** | 3/3/10/0 |
| Fachverkäufer/-in im Lebensmittelhandwerk | 62312, 62322 | 623 Verkauf von Lebensmitteln | 9.119 | 1.122 | 8,13 | **viele freie Plätze** | 16/0/0/0 |
| Gärtner/-in | 12112, 12122, 12132, 12142 | 121 Gartenbau | 3.696 | 5.598 | 0,66 | **mehr Bewerbungen als Plätze** | 0/3/13/0 |
| Elektroniker/-in für Geräte und Systeme | 26302 | 263 Elektrotechnik | 5.975 | 3.799 | 1,57 | **viele freie Plätze** | 14/1/1/0 |
| Land- und Baumaschinenmechatroniker/-in | 25222 | 252 Fahrzeug-, Luft-, Raumfahrt- und Schiffbautechnik | 16.715 | 37.001 | 0,45 | **mehr Bewerbungen als Plätze** | 0/0/16/0 |
| Maurer/-in | 32122 | 321 Hochbau | 10.071 | 5.220 | 1,93 | **viele freie Plätze** | 15/1/0/0 |
| Straßenbauer/-in | 32222 | 322 Tiefbau | 6.160 | 2.319 | 2,66 | **viele freie Plätze** | 16/0/0/0 |
| Dachdecker/-in | 32142 | 321 Hochbau | 10.071 | 5.220 | 1,93 | **viele freie Plätze** | 15/1/0/0 |
| Kaufmann/-frau für Versicherungen und Finanzanlagen | 72132 | 721 Versicherungs- und Finanzdienstleistungen | 12.055 | 10.139 | 1,19 | **viele freie Plätze** | 12/3/1/0 |
| Immobilienkaufmann/-frau | 61312 | 613 Immobilienwirtschaft und Facility-Management | 1.264 | 7.352 | 0,17 | **mehr Bewerbungen als Plätze** | 0/0/13/3 |
| Automobilkaufmann/-frau | 62272 | 622 Verkauf von Bekleidung, Elektronik, Kraftfahrzeugen und Hartwaren | 3.086 | 9.672 | 0,32 | **mehr Bewerbungen als Plätze** | 0/0/15/1 |
| Kaufmann/-frau im E-Commerce | 61282 | 612 Handel | 19.294 | 5.972 | 3,23 | **viele freie Plätze** | 16/0/0/0 |
| Landwirt/-in | 11102 | 111 Landwirtschaft | 958 | 2.337 | 0,41 | **mehr Bewerbungen als Plätze** | 0/1/10/5 |
| Tiermedizinische/-r Fachangestellte/-r | 81142 | 811 Arzt- und Praxishilfe | 21.145 | 32.617 | 0,65 | **mehr Bewerbungen als Plätze** | 0/1/15/0 |
| Pharmazeutisch-kaufmännische/-r Angestellte/-r | 62412 | 624 Verkauf von drogerie- und apothekenüblichen Waren, Sanitäts- und Medizinbedarf | 3.410 | 2.964 | 1,15 | **viele freie Plätze** | 8/1/6/1 |
| Rechtsanwaltsfachangestellte/-r | 73112 | 731 Rechtsberatung, -sprechung und -ordnung | 2.497 | 2.429 | 1,03 | **ausgeglichen** | 5/4/6/1 |
| Berufskraftfahrer/-in | 52122, 52132 | 521 Fahrzeugführung im Straßenverkehr | 4.537 | 2.826 | 1,61 | **viele freie Plätze** | 12/3/1/0 |
| Mediengestalter/-in Digital und Print | 23212 | 232 Technische Mediengestaltung | 713 | 4.203 | 0,17 | **mehr Bewerbungen als Plätze** | 0/0/7/9 |
| Augenoptiker/-in | 82522 | 825 Medizin-, Orthopädie- und Rehatechnik | 4.604 | 3.794 | 1,21 | **viele freie Plätze** | 7/7/2/0 |
| Kaufmann/-frau im Gesundheitswesen | 73222 | 732 Verwaltung | 11.222 | 15.526 | 0,72 | **mehr Bewerbungen als Plätze** | 2/1/13/0 |
| Chemikant/-in | 41312 | 413 Chemie | 3.550 | 4.095 | 0,87 | **mehr Bewerbungen als Plätze** | 6/2/6/2 |
| Zerspanungsmechaniker/-in | 24232 | 242 Metallbearbeitung | 7.958 | 3.134 | 2,54 | **viele freie Plätze** | 15/0/1/0 |
| Elektroniker/-in für Automatisierungstechnik | 26122 | 261 Mechatronik und Automatisierungstechnik | 10.779 | 7.118 | 1,51 | **viele freie Plätze** | 15/1/0/0 |
| Fachmann/-frau für Systemgastronomie | 63312 | 633 Gastronomie | 6.286 | 2.985 | 2,11 | **viele freie Plätze** | 15/1/0/0 |

Ohne Daten: Fachinformatiker/-in, Pflegefachmann/-frau, Erzieher/-in, Sozialassistent/-in, Physiotherapeut/-in, Notfallsanitäter/-in, Polizist/-in (mittlerer Dienst).

Freigabe (Marcus/PM): ☐ freigegeben ☐ nicht freigegeben · Datum: ______
