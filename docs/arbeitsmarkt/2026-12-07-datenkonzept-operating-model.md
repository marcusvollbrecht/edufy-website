# A-001 – Arbeitsmarkt-Datenkonzept und Operating Model

> **Nachträge 2026-12-07:** [Nachprüfung an Primärquellen](2026-12-07-nachpruefung-primaerquellen.md) (BA-Daten nutzbar mit Quellenangabe; Futuromat nur mit Zustimmung des IAB) · [Kammern und zuständige Stellen](2026-12-07-kammern.md)

Stand: 2026-12-07 · erstellt von edufy-arbeitsmarkt · Ticket A-001 (freigegeben von Marcus am 2026-12-07)
Bezug: S-018 (Zukunftsfähigkeit von Berufen, KI), S-019 (Arbeitsmarkt-Statistiken), L-005 (Haftung/Kennzeichnung)

> **Status: Entwurf, nichts veröffentlicht.** Es wurden keine Daten in `data/` angelegt und kein Code geändert.
> Alle KldB-Zuordnungen und Quellenangaben sind **„zu prüfen“** (Gründe siehe 0.).

---

## 0. Wie dieser Bericht entstanden ist

- In der Agentenumgebung waren `job-futuromat.iab.de` und `statistik.arbeitsagentur.de` **nicht direkt abrufbar**
  (DNS gesperrt). Das deckt sich mit `docs/content/QUELLEN.md` (dort waren u. a. arbeitsagentur.de und bibb.de gesperrt).
  Alle Angaben zu Quellen stammen aus **Websuche-Auszügen**. Die Auszüge zeigen Text der amtlichen Seiten,
  aber nicht die ganze Seite.
- Deshalb gilt: Nutzungsbedingungen, Datenstände und Methodik **vor der Umsetzung an der Primärquelle bestätigen**.
  Damit das geht, müssen die Hosts `job-futuromat.iab.de`, `iab.de`, `doku.iab.de`, `statistik.arbeitsagentur.de` und
  `www.arbeitsagentur.de` in den Netzwerkeinstellungen der Sitzung freigegeben werden.
- Es wurden **keine Werte je Beruf** erhoben, also keine Substituierbarkeitspotenziale und keine Stellenzahlen.
  Die Tabelle in Abschnitt 2 enthält nur die Zuordnung (Mapping), keine Einschätzungen.

## Kurzfazit

1. **KI-Zukunftsfähigkeit (S-018):** Die einzige seriöse, regelmäßig gepflegte und berufsgenaue Quelle für Deutschland ist das
   **IAB-Substituierbarkeitspotenzial** (Job-Futuromat). Der aktuelle Stand ist der **Technikstand 2022**, veröffentlicht
   im März 2024. Der Futuromat wurde Anfang 2026 überarbeitet und richtet sich jetzt ausdrücklich auch an Schüler.
   Die Werte zeigen, welche Tätigkeiten **technisch** automatisierbar sind. Das IAB betont, dass sie **keine Vorhersage**
   sind. Das passt zum Operating Model.
2. **Arbeitsmarkt (S-019):** Für 12- bis 17-Jährige ist die **Ausbildungsmarktstatistik der BA** (gemeldete und unbesetzte
   Ausbildungsstellen, Bewerber; Berichtsjahr bis 30.09.) wichtiger als die **Engpassanalyse**. Die Engpassanalyse
   bewertet den Arbeitsmarkt für ausgebildete Fachkräfte. Beide zusammen ergeben ein gutes Bild:
   „Wie leicht finde ich einen Ausbildungsplatz?“ und „Werden Fachkräfte in dem Beruf gesucht?“.
3. **Nutzungsrechte:** Die BA-Statistik darf laut Impressum mit Quellenangabe weitergegeben werden. Eigene Berechnungen
   sind erlaubt, müssen aber gekennzeichnet sein. Inhalte dürfen nicht verändert werden. IAB-Veröffentlichungen stehen
   unter **CC BY-SA 4.0**, aber nur „sofern dort vermerkt“. Ob das auch für die Werte im Futuromat gilt, ist **unklar**
   (→ L-005). BERUFENET-Texte dürfen **nicht** übernommen werden (nur Link mit Quellenangabe).
4. **Zuordnung:** Alle 56 Berufe in `data/berufe.json` lassen sich voraussichtlich einem Einzelberuf im Futuromat und einer
   KldB-2010-Berufsgattung zuordnen. Es gibt **acht Lückentypen**, z. B. mehrere Edufy-Berufe mit derselben Berufsgattung,
   Berufe mit Fachrichtungen und die Polizei (Beamte).
5. **Empfehlung:** Edufy zeigt **drei Kategorien statt Prozentwerten**, nur auf der Detailseite eines Berufs, immer mit
   „Einschätzung“, Datum, Quelle und Historie. Regionen zunächst **Bund + Bundesland**, später Agenturbezirk.

---

## 1. Quellenbewertung

Legende Lizenz: **grün** = Nutzung mit Quellenangabe nach Wortlaut erlaubt · **gelb** = wahrscheinlich erlaubt,
Einzelpunkte unklar → L-005 · **rot** = nicht nutzen bzw. nur verlinken.

### 1.1 IAB-Substituierbarkeitspotenziale / IAB-Job-Futuromat (für S-018)

| Merkmal | Angabe |
|---|---|
| Herausgeber | Institut für Arbeitsmarkt- und Berufsforschung (IAB), Forschungsinstitut der BA |
| Inhalt | Anteil der **Kerntätigkeiten** eines Berufs, die nach dem Stand der Technik von Computern oder computergesteuerten Maschinen erledigt werden könnten (Beispiel aus der Presse: Pflegefachmann/-frau 11 %, 2 von 19 Kerntätigkeiten) |
| Methode | Tätigkeitsbasiert: Kerntätigkeiten aus BERUFENET (BA) werden von Experten eingestuft, ob sie automatisierbar sind. Berechnet seit 2013 von Dengler (heute Grienberger) und Matthes; Neuschätzungen 2015, 2018, 2021, 2024 |
| Aktueller Stand | **Technikstand 2022**, IAB-Kurzbericht 5/2024 (Grienberger, Matthes, Paulus, 12.03.2024, DOI 10.48720/IAB.KB.2405). Futuromat-Relaunch Anfang 2026 (u. a. für Schüler, Chatbot „Jo Bot“), laut FAQ weiter auf Stand 2022. Regionale Neuschätzungen 2026: IAB-Regional 2/2026 (Thüringen), 3/2026 (Sachsen-Anhalt) |
| Granularität | **Futuromat:** rund 4.000 Einzelberufe bzw. „Berufstypen“ aus BERUFENET, also auch einzelne Ausbildungsberufe. **Statistik:** Aggregate nach KldB 2010 (Berufsgattung = 5-Steller, Anforderungsniveau, Berufssegmente). Regional über die Beschäftigtenstatistik (Länder, Kreise) |
| Kategorien des IAB | „hoch“ = über 70 % (belegt im IAB-Regionalbericht Bayern). Die übliche Untergrenze „niedrig“ bis 30 % ist **zu prüfen** |
| Aktualisierung | Bisher etwa alle 3 Jahre (Technikstände 2013, 2016, 2019, 2022). Nächste Welle (Technikstand 2025?) **nicht angekündigt gefunden – zu prüfen** |
| Zugriff | Futuromat-Weboberfläche (Suche je Beruf), **keine API gefunden**. Aggregate: IAB-Kurzbericht (PDF), BA-Statistik „Strukturwandel nach Berufen“ (interaktiv) |
| Nutzungsbedingungen | **gelb.** Das IAB-Impressum sagt: Veröffentlichungen und Abbildungen des IAB stehen unter **CC BY-SA 4.0**, „sofern dort vermerkt“. Das rechtliche Impressum des Futuromats nennt selbst nur eine Icon-Lizenz (Font Awesome, CC BY 4.0). Ob die Einzelwerte im Futuromat unter CC BY-SA fallen, steht nicht ausdrücklich da. Kontakt für Fragen: job-futuromat@iab.de |
| Einschränkungen | Stand 2022 erfasst generative KI kaum. Das IAB schreibt selbst, dass zunehmend auch Hochqualifizierte betroffen sind. Ein hoher Wert bedeutet **nicht**, dass Stellen wegfallen (wirtschaftliche, rechtliche und soziale Bedingungen entscheiden). Das IW Köln hat 2019 kritisiert, dass das Risiko teils überschätzt wird |
| URLs | https://job-futuromat.iab.de/ · FAQ: https://job-futuromat.iab.de/en/faq.html · Rechtliches: https://job-futuromat.iab.de/en/legal-notices.html · Kurzbericht: https://iab.de/publication/?id=2052844 · Methodik BA: https://statistik.arbeitsagentur.de/DE/Statischer-Content/Grundlagen/Methodik-Qualitaet/Methodische-Hinweise/uebergreifend-MethHinweise/IAB-Substituierbarkeitspotenzial-meth-Hinweise.html · IAB-Regional 2/2026: https://doku.iab.de/regional/SAT/2026/regional_sat_0226.pdf · Themenseite KI: https://iab.de/?p=207672 |

