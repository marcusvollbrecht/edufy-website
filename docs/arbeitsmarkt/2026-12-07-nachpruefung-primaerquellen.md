# A-001 – Nachprüfung Primärquellen 2026-12-07

Stand: 2026-12-07 · erstellt von edufy-arbeitsmarkt · Nachtrag zu
`docs/arbeitsmarkt/2026-12-07-datenkonzept-operating-model.md` (Hauptbericht) · Bezug: S-019 (freigegeben von Marcus am
2026-12-07), S-018, L-005

> **Status: Entwurf, nichts veröffentlicht.** In `data/` wurde nichts angelegt, Code wurde nicht geändert und nichts versendet.

## 0. Grundlage dieser Prüfung

- Die Web-Werkzeuge des Agenten haben `statistik.arbeitsagentur.de`, `www.arbeitsagentur.de` und `job-futuromat.iab.de`
  am 2026-12-07 **nicht erreicht** (`getaddrinfo ENOTFOUND`).
- Grundlage sind deshalb **Textabschriften der Primärseiten**. Der Koordinator hat sie am **2026-12-07** über den Proxy
  der Sitzung abgerufen und als Dateien bereitgestellt (Scratchpad `quellen/`, nicht im Repository):

| Datei | Primärquelle (URL) |
|---|---|
| `ba-impressum.txt` | https://statistik.arbeitsagentur.de/DE/Home/Service/Impressum/impressum_node.html |
| `ba-quellenangabe.txt` | https://statistik.arbeitsagentur.de/DE/Statischer-Content/Servicebereich-Navigation/Hinweise-Quellenangabe-Zitierung.pdf?__blob=publicationFile&v=1 (Dokumentstand 05.07.2023) |
| `ba-ausbildungsmarkt.txt` | Navigationsseite „Ausbildungsmarkt“ der BA-Statistik (Fachstatistiken) |
| `futuromat-impressum.txt` | Impressum des Job-Futuromat (deutsch, rechtsverbindlich) |
| `futuromat-legal.txt` | https://job-futuromat.iab.de/en/legal-notices.html (englisch; laut Seite ist der deutsche Text verbindlich) |
| `futuromat-start.txt` | https://job-futuromat.iab.de/ |
| `jarbschg-5.txt` | https://www.gesetze-im-internet.de/jarbschg/__5.html |

- Die Abschriften hat der Agent nicht selbst abgerufen. Ihre Echtheit ist deshalb nicht unabhängig geprüft. Vor der
  Veröffentlichung sollte jemand den Wortlaut einmal im Browser gegenprüfen.
- Legende: **bestätigt** = Wortlaut stimmt mit dem Hauptbericht überein · **korrigiert** = Hauptbericht war falsch oder
  ungenau · **offen** = an dieser Grundlage nicht prüfbar.

---

## 1. Nutzungsbedingungen der BA-Statistik

**Quelle:** Impressum der Statistik der BA, Abschnitt „Nutzungs- und Bezugsbedingungen“ → „Copyright und Markenschutz“.
Abruf 2026-12-07. Die Seite nennt kein eigenes Stand-Datum.

**Wortlaut (Zeilen 28–30 und 32–36 der Abschrift):**

> „Die Inhalte des Internetauftritts der BA sowie die Produkte der Statistik der BA stehen im geistigen Eigentum der BA und
> sind zur Information grundsätzlich frei zugänglich, soweit nichts Anderes vermerkt ist.
>
> Daten und Tabellen, die die BA aufgrund ihrer gesetzlichen Verpflichtung zur Erstellung von Statistiken öffentlich zur
> Verfügung stellt, dürfen uneingeschränkt verwendet werden. Informationen dürfen (auch auszugsweise) gespeichert und mit
> Quellenangabe weitergegeben, vervielfältigt und verbreitet werden. Die Inhalte dürfen nicht verändert oder verfälscht
> werden. Eigene Berechnungen sind erlaubt, jedoch als solche kenntlich zu machen.
>
> Eine Nutzung der Produkte und Inhalte (zum Beispiel Methoden- und Qualitätsberichte) im urheberrechtlichen Sinne,
> insbesondere die Verwendung der Inhalte in eigenen Werken, das Vervielfältigen, Kopieren oder das Verbreiten, bedarf der
> ausdrücklichen vorherigen Genehmigung durch die BA. Von diesen Bestimmungen ausgenommen sind die gesetzlich normierten
> Ausnahmetatbestände des Urheberrechtsgesetzes, sofern diese einschlägig sind und deren Berufung geltend gemacht wird.“
>
> „Soweit bei dem jeweiligen Produkt oder auf der Internetseite keine besonderen Angaben stehen, ist als Quelle anzugeben:
> © Statistik der Bundesagentur für Arbeit. Im Falle einer Zugänglichmachung im Internet soll dies in Form einer
> Verlinkung auf die Homepage der Statistik der BA erfolgen.“

