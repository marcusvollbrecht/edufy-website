# L-005 – Rechtliche Vorprüfung der Ideen 2026-12 (G-013, F-016, U-010, F-018, F-017, S-018, S-019, U-009, Vision/Mission)

> **Vorprüfung durch KI – keine Rechtsberatung, Bestätigung durch Rechtsanwalt erforderlich.**
> Erstellt von edufy-legal am 2026-12-07 (Ticket L-005, Prüfauftrag freigegeben am 2026-12-07). Das ist keine Rechtsdienstleistung im Sinne des RDG, sondern eine strukturierte Vorarbeit für die anwaltliche Prüfung.
> **Die geprüften Funktionen sind NICHT freigegeben.** Dieser Bericht ist keine Umsetzungsanweisung. Code wurde nicht geändert.
> Geprüft: `docs/VISION.md`, `docs/BACKLOG.md` (Ideen-Backlog Z. 101–119, Entscheidungen Z. 19–46), frühere Berichte L-001 bis L-004 einschließlich `docs/legal/vertraege/`. Fragen an den Anwalt setzen die Nummerierung fort (bisher 1–49, hier **50–74**).
> Recherche am 2026-12-07 über die Websuche. `job-futuromat.iab.de` war in dieser Sitzung nicht erreichbar (Netzwerkfreigabe fehlt); Normtexte stammen teils aus Vorwissen und sind dann als **„zu prüfen“** gekennzeichnet.

---

## 1. Kurzfazit

1. **Vision/Mission (docs/VISION.md:8, :11–12) sind in der jetzigen Fassung extern nicht verwendbar (Risiko hoch).** „Wir schließen die Finanzierungslücke“ verspricht ein nicht belegbares Ergebnis. „Jede Orientierung … bringt Geld in die Schulkasse“ ist sachlich falsch: Geld fließt nur aus Unternehmensverträgen, erst nach dem Pilot, und zwar an den Förderverein, nicht an die Schule. Gegenüber Jugendlichen kann der Satz zudem Druck aufbauen (§§ 3 Abs. 4, 4a, 5 UWG). Ersetzungstexte stehen in Abschnitt 10.
2. **Spenden (F-016, U-010): Edufy darf zu keinem Zeitpunkt Spendengeld besitzen oder darüber verfügen.** Ein Sammel- oder Treuhandkonto von Edufy wäre voraussichtlich ein erlaubnispflichtiges Finanztransfergeschäft (§ 1 Abs. 1 S. 2 Nr. 6, § 10 ZAG). Sicher sind nur zwei Modelle: **(A)** direkte Überweisung auf das Vereinskonto (Edufy zeigt nur IBAN und GiroCode) oder **(B)** ein lizenzierter Zahlungsdienstleister, dessen Vertragspartner der **Verein** ist. In der ersten Version sollte Edufy keine Gebühr auf Spenden erheben.
3. **Social Media (G-013): Stufe 1 empfohlen.** Die Stufe 1 umfasst Vorlagen, Download und einfache Teilen-Links ohne Plugins und ohne API. Eine echte API-Anbindung macht Edufy zum Auftragsverarbeiter des Vereins, setzt App Review und Business-Verifizierung bei Meta voraus und erhöht das Risiko deutlich. Der Verein bleibt für seine Fanpage gemeinsam mit Meta verantwortlich (EuGH C-210/16). **Neu und wichtig:** Posts, in denen ein von Edufy vergüteter Verein für Edufy wirbt, müssen als Werbung gekennzeichnet werden (§ 5a Abs. 4 UWG, § 6 DDG).
4. **Fotos Minderjähriger:** Nötig ist die schriftliche Einwilligung der Sorgeberechtigten und **ab 14 Jahren zusätzlich die des Kindes** (so das BayLDA). Für das Tool empfehlen wir als Grundeinstellung „keine erkennbaren Kinder“.
5. **F-017 Schulgebäude:** Ohne vorherige schriftliche Zustimmung oder einen Auftrag des Schulträgers ist der gesetzliche Unfallschutz von Eltern unsicher (§ 2 Abs. 1 Nr. 10 SGB VII). Auch Haftung und Abnahme bleiben dann ungeklärt. Für die Annahme von Spenden gilt in den Ländern Gemeindehaushaltsrecht, z. B. § 78 Abs. 4 GemO BW: Der Gemeinderat entscheidet, und die Gemeinde berichtet an die Rechtsaufsicht. Die Leitfäden dürfen nur allgemein informieren und müssen länderspezifisch geprüft werden.
6. **S-018/S-019:** Die Haftungsrisiken sind gering, wenn jede Angabe als „Einschätzung“ gekennzeichnet ist und Quelle, Stand und den Hinweis „keine Prognose“ trägt. **Die Lizenzen sind offen.** Für den IAB Job-Futuromat wurden keine Nachnutzungsbedingungen gefunden, deshalb vor Nutzung eine schriftliche Erlaubnis einholen. Für die BA-Statistik bestehen widersprüchliche Fassungen der Nutzungsbedingungen; eine „Datenlizenz Deutschland“ ist nicht belegt.
7. **U-009 Praktikumsbörse:** Edufy lässt Konten ab 12 Jahren zu. Unter 15-Jährige und vollzeitschulpflichtige Jugendliche dürfen außerhalb eines schulischen Betriebspraktikums praktisch nicht beschäftigt werden (§§ 2, 5 JArbSchG). Die Börse muss deshalb nach Angebotsart und Alter filtern.

---

## 2. Befunde nach Risiko (Übersicht)

| Nr. | Fundstelle | Problem | Norm | Risiko |
|---|---|---|---|---|
| B1 | docs/VISION.md:11–12 | „Jede Orientierung … bringt Geld in die Schulkasse“ ist sachlich unzutreffend (Pilot ohne Geld, Empfänger ist der Verein, Geld fließt nicht pro Nutzung) und kann Jugendliche unter Druck setzen | §§ 3 Abs. 4, 4a, 5 Abs. 1, 2 Nr. 1 UWG | **hoch** |
| B2 | docs/VISION.md:8 | „Wir schließen die Finanzierungslücke“ verspricht ein Ergebnis und behauptet eine bezifferbare Lücke | § 5 Abs. 1 UWG | **hoch** (extern) |
| B3 | BACKLOG.md:106, :111 (F-016/U-010) | Zahlungsfluss über Edufy (Sammelkonto, Treuhand, Weiterleitung, Matching über Edufy) wäre voraussichtlich ein Finanztransfergeschäft | §§ 1 Abs. 1 S. 2 Nr. 6, 10, 63 ZAG | **hoch** (je nach Modell) |
| B4 | BACKLOG.md:107 (G-013) | API-Anbindung an Plattformen: Auftragsverarbeitung, Token-Speicherung, Plattformbedingungen, Drittland | Art. 26, 28, 32, 44 ff. DSGVO; Meta Platform Terms | **hoch** (nur API-Variante) |
| B5 | BACKLOG.md:107 | Vom Verein gepostete Edufy-Werbung ist ohne Kennzeichnung unzulässig, weil der Verein von Edufy vergütet wird | § 5a Abs. 4 UWG; § 6 Abs. 1 Nr. 1 DDG | mittel |
| B6 | BACKLOG.md:107 | Fotos Minderjähriger ohne doppelte Einwilligung ab 14; Widerruf nach Veröffentlichung kaum umsetzbar | §§ 22, 23 KUG; Art. 6 Abs. 1 lit. a, 7 Abs. 3, 17 DSGVO | mittel–hoch |
| B7 | BACKLOG.md:107 | Fanpage des Vereins: gemeinsame Verantwortlichkeit mit Meta; Nachweis der Rechtmäßigkeit laut DSK kaum möglich | Art. 26 DSGVO; EuGH C-210/16; § 25 TDDDG | mittel (Risiko des Vereins) |
| B8 | BACKLOG.md:106 | Spenden Minderjähriger: Wirksamkeit unsicher, Rückforderung möglich, Ansprache Jugendlicher | §§ 107, 110, 812 BGB; § 3 Abs. 4 UWG | mittel |
| B9 | BACKLOG.md:108 (F-017) | Eigenleistung ohne Zustimmung des Schulträgers: kein sicherer Unfallschutz, Haftung und Gewährleistung unklar | § 2 Abs. 1 Nr. 10 SGB VII; §§ 276, 521, 662 BGB | mittel |
| B10 | BACKLOG.md:108 | Annahme von Spenden durch Kommunen, Korruptionsprävention, Kürzung von Fördermitteln bei Co-Finanzierung | § 78 Abs. 4 GemO BW u. a.; §§ 331, 333 StGB; ANBest-Gk Nr. 2 (zu prüfen) | mittel |
| B11 | BACKLOG.md:110 (U-009) | Angebote für 12- bis 14-Jährige und Vollzeitschulpflichtige außerhalb des Schulpraktikums | §§ 2, 5, 7 JArbSchG; KindArbSchV | mittel |
| B12 | BACKLOG.md:112–113 (S-018/S-019) | Nachnutzungsrechte IAB/BA ungeklärt; Einschätzungen ohne Kennzeichnung irreführend | §§ 87a ff. UrhG; § 5 UWG; Art. 50 KI-VO | mittel (Lizenz), gering (Haftung) |
| B13 | BACKLOG.md:109 (F-018) | Transparenz-Dashboard: Spendernamen, Unternehmensbeträge, Rückschluss auf den Prozentsatz, „Echtzeit“-Versprechen | Art. 6 DSGVO; § 5 UWG; GeschGehG | mittel |
| B14 | docs/VISION.md:22–27 | Der KfW-Beleg betrifft Gebäude (Schulträger), nicht Ausstattung; Ausgabe 2025 ist bald veraltet (Kommunalpanel 2026 liegt vor) | § 5 UWG | mittel |
| B15 | BACKLOG.md:111 (U-010) | „Ihre Spende wird verdoppelt“ ohne verbindliche Zusage und Anzeige der Restsumme wäre irreführend | § 5 UWG | mittel |
| B16 | BACKLOG.md:106 | Sammlungsgesetze einzelner Länder (RLP, Sachsen) für öffentliche Spendenaufrufe | SammlG RLP; SächsSammlG (zu prüfen) | gering–mittel |