**Offen für Legal (L-005):**
- L-A1: Fallen die Einzelwerte des Futuromats unter CC BY-SA 4.0? Wenn ja: Ist eine Edufy-Kategorie aus dem Wert eine
  „Bearbeitung“, sodass die Share-Alike-Pflicht unsere Kategorien und Texte erfasst?
- L-A2: Sind 56 abgefragte Werte ein „wesentlicher Teil“ der Datenbank (§ 87b UrhG)? Vermutlich nicht. Bitte bestätigen.
- L-A3: Alternative mit dem geringsten Risiko: **nur Kategorie und Link** zum Futuromat, kein Prozentwert. Eine schriftliche
  Anfrage an job-futuromat@iab.de wird empfohlen (Text liefert edufy-arbeitsmarkt nach Freigabe).

### 1.2 BA-Statistik: Arbeitsstellen und Ausbildungsmarkt (für S-019)

| Merkmal | Angabe |
|---|---|
| Herausgeber | Statistik der Bundesagentur für Arbeit |
| Inhalt | (a) **Ausbildungsmarktstatistik:** gemeldete Berufsausbildungsstellen, davon unbesetzt; gemeldete Bewerber, davon unversorgt; Bewerber-Stellen-Relation. (b) **Arbeitsmarktstatistik:** gemeldete Arbeitsstellen (Bestand, Zugang), Arbeitslose, Vakanzzeit. (c) Beschäftigte nach Beruf (KldB) und Wirtschaftszweig (WZ 2008) |
| Granularität | Beruf: KldB 2010 (Fassung 2020) bis zur Berufsgattung (5-Steller). Region: Bund, Länder, **Agenturbezirke** (ca. 150), Kreise. Kleine Zahlen werden aus Datenschutzgründen gesperrt (Anonymisierung). Bei unbesetzten Ausbildungsstellen gibt es laut BA Unterschiede zwischen den Ebenen; bei Ländern können Werte **bis zu 7 Prozentpunkte** abweichen → je Ebene getrennt ausweisen |
| Aktualisierung | Monatlich. Ausbildungsmarkt: Berichtsjahr 01.10.–30.09., **Bilanz zum 30.09.** (Veröffentlichung Ende Oktober). Rückwirkende Revisionen sind möglich |
| Zugriff | Download (Excel/PDF-Tabellen, Statistikdatenbank, interaktive Statistiken). **API seit Dezember 2025**, zunächst nur für „Aktuelle Eckwerte“ (CSV/XLSX/JSON, je Region). Berufsdaten per API laut BA „perspektivisch“ |
| Nutzungsbedingungen | **grün (mit Auflagen).** Impressum: Informationen dürfen gespeichert und mit Quellenangabe weitergegeben, vervielfältigt und verbreitet werden, auch auszugsweise. Inhalte dürfen **nicht verändert oder verfälscht** werden. Quelle: „© Statistik der Bundesagentur für Arbeit“, wenn beim Produkt nichts anderes steht. Im Internet **Link auf die Startseite der BA-Statistik**. **Eigene Berechnungen sind erlaubt, müssen aber gekennzeichnet sein.** Für API-Abrufe keine eigenen Bedingungen gefunden → zu prüfen |
| Einschränkungen | Nur **gemeldete** Stellen. Nicht alle Betriebe melden der BA. Schulische Ausbildungen (Pflege, Erzieher, Physiotherapie) und Beamtenausbildungen sind in der Ausbildungsmarktstatistik nur teilweise oder gar nicht enthalten |
| URLs | Impressum/Nutzung: https://statistik.arbeitsagentur.de/DE/Home/Service/Impressum/impressum_node.html · API: https://statistik.arbeitsagentur.de/DE/Navigation/Service/API/API-Start-Nav.html · Gestaltungsregeln: https://statistik.arbeitsagentur.de/DE/Statischer-Content/Service/Ueber-uns/Leitlinien/Generische-Publikationen/Gestaltungsregeln-der-Statistik.pdf · KldB 2010 (Fassung 2020): https://statistik.arbeitsagentur.de/DE/Navigation/Grundlagen/Klassifikationen/Klassifikation-der-Berufe/KldB2010-Fassung2020/Systematik-Verzeichnisse/Systematik-Verzeichnisse-Nav.html |

**Offen für Legal (L-005):**
- L-B1: Ist die Edufy-Kategorie (z. B. „viele freie Ausbildungsplätze“) eine zulässige, gekennzeichnete „eigene Berechnung“
  und keine „Veränderung“ der Inhalte?
- L-B2: Gibt es Einschränkungen für die Nutzung auf einer kommerziellen Plattform? Im Statistik-Impressum steht keine.
  Für **Grafiken** der BA-Pressestelle gilt dagegen: nur redaktionell, nicht kommerziell → keine BA-Grafiken übernehmen,
  eigene Darstellung bauen.

### 1.3 BA-Engpassanalyse (für S-019)

| Merkmal | Angabe |
|---|---|
| Herausgeber | Statistik der Bundesagentur für Arbeit |
| Inhalt | Jährliche Bewertung, ob in einem Beruf ein **Fachkräfteengpass** besteht. 6 Kernindikatoren (u. a. Vakanzzeit, Arbeitsuchende je Stelle, berufsspezifische Arbeitslosenquote), insgesamt 14 Indikatoren. Punkte je Indikator, ungewichteter Mittelwert: **ab 2,0 = Engpassberuf**, **1,5 bis unter 2,0 = „unter Beobachtung“** |
| Aktueller Stand | **Engpassanalyse 2025**: 157 Engpassberufe (Berufsgattungen), 2024: 163, 2023: 183. Pressemitteilung Nr. 32 vom 02.09.2026. Die Analyse 2024 erschien am 28.05.2025 (Nr. 25) mit rund 1.200 bewerteten Berufen |
| Granularität | Berufsgattung nach KldB 2010 (5-Steller) auf den Anforderungsniveaus **Fachkraft, Spezialist, Experte** (keine Helfer). Region: **Bund und Länder**. Kreise/Agenturbezirke nicht gefunden → zu prüfen |
| Aktualisierung | Jährlich. Der Termin schwankt (Mai 2025, September 2026) |
| Zugriff | Interaktive Webanwendung, Download-Tabellen. Keine API gefunden |
| Nutzungsbedingungen | Wie 1.2 (Impressum der BA-Statistik) → **grün mit Auflagen** |
| Einschränkungen | Bewertet den Arbeitsmarkt für **ausgebildete Fachkräfte**, nicht den Ausbildungsmarkt. Berufe ohne verlässliche Datenbasis werden nicht bewertet |
| URLs | https://statistik.arbeitsagentur.de/DE/Navigation/Statistiken/Interaktive-Statistiken/Fachkraeftebedarf/Engpassanalyse-Nav.html · https://statistik.arbeitsagentur.de/DE/Statischer-Content/Statistiken/Themen-im-Fokus/Fachkraeftebedarf/Fachkraefteengpassanalyse/Fachkraefteengpassanalyse.html · Presse: https://www.arbeitsagentur.de/presse/2026-32-fachkraefte-bleiben-knapp-zuwanderung-gewinnt-weiter-an-bedeutung |

### 1.4 Weitere Quellen (Kurzbewertung)