**Ergänzend (PDF „Hinweise zur Quellenangabe und Zitierung“, Stand 05.07.2023):** „Jede direkte oder indirekte Nutzung der
Statistik als Quelle ist kenntlich zu machen.“ Musterangabe: „Quelle: Statistik der Bundesagentur für Arbeit, eigene
Berechnungen.“ Bei Internetquellen sollen URL und „Stand: [TT.MM.JJJJ]“ angegeben werden.

**Weitere Auflage (Zeile 39):** Kleine Zahlenwerte (1 oder 2) werden anonymisiert. „Eine Deanonymisierung oder deren
Versuch ist ausdrücklich verboten und wird sanktioniert.“

### Der „Widerspruch“ aus dem Legal-Bericht (L-005, Abschnitt 7.2)

Legal hat zwei „Fassungen“ beschrieben. Beide Absätze stehen **gleichzeitig auf derselben aktuellen Seite**. Es sind also
keine konkurrierenden Fassungen, sondern **zwei Regeln für zwei Arten von Inhalten**:

| Inhalt | Regel | Bedeutung für Edufy |
|---|---|---|
| **Daten und Tabellen** aus der gesetzlichen Statistik (z. B. Zahl der Bewerber und Stellen je Beruf und Land) | frei verwendbar, mit Quellenangabe, nicht verändern, eigene Berechnungen kennzeichnen | **S-019 darf Zahlen übernehmen.** Edufy-Kategorien und Relationen sind gekennzeichnete eigene Berechnungen |
| **Produkte und Inhalte im urheberrechtlichen Sinn** (Beispiele laut BA: Methoden- und Qualitätsberichte; sinngemäß auch Texte, Grafiken und Berichte) | Nutzung in eigenen Werken, Vervielfältigen und Verbreiten nur mit vorheriger Genehmigung | **Keine BA-Texte, -Grafiken oder -Berichtspassagen übernehmen.** Eigene Texte schreiben, eigene Darstellung bauen, auf BA-Seiten verlinken |

Eine kommerzielle Nutzung schließt der Wortlaut nicht aus. Eine „Datenlizenz Deutschland“ wird nicht genannt.

### Ergebnis je Aussage des Hauptberichts

| Aussage im Hauptbericht (1.2, 1.3, Kurzfazit 3, 5.3) | Ergebnis |
|---|---|
| Speichern, Weitergeben und Verbreiten mit Quellenangabe, auch auszugsweise | **bestätigt** (gilt für „Daten und Tabellen“) |
| Inhalte nicht verändern oder verfälschen | **bestätigt** |
| Eigene Berechnungen erlaubt, aber kenntlich machen | **bestätigt** |
| Quelle „© Statistik der Bundesagentur für Arbeit“, im Internet Link auf die Startseite | **bestätigt**. Der Link ist eine Soll-Vorschrift. Startseite: https://statistik.arbeitsagentur.de/DE/Home/home_node.html |
| „Keine Einschränkung für kommerzielle Plattformen im Statistik-Impressum“ | **bestätigt** (keine solche Klausel im Wortlaut) |
| Bewertung „grün (mit Auflagen)“ ohne Unterscheidung nach Inhaltsart | **korrigiert:** **grün nur für Daten und Tabellen**. Für Texte, Grafiken und Berichte ist eine vorherige Genehmigung nötig (rot für die Übernahme) |
| Nicht erwähnt: Verbot der Deanonymisierung | **korrigiert (ergänzt):** Gesperrte Kleinwerte nie aus Summen zurückrechnen. Passt zur Regel „zu wenige Daten“ (L5) |

**Hinweis zu meiner vorläufigen Antwort vom selben Tag:** Bevor die Abschriften vorlagen, hatte ich die Bewertung wegen
des Legal-Befunds vorsorglich auf „gelb“ gesetzt. Das nehme ich nach dem Wortlaut für **Daten und Tabellen** zurück.