---

## 3. Prüffeld 1 – Social-Media-Funktion für Fördervereine (G-013)

**Risiko: mittel** (Stufe 1: Vorlagen und Teilen-Links) · **hoch** (Stufe 2: API-Anbindung)

### 3.1 Wer ist verantwortlich?
- **Verein als Kontoinhaber.** Der Förderverein ist ein privater Verantwortlicher nach Art. 4 Nr. 7 DSGVO. Das Schulrecht bindet ihn als Verein **nicht unmittelbar**, denn er ist keine Schule.
- **Fanpage-Urteil.** Nach EuGH, Urt. v. 05.06.2018 – C-210/16 (Wirtschaftsakademie) ist der Betreiber einer Facebook-Seite für die Verarbeitung der Besucherdaten gemeinsam mit Facebook (heute Meta) verantwortlich. Das gilt jedenfalls für die Seiten-Statistiken („Insights“). Gemeinsame Verantwortlichkeit heißt nicht gleiche Verantwortlichkeit.
- **Folgen für den Verein:**
  - Er braucht eine Datenschutzinformation für die Seite (Art. 13, 26 Abs. 2 DSGVO).
  - Er muss die von Meta bereitgestellte Vereinbarung nach Art. 26 kennen und verlinken („Page Insights Controller Addendum“, Bezeichnung aus Vorwissen, **zu prüfen**).
  - Er sollte Insights so weit wie möglich nicht nutzen.
- **Haltung der Aufsicht.** Die DSK hat am 23.03.2022 das Kurzgutachten der Taskforce Facebook-Fanpages übernommen, aktualisiert am 10.11.2022. Danach können Seitenbetreiber die Rechtmäßigkeit ihrer Fanpage nicht nachweisen; adressiert war das vor allem an öffentliche Stellen.
- **Gegenläufig:** Das VG Köln (13 K 1419/23, Juli 2025) hat die Untersagung der Fanpage des Bundespresseamts aufgehoben. Nach Abschaltung der Insights fehle dem Seitenbetreiber der Einfluss für eine gemeinsame Verantwortlichkeit, und für die Cookie-Einwilligung sei Meta zuständig. Das Urteil ist **nicht rechtskräftig**, die BfDI hat Rechtsmittel eingelegt.
- **Einordnung:** Für einen kleinen Verein ist das Vollzugsrisiko real, aber eher gering. Die Rechtslage ist ungeklärt.
- **Edufys Rolle in Stufe 1:** Erstellt Edufy nur Inhalte und einfache Links, ist Edufy **nicht** Mitverantwortlicher der Vereins-Fanpage.
- **Social-Plugins.** Bindet Edufy Plugins auf Projektseiten ein (Like-Button, eingebettete Posts), wird Edufy nach EuGH, Urt. v. 29.07.2019 – C-40/17 (Fashion ID) für die Übermittlung an die Plattform mitverantwortlich. Für den Zugriff auf das Endgerät ist dann außerdem eine Einwilligung nach § 25 TDDDG nötig. **Deshalb nur einfache Links (`href` auf die Teilen-URL) oder die Web-Share-Funktion des Geräts, keine Plugins und keine eingebetteten Posts.**

### 3.2 Gibt es Unterschiede zwischen den Bundesländern?
- **DSGVO und TDDDG gelten bundeseinheitlich.** Unterschiedlich sind nur die zuständige Landesaufsicht und ihre Hinweise. Das BayLDA und der LfDI BW haben z. B. eigene Vereins-FAQ zu Fotos.
- **Wo Landesrecht greift:** sobald der Inhalt die **Schule** berührt:
  - Fotos aus Unterricht und Schulveranstaltungen: Hausrecht der Schule und schulrechtliche Datenschutzregeln. Niedersachsen hält Einwilligungen bei Pflichtveranstaltungen nur eingeschränkt für tragfähig. Rheinland-Pfalz verlangt für erkennbare Personen grundsätzlich eine Einwilligung, außer bei Veranstaltungsfotos ohne Personenbezug im Vordergrund.
  - Nutzung von Schulname und Schullogo.
  - Teilen der Vereinsposts über Schulkanäle (Schulhomepage, Schul-Messenger, Elternbrief). Dann gelten die Werbe- und Sponsoringregeln des Landes, siehe L-001 4.3 (Bayern Art. 84 BayEUG, NRW § 99 SchulG).
  - Spendensammlungen in der Schule selbst (Landesrecht, **zu prüfen**).
- **Leitplanke:** Der Verein spricht in eigenem Namen. Er verwendet Schullogo und Fotos aus der Schule nur mit schriftlicher Zustimmung der Schulleitung bzw. des Schulträgers. Ob die Schule Vereinsposts teilt, entscheidet sie selbst nach ihrem Landesrecht. Edufy fordert die Schule dazu nicht auf.

### 3.3 Werbekennzeichnung (neuer Befund)
- **Warum Kennzeichnung nötig ist:** Der Verein erhält von Edufy eine Vergütung, unter anderem dafür, dass er Edufy bekannt macht. Posts des Vereins, die Edufy bewerben, sind deshalb kommerzielle Kommunikation.
- **Anforderung:** Sie müssen als solche erkennbar sein (§ 5a Abs. 4 UWG, § 6 Abs. 1 Nr. 1 DDG, bei journalistisch-redaktionellen Angeboten § 22 MStV).
- **Für Spendenprojekte:** Vorlagen für Spendenprojekte sollten **kein Edufy-Branding** enthalten, höchstens den unauffälligen technischen Link auf die Projektseite.
- **Für Posts, die Edufy bewerben:** fester Hinweis „Werbung – unser Verein arbeitet mit Edufy zusammen und erhält dafür eine Vergütung“.

### 3.4 Echte API-Anbindung oder Teilen-Links?
**Empfehlung: Teilen-Links genügen (Stufe 1). Die API-Anbindung (Stufe 2) wird nicht empfohlen.**

| | Stufe 1: Vorlagen, Download, Teilen-Link | Stufe 2: Posten über Plattform-API |
|---|---|---|
| Datenfluss an die Plattform durch Edufy | keiner; der Nutzer teilt selbst | Edufy überträgt Inhalte und hält Zugangstoken |
| Rolle von Edufy | eigener Dienst; für hochgeladene Bilder ggf. Auftragsverarbeiter (besser: Verarbeitung nur im Browser, kein Upload) | Auftragsverarbeiter des Vereins (Art. 28 DSGVO, AV-Vertrag), Sicherheit der Token (Art. 32) |
| Plattformpflichten | keine | Meta: App Review, Business-Verifizierung, nur professionelle Instagram-Konten, Developer Policies und Platform Terms, Ratenbegrenzung. Andere Plattformen haben eigene Audits (**zu prüfen**) |
| Risiko | mittel (Inhalte, Fotos, Kennzeichnung) | hoch |

### 3.5 Leitplanken G-013
1. Nur Stufe 1. Keine Plugins und keine eingebetteten Posts auf Edufy-Seiten.
2. Bilder werden möglichst nur im Browser verarbeitet, ohne Upload zu Edufy. Wenn doch hochgeladen wird: AV-Vertrag mit dem Verein, kurze Löschfrist.
3. Fotos: Grundeinstellung „ohne erkennbare Kinder“, Einzelheiten in Abschnitt 4. Vor jedem Export mit erkennbaren Personen eine Pflichtbestätigung (Text E-SM-2).
4. Ein Merkblatt für Vereine zur Fanpage: Datenschutzhinweis, Art.-26-Vereinbarung, möglichst keine Insights. Edufy übernimmt keine Gewähr für die Rechtmäßigkeit der Fanpage.
5. Werbekennzeichnung nach 3.3.
6. Keine Inhalte, die Schülerinnen und Schüler direkt zum Spenden auffordern (siehe 5.5).
7. Wenn Texte mit KI erzeugt werden: Prüfung durch einen Menschen vor der Veröffentlichung. Täuschend echte KI-Bilder („Deepfakes“) nicht anbieten, sonst Kennzeichnung nach Art. 50 Abs. 4 KI-VO (gilt seit 02.08.2026).