| Quelle | Herausgeber | Nutzen für Edufy | Lizenz / Bewertung | URL |
|---|---|---|---|---|
| KldB 2010 – Fassung 2020, Systematik und **Alphabetisches Verzeichnis der Berufsbenennungen** (xlsx/PDF) | BA-Statistik | **Pflichtgrundlage für die Zuordnung** (Abschnitt 2) | wie 1.2, grün | siehe 1.2 |
| BERUFENET | BA | Futuromat baut darauf auf. Nur **verlinken** | **rot für Übernahme:** urheberrechtlich geschützt, keine Weitergabe gegen Gegenleistung, **kein Auslesen mit KI**, Auszüge nur mit Quelle „BERUFENET der Bundesagentur für Arbeit, Stand MM/JJ“ (Seite vom 09.11.2023). Direktlink erlaubt | https://www.arbeitsagentur.de/berufenet-info/nutzungsbedingungen |
| BA-Jobsuche-/Ausbildungssuche-„API“ | inoffiziell dokumentiert (bundesAPI) | Live-Stellenanzeigen | **rot:** keine offizielle API, keine Nutzungsbedingungen. Würde außerdem mit dem Geschäftsmodell (Unternehmen zahlen für Sichtbarkeit) kollidieren | https://github.com/bundesAPI/jobsuche-api |
| QuBe-Projektionen (8. Welle) | BIBB, IAB (u. a.) | Langfristige Projektion bis 2040 nach Berufsgruppen (141) und Regionen. Für spätere Ausbaustufe „Wie entwickelt sich der Bedarf?“ | gelb: Dossiers frei herunterladbar, **Lizenz nicht gefunden**. Projektion ≠ Einschätzung → nur mit klarer Kennzeichnung | https://www.bibb.de/de/201120.php |
| BIBB-Erhebung neu abgeschlossener Ausbildungsverträge, unbesetzte Plätze | BIBB | Ergänzung zur BA-Ausbildungsmarktstatistik; schon Grundlage von `berufe.json` | BIBB-Impressum prüfen (zu prüfen) | https://www.bibb.de/de/7060.php |
| IW Köln / KOFA (Fachkräfteengpässe, Digitalisierung) | Institut der deutschen Wirtschaft | Zweitmeinung, Studien zur Einordnung | arbeitgebernah → nur als ergänzende Quelle, nicht als Kategoriegrundlage | https://www.iwkoeln.de/studien/alexander-burstedde-digitalisierung-und-die-zukunft-von-berufen-437592.html |
| Internationale Studien zu generativer KI (z. B. ILO, OECD) | ILO / OECD | Hinweis auf generative KI, die der Stand 2022 kaum abbildet | Auf ISCO-Basis, nicht KldB → Umsteigeschlüssel nötig. Lizenz je Studie **zu prüfen**. Nur als begründeter Zusatzhinweis, nicht als Kategoriequelle | zu prüfen |

**Empfehlung zur Quellenwahl:**
- **S-018:** IAB-Futuromat als **einzige Kategoriegrundlage**. Andere Studien dürfen nur einen gekennzeichneten
  Zusatzhinweis auslösen, z. B. „Neuere Studien sehen hier zusätzliche Veränderungen durch KI-Textprogramme“.
  Das gilt nur mit Quelle und nur nach Freigabe.
- **S-019:** BA-Ausbildungsmarktstatistik (Ausbildungsplätze) und BA-Engpassanalyse (Fachkräfte), beide über das
  Statistik-Impressum gedeckt.

---

## 2. Zuordnung der Berufe aus `data/berufe.json`

### 2.1 Schlüssel und Vorgehen

Zwei Schlüssel sind nötig, weil die Quellen auf unterschiedlichen Ebenen arbeiten:

| Schlüssel | Wofür | Ebene |
|---|---|---|
| **Futuromat-/BERUFENET-Beruf** (Name des Einzelberufs, ggf. BERUFENET-ID) | S-018 (Wert je Ausbildungsberuf) | Einzelberuf, z. B. „Kraftfahrzeugmechatroniker/in“ |
| **KldB 2010 Berufsgattung** (5-Steller; 5. Stelle = Anforderungsniveau: 1 Helfer, 2 Fachkraft, 3 Spezialist, 4 Experte) | S-019 (Stellen, Engpass) | Berufsgattung, z. B. 2521**2** |

Vorgehen bei der Umsetzung (nach Freigabe):
1. Jede Edufy-`id` im **Alphabetischen Verzeichnis der KldB 2010 (Fassung 2020)** nachschlagen → 5-Steller.
   Alle dualen und schulischen Ausbildungsberufe liegen auf Niveau **2 (fachlich ausgerichtet)**.
2. Den Einzelberuf im Futuromat suchen, Namen und Abrufdatum notieren.
3. Die Zuordnung in einer **eigenen Datei** `data/arbeitsmarkt-zuordnung.json` speichern (Owner edufy-arbeitsmarkt).
   So muss das Schema von `berufe.json` nicht geändert werden. Ein späteres Feld `kldb2010` in `berufe.json` wäre
   eine Option, aber nur in Abstimmung mit edufy-dev-schueler.
4. Zuordnung mit `geprueft: true` erst nach Abgleich an der Primärquelle.

### 2.2 Zuordnungstabelle (Entwurf, alle Codes **zu prüfen**)

Die Codes stammen aus dem Fachwissen der Redaktion, nicht aus der Primärquelle. Die Berufsgruppe (3-Steller) ist
weitgehend sicher. Ein 5-Steller ist nur dort angegeben, wo die Zuordnung naheliegt. „?“ bedeutet: Gattung offen.