**Restfragen (offen, Legal L-005):**
- R-1: Ist die **Engpassanalyse** „Daten und Tabellen aufgrund gesetzlicher Verpflichtung“ oder ein „Produkt im
  urheberrechtlichen Sinne“? Sie ist eine Analyse mit eigener Methodik. Vorschlag: nur den **Status je Beruf und Land**
  (Engpass / Beobachtung) als Datum übernehmen, keine Texte und keine Grafiken. Bis Legal das bestätigt: **zu prüfen**.
- R-2: Die Abschnittsnummerierung im Hinweis zum Quellenangabe-PDF ist für Edufy nicht vollständig anwendbar. Vorschlag
  für die Quellenzeile, die Formulierung E-AM-1 von Legal mit „Stand“ ergänzt:
  „Quelle: © Statistik der Bundesagentur für Arbeit, [Produkt], Stand [TT.MM.JJJJ]; Einordnung: eigene Berechnungen
  Edufy“ mit Link auf die Statistik-Startseite.
- R-3: Eine schriftliche Bestätigung der BA ist nach dem Wortlaut **nicht zwingend**. Legal hatte sie empfohlen.
  Entscheidung PM bzw. Marcus. Kontakt laut PDF: Service-Haus.Statistik-Zentraler-Statistik-Service@arbeitsagentur.de.

---

## 2. Nutzungsbedingungen des Job-Futuromat / IAB

**Quelle:** Impressum des Job-Futuromat, Abschnitt „Haftungsausschluss und Copyright“ → „Urheber- und Kennzeichenrecht“
(deutsch; die englische Seite verweist ausdrücklich auf den deutschen Text als verbindlich). Abruf 2026-12-07.

**Wortlaut (Zeile 30 der Abschrift):**

> „Alle vom IAB als Herausgeber selbst erstellte Publikationen und Grafiken sind, sofern dort jeweils vermerkt, unter
> folgender Creative-Commons-Lizenz veröffentlicht: https://creativecommons.org/licenses/by-sa/4.0/deed.de. Sie dürfen
> dieser Lizenz entsprechend verwendet werden. In allen anderen Fällen ist eine Vervielfältigung und Verwendung in anderen
> elektronischen oder gedruckten Publikationen ohne ausdrückliche Zustimmung des IAB als Herausgeber nicht gestattet.“

Herausgeber: Institut für Arbeitsmarkt- und Berufsforschung der Bundesagentur für Arbeit, Nürnberg.
Inhaltliche Fragen: **job-futuromat@iab.de** (laut Impressum).

| Aussage im Hauptbericht (1.1, L-A1 bis L-A3) | Ergebnis |
|---|---|
| CC BY-SA 4.0 nur, „sofern dort vermerkt“ | **bestätigt** |
| Im Impressum steht sonst nur eine Icon-Lizenz (Font Awesome, CC BY 4.0) | **bestätigt** |
| Kontakt job-futuromat@iab.de | **bestätigt** |
| Futuromat beruht auf dem IAB-Kurzbericht 5/2024 (Technikstand 2022) | **bestätigt** (die Startseite verlinkt den Kurzbericht 05/2024; der Technikstand selbst steht nicht auf der Startseite) |
| „Ob die Werte unter CC BY-SA fallen, ist unklar“ | **korrigiert (präzisiert):** Auf der Startseite steht **kein** CC-Vermerk. Damit greift die Auffangregel: Ohne Vermerk ist die „Verwendung in anderen elektronischen … Publikationen“ **ohne ausdrückliche Zustimmung nicht gestattet**. Ob die Berufsseiten einen Vermerk tragen, ist **offen** (keine Abschrift) |

**Ergebnis: Ja, eine schriftliche Zustimmung des IAB ist nötig**, bevor Edufy Werte oder daraus gebildete Kategorien
zeigt. Ob einzelne Prozentwerte als bloße Tatsachen urheberrechtlich überhaupt geschützt sind, bewertet Legal
(L-005, 7.2). Der Wortlaut des IAB ist aber eindeutig genug, um zu fragen statt zu streiten. Bis zur Antwort gilt
E-7 (b): **nur verlinken** („Schau selbst im Job-Futuromat nach“), keine Werte, keine Kategorien.

### Entwurf einer Anfrage an das IAB (nicht versendet; Freigabe und Absender: Marcus)