---

## 4. Prüffeld 2 – Fotos von Minderjährigen (KUG und DSGVO)

**Risiko: mittel bis hoch**

- **Verhältnis KUG und DSGVO.** Ob §§ 22, 23 KUG neben der DSGVO für nicht journalistische Veröffentlichungen anwendbar bleiben (Art. 85 DSGVO), ist umstritten. Für Minderjährige führen beide Wege praktisch zur **Einwilligung**. Ein berechtigtes Interesse (Art. 6 Abs. 1 lit. f) tragen die Aufsichtsbehörden bei Minderjährigen regelmäßig nicht. Der LfDI BW nennt ausdrücklich Mannschaftsfotos Minderjähriger.
- **Wer willigt ein?**
  - **Unter 14 Jahren:** die Sorgeberechtigten.
  - **Ab 14 Jahren:** **zusätzlich** das Kind selbst („Doppelzuständigkeit“). So das BayLDA in der FAQ „Bilder und Verein“; der Wissenschaftliche Dienst des Bundestags empfiehlt im Zweifel ebenfalls beide.
  - **Ab 16:** Einzelne Stimmen lassen die Einwilligung des Jugendlichen allein genügen. Das ist nicht gesichert; **Empfehlung: bis 18 beide**.
  - Art. 8 DSGVO (16 Jahre) betrifft nur Dienste der Informationsgesellschaft und ist für Fotoeinwilligungen nicht der Maßstab.
- **Beide Elternteile?** Für das Veröffentlichen von Kinderfotos in sozialen Netzwerken wird teils die Zustimmung beider sorgeberechtigten Elternteile verlangt, weil es sich um eine Angelegenheit von erheblicher Bedeutung handle (OLG Oldenburg, Beschl. v. 24.05.2018 – 13 W 10/18, Vorwissen, **zu prüfen**). Empfehlung: Unterschrift „aller Sorgeberechtigten“ oder Bestätigung, dass der Unterzeichnende im Einvernehmen mit dem anderen Elternteil handelt.
- **Inhalt der Einwilligung:**
  - konkrete Plattformen nennen (Instagram, Facebook …),
  - Zweck (Projekt- und Spendenkommunikation des Vereins),
  - Hinweis auf die weite Lizenz, die sich die Plattformen in ihren Nutzungsbedingungen einräumen lassen,
  - Hinweis auf Speicherung außerhalb der EU,
  - keine Namensnennung,
  - Widerruf jederzeit (Art. 7 Abs. 3), **mit dem ehrlichen Hinweis, dass bereits geteilte Inhalte nicht vollständig entfernt werden können** (Art. 17 Abs. 2 DSGVO),
  - Freiwilligkeit: keine Nachteile in der Schule oder im Verein.
- **Fotos aus der Schule.** Zusätzlich gilt das Hausrecht der Schule und die schulische Fotoregelung des Landes (siehe 3.2). Lehrkräfte willigen gesondert ein.
- **Urheberrecht.** Der Verein braucht die Nutzungsrechte des Fotografen (§§ 31, 72 UrhG), z. B. von einem Elternteil, das fotografiert hat.

**Leitplanken:** Standard sind Fotos ohne erkennbare Kinder (Projekt, Gegenstand, Gruppen von hinten, Illustration). **Niemals Name und Foto eines Kindes zusammen.** Keine Ortsangaben oder Zeitpläne, die Rückschlüsse auf Aufenthaltsorte zulassen. Edufy stellt eine Einwilligungsvorlage bereit, die der Anwalt geprüft hat, speichert aber keine Einwilligungen. Nachweispflichtig ist der Verein (Art. 7 Abs. 1).

---

## 5. Prüffeld 3 – Spendenabwicklung (F-016, U-010, F-018)

**Risiko: hoch** bei Geldfluss über Edufy · **gering bis mittel** bei Modell A oder B

### 5.1 ZAG: Wann braucht Edufy eine Erlaubnis?
- **Erlaubnispflicht.** Wer gewerbsmäßig Zahlungsdienste erbringt, braucht eine Erlaubnis der BaFin (§ 10 Abs. 1 ZAG). Wer ohne Erlaubnis handelt, macht sich strafbar (§ 63 ZAG, Absatz und Nummer **zu prüfen**).
- **Der einschlägige Tatbestand** ist das **Finanztransfergeschäft** (§ 1 Abs. 1 S. 2 Nr. 6 ZAG). Es ist als Auffangtatbestand weit gefasst. Faustregel: Wer im Dreiecksverhältnis fremdes Geld entgegennimmt, um es an einen Dritten weiterzuleiten, erfüllt ihn. Treuhand- und Sammelkonten von Internetportalen sind der typische Fall.
- **Ausnahmen helfen nicht:**
  - **Handelsvertreter-Ausnahme** (§ 2 Abs. 1 Nr. 2 ZAG): Sie ist seit der Umsetzung der PSD2 eng. Sie setzt voraus, dass der Vermittler **nur** für Zahler oder **nur** für Empfänger handelt und tatsächlich Verhandlungs- oder Abschlussbefugnis hat (Vorwissen, **zu prüfen**). Eine Spendenplattform, die für Spender und Verein auftritt, erfüllt das nicht verlässlich.
  - **Begrenzte Netze** (§ 2 Abs. 1 Nr. 10 ZAG): passen nicht.
- **Maßstab der BaFin:** Ein Plattformbetreiber, der keine Gelder selbst entgegennimmt, erbringt keine Zahlungsdienste. So die BaFin zu Crowdfunding-Plattformen 2012; die Quelle ist älter, der aktuelle Stand des ZAG-Merkblatts ist **zu prüfen**.
- **Ergebnis:** **Edufy darf Spendengeld weder entgegennehmen noch halten noch darüber verfügen**, auch nicht kurzfristig und auch nicht für Matching-Zusagen.

| Modell | Beschreibung | Einschätzung |
|---|---|---|
| **A – Direktüberweisung** | Projektseite zeigt Empfänger, IBAN und GiroCode (EPC-QR) des **Vereins**. Den Spendenstand pflegt der Verein manuell. | **sicher (gering)**. Zusatzrisiko: manipulierte IBAN. Deshalb Änderungen nur durch den Vorstand mit Bestätigung und Protokoll. |
| **B – Anbieter, Verein als Händler** | Der Verein schließt selbst einen Vertrag mit einem lizenzierten Zahlungsdienstleister bzw. Spendendienstleister. Edufy verlinkt das Formular oder bindet es ein. Edufy hat keinen Zugriff auf Auszahlungen. | **sicher (gering–mittel)**. Datenschutz: Verantwortlicher ist der Verein und der Anbieter. Beim Einbinden Drittanbieter-Skripte prüfen (§ 25 TDDDG). |
| **C – Plattformmodell** | Edufy ist Plattform beim Zahlungsdienstleister (z. B. Connect-Modelle), der Verein ist Unterkonto, Edufy behält ggf. eine Gebühr ein. | **mittel, Klärung nötig.** Rechtlich trägt der lizenzierte Anbieter die Zahlungsdienste. Ob Edufy durch Steuerung von Auszahlungen oder Gebühren selbst Zahlungsdienste erbringt, hängt von der Ausgestaltung ab (Frage 58). |
| **D – Edufy-Konto oder Treuhand** | Spender zahlen an Edufy, Edufy leitet an den Verein weiter (auch Matching über Edufy). | **unzulässig ohne BaFin-Erlaubnis (hoch).** |

- **Laufende Reform:** Die EU-Zahlungsdiensteverordnung (PSR) und die PSD3 können die Lage ändern (Stand **zu prüfen**).
- **Sammlungsgesetze:** Rheinland-Pfalz und Sachsen haben noch Sammlungsgesetze. Ob Online-Spendenaufrufe eines Vereins darunter fallen, ist **zu prüfen** (Frage 61).

### 5.2 Gebühr für Edufy?
**Empfehlung: in der ersten Version keine Gebühr auf Spenden.** Gründe:
- Eine Gebühr auf Spenden drängt zu Modell C.
- Sie verwischt die Trennung zur Vergütung.
- Sie birgt ein Reputationsrisiko („Edufy verdient an Spenden für Schulkinder“).
- Sie macht Pflichtangaben nötig: Spender müssen vor der Zahlung erfahren, wie viel beim Verein ankommt (§ 5a UWG).

Falls Edufy später doch etwas verlangt, besser eine **separate Rechnung an den Verein** (Softwareleistung) als ein Abzug von der Spende.

### 5.3 Spenden von Minderjährigen ausschließen
- **Rechtslage:** Eine Spende ist für den Spender nicht lediglich rechtlich vorteilhaft. Ohne Einwilligung der Eltern ist sie unwirksam (§ 107 BGB), außer sie wird mit frei überlassenen Mitteln bewirkt (§ 110 BGB). Andernfalls droht eine Rückforderung (§ 812 BGB). Hinzu kommen Datenschutz bei Spenderdaten und der strenge Maßstab gegenüber Jugendlichen (§ 3 Abs. 4 UWG).
- **Maßnahmen:**
  1. Spendenaufrufe **nicht im Schülerbereich** anzeigen. Keine Benachrichtigungen an Schülerkonten. Keine Vorlagen, die Schüler zum Spenden auffordern.
  2. Bei Modell B eine Pflichtbestätigung „Ich bin mindestens 18 Jahre alt“ (Text E-SP-3), sofern der Anbieter das unterstützt.
  3. Bei Modell A ein Hinweis auf der Projektseite (Text E-SP-3).
  4. Ein Merkblatt für Vereine: Erkennbare Spenden Minderjähriger ohne Zustimmung der Eltern zurückzahlen.