| # | id | Berufsgruppe (KldB 3-Steller) | 5-Steller (Kandidat) | Lücke / Hinweis |
|---|---|---|---|---|
| 1 | kfz-mechatroniker | 252 Fahrzeugtechnik | 25212 | Schwerpunkte, eine Gattung |
| 2 | kaufmann-buero | 714 Büro und Sekretariat | 71402 | – |
| 3 | verkaeufer | 621 Verkauf ohne Produktspezialisierung | 62102 | **L1** gleiche Gattung wie #4 |
| 4 | kaufmann-einzelhandel | 621 | 62102 | **L1** |
| 5 | medizinische-fachangestellte | 811 Arzt- und Praxishilfe | 81102 | – |
| 6 | zahnmedizinische-fachangestellte | 811 | 81112 | – |
| 7 | fachinformatiker | 432/433/434 (IT) | ? | **L2** vier Fachrichtungen in verschiedenen Gattungen |
| 8 | industriekaufmann | 713 Unternehmensorganisation | 71302 | – |
| 9 | elektroniker-handwerk | 262 Energietechnik | 26212 (Bauelektrik) | **L2** Fachrichtungen (Energie- und Gebäudetechnik ≠ Automatisierungs- und Systemtechnik) |
| 10 | anlagenmechaniker-shk | 342 Sanitär, Heizung, Klima | 34212 | – |
| 11 | industriemechaniker | 251 Maschinenbau- und Betriebstechnik | 25102 | – |
| 12 | fachkraft-lagerlogistik | 513 Lagerwirtschaft | 51312 | **L1** wahrscheinlich gleiche Gattung wie #19 |
| 13 | kaufmann-gross-aussenhandel | 612 Handel | ? | Neuordnung 2020: Futuromat-Eintrag prüfen (**L3**) |
| 14 | steuerfachangestellte | 723 Steuerberatung | 72302 | – |
| 15 | bankkaufmann | 721 Versicherungs- und Finanzdienstleistungen | 72112 | – |
| 16 | elektroniker-betriebstechnik | 262 Energietechnik | ? | Gattung offen |
| 17 | mechatroniker | 261 Mechatronik und Automatisierungstechnik | 26112 | – |
| 18 | tischler | 223 Holzbe- und -verarbeitung | 22342 | – |
| 19 | fachlagerist | 513 | 51312 | **L1** (2-jährig, trotzdem Fachkraft-Niveau) |
| 20 | verwaltungsfachangestellte | 732 Verwaltung | 73202 | Öffentlicher Dienst: Stellen werden oft nicht der BA gemeldet (**L5**) |
| 21 | friseur | 823 Körperpflege | 82312 | – |
| 22 | maler-lackierer | 332 Maler, Stuckateur, Bautenschutz | ? | Fachrichtungen |
| 23 | koch | 293 Speisenzubereitung | 29302 | – |
| 24 | kaufmann-spedition | 516 Kaufleute Verkehr und Logistik | ? | – |
| 25 | metallbauer | 244 Metallbau und Schweißtechnik | 24412 | Fachrichtungen |
| 26 | zimmerer | 333 Ausbau, Zimmerei, Glaserei | ? | – |
| 27 | hotelfachmann | 632 Hotellerie | ? | Neuordnung 2022 (Hotelfachmann/-frau) → **L3** |
| 28 | fachverkaeufer-lebensmittelhandwerk | 623 Verkauf von Lebensmitteln | ? | **L2** Schwerpunkte Bäckerei/Konditorei/Fleischerei |
| 29 | gaertner | 121 Gartenbau | ? | **L2** sieben Fachrichtungen |
| 30 | elektroniker-geraete-systeme | 263 Elektrotechnik | ? | – |
| 31 | land-baumaschinenmechatroniker | 252 Fahrzeugtechnik | 25222 | – |
| 32 | maurer | 321 Hochbau | 32122 | – |
| 33 | strassenbauer | 322 Tiefbau | ? | – |
| 34 | dachdecker | 321 Hochbau | ? | – |
| 35 | kaufmann-versicherungen | 721 | 72122 | – |
| 36 | immobilienkaufmann | 613 Immobilienwirtschaft | ? | – |
| 37 | automobilkaufmann | 622 oder 612 | ? | Zuordnung unklar |
| 38 | kaufmann-e-commerce | 612 oder 611 | ? | Beruf seit 2018: kurze Zeitreihen (**L3**) |
| 39 | landwirt | 111 Landwirtschaft | 11102 | Viele Selbstständige → wenig gemeldete Stellen (**L5**) |
| 40 | tiermedizinische-fachangestellte | 811 | ? | – |
| 41 | pharmazeutisch-kaufmaennische-angestellte | 624 Verkauf drogerie- und apothekenüblicher Waren (vermutlich) | ? | – |
| 42 | rechtsanwaltsfachangestellte | 731 Rechtsberatung, -sprechung und -ordnung | ? | – |
| 43 | berufskraftfahrer | 521 Fahrzeugführung im Straßenverkehr | ? | **L2** Güter- vs. Personenverkehr |
| 44 | mediengestalter | 232 Technische Mediengestaltung | ? | Fachrichtungen |
| 45 | augenoptiker | 825 Medizin-, Orthopädie- und Rehatechnik | ? | – |
| 46 | kaufmann-gesundheitswesen | 713 oder 714 | ? | Zuordnung unklar |
| 47 | chemikant | 413 Chemie | ? | – |
| 48 | zerspanungsmechaniker | 242 Metallbearbeitung | 24232 | – |
| 49 | elektroniker-automatisierungstechnik | 261 | ? | – |
| 50 | fachmann-systemgastronomie | 633 Gastronomie | ? | – |
| 51 | pflegefachmann | 813 Gesundheits- und Krankenpflege (und 821 Altenpflege) | 81302 | **L2** generalistisch, Beschäftigung verteilt auf 813/821 · **L4** schulisch |
| 52 | erzieher | 831 Erziehung, Sozialarbeit | 83112 | **L4** schulisch, Stellen teils bei öffentlichen Trägern (**L5**) |
| 53 | sozialassistent | 831 | ? | **L4**, Vorstufe zu #52; eigener Futuromat-Eintrag prüfen |
| 54 | physiotherapeut | 817 Nicht ärztliche Therapie | 81712 | **L4** |
| 55 | notfallsanitaeter | 813 | 81342 | **L4**, Ausbildung oft bei Hilfsorganisationen und Kommunen |
| 56 | polizei-mittlerer-dienst | 532 Polizeivollzugs- und Kriminaldienst | ? | **L6** Beamte: nicht in der Beschäftigtenstatistik (nur sozialversicherungspflichtig), keine Stellenmeldung an die BA, keine Engpassbewertung |

### 2.3 Lückentypen und Umgang

| Code | Lücke | Umgang |
|---|---|---|
| L1 | Mehrere Edufy-Berufe teilen eine Berufsgattung (Verkäufer/Einzelhandel, Fachkraft/Fachlagerist) | Arbeitsmarktzahlen nur als „Berufsgruppe“ zeigen, mit Hinweis „Zahlen gelten für die Berufsgruppe …“. Für die KI-Einschätzung gibt es eigene Futuromat-Einträge |
| L2 | Ein Edufy-Beruf mit mehreren Fachrichtungen und Gattungen | Zuordnung als Liste. Bei der KI-Einschätzung zählt die Spanne: Liegen die Fachrichtungen in verschiedenen Kategorien, wird die Einschätzung „je nach Fachrichtung unterschiedlich“ mit Erklärung gezeigt |
| L3 | Neu geordnete oder neue Berufe (E-Commerce 2018, Groß-/Außenhandel 2020, Pflege 2020, Hotel 2022) | Futuromat-Eintrag und Jahr der Kerntätigkeiten prüfen. Ohne Eintrag: Kategorie „noch keine Einschätzung“ |
| L4 | Schulische Ausbildungen | Ausbildungsmarktstatistik deckt sie kaum ab → nur Engpassanalyse (Fachkräfte) zeigen, Ausbildungsplatzzahlen weglassen |
| L5 | Wenig gemeldete Stellen (öffentlicher Dienst, Landwirtschaft, kleine Berufe) | Bei geringen Fallzahlen keine Zahl zeigen, sondern „zu wenige Daten für eine Aussage“ |
| L6 | Beamtenausbildung (Polizei) | Keine BA-Arbeitsmarktdaten. KI-Einschätzung über Futuromat möglich. Arbeitsmarkt: „Die Polizei stellt nach Bedarf des Landes ein“ nur mit Quelle, sonst weglassen |
| L7 | Unterschiedliche Datenstände (Futuromat 2022, Engpass 2025, Ausbildungsmarkt 2025/26) | Jede Angabe trägt ihren eigenen Stand. Kein gemeinsames „Stand“-Feld für alles |
| L8 | Revisionen der BA-Daten | Abrufdatum speichern. Werte nicht nachträglich überschreiben, ohne die Historie fortzuschreiben |

---

## 3. Datenmodell (JSON-Schema-Entwurf, nur im Bericht)

Grundsätze, angelehnt an `docs/content/SCHEMA.md`:
- Kopf mit `stand` und `quellen`. Das `quelle`-Objekt wie bisher (`titel`, `herausgeber`, `url`, `stand`), ergänzt um
  `abgerufen_am`, `lizenz` und `zitierhinweis`.
- `geprueft: true` nur nach Abgleich an der Primärquelle. `hinweis` bleibt intern, `hinweis_oeffentlich` wird angezeigt.
- **Kategorie statt Scheingenauigkeit:** Angezeigt wird die Kategorie. Der Quellwert wird intern gespeichert, damit Prüfung
  und Schwelle nachvollziehbar sind (`quellwert`). Ob er angezeigt wird, entscheidet Marcus (E-4).
- Jede Veröffentlichung hat einen `freigabe`-Block. Ohne `status: "freigegeben"` zeigt die Seite nichts an.
- Ids = Edufy-`id` aus `berufe.json`.