> **An:** job-futuromat@iab.de
> **Betreff:** Anfrage zur Nachnutzung von Werten aus dem IAB-Job-Futuromat in einer Berufsorientierung für Schüler
>
> Sehr geehrte Damen und Herren,
>
> wir bauen Edufy auf, eine Plattform zur Berufsorientierung für Schülerinnen und Schüler von 12 bis 17 Jahren. Für die
> Schüler ist die Plattform kostenlos; sie finanziert sich über Unternehmen. Derzeit testen wir intern; die Plattform ist
> noch nicht öffentlich.
>
> Wir möchten für rund 56 Ausbildungsberufe zeigen, wie stark sich Tätigkeiten durch Technik verändern könnten, und
> dafür Ihren Job-Futuromat als Grundlage nutzen (Technikstand 2022). Geplant ist:
> - Wir lesen die Werte einzeln von Hand ab, ohne automatisierten Abruf.
> - Wir zeigen keinen Prozentwert, sondern eine von uns gebildete Einordnung in drei Stufen, z. B. „Technik übernimmt
>   einen Teil der Aufgaben“.
> - Jede Angabe trägt den Hinweis „Einschätzung, keine Vorhersage“, die Quelle „IAB-Job-Futuromat, Technikstand 2022“,
>   das Datum unserer Prüfung und einen Link auf Ihren Futuromat.
> - Wir verwenden keine Texte, Grafiken oder Logos des IAB.
>
> Unsere Fragen:
> 1. Dürfen wir die Werte in dieser Form nutzen? Falls ja: unter welcher Lizenz (z. B. CC BY-SA 4.0) und mit welchen
>    Auflagen?
> 2. Welche Quellenangabe wünschen Sie?
> 3. Dürften wir später zusätzlich „x von y Kerntätigkeiten“ oder den Prozentwert anzeigen?
> 4. Ist eine neue Schätzung (neuer Technikstand) geplant, und wo wird sie angekündigt?
>
> Vielen Dank und freundliche Grüße
> [Name, Funktion, Kontakt – ergänzt Marcus]

Hinweis: Die Anfrage nennt das Finanzierungsmodell bewusst offen, damit eine Zustimmung auch für die kommerzielle
Finanzierung gilt. Legal sollte den Text vor dem Versand kurz prüfen.

---

## 3. Ausbildungsmarktstatistik der BA (Stichtag 30.09.)

**Quelle:** Navigationsseite „Ausbildungsmarkt“ der BA-Statistik, Abruf 2026-12-07.

**Wortlaut (Zeilen 28–32):**
> „Die Ausbildungsmarktstatistik der Bundesagentur für Arbeit (BA) beinhaltet die einzigen monatlich von Januar bis
> September verfügbaren Informationen über Angebot und Nachfrage am Ausbildungsmarkt. Berichtet wird über die bei den
> Agenturen für Arbeit bzw. den Jobcentern gemeldeten Bewerber für Berufsausbildungsstellen, die die individuelle
> Vermittlung in eine betriebliche oder außerbetriebliche Berufsausbildungsstelle in Anspruch nehmen, sowie
> Berufsausbildungsstellen, die zur Ausbildungsvermittlung gemeldet sind.“

| Aussage im Hauptbericht (1.2) | Ergebnis |
|---|---|
| Es werden nur **gemeldete** Stellen und Bewerber erfasst | **bestätigt** |
| Monatliche Daten | **korrigiert (präzisiert):** Laut BA monatlich **von Januar bis September**. Die Bilanz zum 30.09. ist der Abschluss des Berichtsjahres. Der Veröffentlichungstermin „Ende Oktober“ ist **offen** (Veröffentlichungskalender nicht als Abschrift vorhanden) |
| Tabelle bzw. Download mit Bewerbern, Stellen und Relation je Beruf für Bund und Länder | **offen.** Die Navigationsseite verlinkt nur die Kurzinfo, den Veröffentlichungskalender, zwei Methodenberichte und den „Ausbildungsmarktradar“ im Arbeitsmarktmonitor. Einen Link zu einer Tabelle je Beruf enthält die Abschrift **nicht**. Format, URL und Stand können deshalb nicht angegeben werden |