### 5.4 Abgrenzung zur 30-%-Vergütung
| | Vergütung (Jahresvereinbarung) | Spende |
|---|---|---|
| Rechtsnatur | Entgelt für die Leistung des Vereins (Bekanntmachen) | freiwillige, unentgeltliche Zuwendung Dritter |
| Zahler | Edufy | Eltern, Öffentlichkeit, Unternehmen |
| Weg | Gutschrift von Edufy | Modell A oder B, nie über Edufy |
| Zuwendungsbestätigung | **nein** | ja, durch den Verein (T-002) |
| Wortwahl | „Vergütung“, „Beteiligung an den Einnahmen“ | „Spende“ |

- **Leitplanken:**
  - Getrennte Bezeichnungen, getrennte Anzeigen und getrennte Datenfelder.
  - Unternehmenszahlungen an Edufy nie „Spende“ nennen.
  - Keine Kopplung: Ein Unternehmen darf Matching-Spenden nicht als Teil oder als Bedingung seines Edufy-Vertrags zusagen. Sonst ist es keine Spende, sondern Sponsoring bzw. Entgelt, und die Steuerfragen klärt T-002.
- **§§ 331, 333 StGB:** Matching-Spenden von Unternehmen, die zugleich Edufy-Kunden sind und mit der Schulleitung zu tun haben, verstärken den Anschein. Deshalb Offenlegung und keine Gegenleistung der Schule. Die Zusammenhänge mit Frage 1 klärt der Anwalt.

### 5.5 Matching-Spenden (U-010)
- Die Zusage des Unternehmens ist eine verbindliche Erklärung **gegenüber dem Verein**. Das Unternehmen zahlt **direkt an den Verein**.
- Edufy zeigt nur den Stand an, den der Verein bestätigt hat.
- Die Werbeaussage „wird verdoppelt“ ist nur zulässig, wenn die Obergrenze, der verbleibende Betrag und die Regel bei nicht erreichtem Betrag sichtbar sind (§ 5 UWG, Text E-SP-2).
- Wird das Unternehmen sichtbar genannt, ist das eine Gegenleistung. Das führt zu Sponsoring (T-002) und berührt bei Schulprojekten das Landesrecht zu Werbung und Sponsoring.
- Keine Spenderdaten an das Unternehmen ohne Einwilligung.

### 5.6 Transparenz-Dashboard (F-018)
- **Spender:** keine Namen, nur Summen. Namen nur mit ausdrücklicher Einwilligung (Art. 6 Abs. 1 lit. a).
- **Unternehmen:** keine Beträge je Unternehmen ohne dessen Zustimmung (Geschäftsgeheimnis, Vertrag).
- **Vergütung:** Die Gesamtsumme ist zulässig. Achtung: Bei bekannten Preisen lässt sich daraus der Prozentsatz zurückrechnen. Das widerspricht der Entscheidung „öffentlich kein Prozentsatz“ nicht rechtlich, ist aber zu bedenken.
- **„Echtzeit“** erst mit tatsächlicher Datenanbindung versprechen. Bis dahin „vom Verein gepflegt, Stand: …“ (Text E-SP-4).
- **Verwendungsangaben** verantwortet der Verein. Edufy prüft sie nicht und sagt das auch.
- **Sichtbarkeit:** Zunächst nur für die Schulgemeinschaft (Link), nicht öffentlich indexiert.

---

## 6. Prüffeld 4 – F-017 Spenden und Eigenleistung für das Schulgebäude

**Risiko: mittel**

- **Grundsatz.** Das Gebäude gehört dem Schulträger, meist der Kommune. Ohne seine **vorherige schriftliche** Zustimmung oder seinen Auftrag passiert nichts. Diese Zustimmung trägt zugleich den Unfallschutz, die Haftung und die Bauabnahme.
- **Unfallversicherung von Eltern und Ehrenamtlichen:**
  - § 2 Abs. 1 Nr. 10 lit. a SGB VII versichert Ehrenamtliche, die für öffentlich-rechtliche Körperschaften tätig sind. Lit. b erfasst Ehrenamtliche privatrechtlicher Organisationen (z. B. Förderverein), die **im Auftrag oder mit ausdrücklicher Einwilligung** der Körperschaft handeln.
  - Das LSG München (Urt. v. 10.02.2021 – L 3 U 333/19) hat die positive Antwort einer Gemeinde auf die Anfrage eines Vereins, Renovierungsarbeiten durchzuführen, als ausreichende Zustimmung gewertet.
  - Die Rechtsprechung verlangt aber eine klar umrissene Aufgabe der Einrichtung (BSG, Urt. v. 05.12.2023 – B 2 U 10/21 R, laut DGUV-Auswertung).
  - **Empfehlung:** schriftliche Beauftragung oder Zustimmung des Schulträgers mit Beschreibung der Arbeiten, Meldung an die zuständige Unfallkasse vorab.
- **Haftpflicht:**
  - Schäden an Dritten oder am Gebäude: Vereinshaftpflicht des Fördervereins, ggf. die kommunale Haftpflichtdeckung für Ehrenamtliche im Auftrag der Kommune (**zu prüfen**).
  - Vorstände: § 31a BGB. Mitglieder: § 31b BGB.
- **Handwerksbetriebe:**
  - Unentgeltliche Leistungen sind als Auftrag (§ 662 BGB) oder Schenkung (§§ 516, 521, 524 BGB) einzuordnen. Ob die Haftung gemildert ist, ist umstritten.
  - Deshalb schriftliche Vereinbarung mit dem Schulträger: Leistungsumfang, Gewährleistung, Betriebshaftpflicht, Abnahme durch das Bauamt des Trägers.
  - Arbeiten mit Zulassungsbedarf, etwa Elektro- und Gasinstallation, Statik oder Brandschutz, nur durch Fachbetriebe, **nie durch Eltern**.
  - Erhält der Betrieb Sichtbarkeit als Gegenleistung, ist das Sponsoring (T-002) und berührt ggf. das Vergaberecht (Frage 64).
- **Annahme von Spenden durch Kommunen:**
  - Viele Länder regeln das im Kommunalrecht. **Beispiel BW, § 78 Abs. 4 GemO:** Die Gemeinde darf Spenden einwerben und annehmen. Einwerben und Entgegennahme von Angeboten sind dem Bürgermeister und seinen Beigeordneten vorbehalten. Über die Annahme entscheidet der Gemeinderat. Die Gemeinde erstellt jährlich einen Bericht mit Spendern, Zuwendungen und Zwecken für die Rechtsaufsicht.
  - Rheinland-Pfalz hat eine ähnliche Regelung nach dem Vorbild BW eingeführt (Landtagsdrucksache 2007, Norm **zu prüfen**).
  - Für die übrigen Länder gelten Gemeindeordnung oder Antikorruptions-Verwaltungsvorschriften (**zu prüfen**, Frage 63).
  - **Korruptionsprävention:** Spenden von Unternehmen, die Auftragnehmer der Kommune sind oder werden wollen, gelten als besonders heikel (§§ 331 ff. StGB). Der Leitfaden sollte deshalb raten, Spenden immer offen über die zuständigen Gremien laufen zu lassen.
- **Co-Finanzierung des Eigenanteils.** Förderbescheide enthalten regelmäßig Nebenbestimmungen. Danach kann die Förderung sinken, wenn zusätzliche Deckungsmittel hinzukommen (ANBest-Gk bzw. ANBest-P Nr. 2, Vorwissen, **zu prüfen**). Eine Spende des Vereins ersetzt den Eigenanteil der Kommune deshalb nicht automatisch. Vor jeder Zusage muss der Fördermittelgeber gefragt werden.
- **RDG.** Allgemeine Leitfäden ohne Bezug auf einen Einzelfall sind keine Rechtsdienstleistung (§ 2 Abs. 1 RDG; vgl. BGH I ZR 113/20, Vorwissen). Keine Einzelfallprüfung für Vereine anbieten.

**Leitplanken F-017:** Leitfäden als „allgemeine Information, ersetzt keine Beratung“ kennzeichnen. Der Anwalt prüft sie vor Veröffentlichung je Land. In jedem Modell steht der Schritt „schriftliche Zustimmung des Schulträgers einholen“ an erster Stelle. Checkliste: Unfallkasse, Haftpflicht, Abnahme. Förderprogramm-Übersichten nur mit Quelle und Stand.

---

## 7. Prüffeld 5 – KI- und Arbeitsmarkt-Einschätzungen (S-018, S-019)

**Risiko: gering** (Haftung, bei Kennzeichnung) · **mittel** (Nutzungsrechte, bis zur Klärung)