### 3.1 `data/zukunft-berufe.json` (S-018)

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://edufy.world/schema/zukunft-berufe.schema.json",
  "title": "Edufy – Einschätzung KI/Automatisierung je Beruf (Entwurf A-001)",
  "type": "object",
  "required": ["stand", "methodik_version", "quellen", "kategorien", "berufe"],
  "properties": {
    "stand": { "type": "string", "format": "date", "description": "Letzte inhaltliche Änderung der Datei (JJJJ-MM-TT)" },
    "methodik_version": { "type": "string", "description": "z. B. 'a001-v1' – ändert sich, wenn Schwellen oder Kategorien geändert werden" },
    "hinweis_oeffentlich": { "type": "string" },
    "quellen": { "type": "array", "items": { "$ref": "#/$defs/quelle" } },
    "kategorien": {
      "type": "array",
      "description": "Feste Liste mit Schwellen, damit die Zuordnung nachvollziehbar ist",
      "items": {
        "type": "object",
        "required": ["id", "label", "von_prozent", "bis_prozent", "text_kurz"],
        "properties": {
          "id": { "enum": ["ergaenzt", "teilweise", "wandel", "offen"] },
          "label": { "type": "string" },
          "von_prozent": { "type": ["number", "null"] },
          "bis_prozent": { "type": ["number", "null"] },
          "text_kurz": { "type": "string" }
        }
      }
    },
    "berufe": {
      "type": "array",
      "items": { "$ref": "#/$defs/einschaetzung_beruf" }
    }
  },
  "$defs": {
    "quelle": {
      "type": "object",
      "required": ["titel", "herausgeber", "url", "stand"],
      "properties": {
        "titel": { "type": "string" },
        "herausgeber": { "type": "string" },
        "url": { "type": "string", "format": "uri" },
        "stand": { "type": "string", "description": "Datenstand der Quelle, z. B. '2022' (Technikstand) oder '2024-03'" },
        "abgerufen_am": { "type": "string", "format": "date" },
        "lizenz": { "type": "string", "description": "z. B. 'CC BY-SA 4.0 (zu prüfen)' oder 'Impressum BA-Statistik'" },
        "zitierhinweis": { "type": "string", "description": "Wortlaut der Quellenangabe auf der Seite" }
      }
    },
    "einschaetzung_beruf": {
      "type": "object",
      "required": ["id", "kategorie", "begruendung_intern", "text_schueler", "quelle", "geprueft_am", "naechste_pruefung", "freigabe", "historie"],
      "properties": {
        "id": { "type": "string", "description": "id aus data/berufe.json" },
        "kategorie": { "enum": ["ergaenzt", "teilweise", "wandel", "offen"] },
        "je_fachrichtung": {
          "type": "array",
          "description": "Nur bei Lücke L2: Kategorie je Fachrichtung",
          "items": {
            "type": "object",
            "required": ["fachrichtung", "kategorie"],
            "properties": {
              "fachrichtung": { "type": "string" },
              "kategorie": { "enum": ["ergaenzt", "teilweise", "wandel", "offen"] },
              "quellwert": { "$ref": "#/$defs/quellwert" }
            }
          }
        },
        "quellwert": { "$ref": "#/$defs/quellwert" },
        "futuromat_beruf": { "type": "string", "description": "Name des Einzelberufs im Futuromat, wie abgerufen" },
        "begruendung_intern": { "type": "string", "description": "Warum diese Kategorie (intern, wird nicht angezeigt)" },
        "text_schueler": { "type": "string", "maxLength": 400, "description": "Einfache Sprache, Du-Ansprache, ermutigend, max. 3 Sätze" },
        "hinweis_oeffentlich": { "type": "string" },
        "zusatzhinweis": {
          "type": ["object", "null"],
          "description": "Optional: begründeter Hinweis aus einer zweiten Quelle (z. B. generative KI), nur mit Quelle",
          "properties": {
            "text": { "type": "string" },
            "quelle": { "$ref": "#/$defs/quelle" }
          }
        },
        "quelle": { "$ref": "#/$defs/quelle" },
        "geprueft": { "type": "boolean" },
        "geprueft_am": { "type": "string", "format": "date" },
        "naechste_pruefung": { "type": "string", "format": "date" },
        "hinweis": { "type": "string", "description": "intern" },
        "freigabe": { "$ref": "#/$defs/freigabe" },
        "historie": {
          "type": "array",
          "description": "Neueste zuerst. Eintrag nur bei signifikanter Änderung oder Erstveröffentlichung",
          "items": { "$ref": "#/$defs/historie_eintrag" }
        }
      }
    },
    "quellwert": {
      "type": "object",
      "description": "Intern; Anzeige nur nach Entscheidung E-4",
      "required": ["art", "wert"],
      "properties": {
        "art": { "enum": ["substituierbarkeitspotenzial_prozent"] },
        "wert": { "type": "number", "minimum": 0, "maximum": 100 },
        "kerntaetigkeiten_automatisierbar": { "type": ["integer", "null"] },
        "kerntaetigkeiten_gesamt": { "type": ["integer", "null"] },
        "technikstand": { "type": "string", "description": "z. B. '2022'" }
      }
    },
    "freigabe": {
      "type": "object",
      "required": ["status"],
      "properties": {
        "status": { "enum": ["entwurf", "zur_freigabe", "freigegeben", "zurueckgezogen"] },
        "durch": { "enum": ["Marcus", "PM", null] },
        "am": { "type": ["string", "null"], "format": "date" },
        "bericht": { "type": "string", "description": "Pfad zum Prüfbericht in docs/arbeitsmarkt/" }
      }
    },
    "historie_eintrag": {
      "type": "object",
      "required": ["datum", "kategorie_alt", "kategorie_neu", "grund", "quelle_neu", "signifikant", "freigabe_durch"],
      "properties": {
        "datum": { "type": "string", "format": "date", "description": "Datum der Veröffentlichung der Änderung" },
        "kategorie_alt": { "enum": ["ergaenzt", "teilweise", "wandel", "offen", null] },
        "kategorie_neu": { "enum": ["ergaenzt", "teilweise", "wandel", "offen"] },
        "quellwert_alt": { "type": ["number", "null"] },
        "quellwert_neu": { "type": ["number", "null"] },
        "quelle_alt": { "$ref": "#/$defs/quelle" },
        "quelle_neu": { "$ref": "#/$defs/quelle" },
        "grund": { "enum": ["erstveroeffentlichung", "neue_quellwelle", "korrektur", "methodik_edufy", "quellenwechsel", "zuordnung_geaendert"] },
        "grund_text_oeffentlich": { "type": "string", "description": "z. B. 'Das IAB hat neue Werte veröffentlicht (Technikstand 2025).'" },
        "signifikant": { "type": "boolean" },
        "freigabe_durch": { "enum": ["Marcus", "PM"] }
      }
    }
  }
}
```

Beispiel eines Eintrags. Die Werte sind **Platzhalter, keine Daten**.

```json
{
  "id": "beispiel-beruf",
  "kategorie": "teilweise",
  "quellwert": { "art": "substituierbarkeitspotenzial_prozent", "wert": 0, "technikstand": "2022" },
  "begruendung_intern": "PLATZHALTER",
  "text_schueler": "PLATZHALTER",
  "quelle": { "titel": "IAB-Job-Futuromat", "herausgeber": "IAB", "url": "https://job-futuromat.iab.de/", "stand": "2022", "abgerufen_am": "JJJJ-MM-TT", "lizenz": "zu prüfen (L-005)", "zitierhinweis": "Quelle: IAB-Job-Futuromat, Technikstand 2022" },
  "geprueft": false,
  "geprueft_am": "JJJJ-MM-TT",
  "naechste_pruefung": "JJJJ-MM-TT",
  "freigabe": { "status": "entwurf", "durch": null, "am": null },
  "historie": []
}
```

### 3.2 `data/arbeitsmarkt.json` (S-019) und `data/arbeitsmarkt-zuordnung.json`

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://edufy.world/schema/arbeitsmarkt.schema.json",
  "title": "Edufy – Arbeitsmarktkennzahlen je Beruf und Region (Entwurf A-001)",
  "type": "object",
  "required": ["stand", "quellen", "regionen", "berufe"],
  "properties": {
    "stand": { "type": "string", "format": "date" },
    "hinweis_oeffentlich": { "type": "string" },
    "quellen": { "type": "array", "items": { "$ref": "zukunft-berufe.schema.json#/$defs/quelle" } },
    "regionen": {
      "type": "array",
      "items": {
        "type": "object",
        "required": ["schluessel", "typ", "name"],
        "properties": {
          "schluessel": { "type": "string", "description": "'DE', Länderschlüssel '01'..'16', später Agenturnummer" },
          "typ": { "enum": ["bund", "land", "agenturbezirk"] },
          "name": { "type": "string" },
          "uebergeordnet": { "type": ["string", "null"] }
        }
      }
    },
    "berufe": {
      "type": "array",
      "items": {
        "type": "object",
        "required": ["id", "kldb2010", "werte"],
        "properties": {
          "id": { "type": "string", "description": "id aus data/berufe.json" },
          "kldb2010": { "type": "array", "items": { "type": "string", "pattern": "^[0-9]{5}$" } },
          "gilt_fuer_berufsgruppe": { "type": ["string", "null"], "description": "Lücke L1: Name der Gattung, wenn sie mehrere Edufy-Berufe umfasst" },
          "werte": { "type": "array", "items": { "$ref": "#/$defs/regionswert" } },
          "historie": { "type": "array", "items": { "$ref": "#/$defs/historie_status" } }
        }
      }
    }
  },
  "$defs": {
    "regionswert": {
      "type": "object",
      "required": ["region", "quelle", "freigabe"],
      "properties": {
        "region": { "type": "string" },
        "ausbildungsmarkt": {
          "type": ["object", "null"],
          "properties": {
            "berichtsjahr": { "type": "string", "description": "z. B. '2025/26'" },
            "stichtag": { "type": "string", "format": "date" },
            "gemeldete_stellen": { "type": ["integer", "null"] },
            "unbesetzte_stellen": { "type": ["integer", "null"] },
            "gemeldete_bewerber": { "type": ["integer", "null"] },
            "unversorgte_bewerber": { "type": ["integer", "null"] },
            "stellen_je_bewerber": { "type": ["number", "null"], "description": "Eigene Berechnung (kennzeichnen)" },
            "kategorie": { "enum": ["viele_plaetze", "ausgeglichen", "viele_bewerber", "zu_wenig_daten"] }
          }
        },
        "engpass": {
          "type": ["object", "null"],
          "properties": {
            "analysejahr": { "type": "integer" },
            "anforderungsniveau": { "enum": ["fachkraft", "spezialist", "experte"] },
            "status": { "enum": ["engpass", "beobachtung", "kein_engpass", "nicht_bewertet"] },
            "mittelwert": { "type": ["number", "null"], "description": "intern" }
          }
        },
        "quelle": { "$ref": "zukunft-berufe.schema.json#/$defs/quelle" },
        "eigene_berechnung": { "type": "boolean", "description": "true, wenn Edufy Kategorie oder Relation berechnet hat → Kennzeichnung Pflicht" },
        "geprueft": { "type": "boolean" },
        "geprueft_am": { "type": "string", "format": "date" },
        "hinweis": { "type": "string" },
        "freigabe": { "$ref": "zukunft-berufe.schema.json#/$defs/freigabe" }
      }
    },
    "historie_status": {
      "type": "object",
      "required": ["datum", "region", "merkmal", "alt", "neu", "quelle_neu", "freigabe_durch"],
      "properties": {
        "datum": { "type": "string", "format": "date" },
        "region": { "type": "string" },
        "merkmal": { "enum": ["engpass.status", "ausbildungsmarkt.kategorie"] },
        "alt": { "type": "string" },
        "neu": { "type": "string" },
        "quelle_neu": { "$ref": "zukunft-berufe.schema.json#/$defs/quelle" },
        "freigabe_durch": { "enum": ["Marcus", "PM"] }
      }
    }
  }
}
```