Bekannte Links aus der Abschrift (für die nächste Runde):
- Kurzinfo Ausbildungsstellenmarktstatistik (PDF): https://statistik.arbeitsagentur.de/DE/Statischer-Content/Grundlagen/Definitionen/Generische-Publikationen/Kurzinformation-Ausbildungsstellenmarktstatistik.pdf?__blob=publicationFile&v=1
- Veröffentlichungskalender Fachstatistiken (xlsx): https://statistik.arbeitsagentur.de/DE/Statischer-Content/Service/Veroeffentlichungskalender/Generische-Publikationen/Veroeffentlichungskalender-Fachstatistiken.xlsx?__blob=publicationFile&v=1
- Methodenbericht KldB 2010 – Fassung 2020 in den Arbeitsmarktstatistiken (PDF): https://statistik.arbeitsagentur.de/DE/Statischer-Content/Grundlagen/Methodik-Qualitaet/Methodenberichte/Uebergreifend/Generische-Publikationen/Methodenbericht-Klassifikation-Berufe-ueberarbeitete-Fassung.pdf?__blob=publicationFile&v=1
- Ausbildungsmarktradar (Arbeitsmarktmonitor, anderer Host `arbeitsmarktmonitor.arbeitsagentur.de`): https://arbeitsmarktmonitor.arbeitsagentur.de/faktencheck/ausbildungsmarkt/karte/515/29055/0/

---

## 4. Stichprobe KldB-Zuordnung

**Ergebnis: offen, nicht durchgeführt.** Unter den bereitgestellten Abschriften ist keine KldB-Quelle, weder die Systematik
noch das Alphabetische Verzeichnis der Berufsbenennungen. Die Codes in Abschnitt 2.2 des Hauptberichts habe ich nicht aus
Suchauszügen „korrigiert“, weil das keine Prüfung an der Primärquelle wäre. **Alle 5-Steller bleiben „zu prüfen“.**

Benötigt: die Seite „Systematik-Verzeichnisse“ der KldB 2010 (Fassung 2020) und das dort verlinkte **Alphabetische
Verzeichnis der Berufsbenennungen (xlsx)**, siehe Abschnitt 6.

---

## 5. Nebenbefund: § 5 JArbSchG (für U-009, an Legal und edufy-dev-unternehmen)

Die Abschrift von gesetze-im-internet.de **bestätigt** die Darstellung im Legal-Bericht L-005, Abschnitt 9:
- Abs. 2 Nr. 2: Betriebspraktikum während der Vollzeitschulpflicht erlaubt; „§ 7 Satz 1 Nr. 2 und die §§ 9 bis 46“ gelten
  entsprechend.
- Abs. 3: Kinder „über 13 Jahre“ mit Einwilligung der Personensorgeberechtigten, nur leichte und geeignete Tätigkeiten,
  höchstens zwei Stunden täglich (in landwirtschaftlichen Familienbetrieben drei), nicht zwischen 18 und 8 Uhr, nicht vor
  und nicht während des Unterrichts.
- Abs. 4: Jugendliche (vollzeitschulpflichtig) in den Schulferien höchstens vier Wochen im Kalenderjahr.

Kleine Präzisierung: L-005 schreibt „ab 13“, das Gesetz „über 13 Jahre“. Die Auslegung überlässt der Agent Legal.

---

## 6. Weitere benötigte Seiten (bitte herunterladen)

| Zweck | URL |
|---|---|
| KldB-Stichprobe | https://statistik.arbeitsagentur.de/DE/Navigation/Grundlagen/Klassifikationen/Klassifikation-der-Berufe/KldB2010-Fassung2020/Systematik-Verzeichnisse/Systematik-Verzeichnisse-Nav.html und die dort verlinkte xlsx „Alphabetisches Verzeichnis der Berufsbenennungen“ |
| Ausbildungsmarkt-Tabellen | Kurzinfo-PDF und Veröffentlichungskalender (Links in Abschnitt 3); außerdem die Unterseite „Produkte“/„Tabellen“ der Fachstatistik Ausbildungsmarkt (in der Abschrift nicht verlinkt; URL bitte über die Seitennavigation ermitteln) |
| Futuromat: CC-Vermerk auf Berufsseiten | eine beliebige Berufsseite, z. B. über https://job-futuromat.iab.de/?job=0 (Zufallsberuf laut Startseite), sowie die FAQ https://job-futuromat.iab.de/en/faq.html |
| Futuromat: Lizenzvermerk im Kurzbericht | https://job-futuromat.iab.de/content/text/kb2024-05.pdf |
| Engpassanalyse (R-1) | https://statistik.arbeitsagentur.de/DE/Navigation/Statistiken/Interaktive-Statistiken/Fachkraeftebedarf/Engpassanalyse-Nav.html |

## Signifikante Änderungen seit letzter Prüfung

Keine. Es gibt noch keine veröffentlichten Einschätzungen oder Kennzahlen.