### 7.1 Haftung und Kennzeichnung
- **Vertragliche Haftung.** Für Auskünfte ohne besonderen Vertrag haftet Edufy grundsätzlich nicht (§ 675 Abs. 2 BGB). Das Risiko liegt im **Lauterkeitsrecht**. Das Angebot ist voraussichtlich eine geschäftliche Handlung (L-003, Frage 27). Deshalb dürfen Einschätzungen nicht als Tatsachen oder Prognosen erscheinen (§ 5 UWG), und für 12- bis 17-Jährige gilt der Maßstab des § 3 Abs. 4 UWG.
- **Kennzeichnung je Beruf:**
  - „Einschätzung“,
  - Quelle mit Datenstand (der IAB Job-Futuromat bildet nach eigener FAQ die **technischen Möglichkeiten 2022** ab),
  - Datum der Prüfung durch Edufy,
  - Änderungshistorie,
  - Klarstellung „Das ist keine Vorhersage, ob es den Beruf künftig noch gibt. Ob Tätigkeiten tatsächlich ersetzt werden, hängt von vielen Faktoren ab.“ Diese Einschränkung macht auch das IAB selbst.
- **Darstellung für Jugendliche:**
  - Ein Spektrum von „ergänzt“ bis „ersetzbar“ statt roter Warnfarben.
  - Immer zusammen mit dem Bedarf am Arbeitsmarkt (S-019).
  - Keine personalisierte „Risikobewertung“ aus Profil und Noten. Das wäre Profiling Minderjähriger (Art. 22, 25 DSGVO; Art. 28 DSA) und gehört zu Frage 17.
- **KI-Verordnung.** Erzeugt Edufy Texte mit KI und veröffentlicht sie, um die Öffentlichkeit über Angelegenheiten von öffentlichem Interesse zu informieren, besteht eine Offenlegungspflicht (Art. 50 Abs. 4 UAbs. 2 KI-VO). Ausnahme: Ein Mensch prüft den Text und trägt die redaktionelle Verantwortung. Art. 50 gilt seit dem 02.08.2026; der Digital Omnibus hat ihn nach Kanzleiquellen nicht verschoben (Primärquelle **zu prüfen**). **Empfehlung:** Freigabe durch einen Menschen (A-001) dokumentieren. Hochrisiko-KI nach Anhang III ist bei reinen Berufsinformationen nicht ersichtlich; bei personalisiertem Matching ist das neu zu prüfen.
- **Benachrichtigung bei gemerkten Berufen.** Sie ist eine Dienst-Mitteilung im Rahmen des Nutzungsvertrags, keine Werbung. Abschaltbar machen.

### 7.2 Nutzungsrechte
- **IAB Job-Futuromat:**
  - Die Seite nennt einen Abschnitt „Haftungsausschluss und Urheberrecht“. Den Wortlaut konnten wir nicht abrufen, weil die Domain in dieser Sitzung nicht erreichbar war.
  - Einzelne Werte sind als Tatsachen nicht urheberrechtlich geschützt. Wer aber systematisch alle rund 4.000 Berufe übernimmt (Scraping), greift in das Datenbankherstellerrecht ein (§§ 87a, 87b UrhG).
  - **Empfehlung:** vor der Nutzung eine **schriftliche Erlaubnis** des IAB einholen, mit Umfang, Quellenangabe und Aktualisierung. Alternativ die veröffentlichten Werte aus IAB-Kurzberichten mit Zitat und Quelle nutzen.
- **Statistik der BA:**
  - Wir haben zwei unterschiedliche Fassungen des Impressums gefunden.
  - Fassung 1: Daten und Tabellen, die die BA aufgrund ihrer gesetzlichen Pflicht veröffentlicht, dürfen **uneingeschränkt** verwendet, mit Quellenangabe weitergegeben und verbreitet werden. **Nicht verändern**; eigene Berechnungen kennzeichnen; online auf die Statistik-Startseite verlinken; Quelle „© Statistik der Bundesagentur für Arbeit“.
  - Fassung 2: Für die Nutzung von Produkten im urheberrechtlichen Sinn ist eine vorherige Genehmigung nötig.
  - **Eine „Datenlizenz Deutschland“ ist für die BA-Statistik nicht belegt.** Einzelne Datensätze auf GovData können sie tragen (**zu prüfen**).
  - **Empfehlung:** die aktuelle Fassung sichern und schriftlich bei der BA bestätigen lassen, dass die Nutzung in einer kommerziell finanzierten Plattform erlaubt ist. Engpassanalyse und Entgeltatlas getrennt prüfen.
  - Keine BA- oder IAB-Logos verwenden, keinen Anschein einer Kooperation erwecken.

---

## 8. Prüffeld 6 – UWG-Prüfung Vision und Mission (docs/VISION.md)

**Risiko: hoch** (aktuelle Fassung, extern) · **gering** (Ersetzungstexte, Abschnitt 10)

| Fundstelle | Aussage | Problem | Norm |
|---|---|---|---|
| VISION.md:8 | „Wir schließen die Finanzierungslücke an deutschen Schulen.“ | Ergebnisversprechen, nachprüfbar und nicht einlösbar. Der bestimmte Artikel unterstellt eine definierte, bezifferte Lücke. Zusammen mit dem KfW-Beleg (67,8 Mrd. € Gebäude) entsteht der Eindruck, Edufy schließe diese Lücke. | § 5 Abs. 1, 2 Nr. 1 UWG |
| VISION.md:11–12 | „Jede Orientierung … und jeder Kontakt … bringt Geld in die Schulkasse.“ | (1) Pilot: kein Geld. (2) Geld nur aus Unternehmensverträgen, nicht pro Nutzung oder Kontakt. (3) Empfänger ist der Förderverein, nicht die Schule. (4) Der Satz setzt Kinder als Hebel ein („nutz Edufy für deine Schule“): Druck auf Jugendliche, und Schulen werden angeregt, die Nutzung zu fördern. Das verschärft die Fragen 1 und 2 (§ 331 StGB, Schulrecht). (5) Er weckt den Eindruck, die Nutzung durch Schüler werde zu Geld gemacht, und schwächt damit die Aussage „Wir verkaufen keine Daten“. | §§ 3 Abs. 4, 4a, 5 UWG; Art. 25 DSA |
| VISION.md:22–27 | KfW-Beleg | Die Zahl ist richtig zitiert: 67,84 Mrd. € = 31,4 % von 215,7 Mrd. €, wahrgenommener Rückstand, Befragung Januar bis März 2025, Veröffentlichung 01.07.2025. Sie betrifft aber **Gebäude und Schulträger**. Das **KfW-Kommunalpanel 2026** ist erschienen (Gesamtrückstand laut Presse rund 231 Mrd. €); den Schulwert 2026 haben wir nicht verifiziert. Die Werte 2024 (54,8) und 2023 (45,6) haben wir ebenfalls nicht verifiziert. | § 5 UWG (Aktualität, Zusammenhang) |

- **Verwendung des KfW-Belegs:** **Nicht** als Beleg für Edufys Nutzen. **Wenn überhaupt**, dann nur im Kontext von F-017 (Gebäude), mit „wahrgenommen“, Erhebungszeitraum, aktueller Ausgabe und dem Satz, dass Edufy diese Lücke nicht schließen kann (Text E-V-3).
- **Leitplanke „keine Schuldzuweisung“:** wird eingehalten.

---

## 9. Prüffeld 7 – Praktikumsbörse und Jugendarbeitsschutz (U-009)

**Risiko: mittel**

- **Begriffe:** Kind ist, wer noch nicht 15 ist. Jugendliche, die der Vollzeitschulpflicht unterliegen, gelten als Kinder (§ 2 JArbSchG). Die Dauer der Vollzeitschulpflicht ist Landesrecht (z. B. 9 Jahre Bayern, 10 Schuljahre Brandenburg).
- **Beschäftigung von Kindern ist verboten** (§ 5 Abs. 1). Ausnahmen:
  - **Betriebspraktikum während der Vollzeitschulpflicht** (§ 5 Abs. 2 Nr. 2): das schulische Praktikum. Es gelten § 7 S. 1 Nr. 2 und §§ 9–46 entsprechend, außerdem ist eine Gefährdungsbeurteilung nötig.
  - Kinder **ab 13** mit Einwilligung der Sorgeberechtigten: nur leichte und geeignete Tätigkeiten, höchstens 2 Stunden täglich (§ 5 Abs. 3, KindArbSchV; Umfang **zu prüfen**).
  - Vollzeitschulpflichtige **Jugendliche ab 15**: in den Schulferien höchstens 4 Wochen im Kalenderjahr (§ 5 Abs. 4).
- **Folgen:**
  - Ein **selbst organisiertes Ferienpraktikum mit Tätigkeit** ist für unter 15-Jährige grundsätzlich unzulässig. So die Gewerbeaufsicht Bayern für Schnupperlehren in den Ferien, die nicht die Schule veranstaltet.
  - Ein **reiner Informationsbesuch** (Betriebsbesichtigung, Zuschauen ohne Mitarbeit) fällt nicht unter das JArbSchG.
  - Für 12- bis 14-Jährige taugen also nur schulische Praktika oder echte Informationsbesuche.