`data/arbeitsmarkt-zuordnung.json` (kurz): `{ stand, quellen, zuordnung: [ { id, kldb2010: ["25212"], futuromat_beruf, berufenet_link, luecken: ["L1"], geprueft, geprueft_am, hinweis } ] }`.

Hinweise zum Modell:
- **Kennzahlen sind keine Historie.** Neue Stellenzahlen ersetzen die alten mit neuem Stand. In die Historie kommen nur
  Statuswechsel (Engpass, Kategorie), weil Nutzer nur diese als „früher eingeschätzt als …“ verstehen.
- **Datenschutz:** Die Region wird für die Anzeige aus der **Schule** abgeleitet (Bundesland bzw. Agenturbezirk) oder vom
  Nutzer gewählt. Es gibt keine Standortabfrage und nichts wird gespeichert. Die Dateien enthalten keine personenbezogenen
  Daten (passt zu CLAUDE.md Regel 7).

---

## 4. Operating Model

### 4.1 Prüfrhythmus (Vorschlag)

| Was | Rhythmus | Auslöser / Termin |
|---|---|---|
| Quellen-Monitoring (IAB-Publikationen, Futuromat-Änderungen, BA-Presse) | **monatlich**, kurzer Check (ca. 30 Min.) | 1. Werktag im Monat; Ergebnis als Zeile im Prüfprotokoll |
| KI-Einschätzungen (S-018) – Vollprüfung | **jährlich** (Vorschlag: Januar) | plus **anlassbezogen innerhalb von 4 Wochen**, wenn das IAB eine neue Welle veröffentlicht oder den Futuromat ändert |
| Ausbildungsmarkt (S-019) | **jährlich** nach der Bilanz zum 30.09. (Abruf im November) | optional Halbjahresstand im April, wenn Marcus das will (E-1) |
| Engpassanalyse (S-019) | **jährlich** nach Veröffentlichung | Termin schwankt (Mai 2025, September 2026) → über Monitoring erkennen |
| Zuordnung (KldB/Futuromat) | jährlich mit der Vollprüfung | plus bei neuen Berufen in `berufe.json` oder Neuordnungen |
| Links und Zitierhinweise | vierteljährlich | Linkprüfung (tote Links → „zu prüfen“) |

Monatliche Arbeitsmarktzahlen zeigt Edufy **nicht**. Sie schwanken stark (Saison) und würden ständige Änderungen erzeugen.

### 4.2 Definition „signifikante Änderung“ (Vorschlag mit Schwellen)

Signifikant heißt: Die Änderung wird **für Nutzer sichtbar** in der Historie vermerkt („aktualisiert am …, früher
eingeschätzt als …“) und braucht die **Freigabe von Marcus**.

**KI-Einschätzung (S-018):**

| Fall | Signifikant? |
|---|---|
| Kategoriewechsel (z. B. „teilweise“ → „wandel“) | **immer ja** |
| Quellwert ändert sich um **≥ 15 Prozentpunkte** ohne Kategoriewechsel | ja (Text wird geprüft, Historie: „gleiche Einschätzung, neue Daten“) |
| Quellwert ändert sich um < 15 Prozentpunkte, gleiche Kategorie | nein → nur neuer Stand, Freigabe PM |
| Wechsel der Quelle oder der Edufy-Methodik (Schwellen, Kategorien) | **immer ja**, für alle betroffenen Berufe |
| Reine Korrektur (Tippfehler, falsch abgelesener Wert) | ja, wenn sich die Kategorie ändert; sonst nein, aber intern vermerken |
| Zusatzhinweis (zweite Quelle) neu oder entfernt | ja |

**Hysterese gegen Hin-und-her-Springen:** Ein Beruf wechselt die Kategorie nur, wenn der neue Wert die Grenze um **mindestens
3 Prozentpunkte** überschreitet (z. B. bei der Grenze 70 % erst ab 73 % nach oben, bei 30 % erst ab 27 % nach unten).
Werte im Pufferbereich werden intern als „grenznah“ markiert und mit Begründung entschieden.

**Arbeitsmarkt (S-019):**

| Fall | Signifikant? |
|---|---|
| Engpass-Status wechselt (Engpass ↔ Beobachtung ↔ kein Engpass) | ja |
| Kategorie Ausbildungsmarkt wechselt (z. B. „viele Plätze“ → „ausgeglichen“) | ja |
| Zahlen ändern sich bei gleicher Kategorie | nein → neuer Stand, Freigabe PM |
| Daten fallen weg (z. B. Sperrung wegen kleiner Fallzahl) | nein, aber Anzeige „zu wenige Daten“ |

Vorschlag Ausbildungsmarkt-Kategorie (eigene Berechnung, kennzeichnen): Stellen je Bewerber **≥ 1,10** = „viele freie
Plätze“, **0,90 bis < 1,10** = „ausgeglichen“, **< 0,90** = „mehr Bewerber als Plätze“. Bei **unter 20 gemeldeten
Stellen** in der Region: „zu wenige Daten“. Die Schwellen sind ein Vorschlag und **zu prüfen**, ob die BA selbst feste Grenzen
nutzt. Falls ja, übernehmen wir sie.

### 4.3 Ablauf

1. **Prüfen** (edufy-arbeitsmarkt): Monitoring bzw. Vollprüfung. Neue Werte an der Primärquelle ablesen, Abrufdatum
   notieren, Diff alt → neu je Beruf erstellen.
2. **Entwurf** (edufy-arbeitsmarkt): Prüfbericht `docs/arbeitsmarkt/<JJJJ-MM-TT>-pruefung-<thema>.md` mit Kurzfazit,
   Quellenbewertung, Tabelle je Beruf (alt/neu/signifikant ja/nein), Textvorschlägen und offenen Fragen.
   Eintrag in `docs/BACKLOG.md` über den PM.
3. **Freigabe:**
   - nicht signifikant (neuer Stand, gleiche Kategorie): **PM** gibt frei;
   - signifikant oder neue/geänderte Schülertexte: **Marcus** gibt frei (PM legt vor);
   - einmalig vor dem ersten Livegang: **Legal** (L-005) prüft Kennzeichnung, Textbausteine und Lizenzhinweise.