- **Weitere Pflichten liegen beim Unternehmen**, nicht bei Edufy: Arbeitszeit, Pausen, Beschäftigungsverbote für gefährliche Arbeiten, Unterweisung (§§ 8 ff., 22 ff., 29 JArbSchG).
- **Mindestlohn:** entfällt für Pflichtpraktika und für unter 18-Jährige ohne Berufsabschluss (§ 22 Abs. 1, 2 MiLoG, **zu prüfen**).
- **Unfallversicherung:** Beim schulischen Praktikum über die Schülerunfallversicherung (§ 2 Abs. 1 Nr. 8 lit. b SGB VII), sonst über die Berufsgenossenschaft des Betriebs (**zu prüfen**).

**Leitplanken U-009:**
- Pflichtfelder: **Angebotsart** (schulisches Betriebspraktikum / freiwilliges Ferienpraktikum ab 15 / Informationstag ohne Mitarbeit), **Mindestalter**, Zeitraum, tägliche Stunden.
- Edufy zeigt Angebote nur passenden Altersgruppen. Freiwillige Praktika mit Tätigkeit werden unter 15 nicht angezeigt.
- Hinweis an Unternehmen: Verantwortung für das JArbSchG (bereits in den Pilotbedingungen § 8 Abs. 3, Frage 44).
- Edufy schreibt nicht, dass ein Angebot „geprüft“ oder „JArbSchG-konform“ sei.
- Bewerbung und Kontakt bleiben an S-008 gebunden.
- Pflichtpraktika je Land und Schulform nur mit Quellen.

---

## 10. Ersetzungstexte (direkt übernehmbar nach Freigabe)

**E-V-1 · Vision (ersetzt VISION.md:8)**
> „Wir wollen, dass Schulen mehr von dem bekommen, was ihre Schülerinnen und Schüler brauchen – und leisten dazu unseren Beitrag.“

**E-V-2 · Mission (ersetzt VISION.md:11–12)**
> „Edufy bringt Schülerinnen und Schüler, Fördervereine und regionale Unternehmen zusammen. Schülerinnen und Schüler finden bei uns kostenlos Orientierung für Ausbildung, Studium und Beruf. Unternehmen zahlen – nach einer kostenlosen Pilotphase – für ihren Auftritt auf Edufy, und ein Teil dieser Einnahmen geht an den Förderverein der jeweiligen Schule.“
> (Nicht verwenden: „Schulkasse“, „jeder Klick/jede Orientierung bringt Geld“, „Spende“ für Unternehmenszahlungen, Prozentsatz.)

**E-V-3 · KfW-Kontext (nur bei F-017, nicht als Beleg für Edufy)**
> „Die Kommunen schätzen den Investitionsrückstand bei Schulgebäuden auf rund [Wert] Mrd. Euro (KfW-Kommunalpanel [Jahr], wahrgenommener Investitionsrückstand, Befragung [Zeitraum]). Für Bau und Sanierung sind die Schulträger zuständig. Fördervereine können hier nur ergänzend helfen – und nur mit Zustimmung des Schulträgers.“

**E-SM-1 · Kennzeichnung, wenn ein Vereinspost Edufy bewirbt**
> „Werbung: Unser Förderverein arbeitet mit Edufy zusammen und erhält dafür eine Vergütung.“

**E-SM-2 · Pflichtbestätigung vor dem Export eines Bildes mit Personen**
> „Auf diesem Bild sind Personen erkennbar. Ich bestätige: Für alle erkennbaren Personen liegt eine schriftliche Einwilligung für diese Veröffentlichung vor – bei Minderjährigen von den Sorgeberechtigten und ab 14 Jahren zusätzlich vom Kind selbst. Unser Verein bewahrt die Einwilligungen auf. Namen von Kindern veröffentlichen wir nicht.“

**E-SP-1 · Projektseite, Modell A**
> „Spenden gehen direkt auf das Konto des [Vereinsname] e. V. Edufy nimmt kein Geld entgegen und erhält keinen Anteil an Ihrer Spende. Zuwendungsbestätigungen stellt der Verein aus. Der Spendenstand wird vom Verein gepflegt (Stand: [Datum]).“

**E-SP-2 · Matching-Hinweis**
> „[Unternehmen] hat dem Verein zugesagt, Spenden für dieses Projekt bis zu insgesamt [Betrag] € zu verdoppeln. Davon sind noch [Betrag] € offen (Stand: [Datum], vom Verein bestätigt). [Regel, falls das Projektziel nicht erreicht wird.]“

**E-SP-3 · Volljährigkeit**
> „Spenden über diese Seite sind nur für Erwachsene (ab 18 Jahren) vorgesehen.“

**E-SP-4 · Transparenz-Dashboard**
> „Die Angaben pflegt der Förderverein selbst; Edufy prüft sie nicht. Spenden und die Vergütung aus der Zusammenarbeit mit Edufy werden getrennt ausgewiesen. Die Vergütung ist keine Spende.“

**E-KI-1 · Kennzeichnung S-018 (je Beruf)**
> „Einschätzung, keine Vorhersage: Wie stark Tätigkeiten in diesem Beruf heute technisch durch Computer oder KI übernommen werden könnten. Quelle: [Quelle, Datenstand]. Von Edufy geprüft am [Datum]; frühere Einschätzung: [Wert, Datum]. Ob Tätigkeiten tatsächlich ersetzt werden, hängt von vielen Faktoren ab – oft verändern sich Berufe, statt zu verschwinden.“

**E-AM-1 · Quellenzeile S-019**
> „Quelle: © Statistik der Bundesagentur für Arbeit, [Produkt], Stand [Monat/Jahr]; eigene Berechnungen von Edufy sind gekennzeichnet. [Link zur Statistik der BA]“ (Wortlaut nach Bestätigung der BA anpassen.)

---

## 11. Offene Punkte (intern, für den PM)

1. Entscheidung zum Zahlungsmodell (BACKLOG.md:143): **Empfehlung A zum Start, B als Option.** C nur nach Anwaltsantwort zu Frage 58. D ausgeschlossen.
2. Entscheidung Gebühr auf Spenden: Empfehlung **nein** (5.2).
3. Einwilligungsvorlage Fotos (KUG/DSGVO) durch den Anwalt erstellen lassen. Edufy stellt sie den Vereinen nur bereit.
4. Lizenzanfragen an IAB und BA stellen (A-001). Bis zu den Antworten keine Daten in `data/` übernehmen.
5. `docs/ZAHLEN-PRUEFEN.md`: KfW-Eintrag auf das Kommunalpanel 2026 aktualisieren. Werte 2023 und 2024 an der Quelle prüfen.
6. K-002 nur mit den Leitplanken aus Abschnitt 12 beginnen.
7. T-002 (Steuer): Sponsoring bei Matching, Spenden an den Schulträger, Zuwendungsbestätigungen. Die Schnittstellen zu 5.4 und 5.5 abstimmen.
8. U-009: Mindestalter-Logik mit der Entscheidung M-1 (Mindestalter 12) abstimmen.

---

## 12. Leitplanken für Marketing (K-002) – Zusammenfassung

1. **Vision/Mission** nur in der Fassung E-V-1 und E-V-2 oder einer gleichwertigen. Keine Ergebnisversprechen („schließen die Lücke“), keine Aussagen „jede Nutzung bringt Geld“, nie „Schulkasse“.
2. **Kein Prozentsatz** öffentlich. **Vergütung ist keine Spende**, Spenden sind keine Vergütung. Die Begriffe werden nie vermischt.
3. **Zahlen nur mit Quelle, Erhebungszeitraum und aktueller Ausgabe.** Den KfW-Wert nur im Gebäude-Kontext und mit Einschränkung verwenden (E-V-3).
4. **Keine Ansprache von Kindern und Jugendlichen zum Spenden** und kein „Hilf deiner Schule, indem du Edufy nutzt“.
5. **Fotos:** standardmäßig keine erkennbaren Kinder. Sonst doppelte Einwilligung ab 14. Nie Name und Foto zusammen.
6. **Werbekennzeichnung**, wenn Vereine Edufy bewerben (E-SM-1).
7. **Keine Social-Plugins und keine eingebetteten Posts** auf Edufy-Seiten, nur einfache Links.
8. **Matching** nur mit Obergrenze, Restbetrag und Stand (E-SP-2).
9. **KI- und Arbeitsmarkt-Inhalte** immer als „Einschätzung“ mit Quelle und Datum kennzeichnen, ohne Angstbotschaften. Keine Logos von BA oder IAB.
10. **Keine Schuldzuweisung** an Staat, Kommunen oder Kultusministerien. Keine Aussagen zur Zulässigkeit in allen Bundesländern.
11. Alles bleibt intern, bis die GmbH gegründet ist und Marcus die Funktion freigegeben hat (kein öffentlicher Livegang).

---

## 13. Ampel je Funktion

| Funktion | Ampel | Bedingung für Gelb oder Grün |
|---|---|---|
| G-013 Social Media, Stufe 1 (Vorlagen und Teilen-Links) | **Gelb** | Leitplanken 3.5, Einwilligungsvorlage, Kennzeichnung E-SM-1 |
| G-013 Social Media, Stufe 2 (API) | **Rot** | nicht empfohlen; frühestens nach AV-Konzept, Meta-Prüfung und Anwalt (Frage 53) |
| F-016 Spendentool, Modell A (Direktüberweisung) | **Gelb** (nahe Grün) | IBAN-Schutz, Ausschluss Minderjähriger, Antwort auf Frage 61 (Sammlungsgesetze) |
| F-016 Spendentool, Modell B (Anbieter, Verein als Händler) | **Gelb** | Anbieterprüfung, § 25 TDDDG beim Einbinden |
| F-016 Modell C (Plattformmodell mit Gebühr) | **Gelb/Rot** | erst nach Frage 58 |
| F-016/U-010 Modell D (Geld über Edufy) | **Rot** | nur mit BaFin-Erlaubnis; nicht verfolgen |
| U-010 Matching-Spenden | **Gelb** | Zahlung direkt an den Verein, E-SP-2, T-002 (Sponsoring), Frage 60 |
| F-018 Transparenz-Dashboard | **Gelb** | manuell gepflegt, keine Spendernamen und keine Unternehmensbeträge, E-SP-4 |
| F-017 Leitfäden Schulgebäude | **Gelb** | länderspezifische Prüfung durch den Anwalt, Zustimmung des Schulträgers als Schritt 1 |
| S-018 KI-Zukunftsfähigkeit | **Gelb** | IAB-Erlaubnis, E-KI-1, menschliche Freigabe |
| S-019 Arbeitsmarkt-Statistiken | **Gelb** (Grün nach BA-Bestätigung) | schriftliche Bestätigung der BA, E-AM-1 |
| U-009 Praktikumsbörse | **Gelb** | Angebotsart und Mindestalter als Pflichtfelder, Altersfilter, S-008 |
| Vision/Mission (heutige Fassung) | **Rot** | – |
| Vision/Mission (E-V-1/E-V-2) | **Grün** (nach Anwalt, Frage 67) | – |

---

## 14. Fragenkatalog für den Anwalt (Fortsetzung, Fragen 50–74)

### Social Media und Fotos
- **Frage 50 – Fanpage des Vereins (Art. 26 DSGVO, EuGH C-210/16, VG Köln 13 K 1419/23):** Wie ist die Lage für einen Förderverein mit Facebook- oder Instagram-Seite nach der Entscheidung des VG Köln und dem noch laufenden Rechtsmittel? Genügen Datenschutzhinweis, Verweis auf die Vereinbarung nach Art. 26 und Verzicht auf Insights? *Vorläufig: vertretbar, kein Nachweis der vollständigen Rechtmäßigkeit möglich.*
- **Frage 51 – Edufys Rolle (Art. 4 Nr. 7, 26, 28 DSGVO):** Ist Edufy weder gemeinsam Verantwortlicher noch Auftragsverarbeiter, wenn es nur Vorlagen im Browser erzeugt und einfache Teilen-Links anbietet? *Vorläufig: ja.*
- **Frage 52 – Werbekennzeichnung (§ 5a Abs. 4 UWG, § 6 DDG):** Sind Posts eines Vereins, der von Edufy vergütet wird, über Edufy kennzeichnungspflichtig? Genügt E-SM-1? Gilt das auch für Spendenposts mit Link auf die Edufy-Projektseite? *Vorläufig: ja für Posts, die Edufy bewerben; nein für reine Spendenposts ohne Edufy-Werbung.*
- **Frage 53 – API-Anbindung:** Welche Pflichten träfen Edufy bei einer Anbindung über Plattform-APIs (AV-Vertrag, Token-Sicherheit, Drittland, Plattformbedingungen)? Gibt es Haftungsrisiken gegenüber der Plattform?
- **Frage 54 – Einwilligung Fotos (§§ 22 f. KUG, Art. 6, 7, 8, 85 DSGVO, § 1687 BGB):** Bestätigen Sie die Altersgrenze: Eltern unter 14, ab 14 zusätzlich das Kind, bis 18? Braucht es beide sorgeberechtigten Elternteile? Bitte um eine Mustereinwilligung für Vereine (Plattformen, Widerruf, Grenzen der Löschung).
- **Frage 55 – Schulbezug:** Welche landesrechtlichen Grenzen gelten für Vereine bei Fotos aus Schulveranstaltungen, bei Schulname und Schullogo und beim Teilen über Schulkanäle? Gibt es Länder, in denen der Verein für Social-Media-Aktivitäten mit Schulbezug eine Genehmigung braucht?

### Spenden
- **Frage 56 – ZAG, Modell A:** Bestätigen Sie, dass die bloße Anzeige von Vereins-IBAN und GiroCode sowie ein manuell gepflegter Spendenstand kein Zahlungsdienst ist?
- **Frage 57 – ZAG, Modell B:** Ist Edufy erlaubnisfrei, wenn der Verein selbst Vertragspartner eines lizenzierten Zahlungs- bzw. Spendendienstleisters ist und Edufy dessen Formular nur einbindet?
- **Frage 58 – ZAG, Modell C:** Unter welchen Bedingungen erbringt eine Plattform in einem Connect- oder Marktplatzmodell eines lizenzierten Anbieters (Verein als Unterkonto, ggf. Plattformgebühr) selbst Zahlungsdienste? Spielt die Steuerung der Auszahlungen eine Rolle? Welche Folgen hat die PSD3/PSR?
- **Frage 59 – Minderjährige Spender (§§ 107, 110 BGB):** Genügen der Ausschluss im Schülerbereich, der Volljährigkeitshinweis und das Merkblatt? Wer trägt das Rückforderungsrisiko?
- **Frage 60 – Matching (§ 5 UWG; § 333 StGB):** Ist E-SP-2 ausreichend? Wie ist die Zusage des Unternehmens zivilrechtlich zu gestalten (bedingte Schenkung)? Besteht ein Risiko nach § 333 StGB, wenn das Unternehmen zugleich Edufy-Kunde ist und das Projekt der Schule dient?
- **Frage 61 – Sammlungsrecht:** Gelten die Sammlungsgesetze (RLP, Sachsen, ggf. weitere) für Online-Spendenaufrufe eines Fördervereins? Wie ist der Stand?
- **Frage 62 – Transparenz-Dashboard:** Welche Angaben sind ohne Einwilligung zulässig (Summen, Unternehmensnamen, Vergütungssumme)? Bestehen Bedenken, wenn sich der Prozentsatz aus öffentlichen Angaben zurückrechnen lässt?

### Schulgebäude
- **Frage 63 – Annahme von Spenden durch Kommunen:** Bitte eine Übersicht je Land über die Regelungen zu Spenden an Kommunen bzw. Schulträger (Gemeindeordnung, Verwaltungsvorschriften; BW § 78 Abs. 4 GemO als Referenz) und zur Rolle der Schulleitung.
- **Frage 64 – Vergabe- und Haushaltsrecht:** Wird Sponsoring durch Sach- oder Bauleistungen gegen Sichtbarkeit (Name an der Mensa) zum öffentlichen Auftrag? Welche Folgen hat eine Co-Finanzierung des Eigenanteils für Fördermittel (ANBest-Gk/ANBest-P)?
- **Frage 65 – Unfallschutz und Haftung bei Eigenleistung (§ 2 Abs. 1 Nr. 10 SGB VII, §§ 31a, 31b, 521, 662 BGB):** Welche Form der Zustimmung des Schulträgers sichert den Unfallschutz? Welche Haftung trifft Eltern, Verein und Handwerksbetriebe? Welche Versicherungen sollte der Leitfaden empfehlen?
- **Frage 66 – RDG und Haftung für Leitfäden:** Bestätigen Sie, dass allgemeine Leitfäden keine Rechtsdienstleistung sind? Welche Hinweise begrenzen die Haftung bei Fehlern?

### Vision, KI, Arbeitsmarkt
- **Frage 67 – Vision/Mission (§§ 3 Abs. 4, 4a, 5 UWG):** Sind E-V-1 und E-V-2 unbedenklich, insbesondere „ein Teil dieser Einnahmen geht an den Förderverein“ ohne Prozentsatz?
- **Frage 68 – KfW-Beleg:** Ist die Verwendung nach E-V-3 zulässig? Muss stets die neueste Ausgabe genannt werden?
- **Frage 69 – KI-Einschätzungen (§ 5 UWG, § 3 Abs. 4 UWG, Art. 50 KI-VO):** Genügt E-KI-1? Ist Art. 50 Abs. 4 anwendbar, wenn eine Person bei Edufy die Texte prüft und freigibt?
- **Frage 70 – Nutzungsrechte IAB:** Welche Nutzung der Werte des Job-Futuromat ist ohne Erlaubnis zulässig (Zitat, Einzelwerte, §§ 87a ff. UrhG)?
- **Frage 71 – Nutzungsrechte BA:** Wie sind die widersprüchlichen Nutzungshinweise der Statistik der BA zu bewerten? Ist § 5 UrhG (amtliche Werke) einschlägig?