4. **Veröffentlichung:** edufy-arbeitsmarkt schreibt die freigegebenen Werte in `data/zukunft-berufe.json` bzw.
   `data/arbeitsmarkt*.json` (`freigabe.status = "freigegeben"`, `durch`, `am`). Code und Seitenanzeige ändert nur
   edufy-dev-schueler. Vor der Übergabe laufen `docs/validate.sh` und die Tests (Schema-Test in `tests/`, siehe 4.4).
5. **Historie:** Bei signifikanten Änderungen wird gleichzeitig ein Historieneintrag geschrieben (alt → neu, Datum, Quelle,
   Grund, Freigabe). Historieneinträge werden **nie gelöscht**. Korrekturen bekommen einen eigenen Eintrag.
6. **Dokumentation:** Zeile in `docs/CHANGELOG.md` und Abschluss im Prüfbericht („veröffentlicht am …“).
7. **Optional später (S-018):** Benachrichtigung bei gemerkten Berufen nach signifikanter Änderung. Das braucht Daten
   über gemerkte Berufe → erst nach Datenschutzprüfung.

**Rücknahme:** Ist eine veröffentlichte Angabe falsch oder wird die Lizenz unklar, setzt der PM `status: "zurueckgezogen"`.
Die Seite zeigt dann „Einschätzung wird gerade überprüft“. Ein Historieneintrag mit Grund `korrektur` folgt.

### 4.4 Rollen und Dokumentation

| Rolle | Aufgabe |
|---|---|
| **Marcus** | Legt Rhythmus, Schwellen und Regionsebene fest (Abschnitt 6). Gibt signifikante Änderungen und Texte frei |
| **PM** | Plant die Prüfungen im Backlog, gibt nicht signifikante Updates frei, legt Marcus vor, achtet auf Fristen |
| **edufy-arbeitsmarkt** | Monitoring, Prüfung, Berichte, Textentwürfe, Pflege der Daten in `data/zukunft-berufe*`/`data/arbeitsmarkt*` nach Freigabe. Ändert keinen Code |
| **edufy-dev-schueler** | Schema-Abstimmung, Anzeige auf `berufe*.html`, Schema-Test in `tests/` (Pflichtfelder, Freigabe-Status, Historie nur anhängen) |
| **edufy-test-schueler** | Verständlichkeit und Wirkung auf 12- bis 17-Jährige testen (Feedback in `feedback/`) |
| **edufy-legal** | L-005: Lizenzen, Kennzeichnung, Haftung, Zitierhinweise |

Dokumente: Prüfberichte in `docs/arbeitsmarkt/`, ein fortlaufendes Prüfprotokoll `docs/arbeitsmarkt/PRUEFPROTOKOLL.md`
(eine Zeile je Monitoring: Datum, geprüfte Quellen, Ergebnis), Historie in den Datendateien, Änderungen in `docs/CHANGELOG.md`.

**Unabhängigkeit (Leitplanke):** Unternehmen zahlen für den Zugang zu Schülern. Deshalb dürfen Einschätzungen und
Arbeitsmarktangaben **nicht** von Unternehmenskunden beeinflusst, gesponsert oder neben Unternehmensangeboten als Werbung
eingesetzt werden. Keine Hervorhebung „Zukunftsberuf“ für Berufe zahlender Unternehmen. Das sollte als Grundsatz in die
Methodik-Seite und mit Legal (UWG, L-005) abgestimmt werden.

---

## 5. Darstellung für 12- bis 17-Jährige

### 5.1 Regeln

- **Aufgaben statt Menschen:** Es heißt immer „Aufgaben“ oder „Tätigkeiten“, nie „du wirst ersetzt“ oder „Beruf stirbt aus“.
  Wir sprechen von „automatisierbar“, nicht von „ersetzbar“.
- **Nur auf der Detailseite** eines Berufs, unterhalb der Tätigkeiten. Nicht auf Karten, nicht in der Suche, keine Rangliste
  und kein Filter „sichere Berufe“ (Vorschlag, E-5).
- **Neutrale Gestaltung:** keine Ampel, kein Rot, keine Warnsymbole. Gleiche Gestaltung für alle Kategorien.
- **Immer gekennzeichnet:** Überschrift „Einschätzung: Wie verändert Technik diesen Beruf?“. Darunter stehen Quelle, Datenstand,
  „eingeordnet von Edufy am …“ und ein Link „So schätzen wir ein“ zur Methodik-Seite.
- **Historie sichtbar:** „Aktualisiert am 14.01.2028 – früher eingeschätzt als: Technik übernimmt einen Teil der Aufgaben.“
- **Handlungsimpuls statt Angst:** Jeder Text endet mit etwas, das du tun kannst (Praktikum, nachfragen, Weiterbildung).
- **Zahlen:** Prozentwerte höchstens eingeklappt unter „Mehr zu dieser Einschätzung“ (E-4).

### 5.2 Kategorien und Textbeispiele (Entwurf)

Die Schwellen folgen den IAB-Kategorien (niedrig/mittel/hoch). Die Grenze 30 % ist **zu prüfen**.

| id | Label (Anzeige) | Quellwert | Textbeispiel für Schüler |
|---|---|---|---|
| `ergaenzt` | **Technik hilft – du bleibst gefragt** | ≤ 30 % | „In diesem Beruf können Computer und Maschinen bisher nur wenige Aufgaben übernehmen. Vieles braucht deine Hände, deinen Kopf oder den Kontakt zu Menschen. Technik macht dir die Arbeit eher leichter, zum Beispiel bei der Planung oder Dokumentation.“ |
| `teilweise` | **Technik übernimmt einen Teil der Aufgaben** | > 30 % bis ≤ 70 % | „Einige Aufgaben in diesem Beruf können heute schon Computer oder Maschinen erledigen. Andere Aufgaben bleiben bei Menschen. Wer gern mit neuer Technik arbeitet, hat hier gute Chancen. Frag im Praktikum ruhig nach, welche Programme und Geräte gerade neu sind.“ |
| `wandel` | **Beruf im starken Wandel** | > 70 % | „In diesem Beruf könnten Computer schon viele Aufgaben übernehmen. Das heißt nicht, dass es den Beruf bald nicht mehr gibt. Oft ändern sich die Aufgaben: Jemand muss die Technik einrichten, prüfen und mit Kunden sprechen. Wenn dich der Beruf interessiert, lohnt es sich, später Neues dazuzulernen, zum Beispiel mit einer Weiterbildung.“ |
| `offen` | **Noch keine Einschätzung** | kein Wert | „Für diesen Beruf haben wir noch keine Einschätzung. Das sagt nichts darüber aus, ob der Beruf Zukunft hat.“ |

Fester Kennzeichnungstext (erscheint bei jeder Kategorie, Entwurf für L-005):
> „Das ist eine **Einschätzung**, keine Vorhersage. Sie zeigt, welche Aufgaben mit heutiger Technik möglich wären, nicht ob
> Arbeitsplätze wegfallen. Grundlage: IAB-Job-Futuromat, Technikstand 2022. Eingeordnet von Edufy am [Datum].“

Text bei Fachrichtungen (L2):
> „Je nach Fachrichtung ist das unterschiedlich. In [Fachrichtung A] übernimmt Technik mehr Aufgaben als in [Fachrichtung B].“

### 5.3 Textbeispiele Arbeitsmarkt (S-019)

| Kategorie | Text |
|---|---|
| `viele_plaetze` | „In [Bundesland] gab es zuletzt mehr gemeldete Ausbildungsplätze als Bewerberinnen und Bewerber. Deine Chancen auf einen Platz sind hier gut.“ |
| `ausgeglichen` | „In [Bundesland] gab es zuletzt ungefähr so viele Ausbildungsplätze wie Bewerberinnen und Bewerber.“ |
| `viele_bewerber` | „In [Bundesland] haben sich zuletzt mehr Menschen beworben, als Plätze gemeldet waren. Bewirb dich früh und bei mehreren Betrieben. Auch ein Praktikum hilft.“ |
| `zu_wenig_daten` | „Für [Region] gibt es zu wenige Daten für eine Aussage.“ |
| Engpass | „Fertig ausgebildete Fachkräfte in diesem Beruf werden in [Bundesland] gesucht. Die Bundesagentur für Arbeit zählt ihn zu den Engpassberufen (Analyse [Jahr]).“ |
| Kein Engpass | Keine eigene Aussage zeigen (wirkt sonst abwertend). Nur Zahlen mit Stand |

Quellenzeile (Pflicht laut BA-Impressum): „Quelle: © Statistik der Bundesagentur für Arbeit, [Produkt], Stand [Datum];
Einordnung: eigene Berechnung Edufy“ mit Link auf die Startseite der BA-Statistik.

---

## 6. Offene Entscheidungen für Marcus (mit Empfehlung)

| # | Entscheidung | Optionen | Empfehlung |
|---|---|---|---|
| E-1 | **Prüfrhythmus** | (a) monatliches Monitoring + jährliche Vollprüfung + anlassbezogen; (b) nur jährlich; (c) vierteljährlich voll | **(a)**. Die Quellen ändern sich selten (IAB etwa alle 3 Jahre, BA jährlich), Monitoring fängt Neuerscheinungen ab |
| E-2 | **Schwelle „signifikant“ KI** | Kategoriewechsel immer; zusätzlich ≥ 15 Prozentpunkte; Hysterese 3 Prozentpunkte | **wie vorgeschlagen** (4.2) |
| E-3 | **Schwelle Arbeitsmarkt** | Statuswechsel Engpass bzw. Kategoriewechsel Ausbildungsmarkt; Relation-Grenzen 0,90/1,10; Mindestfallzahl 20 | **wie vorgeschlagen**, Grenzen nach BA-Prüfung ggf. anpassen |
| E-4 | **Prozentwert anzeigen?** | (a) nur Kategorie; (b) Kategorie + „x von y Kerntätigkeiten“ eingeklappt; (c) Prozent sichtbar | **(a) zum Start**, (b) nach Legal-Freigabe der Lizenz. Kategorie vermeidet Scheingenauigkeit |
| E-5 | **Wo anzeigen?** | Detailseite; zusätzlich Karten/Vergleich/Filter | **Nur Detailseite**, keine Ranglisten und keine Filter |
| E-6 | **Regionsebene** | Bund; Land; Agenturbezirk; Kreis | **Start Bund + Land** (Engpassanalyse gibt es nur bis Land). **Agenturbezirk** für den Ausbildungsmarkt in Stufe 2 (passt zum Einzugsgebiet von Schulen, ca. 150 Bezirke). **Kein Kreis**: zu kleine Fallzahlen und viel Pflegeaufwand |
| E-7 | **Futuromat-Werte übernehmen oder nur verlinken?** | (a) Kategorie aus Wert + Link; (b) nur Link „Schau selbst im Job-Futuromat nach“ | **(a)**, aber erst nach L-005 und Anfrage beim IAB. Bis dahin ist (b) ohne Lizenzrisiko möglich |
| E-8 | **Zusatzhinweis generative KI** | erlauben (mit Quelle) oder nicht | **erlauben, aber nur mit belegter Quelle und Freigabe**. Stand 2022 bildet KI-Textprogramme kaum ab |
| E-9 | **Freigabestufen** | alles Marcus; oder PM für nicht signifikante Updates | **PM für nicht signifikant**, Marcus für signifikant und Texte |

## 7. Nächste Schritte (nach Freigabe)

1. Netzwerkfreigabe für `job-futuromat.iab.de`, `iab.de`, `doku.iab.de`, `statistik.arbeitsagentur.de`, `www.arbeitsagentur.de`.
   Ohne sie bleibt alles „zu prüfen“.
2. L-005 ergänzen um L-A1 bis L-A3 und L-B1 bis L-B2 (Abschnitt 1). Anfrage an job-futuromat@iab.de vorbereiten.
3. Zuordnungstabelle an der KldB-Primärquelle prüfen → `data/arbeitsmarkt-zuordnung.json` (nach Schema-Freigabe).
4. Schema mit edufy-dev-schueler abstimmen (Feldnamen, Test in `tests/`). Danach erste Einschätzungsrunde als Bericht
   (noch ohne Veröffentlichung).
5. Methodik-Seite „So schätzen wir ein“ als Textentwurf (für Legal und Marcus).

## Signifikante Änderungen seit letzter Prüfung

Keine. Dies ist die erste Prüfung. Es gibt noch keine veröffentlichten Einschätzungen.

## Quellen (Abruf 2026-12-07, alle über die Websuche, Primärseiten nicht direkt abrufbar)

- IAB-Job-Futuromat: https://job-futuromat.iab.de/ · FAQ: https://job-futuromat.iab.de/en/faq.html · Legal notices: https://job-futuromat.iab.de/en/legal-notices.html
- IAB-Kurzbericht 5/2024: https://iab.de/publication/?id=2052844 · https://ideas.repec.org/p/iab/iabkbe/202405.html
- Methodische Hinweise IAB-Substituierbarkeitspotenzial 2022 (BA-Statistik): https://statistik.arbeitsagentur.de/DE/Statischer-Content/Grundlagen/Methodik-Qualitaet/Methodische-Hinweise/uebergreifend-MethHinweise/IAB-Substituierbarkeitspotenzial-meth-Hinweise.html
- IAB-Regional 2/2026 und 3/2026: https://doku.iab.de/regional/SAT/2026/regional_sat_0226.pdf · https://doku.iab.de/regional/SAT/2026/regional_sat_0326.pdf
- BA-Presse Thüringen (11.05.2026): https://www.arbeitsagentur.de/vor-ort/rd-sat/presse/2026-32-digitalisierung-in-thuringen-chancen-und-herausforderungen-fur-die-zukunft-der-arbeit
- IHK Regensburg, Magazin 11/2026 (Futuromat-Relaunch): https://www.ihk.de/regensburg/ihk-magazin/region/region1126-alles-ki--7216966
- IHK Hannover zum Futuromat: https://www.ihk.de/hannover/hauptnavigation/ausbildung-und-weiterbildung/fachkraefte/aktuell-fachkraefte/iab-job-futuromat-zeigt-automatisierbarkeit-der-berufe-7064602
- Impressum BA-Statistik: https://statistik.arbeitsagentur.de/DE/Home/Service/Impressum/impressum_node.html
- API BA-Statistik: https://statistik.arbeitsagentur.de/DE/Navigation/Service/API/API-Start-Nav.html · https://statistik.arbeitsagentur.de/DE/Statischer-Content/Service/API/API-BST.html
- Engpassanalyse: https://statistik.arbeitsagentur.de/DE/Navigation/Statistiken/Interaktive-Statistiken/Fachkraeftebedarf/Engpassanalyse-Nav.html · https://statistik.arbeitsagentur.de/DE/Statischer-Content/Statistiken/Themen-im-Fokus/Fachkraeftebedarf/Fachkraefteengpassanalyse/Fachkraefteengpassanalyse.html
- BA-Presse Engpassanalyse: https://www.arbeitsagentur.de/presse/2026-32-fachkraefte-bleiben-knapp-zuwanderung-gewinnt-weiter-an-bedeutung · https://www.arbeitsagentur.de/presse/2025-25-qualifizierte-fachkraefte-weiterhin-gesucht
- Ausbildungsmarkt (Beispielberichte): https://www.arbeitsagentur.de/vor-ort/datei/ausbildungsmarktberichtoktober2026_ba286890.pdf
- KldB 2010 Fassung 2020: https://statistik.arbeitsagentur.de/DE/Navigation/Grundlagen/Klassifikationen/Klassifikation-der-Berufe/KldB2010-Fassung2020/Systematik-Verzeichnisse/Systematik-Verzeichnisse-Nav.html · https://statistik.arbeitsagentur.de/DE/Navigation/Grundlagen/Klassifikationen/Klassifikation-der-Berufe/KldB2010-Fassung2020/Publikationen/Publikationen-Nav.html
- BERUFENET-Nutzungsbedingungen: https://www.arbeitsagentur.de/berufenet-info/nutzungsbedingungen
- bundesAPI Jobsuche (inoffiziell): https://github.com/bundesAPI/jobsuche-api
- QuBe 8. Welle: https://www.bibb.de/de/201120.php
- IW Köln: https://www.iwkoeln.de/studien/alexander-burstedde-digitalisierung-und-die-zukunft-von-berufen-437592.html
- IAB-Themenseite KI: https://iab.de/?p=207672