### Praktikumsbörse
- **Frage 72 – JArbSchG (§§ 2, 5 JArbSchG, KindArbSchV):** Ist die Einteilung „schulisches Betriebspraktikum / freiwilliges Ferienpraktikum ab 15 / Informationstag ohne Mitarbeit“ tragfähig? Wo liegt die Grenze zwischen Informationsbesuch und Beschäftigung?
- **Frage 73 – Plattformhaftung:** Entsteht durch Altersfilter und Pflichtfelder ein Anschein, Edufy prüfe die Angebote auf das JArbSchG (vgl. Frage 44)? Wie ist das zu formulieren?
- **Frage 74 – Mindestlohn und Versicherung:** Bitte kurze Bestätigung zu § 22 MiLoG bei Schülerpraktika und zur Unfallversicherung bei freiwilligen Praktika.

---

## 15. Quellen

Abruf am 2026-12-07 über die Websuche. `job-futuromat.iab.de` war nicht erreichbar (Domain in der Sitzung nicht freigegeben). Angaben aus Vorwissen sind im Text als „zu prüfen“ markiert.

**Rechtsprechung**
- EuGH, Urt. v. 05.06.2018 – C-210/16 (Wirtschaftsakademie):
  - https://curia.europa.eu/jcms/jcms/a1_1092396/it
  - https://datenschutzzentrum.de/uploads/facebook/20180605_EuGH-Urteil_TRA-DOC-DE-ARRET-C-0210-2016-201803827-05S01-1.pdf
  - https://www.beck-aktuell.de/heute-im-recht/rechtsprechung/eugh-betreiber-fanpage-haftet-gemeinsam-mit-facebook-fuer-datenverarbeitung-2018-06-05
- EuGH, Urt. v. 29.07.2019 – C-40/17 (Fashion ID):
  - https://www.thomashelbing.com/en/wissen/dsgvo-hub/rechtsprechung/1.4.13-eugh-fashion-id
  - https://www.heuking.de/de/news-events/newsletter-fachbeitraege/artikel/urteil-des-eugh-zum-facebook-like-button-ein-neues-kapitel-der-gemeinsamen-verantwortlichkeit.html
- VG Köln, 13 K 1419/23 (Juli 2025, nicht rechtskräftig):
  - https://www.lto.de/recht/nachrichten/n/13k141923-vg-koeln-bfdi-facebook-bpa-meta
  - https://www.beck-aktuell.de/heute-im-recht/rechtsprechung/vg-koeln-13k141923-bundesregierung-facebook-fanpage-betrieb-cookie-2025-07-22
  - https://www.bfdi.bund.de/SharedDocs/Pressemitteilungen/EN/2025/12_Fanpage-appeals.html
- LSG München, Urt. v. 10.02.2021 – L 3 U 333/19: https://www.gesetze-bayern.de/Content/Pdf/Y-300-Z-BECKRS-B-2021-N-3522
- BSG, Urt. v. 05.12.2023 – B 2 U 10/21 R (laut DGUV-Auswertung): https://dguv.de/uv-recht/2024/06_2024/06_2024_02.pdf

**Aufsichtsbehörden und Behörden**
- DSK-Beschluss Facebook-Fanpages (23.03.2022) und FAQ (Stand 21.11.2022):
  - https://www.datenschutzkonferenz-online.de/media/dskb/DSK_Beschluss_Facebook_Fanpages.pdf
  - https://www.datenschutzkonferenz-online.de/media/oh/20221121_oh_Fanpages_FAQ_Stand2022_11_21.pdf
- BayLDA, FAQ Bilder und Verein: https://www.lda.bayern.de/media/FAQ_Bilder_und_Verein.pdf
- LfDI BW, FAQ Fotos für Vereine: https://www.baden-wuerttemberg.datenschutz.de/wp-content/uploads/2018/09/FAQ-Ver%C3%B6ffentlichung-von-Fotos-speziell-f%C3%BCr-Vereine.pdf
- Wissenschaftlicher Dienst des Bundestags, WD 10-038-18: https://www.bundestag.de/resource/blob/591824/WD-10-038-18-pdf.pdf
- Schulische Fotos:
  - LfD Niedersachsen: https://lfd.niedersachsen.de/download/153680
  - LfDI RLP: https://datenschutz87.typo3web03.rlp.de/fileadmin/lfdi/Dokumente/Publikationen/flyer-schulischer-datenschutz.pdf
  - LfD Sachsen-Anhalt: https://datenschutz.sachsen-anhalt.de/fileadmin/Bibliothek/Landesaemter/LfD/Informationen/Hinweise/Fotografieren_bei_Schulveranstaltungen.pdf
- BaFin:
  - Zulassungspflichtige Zahlungsdienste: https://bafin.de/EN/Aufsicht/ZahlungsdienstePSD2/ZulassungspflichtigeZahlungsdienste/ZulassungspflichtigeZahlungsdienste_node_en.html
  - Crowdfunding (2012): https://www.bafin.de/ref/19619482
- Bundesbank, Zahlungsinstitute: https://www.bundesbank.de/de/aufgaben/finanzaufsicht/einzelaspekte/zahlungsinstitute-und-e-geld-institute-598334
- Finanztransfergeschäft (Kanzleiauswertung): https://www.rosepartner.de/finanztransfergeschaeft-zag-anwalt.html
- Gewerbeaufsicht Bayern, Kinder- und Jugendarbeitsschutz: https://www.gewerbeaufsicht.bayern.de/arbeitsschutz/sozialer_arbeitsschutz/kinder_jugendarbeitsschutz/index.htm
- Statistik der BA, Impressum und Nutzungsbedingungen: https://statistik.arbeitsagentur.de/DE/Home/Service/Impressum/impressum_node.html
- IAB Job-Futuromat:
  - Rechtliche Hinweise (nicht abrufbar): https://job-futuromat.iab.de/en/legal-notices.html
  - FAQ: https://job-futuromat.iab.de/en/faq.html
  - IHK Hannover: https://www.ihk.de/hannover/hauptnavigation/ausbildung-und-weiterbildung/fachkraefte/aktuell-fachkraefte/iab-job-futuromat-zeigt-automatisierbarkeit-der-berufe-7064602

**Normen und Daten**
- JArbSchG § 5: https://www.gesetze-im-internet.de/jarbschg/__5.html
- GemO BW § 78: https://lxgesetze.de/gemo/78 (Sekundärquelle, amtlichen Text prüfen)
- Landtag RLP 2007, Spendenregelung nach dem Vorbild BW: https://landtag-rlp.de/files/pdf1/2007-08-22-innena-rechtliche_pruefung_der_regelungen_des_gesetzesentwurfs_landesgesetz_zur_aenderung.pdf
- Sammlungsgesetze:
  - Sachsen: https://revosax.sachsen.de/vorschrift/3523-SaechsSammlG
  - RLP: https://www.iww.de/sb/archiv/der-praktische-fall-rheinland-pfaelzische-sammlungsgesetz-schuetzt-spender-vor-unlauteren-sammlungen-f26333
- KfW-Kommunalpanel 2025:
  - Pressemitteilung: https://www.kfw.de/%C3%9Cber-die-KfW/Newsroom/Aktuelles/Pressemitteilungen-Details_855680.html
  - Präsentation: https://www.kfw.de/PDF/Download-Center/Konzernthemen/Research/PDF-Dokumente-KfW-Kommunalpanel/Präsentation-KfW-Kommunalpanel-2025.pdf
  - Panel 2026 (Presse): https://www.dbb.de/fileadmin/user_upload/dbb/epaper/2026/dbb_magazin_26_10/16/
- KI-VO Art. 50 / Digital Omnibus (Kanzleiquellen, Primärquelle prüfen):
  - https://www.goodwinlaw.com/en/insights/publications/2026/08/alerts-technology-dpc-eu-ai-act-transparency-obligations-now-in-force
  - https://usercentrics.com/knowledge-hub/eu-ai-act-high-risk-delay-article-50-transparency-consent/
- Meta Instagram Content Publishing und App Review:
  - https://developers.facebook.com/docs/instagram-platform/content-publishing/
  - https://developers.facebook.com/docs/instagram-platform/app-review

**Normen (Vorwissen, Wortlaut zu prüfen):** UWG §§ 3, 4a, 5, 5a, Anhang Nr. 28; DDG § 6; MStV § 22; DSGVO Art. 4, 6, 7, 8, 13, 17, 22, 25, 26, 28, 32, 44 ff., 85; TDDDG § 25; KUG §§ 22, 23; BGB §§ 31a, 31b, 107, 110, 516, 521, 524, 662, 675, 812, 1687; UrhG §§ 5, 31, 72, 87a, 87b; ZAG §§ 1, 2, 10, 63; SGB VII § 2; JArbSchG §§ 2, 5, 7, 8 ff., 22 ff., 29; MiLoG § 22; StGB §§ 331, 333; RDG § 2; DSA Art. 25, 28; KI-VO Art. 50.

**Interne Grundlagen:** `docs/VISION.md`, `docs/BACKLOG.md`, L-001 bis L-004, `docs/legal/2026-11-25-anwalts-briefing.md`, `docs/legal/vertraege/`.
