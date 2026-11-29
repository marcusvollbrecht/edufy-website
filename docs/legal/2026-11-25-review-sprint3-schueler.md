# L-003 – Rechtliche Vorprüfung Sprint 3: Schülerbereich (S-002, S-003, S-004)

> **Vorprüfung durch KI – keine Rechtsberatung, Bestätigung durch Rechtsanwalt erforderlich.**
> Erstellt von edufy-legal am 2026-11-25. Das ist keine Rechtsdienstleistung im Sinne des RDG, sondern eine strukturierte Vorarbeit für die anwaltliche Prüfung.
> Geprüfter Stand: Arbeitsverzeichnis vom 2026-11-25 nach den CHANGELOG-Einträgen S-002, S-003, S-004. Geprüft wurden:
> - Schülerkonto: `supabase_setup.sql`, `supabase/functions/schueler-eltern-freigabe/index.ts`, `registrierung-schueler.html`, `eltern-freigabe.html`, `dashboard-schueler.html`
> - Inhalte: `berufe.html`, `studium.html`, `foerderungen.html`, `navigator.html`, `data/*.json`, `docs/content/QUELLEN.md`
> - Datenschutzerklärung: `datenschutz.html`
>
> Grundlagen: `docs/BACKLOG.md` (Entscheidungen Runde 1 und 2, „Schülerkonten und Content pilotkritisch“, bis zur GmbH nur interne Tests), L-001 (`docs/legal/2026-11-25-vorpruefung-landingpage-und-onboarding.md`), L-002 (`docs/legal/2026-11-25-review-sprint2.md`), Anwalts-Briefing (`docs/legal/2026-11-25-anwalts-briefing.md`, Fragen 1–18). Zeilenangaben beziehen sich auf den geprüften Stand. Code habe ich nicht geändert.

---

## 1. Kurzfazit

1. **Für den internen Test mit Testdaten ist alles freigegeben.** Für den Pilot mit echten Schülerinnen und Schülern ist der Schülerbereich **noch nicht** freigegeben. Es fehlen vor allem: Nutzungsbedingungen, eine vollständige Datenschutzerklärung, AV-Verträge (auch mit dem Mail-Anbieter), die DSFA und die Antworten des Anwalts zu den Briefing-Fragen 3–5 und den neuen Fragen 19–30.
2. **Das technische Konzept des Eltern-Verfahrens ist datenschutzfreundlich gebaut.** Positiv sind: Nur der Token-Hash wird gespeichert, keine IP-Adresse als Nachweis, Rate-Limit, 14-Tage-Frist, Widerruf über den Link, die Behandlung ersetzter Links, die Anzeige der Kinderdaten für die Eltern und das Mindestalter serverseitig. Für das Konto **in seinem heutigen Umfang** halte ich das Verfahren für „angemessene Anstrengungen“ im Sinne von Art. 8 Abs. 2 DSGVO (Risiko niedrig bis mittel). **Für die spätere Kontaktaufnahme zu Unternehmen reicht es allein nicht** (Antwort 3.1).
3. **Der wichtigste inhaltliche Befund (hoch):** Der Freigabetext lässt die Eltern einer **künftigen, noch nicht beschriebenen Kontaktfunktion** zustimmen („darf später auch selbst Kontakt zu Unternehmen aufnehmen … in Vorbereitung“). Eine solche Vorab-Zustimmung ist nicht „bestimmt“ und nicht „informiert“ (Art. 4 Nr. 11, Art. 7 DSGVO). Gerade auf ihr sollte aber die zentrale Schutzentscheidung ruhen: U16 nur mit Eltern-Freigabe. **Empfehlung:** Die Eltern geben jetzt nur das Konto frei. Für die Kontaktfunktion holen wir später eine eigene Freigabe ein (Entscheidungsvorlage M-3, Ersetzungstexte E-SK-1/E-SK-2).
4. **Weitere Korrekturen im Eltern-Verfahren:**
   - Die Mail an die Eltern enthält die Pflichtinformationen nach Art. 14 DSGVO nicht. Die Eltern-Adresse stammt vom Kind.
   - Ein Widerruf der Eltern schränkt ein Konto auch dann wieder ein, wenn das Kind schon 16 ist.
   - Der Lösch-Link gilt unbegrenzt, auch für ersetzte, also möglicherweise falsch adressierte Links.
   - Wartende und abgelehnte Konten bleiben unbegrenzt bestehen.
   - Die Löschkaskade löscht auch den Nachweis der Freigabe.
   - Nach einer Ablehnung kann das Kind die Anfrage an eine andere Adresse umleiten.
5. **Inhalte:** Weil das „geprueft“-Gate greift, wird derzeit **keine einzige ungeprüfte Zahl angezeigt**. Das ist gut. Aber:
   - Die Felder `hinweis_oeffentlich` werden auf **keiner** Seite ausgegeben. Damit fehlen die Pflichthinweise (Tarifbereich, Mindestausbildungsvergütung, „keine Beratung“).
   - Die Friseur-Werte (623/723/857 €) liegen **unter der gesetzlichen Mindestausbildungsvergütung** (Beginn 2026: 724/854/977 €; Beginn 2027: 764/902/1.031 €). Anzeigen darf man sie nur mit einem ausdrücklichen Hinweis auf den Tarifvorrang (§ 17 Abs. 3 BBiG).
   - Der Button „Zur offiziellen Stelle“ führt bei den Meisterprämien zu einer Fachzeitschrift und beim Wohngeld zum Gesetzestext.
   - Voraussetzungen und Selbstcheck werden angezeigt, obwohl sie ungeprüft sind.
   - Die Grenze des RDG überschreitet der Förder-Selbstcheck nicht (Begründung in Abschnitt 5.3). Ich empfehle trotzdem „Orientierung“ statt „Ersteinschätzung“.
6. **Datenschutzerklärung:** Sie braucht neue Abschnitte zu Schülerkonto, Eltern-Freigabe (mit Art.-14-Information), E-Mail-Versand per Edge Function, Inhaltsseiten und lokalem Speicher. Außerdem muss Nr. 12 neu gefasst werden. Die Texte E-DS-9 bis E-DS-18 sind in Abschnitt 7 direkt übernehmbar.

### Freigabe je Datei

| Datei | Interner Test (Testdaten) | Pilot (echte Nutzer) | Bedingungen |
|---|---|---|---|
| `supabase_setup.sql` | ja | **bedingt** | R-S4, R-S5, R-S6, R-S7, R-S13, R-S15 (Umsetzung durch Entwickler nach PM-Freigabe) |
| `supabase/functions/schueler-eltern-freigabe/index.ts` | ja | **nein** | E-SK-1 (Mailtext), Mail-Anbieter mit AV (M-6), Region der Edge Function |
| `registrierung-schueler.html` | ja | **bedingt** | E-SK-3, Nutzungsbedingungen (P0-3), Link zur Kurzinfo (E-SK-6) |
| `eltern-freigabe.html` | ja | **nein** | E-SK-2 (Freigabeumfang, Art. 14, IP-Satz, Widerrufsweg, „Ich kenne das Kind nicht“) |
| `dashboard-schueler.html` | ja | **bedingt** | E-SK-4 |
| `berufe.html` | ja | **bedingt** | E-SC-1, E-SC-2, E-SC-3, E-SC-4; Werte an der Primärquelle geprüft |
| `studium.html` | ja | **bedingt** | E-SC-1, E-SC-9 |
| `foerderungen.html` | ja | **bedingt** | E-SC-1, E-SC-5, E-SC-6, E-SC-7; Voraussetzungen geprüft (R-C4) |
| `navigator.html` | ja | **bedingt** | E-SC-1, E-SC-8; `bildungswege.json` geprüft |
| `datenschutz.html` | ja | **nein** | Platzhalter (L-002) + E-DS-9 bis E-DS-18 |

---

## 2. Befunde nach Risiko

### 2.1 Schülerkonto und Eltern-Freigabe (S-002)

| # | Fundstelle | Problem | Norm | Risiko (Pilot) | Korrektur |
|---|---|---|---|---|---|
| R-S1 | eltern-freigabe.html:134, 145, 399; index.ts:283, 320; dashboard-schueler.html:525–526 | Die Freigabe umfasst eine **künftige, nicht beschriebene Kontaktfunktion** („darf später … Kontakt zu Unternehmen aufnehmen … in Vorbereitung“). Die Eltern können nicht wissen, welche Daten an wen gehen. Die Zustimmung ist insoweit nicht bestimmt und nicht informiert. Gerade diese Funktion soll aber nach der Entscheidung von Marcus nur mit Eltern-Freigabe möglich sein. Hinzu kommen Aussagen wie „ganz freigeschaltet“ und „ohne Einschränkungen“, die mehr versprechen, als es gibt. | Art. 4 Nr. 11, 6 Abs. 1 lit. a, 7, 8 DSGVO; § 108 BGB | **hoch** | M-3, E-SK-1, E-SK-2, E-SK-4 |
| R-S2 | index.ts:269–301, 307–330 | Die Eltern-Adresse stammt **nicht von den Eltern, sondern vom Kind**. Deshalb gilt Art. 14 DSGVO: Spätestens mit der ersten Mitteilung sind Verantwortlicher, Zweck, Rechtsgrundlage, Herkunft der Daten, Speicherdauer und Rechte zu nennen. Die Mail enthält nur zwei Links und „Ihr Edufy-Team“, ohne Rechtsträger. | Art. 14 Abs. 1–3 lit. b DSGVO; Art. 12 Abs. 1 | **mittel–hoch** | E-SK-1, E-DS-10 |
| R-S3 | registrierung-schueler.html (gesamt); supabase_setup.sql:182, 194–195 | Es gibt **keine Nutzungsbedingungen**. Die DSE (Nr. 9) stützt das Konto auf lit. b, also auf einen Vertrag, dessen Inhalt nirgends steht. Bei 13- bis 17-Jährigen ist der Vertrag ohne Zustimmung der Eltern schwebend unwirksam, soweit er nicht lediglich rechtlich vorteilhaft ist (Antworten 3.2 und 3.4). Gespeichert wird nur `datenschutzhinweis_am`, nicht die Version des Hinweises. | Art. 6 Abs. 1 lit. b DSGVO; §§ 106–108 BGB; Art. 7 Abs. 1 DSGVO (analog Nachweis) | **hoch** (Pilot-Blocker), niedrig (intern) | P0-3; Version speichern (R-S13) |
| R-S4 | supabase_setup.sql:901–905, 925–929; eltern-freigabe.html:335–347 | (a) Ein Widerruf der Eltern setzt ein Konto, das die Eltern freigegeben haben, **auch nach dem 16. Geburtstag** zurück auf „eingeschränkt“. Danach kann das Kind es sofort selbst wieder freischalten. Das ist wirkungslos und widerspricht Art. 8 Abs. 1. (b) Das Löschen über den Token geht **unbefristet**: auch nach dem 16. oder 18. Geburtstag, nach der Selbstfreischaltung und über **ersetzte** Links, die möglicherweise an eine falsche Adresse gingen. Ein Fremder kann so das Konto löschen. Das Kind wird nicht benachrichtigt. | Art. 8 Abs. 1, 17 DSGVO; §§ 1626, 1629 BGB | **mittel** | Antworten 3.3 und 3.7; E-SK-2 |
| R-S5 | supabase_setup.sql:176 (Status ohne Frist); dashboard-schueler.html:547–551 | Konten mit dem Status „wartet_auf_eltern“ bleiben **unbegrenzt** bestehen, auch nach einer ausdrücklichen Ablehnung. Wenn die Eltern die Genehmigung verweigern, ist der Vertrag endgültig unwirksam (§ 108 BGB). Lit. b trägt dann nicht mehr. Ob lit. f eine unbefristete Speicherung der Daten eines 13-Jährigen gegen den erklärten Willen der Eltern trägt, ist zweifelhaft. | Art. 5 Abs. 1 lit. c, e, Art. 6 DSGVO; ErwG 38 | **mittel** | M-2, Antwort 3.2 |
| R-S6 | supabase_setup.sql:224 (`on delete cascade`), 903, 1005 | Wird das Konto gelöscht, löscht die Kaskade auch den **Nachweis einer erteilten Freigabe**. Damit lässt sich später nicht mehr belegen, dass die Verarbeitung vor der Löschung rechtmäßig war. Umgekehrt bleiben Eltern-Adressen in ersetzten oder abgelaufenen Zeilen so lange gespeichert wie das Konto. | Art. 5 Abs. 2, 7 Abs. 1, 17 Abs. 3 lit. e DSGVO | **mittel** | Antwort 3.6 (Fristentabelle) |
| R-S7 | dashboard-schueler.html:564–567; supabase_setup.sql:631–633, 658; registrierung-schueler.html:365–374 | Nach einer **Ablehnung** kann das Kind über „Andere Adresse angeben“ die Anfrage an eine **beliebige zweite Adresse** schicken, auch an eine eigene. Das Alter ist eine Selbstauskunft: Wer ein früheres Geburtsjahr wählt, umgeht das Eltern-Verfahren ganz. Es gibt keine Plausibilitätsprüfung von Alter und Klasse. | Art. 8 Abs. 2 DSGVO („angemessene Anstrengungen“) | **mittel** | Antwort 3.1 (Maßnahmen a–e) |
| R-S8 | index.ts:256–263, 277–279 | Die Mail nennt Vorname, Geburtsmonat und -jahr, Klasse, Schulform und Schule. Sie geht an eine Adresse, die ein Kind eingetippt hat und die falsch sein kann. Mails werden dauerhaft gespeichert und weitergeleitet. Die Freigabe-Seite zeigt dieselben Angaben ohnehin, und dort lassen sie sich löschen. Uneinheitlich ist außerdem: Die Seite zeigt die PLZ, die Mail nicht. | Art. 5 Abs. 1 lit. c, 25 DSGVO | niedrig–mittel | E-SK-1 (Mail nur mit Vornamen, Details auf der Seite) |
| R-S9 | eltern-freigabe.html:130; registrierung-schueler.html:245 | „nach … Art. 8 DSGVO brauchen wir die Zustimmung“ bzw. „Dann sagt das Datenschutz-Gesetz: Deine Eltern müssen einverstanden sein“: Art. 8 gilt nur, soweit die Verarbeitung auf einer Einwilligung beruht. Für ein lit.-b-Konto ist das ungenau. Die Eltern-Freigabe wird hier vor allem wegen § 108 BGB und ErwG 38 eingeholt. | Art. 5 Abs. 1 lit. a, 12 DSGVO | niedrig | E-SK-2, E-SK-3 |
| R-S10 | eltern-freigabe.html:139; registrierung-schueler.html:281, 283; dashboard-schueler.html:172, 179, 745 | Mehrere Aussagen sind zu absolut: „Ihre IP-Adresse speichern wir … nicht“ (Server-Logs bei Vercel und Supabase entstehen trotzdem), „Wir speichern nur, was du hier eingibst“, „mehr nicht“, „Dann ist alles weg“, „löschen wir sofort alles“ (Datensicherungen, empfohlener Nachweis nach R-S6). | Art. 5 Abs. 1 lit. a, 12, 13 DSGVO | niedrig–mittel | E-SK-2, E-SK-3, E-SK-4 |
| R-S11 | index.ts:288, 324; eltern-freigabe.html:136, 327 | Widerrufen geht nur über den Link („Bitte heben Sie diese E-Mail dafür auf“). Der Widerruf muss so einfach sein wie die Erteilung. Ein zweiter Weg (E-Mail an hallo@edufy.world) muss ausdrücklich genannt werden, und das Postfach muss funktionieren (L-002 P0-4). | Art. 7 Abs. 3 S. 4 DSGVO | niedrig–mittel | E-SK-1, E-SK-2 |
| R-S12 | registrierung-schueler.html:247, 254; eltern-freigabe.html:153 | „eine andere Person, die für dich sorgt“ ist weiter gefasst als „sorgeberechtigt“. Pflegeeltern und Großeltern haben in der Regel kein Sorgerecht (§ 1688 BGB nur für Alltagsangelegenheiten). Gemeinsame Sorge (§ 1629 Abs. 1 S. 2 BGB) wird nicht angesprochen. | §§ 1626, 1629, 1687, 1688 BGB; Art. 8 Abs. 1 DSGVO | niedrig–mittel | E-SK-2, E-SK-3; Frage 22 |
| R-S13 | index.ts:85; supabase_setup.sql:238; eltern-freigabe.html:198 | Es wird nur die Version der **Seite** gespeichert, nicht die der **Mail**. Für den Datenschutzhinweis der Schüler gibt es gar keine Version. Ein Archiv der Textfassungen fehlt. Den Nachweis nach Art. 7 Abs. 1 kann nur führen, wer den gezeigten Wortlaut vorlegen kann. | Art. 7 Abs. 1, 5 Abs. 2 DSGVO | niedrig–mittel | Abschnitt 6.0 (Versionierung) |
| R-S14 | index.ts:27, 36, 338–379 | Der Mail-Anbieter ist offen. Zur Auswahl stehen brevo, postmark (USA), resend (USA) und SMTP. Die Edge Function läuft ohne festgelegte Region (zu prüfen). Ein AV-Vertrag fehlt. Ob Öffnungs- und Klicktracking abgeschaltet ist, ist nur bei postmark gesetzt. | Art. 28, 44 ff. DSGVO | **mittel** (Pilot) | M-6, E-DS-12 |
| R-S15 | supabase_setup.sql:645–651 | Wer „Ich kenne das Kind nicht“ angibt, kann trotzdem dauerhaft bis zu 5 Mails am Tag über verschiedene Konten bekommen. Eine Sperrliste fehlt. | Art. 21, 25 DSGVO | niedrig | E-SK-2 („Ich kenne dieses Kind nicht“), Sperrliste nach 3.6 |
| R-S16 | registrierung-schueler.html:202; supabase_setup.sql:166, 446 | Klasse 5 und 6 sind wählbar, das Mindestalter ist aber 13. Typischerweise sind Kinder in Klasse 5 und 6 zehn bis zwölf Jahre alt. | – (Konsistenz) | niedrig | M-1 |
| R-S17 | dashboard-schueler.html:165 | „Auf den Seiten zu Berufen, Studium und Förderungen kannst du Einträge auf deine Merkliste setzen.“ Auf den Content-Seiten gibt es keine Merken-Funktion (keine Treffer für „merk“, „favorit“ oder „supabase“). Die Eltern-Mail nennt die Merkliste als gespeicherte Angabe. | Art. 5 Abs. 1 lit. a DSGVO (Transparenz) | niedrig | E-SK-4 |
| R-S18 | registrierung-schueler.html:629, 539; supabase_setup.sql:59–67 | Bis zur E-Mail-Bestätigung steht die Eltern-Adresse in `user_metadata` (auch im JWT). Für unbestätigte Konten gibt es noch keine Löschroutine (F-004). | Art. 5 Abs. 1 lit. e DSGVO | niedrig–mittel | Frist 7 Tage (3.6), E-DS-9 |

### 2.2 Inhaltsseiten (S-003/S-004)

| # | Fundstelle | Problem | Norm | Risiko (Pilot) | Korrektur |
|---|---|---|---|---|---|
| R-C1 | berufe.html, studium.html, foerderungen.html, navigator.html (kein Treffer für `hinweis_oeffentlich`); data/*.json (z. B. berufe.json:29, foerderungen.json:316, bildungswege.json:29, studium.json:29) | Die öffentlichen Hinweise werden **nirgends angezeigt**. Damit fehlen: Tarifbereich (IH/Hw), Mindestausbildungsvergütung, „Was du wirklich bekommst, steht im Vertrag“, „keine Beratung … Selbstcheck ersetzt keinen Antrag“ und die Länderunterschiede. Ohne diese Hinweise werden aus Durchschnittswerten scheinbare Zusagen. | § 5, § 5a Abs. 1 UWG (soweit geschäftliche Handlung, siehe 5.1); § 3 Abs. 4 UWG; allgemeine Sorgfalt | **mittel** | E-SC-1 + Ausgabe aller `hinweis_oeffentlich` |
| R-C2 | data/berufe.json:1069–1083 (Friseur); berufe.html:596 | Die Friseur-Werte 623/723/857 € liegen unter der Mindestausbildungsvergütung (2026: 724/854/977 €; 2027: 764/902/1.031 €). Das ist zulässig, aber nur für **tarifgebundene** Betriebe (§ 17 Abs. 3 BBiG). Ohne diesen Hinweis entsteht der Eindruck, weniger als die Mindestvergütung sei üblich oder erlaubt. Außerdem ist der allgemeine Hinweis „bis zu 20 % darunter“ ungenau: Maßstab ist nach § 17 Abs. 4 BBiG der **für den Betrieb einschlägige** Tarifvertrag, nicht der BIBB-Bundesdurchschnitt. | § 17 Abs. 2–4 BBiG; § 5a UWG | **mittel** | E-SC-2, E-SC-3 |
| R-C3 | foerderungen.html:569; foerderungen.json:273, 304 | Der Button „Zur offiziellen Stelle“ führt bei den Meisterprämien zur Deutschen Handwerks Zeitung (Sekundärquelle) und beim Wohngeld zu § 20 WoGG (Gesetzestext, keine „Stelle“). Bei jugendlichen Leserinnen und Lesern ist das eine Fehlvorstellung über die Herkunft der Information. | § 5 Abs. 1 UWG, § 3 Abs. 4 UWG | mittel–niedrig | E-SC-5 |
| R-C4 | foerderungen.html:560–567, 513–534; navigator.html (ganzer Weg); studium.html; berufe.html:334 | Das Gate verbirgt nur Beträge. **Voraussetzungen, Selbstcheck-Fragen, Bildungswege und Studientexte** erscheinen ungeprüft (`geprueft:false`, QUELLEN.md: „Geprüft: 0 %“). Gleichzeitig steht dort „Stand der Inhalte: 11/2026“, was eine Prüfung suggeriert. | § 5 UWG; Sorgfalt (Haftung für eigene Inhalte, § 7 Abs. 1 DDG) | **mittel** (Pilot), niedrig (intern) | Prüfung vor dem Pilot; E-SC-10 |
| R-C5 | foerderungen.html:229, 530–531 | „Ersteinschätzung“ ist ein Begriff aus der Anwalts- und Beratungssprache und deutet eine Prüfung des Einzelfalls an. Rechtlich ist der Check unkritisch (5.3), sprachlich sollte er abgegrenzt werden. | § 2 Abs. 1 RDG; § 5 UWG | niedrig | E-SC-6 |
| R-C6 | foerderungen.json:291, 304, 313 | Die Wohngeld-Aussage stimmt inhaltlich (Ausschluss bei Anspruch „dem Grunde nach“, auch wenn der Antrag wegen der Höhe abgelehnt wurde; § 20 Abs. 2 WoGG laut Merkblättern). Es fehlt die Ausnahme „Förderung nur als Darlehen“. Der Link führt zum Gesetz statt zu einer Informationsstelle. | § 5a UWG; Sorgfalt | niedrig | E-SC-7 |
| R-C7 | navigator.html:10, 229, 575 | „Nichts wird gespeichert“: Die Auswahl steht im URL-Fragment und damit im Browserverlauf und in geteilten Links. Sie wird nicht an den Server übertragen, das ist richtig. „welche Wege dir offenstehen“ klingt nach einer Zusage. | Art. 5 Abs. 1 lit. a, 13 DSGVO; § 25 TDDDG (unkritisch, Abs. 2 Nr. 2); § 5 UWG | niedrig | E-SC-8, E-DS-13 |
| R-C8 | berufe.html:195 | „was verdienst du?“ versteht man als individuelle Aussage. Angezeigt werden Tarifdurchschnitte. | § 5 UWG | niedrig | E-SC-4 |
| R-C9 | QUELLEN.md:35, 126, 133 | Spedition und Mechatroniker stammen nur aus Sekundärquellen bzw. einer Zusammenfassung der Websuche. Sie dürfen erst nach einem Abgleich mit dem BIBB-Original `geprueft:true` bekommen. | Sorgfalt | niedrig (Prozess) | Abschnitt 8, Punkt 1 |
| R-C10 | data/studium.json:459 ff. | „einen festen NC gibt es nicht“ ist zu absolut. | § 5 UWG | niedrig | E-SC-9 |
| R-C11 | berufe.html:287–300 (gemeinsamer Helfer) | Externe Links: nur https, `noopener noreferrer`, Hinweis „öffnet eine neue Seite“. Bei Links auf amtliche Stellen gibt es kein Haftungsproblem (BGH I ZR 74/14). Ein Disclaimer ist rechtlich kaum wirksam und nicht nötig. | §§ 7–10 DDG; BGH, Urt. v. 18.06.2015 – I ZR 74/14 | niedrig | regelmäßiger Linkcheck (Wiedervorlage) |

### 2.3 Datenschutzerklärung (`datenschutz.html`)

| # | Fundstelle | Problem | Risiko | Korrektur |
|---|---|---|---|---|
| R-D1 | 187 | Das Eltern-Verfahren steht als „Geplant (noch nicht verfügbar)“ da, ist aber gebaut. Die beschriebene Wirkung („werden Funktionen freigeschaltet, bei denen Daten an Unternehmen gehen können“) passt nach M-3 nicht mehr. | mittel | E-DS-14 |
| R-D2 | 132–152 | Zum Schülerkonto gibt es keinen Abschnitt: keine Daten, keine Zwecke, keine Rechtsgrundlage, keine Fristen, Merkliste fehlt. | **hoch** (Pilot) | E-DS-9 |
| R-D3 | – | Die Art.-14-Information für Eltern fehlt (R-S2). | **mittel–hoch** | E-DS-10 |
| R-D4 | 150, 155, 163, 178 | Edge Function und Versanddienst der Eltern-Mail werden nicht genannt. | mittel | E-DS-12, E-DS-18 |
| R-D5 | – | Inhaltsseiten (keine Speicherung, Selbstcheck lokal, URL-Fragment) werden nicht beschrieben. | niedrig | E-DS-13 |
| R-D6 | 207 | Der Abschnitt zum lokalen Speicher erwähnt nur Fördervereine. Es fehlen der Login für Schüler, das sessionStorage `edufy_s_email` und das Token auf der Eltern-Seite (eltern-freigabe.html:225). | niedrig–mittel | E-DS-15 |
| R-D7 | 172 | Der Satz zu Art. 8 ist allgemein richtig, aber für die gewählte Konstruktion ungenau (R-S9). | niedrig | E-DS-16 |
| R-D8 | 180 | „bei unter 16-Jährigen nur nach Freigabe der Eltern“ muss nach M-3 „gesonderte Freigabe“ heißen. Eltern als Empfänger fehlen. | niedrig–mittel | E-DS-18 |

---

## 3. Antworten auf die Fragen des Entwicklers (S-002)

### 3.1 Reicht das Verfahren für Art. 8 Abs. 2 DSGVO („angemessene Anstrengungen“)?

**Ergebnis:**
- **Für das Konto im heutigen Umfang (Inhalte, Merkliste): voraussichtlich ja, vertretbar.** Risiko niedrig bis mittel.
- **Für die Kontaktaufnahme zu Unternehmen: allein nein.** Hier braucht es eine gesonderte Freigabe und zusätzliche Maßnahmen.

**Begründung:**
- Art. 8 Abs. 2 verlangt keine sichere Identifizierung, sondern Anstrengungen, die „unter Berücksichtigung der verfügbaren Technik“ angemessen sind. Nach den EDSA-Leitlinien 05/2020 (Abschnitt 7.1.4) richtet sich der Maßstab nach dem Risiko. Bei geringem Risiko kann eine Bestätigung per E-Mail an die Eltern genügen, bei höherem Risiko sind weitere Nachweise angezeigt. *(Sinngemäß wiedergegeben; die Randnummern habe ich am Original nicht prüfen können, edpb.europa.eu war nicht erreichbar → zu prüfen.)*
- Heute verarbeitet das Konto nur wenige, wenig sensible Daten. Es gibt keine Weitergabe, keine Kommunikation mit Dritten und kein Profiling. Das Risiko ist gering.
- **Stärken:**
  - Link an eine eigene Adresse; die Adresse der Eltern darf nicht die des Schülers sein
  - Name und ausdrückliche Bestätigung der Sorgeberechtigung, was abschreckt und als Beweis dient
  - 14-Tage-Frist, Speicherung nur des Hashes
  - Rate-Limit
  - Anzeige der Daten des Kindes vor der Entscheidung
  - Widerruf und Löschung über den Link
  - Behandlung ersetzter Links ohne Kinderdaten
  - konservative Altersberechnung
- **Schwächen (alle Selbstauskünfte):**
  - Das Kind kann eine zweite eigene Adresse angeben.
  - Name und Häkchen werden nicht geprüft.
  - Das Alter ist frei wählbar.
  - Nach einer Ablehnung lässt sich die Anfrage umleiten (R-S7).

  Für ein Konto ohne Außenwirkung sind diese Schwächen hinnehmbar. Für den Kontakt Minderjähriger zu Unternehmen nicht.

**Empfohlene Maßnahmen (Umsetzung durch Entwickler nach PM-Freigabe):**
- (a) **Nach einer Ablehnung keine neue Adresse mehr.** Eine Anfrage geht dann nur noch an dieselbe Adresse. Eine andere Adresse nur über den Support (hallo@edufy.world). Entfällt, wenn die Ablehnung nach M-2 zur Löschung führt.
- (b) **Plausibilitätshinweis Alter und Klasse.** Beispiel: Wer „16 oder älter“ und Klasse 5–8 angibt, bekommt den Hinweis „Bitte prüf dein Geburtsjahr“. Keine Sperre, nur ein Hinweis (Datensparsamkeit).
- (c) **Missbrauchsauffälligkeit.** Wenn dieselbe Eltern-Adresse mehr als drei verschiedene Konten freigibt, schaut der Support manuell drauf. Geschwister sind möglich.
- (d) **Für die spätere Kontaktfunktion (M-3):**
  - eine eigene Eltern-Freigabe mit neuem, konkretem Text (welche Daten an welches Unternehmen)
  - eine Info-Mail an die Eltern bei **jeder** Kontaktaufnahme des Kindes, nicht nur bei der ersten
  - Anwaltsfrage 19: Braucht es zusätzlich einen zweiten Kanal, z. B. einen Code per SMS an die Eltern? Ich halte das für unverhältnismäßig, wenn die Info-Mail bei jeder Kontaktaufnahme kommt.
- (e) **Hinweis bei der Eingabe:** „Bitte gib keine Adresse an, die du selbst liest.“ (E-SK-3).

### 3.2 Rechtsgrundlage des eingeschränkten Kontos vor der Freigabe; Höchstdauer

**Ergebnis:**
- Die Speicherung bis zur Entscheidung der Eltern ist **zulässig, aber nur befristet**.
- Rechtsgrundlage: **Art. 6 Abs. 1 lit. f DSGVO**, hilfsweise lit. b Alt. 2 (vorvertragliche Maßnahmen auf Anfrage der betroffenen Person).
- **Empfohlene Höchstdauer: 30 Tage** ab der Registrierung ohne Freigabe. Dann wird das Konto gelöscht, mit Vorwarnung an das Kind. Nach einer ausdrücklichen Ablehnung wird gelöscht (M-2).

**Begründung:**
- Lit. a scheidet aus: Unter 16 kann das Kind nicht selbst einwilligen (Art. 8 Abs. 1).
- Lit. b Alt. 1 trägt nicht sicher, weil der Nutzungsvertrag bis zur Genehmigung schwebend unwirksam ist (§ 108 Abs. 1 BGB), siehe 3.4.
- **Lit. f:** Das berechtigte Interesse liegt darin, das vom Kind selbst angestoßene Freigabeverfahren durchzuführen. Das liegt auch im Interesse des Kindes. Für die Abwägung sprechen: sehr wenige Daten, kein Geburtstag, kein Nachname, keine Weitergabe, jederzeit selbst löschbar, kurze Frist. Dagegen spricht die besondere Schutzbedürftigkeit von Kindern (ErwG 38, Art. 6 Abs. 1 lit. f a. E.). Diese Abwägung trägt **nur befristet**. Eine unbegrenzte Speicherung, auch gegen eine Ablehnung der Eltern, trägt sie nicht.
- **Nach einer Ablehnung** ist der Vertrag endgültig unwirksam (§ 108 BGB). Lit. b entfällt. Bei lit. f überwiegt dann der erklärte Wille der gesetzlichen Vertreter. Deshalb empfehle ich: Ablehnung = Löschung (M-2 Option B). Alternative: Die Eltern erlauben ausdrücklich „nur das eingeschränkte Konto“. Das wäre eine Genehmigung, dann trägt lit. b. Wenn die Kontaktfunktion ohnehin gesondert freigegeben wird (M-3), unterscheidet sich das eingeschränkte Konto aber nicht mehr vom freigegebenen. Die dritte Option ist dann überflüssig.
- **Frist:** 30 Tage decken die 14-tägige Linkfrist und einen erneuten Versand ab. Ablauf:
  - Tag 21: Hinweis im Dashboard und Mail an das Kind
  - Tag 30: Löschung

  Das ist ein Vorschlag, keine gesetzliche Frist (Frage 20).

### 3.3 Selbstfreischaltung mit 16 – auch nach Ablehnung oder Widerruf? Darf ein Widerruf ein 16-jähriges Konto wieder einschränken?

**Ergebnis:**
- **Selbstfreischaltung mit 16: ja.** Das gilt nach DSGVO auch nach einer früheren Ablehnung, soweit das Konto dann noch existiert. Nach M-2 Option B existiert es nicht mehr; das Kind legt dann ein neues an.
- **Widerruf der Eltern nach dem 16. Geburtstag: soll das Konto nicht mehr einschränken.** Die heutige Logik (SQL 925–929) ist zu ändern.

**Begründung:**
- Mit 16 kann der oder die Jugendliche nach Art. 8 Abs. 1 selbst einwilligen. Die EDSA-Leitlinien 05/2020 (7.1.4, zu prüfen) gehen davon aus, dass die betroffene Person eine Zustimmung der Eltern ab Erreichen der Altersgrenze selbst bestätigen, ändern oder widerrufen kann. Sie wird damit „Herrin“ der Einwilligung. Ein späterer Widerruf der Eltern über den alten Link wirkt deshalb datenschutzrechtlich nicht mehr.
- **Zivilrechtlich** bleibt der oder die Jugendliche bis 18 beschränkt geschäftsfähig. Die Eltern behalten das Sorgerecht (§ 1626 BGB). Art. 8 Abs. 3 DSGVO lässt das Vertragsrecht ausdrücklich unberührt. Das Spannungsfeld (Frage 21) entschärft sich, wenn die Nutzungsbedingungen keine echten Pflichten enthalten (3.4).
- **Empfohlene Umsetzung:**
  - (1) Ab dem „sicheren“ 16. Geburtstag gelten Widerruf und Löschung über den Eltern-Token nicht mehr. Die Seite zeigt dann: „Ihr Kind ist inzwischen 16 und kann nach der DSGVO selbst entscheiden. Wenn Sie Fragen haben oder etwas klären möchten, schreiben Sie uns an hallo@edufy.world.“ Der Support prüft den Einzelfall, z. B. bei einer Gefährdung des Kindes.
  - (2) Mit 16 einmal ein freundlicher Hinweis an das Kind: „Ab jetzt entscheidest du selbst.“ (E-SK-4). Dabei `freigabe_art` auf „selbst_ab_16“ setzen.
  - (3) Die Eltern **vorab** in Mail und Seite darüber informieren, dass ihr Kind ab 16 selbst entscheidet (E-SK-1, E-SK-2). Dann ist keine spätere Mail an die Eltern nötig. Eine solche Mail wäre ab 16 selbst eine rechtfertigungsbedürftige Weitergabe.
- **Selbstfreischaltung nach ausdrücklicher Ablehnung** (nur relevant bei M-2 Option A oder C): datenschutzrechtlich zulässig. Ein Hinweis an das Kind („Deine Eltern hatten nicht zugestimmt. Ab 16 darfst du selbst entscheiden – sprich am besten mit ihnen.“) schont die Beziehung zu den Eltern. Eine Sperre bis 18 empfehle ich nicht.

### 3.4 16- bis 17-Jährige: §§ 107 ff. BGB, Eltern-Info?

**Ergebnis:**
- Ob ein kostenloser Nutzungsvertrag „lediglich rechtlich vorteilhaft“ ist, ist **unsicher**. Nach verbreiteter Auffassung ist er es nicht, sobald die Nutzungsbedingungen Pflichten begründen (Verhaltensregeln, Rechteeinräumung, Haftung) oder personenbezogene Daten als Gegenleistung dienen (Rechtsgedanke § 327 Abs. 3 BGB). → zu prüfen, Frage 22.
- **Empfehlung:**
  - (1) Die Nutzungsbedingungen für Schüler **so schlank wie möglich** halten: keine Zahlungspflicht, keine Haftungsübernahme, keine Einräumung von Rechten an Inhalten, keine Vertragsstrafe. Verhaltensregeln nur als Hausrecht bzw. Sperrrecht von Edufy formulieren, nicht als Leistungspflicht.
  - (2) Die Verarbeitung für den Kerndienst bei 16- bis 17-Jährigen **zusätzlich** auf deren eigene Einwilligung stützen? Das würde ich **nicht** tun. Ein späterer Wechsel der Rechtsgrundlage ist problematisch (EDSA 05/2020 Rn. 121–123), und eine doppelte Grundlage verwirrt.
  - (3) **Keine Pflicht zur Eltern-Info für 16- und 17-Jährige im Pilot** (M-5 Option A). Optional später eine Funktion „Eltern informieren“, die der oder die Jugendliche selbst auslöst.
- Für spätere echte Verträge mit Unternehmen (Praktikums- oder Ausbildungsvertrag) sind die Eltern ohnehin beteiligt (§§ 107, 113 BGB, BBiG). Das betrifft nicht Edufy.
- Die vorläufige Einschätzung im Briefing (Frage 4: informieren, nicht zustimmen lassen) relativiere ich hiermit. Eine Info ist **nicht zwingend**. Ob die Eltern zustimmen müssen, hängt allein davon ab, wie die Nutzungsbedingungen gestaltet werden.

### 3.5 Freigabe- und Mailtext: Verständlichkeit, Vollständigkeit Art. 12/13/14, „Kontaktfunktion in Vorbereitung“

**Bewertung:**
- **Verständlich:** gut. Kurze Sätze, klare Zwischenüberschriften, Daten als Liste, Hinweis für Fremde („Sie kennen … nicht?“), keine Werbung. Das entspricht Art. 12 Abs. 1.
- **Vollständig:** nein.
  - Art. 14 fehlt in der Mail (R-S2).
  - Auf der Seite fehlen Verantwortlicher, Rechtsgrundlage, Speicherdauer und der zweite Widerrufsweg (R-S11).
  - Der Satz zur IP-Adresse ist zu absolut (R-S10).
  - „Andere Person, die für dich sorgt“ (R-S12).
- **„Kontaktfunktion in Vorbereitung“:** Als Information ist der Satz ehrlich. Als **Inhalt der Zustimmung** ist er unzulässig (R-S1).
- Ersetzungstexte: E-SK-1 (Mail) und E-SK-2 (Seite). Versionierung: Abschnitt 6.0.

### 3.6 Aufbewahrung der Nachweisdaten, Löschfristen

**Empfohlene Fristen** (Vorschlag, Frage 24; Umsetzung erfordert, den Nachweis von der Löschkaskade zu entkoppeln, z. B. eine eigene Nachweis-Tabelle ohne `on delete cascade` und nur mit pseudonymer Konto-ID):

| Datensatz | Frist | Begründung |
|---|---|---|
| Erteilte Freigabe (Zeitpunkt, Eltern-Name, Eltern-Adresse, Bestätigung der Sorgeberechtigung, Textversionen von Seite und Mail) | Solange das Konto besteht. Nach Widerruf oder Kontolöschung **bis zum Ende des dritten Kalenderjahres**, mit beschränktem Zugriff (nur GF/DSB), ohne Vorname und sonstige Kontodaten des Kindes | Nachweispflicht (Art. 5 Abs. 2, 7 Abs. 1), Rechtsverteidigung (Art. 17 Abs. 3 lit. e); regelmäßige Verjährung 3 Jahre ab Jahresende (§§ 195, 199 BGB); Verfolgungsverjährung von Bußgeldern 3 Jahre (§ 31 Abs. 2 Nr. 1 OWiG) |
| Abgelehnte Anfrage | mit der Löschung des Kontos (M-2 B: sofort) | Es gibt keine Einwilligung, die zu beweisen wäre |
| Offene, abgelaufene, ersetzte oder fehlgeschlagene Anfrage (Eltern-Adresse, Zeitstempel) | Eltern-Adresse **7 Tage** nach `ersetzt_am`, Ablauf oder Fehlschlag löschen bzw. anonymisieren; Zeile spätestens mit dem Konto | Das Rate-Limit braucht 24 Stunden, ein Puffer für Rückfragen ist sinnvoll; falsch eingetippte Adressen sollen nicht liegen bleiben |
| `token_hash` | Bei bestätigten Links: bis zum 16. Geburtstag des Kindes (danach kein Widerruf per Token, 3.3), dann auf `null` setzen. Andere Links: mit der Zeile oben | Datensparsamkeit; der Hash ist der Schlüssel zu den Daten des Kindes |
| „Ich kenne dieses Kind nicht“ (Sperrliste) | nur der Hash der Adresse, **12 Monate** | Schutz vor erneuten Mails (Art. 21, 25); auch ein Hash ist ein personenbezogenes Datum, deshalb befristet |
| Registrierungsdaten in `user_metadata` bei unbestätigter E-Mail (einschließlich Eltern-Adresse) | **7 Tage** (F-004) | Minderjährige; kürzer als die 30 Tage für Fördervereine |
| Wartendes Konto ohne Freigabe | **30 Tage** (M-2) | 3.2 |
| Inaktive Schülerkonten | nach **24 Monaten** ohne Anmeldung löschen, mit Vorwarnung 30 Tage vorher (M-7) | Art. 5 Abs. 1 lit. e |
| Versandprotokolle beim Mail-Anbieter | so kurz, wie der Anbieter es zulässt (Ziel ≤ 30 Tage), Tracking aus | zu prüfen je Anbieter |
| Datensicherungen (Supabase) | Frist der Backups dokumentieren und in der DSE nennen | zu prüfen in den Projekteinstellungen |

### 3.7 Löschung des Kinderkontos durch einen Elternteil über den Token-Link ohne weitere Prüfung?

**Ergebnis:** **Vertretbar, solange das Kind unter 16 ist und der Link nicht ersetzt wurde.** Mit Einschränkungen:
- (1) Wer den Link hat, hat die Mail an die Adresse erhalten, die das Kind selbst als Eltern-Adresse angegeben hat. Das ist eine angemessene Legitimation für einen Löschantrag des gesetzlichen Vertreters (Art. 12 Abs. 6 verlangt Identitätsprüfung nur bei begründeten Zweifeln). Die Löschung schützt außerdem das Kind: Es werden keine Daten offengelegt, sondern Daten entfernt. Ein Missbrauch führt höchstens dazu, dass das Kind ein neues Konto anlegen muss.
- (2) **Bei ersetzten Links** (vermutlich falsche Adresse) **keine Kontolöschung.** Dort nur „Ich kenne dieses Kind nicht“: Die eigene Adresse wird entfernt, das Konto bleibt bestehen, und das Kind kann die Adresse korrigieren.
- (3) **Ab dem 16. Geburtstag** keine Löschung mehr über den Token (3.3). Dann nur über den Support.
- (4) **Das Kind vorher benachrichtigen** (Mail an die Kontoadresse: „Dein Konto wurde auf Wunsch eines Elternteils gelöscht“). Das ist transparent und hilft bei einem Missbrauch.
- (5) Die bestehende Bestätigung (Häkchen bzw. Button „Konto endgültig löschen“) genügt als Schutz vor Versehen.

### 3.8 Kindgerechte Datenschutz-Kurzinformation (Entwurf, 132 Wörter, Klasse-7-Niveau)

Siehe **E-SK-6** in Abschnitt 6. Sie ist als erste Ebene gedacht und auf Registrierung, Dashboard und DSE Nr. 12 verlinkt. Die vollständige DSE bleibt die zweite Ebene (Art. 12 Abs. 1, ErwG 58).

### 3.9 Mindestalter 13 / Klasse 5 → Entscheidungsvorlage M-1 (Abschnitt 4)

---

## 4. Entscheidungsvorlagen für Marcus

**M-1 – Mindestalter für ein Schülerkonto**
- Rechtslage: Die DSGVO schreibt **kein Mindestalter** vor. Unter 16 brauchen wir ohnehin die Eltern. Die Grenze ist also eine Produkt- und Schutzentscheidung.
- Option A (heute): **ab 13**. Weniger junge Kinder im System, die Zielgruppe der Berufsorientierung (Betriebspraktikum meist Klasse 8/9) ist abgedeckt. Nachteil: Etwa die Hälfte der Klasse 7 ist noch 12.
- Option B: **ab 12**. Deckt Klasse 7 fast vollständig ab, mehr Kinder unter Eltern-Vorbehalt.
- Option C: **ohne Mindestalter, ab Klasse 5**. Nicht empfohlen. Zehnjährige bringen ein höheres Schutzniveau und einen schwierigeren Ton mit, und die Inhalte passen kaum.
- **Empfehlung: A für den Pilot.** Klasse 5 und 6 bleiben wählbar (Seiteneinsteiger, Förderschule), aber mit Hinweis. Nach dem Pilot neu bewerten. Frage 26 an den Anwalt.

**M-2 – Wartende Konten und Ablehnung durch die Eltern**
- Option A (heute): Das Konto bleibt unbegrenzt eingeschränkt, auch nach einer Ablehnung.
- **Option B (empfohlen):**
  - Ohne Freigabe wird das Konto nach 30 Tagen gelöscht (Vorwarnung an Tag 21).
  - Ablehnung oder Widerruf durch die Eltern (unter 16) bedeuten Löschung, das Kind wird vorher benachrichtigt.
- Option C: unbegrenzt eingeschränkt, aber Löschung bei einer Ablehnung.
- Begründung: 3.2 (Rechtsgrundlage nach § 108 BGB, Datensparsamkeit). B ist auch gegenüber Schulen und Eltern am leichtesten zu erklären.

**M-3 – Umfang der Eltern-Freigabe**
- Option A (heute): Die Freigabe umfasst schon die künftige Kontaktfunktion.
- **Option B (empfohlen):** Die Eltern geben jetzt **nur das Konto** frei. Bevor die Kontaktfunktion für ein Kind unter 16 startet, holen wir eine **eigene Freigabe** mit konkretem Text ein und schicken bei jeder Kontaktaufnahme eine Info-Mail.
- Begründung: R-S1. B setzt die Entscheidung „U16 nur mit Eltern“ erst wirksam um.

**M-4 – Ab 16**
- **Empfohlen:** Ab 16 entscheidet das Kind selbst. Der Eltern-Link wirkt dann nicht mehr (kein Widerruf, keine Löschung), Anliegen der Eltern gehen über den Support. Die Eltern werden vorab in Mail und Seite darüber informiert.
- Alternative: Selbstfreischaltung nach einer Ablehnung erst ab 18. Nicht empfohlen (3.3).

**M-5 – Eltern-Info bei 16- und 17-Jährigen**
- **A: keine (empfohlen für den Pilot).**
- B: optionale Funktion „Eltern informieren“.
- C: Pflicht-Info.
- Endgültig nach der Anwaltsantwort zu Fragen 4 und 22.

**M-6 – Mail-Anbieter für die Eltern-Mail**
- **Empfohlen:** ein Anbieter mit Sitz und Verarbeitung in der EU und einem AV-Vertrag, Öffnungs- und Klicktracking aus. Möglich ist z. B. der SMTP-Versand über den Anbieter des Postfachs hallo@edufy.world, wenn dieser in der EU sitzt.
- brevo ist ein EU-Kandidat (Sitz zu prüfen). postmark und resend sind US-Anbieter (DPF-Eintrag bzw. SCC und Transfer-Folgenabschätzung nötig).
- Begründung: Es geht um Daten von Kindern, und das Vertrauen der Schulen ist wichtig (Briefing Frage 7).

**M-7 – Inaktive Schülerkonten**
- **Empfohlen:** Löschung nach 24 Monaten ohne Anmeldung, mit Vorwarnung 30 Tage vorher.
- Alternative: Löschung zum Ende des Schuljahres nach dem angegebenen Abschlussjahr. Das ist aufwendiger.

---

## 5. Inhaltsseiten: Bewertung im Einzelnen

### 5.1 Ist das UWG anwendbar?
Redaktionelle Inhalte sind keine geschäftliche Handlung, solange sie nicht objektiv vorrangig der Förderung des eigenen Absatzes dienen (§ 2 Abs. 1 Nr. 2 UWG). Edufy verdient Geld, indem Unternehmen für den Zugang zu Schülerinnen und Schülern zahlen. Die Inhalte sollen Nutzer gewinnen. Eine geschäftliche Handlung ist deshalb **gut vertretbar** (Frage 27). Ich lege vorsorglich den strengen Maßstab für Jugendliche an (§ 3 Abs. 4 UWG). Unabhängig davon:
- Edufy haftet für **eigene** Inhalte nach den allgemeinen Gesetzen (§ 7 Abs. 1 DDG).
- Ohne Vertrag gibt es keine Haftung für Rat oder Auskunft (§ 675 Abs. 2 BGB). Bei angemeldeten Nutzern kann eine vertragliche Nebenpflicht zur Sorgfalt bestehen.
- „Ohne Gewähr“ schließt die Haftung für Vorsatz und grobe Fahrlässigkeit nicht aus (§ 309 Nr. 7 BGB in AGB). Besser ist ein **Sorgfalts- und Verbindlichkeitshinweis** (E-SC-1).

### 5.2 Friseur unter der Mindestausbildungsvergütung (§ 17 BBiG)
- Mindestausbildungsvergütung im 1. Ausbildungsjahr:

  | Ausbildungsbeginn | 1. Jahr |
  |---|---|
  | 2025 | 682 € |
  | 2026 | 724 € (2./3./4. Jahr: 854 / 977 / 1.014 €) |
  | 2027 | 764 € (2./3./4. Jahr: 902 / 1.031 / 1.070 €; Bekanntmachung vom 30.09.2026, BGBl. 2026 I Nr. 287) |

  Quelle: BIBB-Pressemitteilungen und Suchtreffer auf gesetze-im-internet.de. Die Primärseite selbst war nicht abrufbar → **vor der Übernahme am BGBl. bzw. an gesetze-im-internet.de prüfen.**
- Nach § 17 Abs. 3 BBiG darf eine **für den Betrieb geltende tarifliche Regelung** die Mindestvergütung unterschreiten (Tarifvorrang). Betriebe **ohne** Tarifbindung müssen mindestens die Mindestvergütung zahlen. Sie dürfen den einschlägigen Tarif höchstens um 20 % unterschreiten (§ 17 Abs. 4 BBiG). *(Normtext aus Vorwissen, am Gesetz prüfen.)*
- **Darf der Tarifwert so angezeigt werden? Ja**, wenn er richtig an der BIBB-Excel abgelesen ist (heute `geprueft:false`) **und** der Hinweis E-SC-3 direkt bei der Tabelle steht. Ohne den Hinweis wäre die Angabe irreführend durch Unterlassen. Für Jugendliche ist das besonders relevant, weil sie eine Unterbezahlung sonst für normal halten könnten.
- Empfehlung an den Entwickler: Im Renderer automatisch prüfen, ob ein Wert unter der Mindestvergütung des laufenden Jahres liegt, und dann E-SC-3 anzeigen. Bei allen anderen 43 Berufen mit Werten liegen die Zahlen nach meinem Abgleich darüber.

### 5.3 Förder-Selbstcheck: RDG-Grenze und „unverbindliche Ersteinschätzung“
- Eine Rechtsdienstleistung ist eine Tätigkeit in **konkreten fremden** Angelegenheiten, die eine rechtliche Prüfung des Einzelfalls erfordert (§ 2 Abs. 1 RDG). Der BGH hat für einen softwaregestützten Vertragsgenerator entschieden, dass keine Rechtsdienstleistung vorliegt. Grund: Das Programm wurde für eine unbestimmte Vielzahl von Fällen erstellt, und der Nutzer wendet es auf seine **eigene** Angelegenheit an (BGH, Urt. v. 09.09.2021 – I ZR 113/20 „Smartlaw“; Vorwissen, zu prüfen).
- Der Selbstcheck ist noch einfacher: allgemeine Ja/Nein-Fragen, schematische Zuordnung, keine Berechnung, keine Antragstellung, alles lokal im Browser. **Ergebnis: keine Rechtsdienstleistung**, Risiko niedrig.
- Die Grenze wäre überschritten bei:
  - einer individuellen Berechnung von Ansprüchen („Du bekommst 612 € BAB“)
  - Aussagen wie „Du hast Anspruch“
  - Hilfe beim Ausfüllen von Anträgen oder beim Widerspruch gegen Bescheide
  - persönlicher Beratung im Einzelfall durch Edufy-Mitarbeitende
- § 6 RDG (unentgeltlich) hilft nicht, weil die Plattform insgesamt entgeltlich betrieben wird.
- „Unverbindliche Ersteinschätzung“ genügt als Abgrenzung, aber „Orientierung … keine Beratung“ ist präziser (E-SC-6).

### 5.4 Wohngeld
Die Aussage stimmt inhaltlich: kein Wohngeld bei einem Anspruch auf BAB oder BAföG „dem Grunde nach“, auch wenn der Antrag wegen der Höhe abgelehnt wurde. Ausnahmen gelten bei Förderung nur als Darlehen und wenn im Haushalt jemand ohne diesen Anspruch lebt. Quellen: Merkblätter Hamburg und Wiesbaden, wohngeld.org. Der Gesetzestext war nicht abrufbar → zu prüfen. Ergänzung und anderer Link: E-SC-7.

### 5.5 Quellenkennzeichnung, „Stand“, Pflichthinweise
- **Gut:** Quellenzeile mit Herausgeber, Titel und Stand, Link zur Quelle, „Fehler entdeckt?“-Kontakt, Sekundärquellen als solche benannt (Spedition, Meisterprämie).
- **Zu ändern:**
  - `hinweis_oeffentlich` ausgeben (R-C1)
  - „Stand der Inhalte“ erst setzen, wenn geprüft wurde (E-SC-10)
  - Labels der Links (R-C3)
  - Voraussetzungen und Bildungswege vor dem Pilot prüfen (R-C4)

---

## 6. Ersetzungstexte (direkt übernehmbar)

### 6.0 Versionierung (gilt für E-SK-1, E-SK-2, E-SK-3)
- Jede inhaltliche Änderung bekommt eine neue Version, z. B.:
  - `eltern-mail-v2-<JJJJ-MM-TT>`
  - `eltern-freigabe-v2-<JJJJ-MM-TT>`
  - `schueler-dsh-v1-<JJJJ-MM-TT>`

  Das Datum ist der Tag der Umsetzung.
- **Gespeichert** wird bei einer Freigabe die Version der Seite (wie heute) **und** die Version der Mail, mit der der Link verschickt wurde (neue Spalte bei der jeweiligen Anfrage). Bei der Registrierung wird die Version des Datenschutzhinweises gespeichert und, sobald es sie gibt, die der Nutzungsbedingungen.
- Jede Textfassung muss sich wörtlich wiederherstellen lassen. Dafür genügt die Git-Historie, wenn die Versionskennung im Code steht. Bei Mails empfehle ich zusätzlich ein Archiv der Texte (Ablage legt der PM fest).
- Platzhalter in eckigen Klammern sind erst nach der Entscheidung von Marcus bzw. der Gründung zu füllen.

### E-SK-1 · Mail an die Eltern (index.ts, `baueMail`, Text- und HTML-Fassung) – Pilot-Bedingung
Voraussetzung: M-2 B und M-3 B. Bei anderen Entscheidungen bitte Rückfrage, die betroffenen Sätze sind mit ¹ markiert.

**Betreff:** `Bitte um Ihre Entscheidung: [Vorname] möchte Edufy nutzen`

**Text:**
```
Guten Tag,

[Vorname] hat bei Edufy ein Konto angelegt und Ihre E-Mail-Adresse als Adresse eines Elternteils angegeben. Weil [Vorname] nach eigener Angabe jünger als 16 Jahre ist, fragen wir Sie, ob Sie damit einverstanden sind.

WAS IST EDUFY?
Edufy ist eine kostenlose Website zur Berufs- und Studienorientierung für Schülerinnen und Schüler: Berufe und Ausbildungsvergütungen, Studiengänge, Förderungen und Bildungswege.

WAS HAT [VORNAME] ANGEGEBEN?
Vorname, Geburtsmonat und -jahr, Klasse, Schulform und die eigene E-Mail-Adresse – freiwillig auch Name und Postleitzahl der Schule – sowie gegebenenfalls eine Merkliste. Nachname, Adresse, Fotos oder Noten fragen wir nicht ab. Die einzelnen Angaben sehen Sie auf der Entscheidungsseite.

WAS BEDEUTET IHRE FREIGABE?
- Bis zu Ihrer Entscheidung ist das Konto eingeschränkt: [Vorname] kann Inhalte ansehen und eine Merkliste führen.
- Mit Ihrer Freigabe darf [Vorname] das Konto so nutzen, wie es heute ist.
- Kontakt zu Unternehmen ist bei Edufy derzeit nicht möglich. Bevor diese Funktion für [Vorname] freigeschaltet wird, fragen wir Sie noch einmal gesondert.
- Unternehmen erhalten von uns keine persönlichen Daten von [Vorname].
- Ab 16 Jahren kann [Vorname] nach dem Datenschutzrecht selbst entscheiden.

SO ENTSCHEIDEN SIE
[Link]
Auf dieser Seite können Sie freigeben oder ablehnen. Zum Freigeben ist der Link 14 Tage gültig (bis [Datum]). Lehnen Sie ab, löschen wir das Konto.¹ Eine Freigabe können Sie jederzeit widerrufen – über denselben Link oder per E-Mail an hallo@edufy.world. Wenn Sie nichts tun, bleibt das Konto eingeschränkt und wird nach 30 Tagen ohne Freigabe gelöscht.¹

SIE KENNEN [VORNAME] NICHT?
Dann wurde Ihre Adresse vermutlich vertippt. Wählen Sie auf der Seite „Ich kenne dieses Kind nicht“ – dann löschen wir Ihre Adresse und schicken Ihnen keine weiteren Anfragen. Sie können diese E-Mail auch einfach ignorieren.

DATENSCHUTZ
Ihre E-Mail-Adresse hat uns [Vorname] angegeben. Wir nutzen sie nur für diese Anfrage (Art. 6 Abs. 1 lit. f DSGVO – unser berechtigtes Interesse ist es, die Zustimmung der Eltern einzuholen). Wenn Sie entscheiden, speichern wir Ihre Entscheidung mit Zeitpunkt, Ihrem Namen, Ihrer E-Mail-Adresse und der Version dieser Texte als Nachweis. Sie haben das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung und Widerspruch sowie auf Beschwerde bei einer Datenschutz-Aufsichtsbehörde. Speicherfristen und Einzelheiten: [SITE]/datenschutz.html#eltern-freigabe

Verantwortlich: [Firma inkl. Rechtsform], [Anschrift] · Impressum: [SITE]/impressum.html · Fragen: hallo@edufy.world

Viele Grüße
Ihr Edufy-Team

(eltern-mail-v2-[JJJJ-MM-TT])
```
- Die HTML-Fassung ist inhaltsgleich, die Button-Beschriftung lautet „Zur Entscheidungsseite“.
- Die Liste der Einzelangaben des Kindes entfällt in der Mail (R-S8). Die Seite zeigt sie weiter.
- Vor der Gründung bleibt der Platzhalter „Verantwortlich“ stehen. Im internen Test mit Testdaten ist das unschädlich.

### E-SK-2 · Eltern-Freigabe-Seite (eltern-freigabe.html) – Pilot-Bedingung
- **Z. 122:**
  `Dazu kommen das Passwort (nicht lesbar gespeichert) und – falls angelegt – eine Merkliste mit Berufen, Studiengängen und Förderungen. Nachname, Adresse, Fotos oder Noten fragen wir nicht ab.`
- **Z. 130 (unter „Warum fragen wir Sie?“):**
  `Ihr Kind ist nach eigener Angabe jünger als 16 Jahre. Bei Kindern unter 16 Jahren holen wir deshalb die Zustimmung eines sorgeberechtigten Elternteils ein, bevor das Konto dauerhaft genutzt werden kann (vgl. Art. 8 DSGVO).`
- **Z. 131–137 (Überschrift und Liste):**
  ```
  <h2>Was bedeutet Ihre Entscheidung?</h2>
  <ul>
    <li><strong>Bis zu Ihrer Entscheidung:</strong> Das Konto ist eingeschränkt. Ihr Kind kann Inhalte ansehen und eine Merkliste führen. Ohne Ihre Freigabe löschen wir das Konto nach 30 Tagen.¹</li>
    <li><strong>Mit Ihrer Freigabe:</strong> Ihr Kind darf das Edufy-Konto so nutzen, wie es heute ist.</li>
    <li><strong>Kontakt zu Unternehmen:</strong> Diese Funktion gibt es noch nicht. Bevor sie für Ihr Kind freigeschaltet wird, fragen wir Sie gesondert.</li>
    <li><strong>Unternehmen</strong> erhalten von uns keine persönlichen Daten Ihres Kindes.</li>
    <li><strong>Widerruf:</strong> Sie können Ihre Freigabe jederzeit widerrufen – über den Link in Ihrer E-Mail oder per E-Mail an <a href="mailto:hallo@edufy.world">hallo@edufy.world</a>. Dann löschen wir das Konto.¹</li>
    <li><strong>Ab 16 Jahren</strong> kann Ihr Kind nach dem Datenschutzrecht selbst entscheiden. Ihr Link zum Widerrufen gilt dann nicht mehr; bei Fragen helfen wir Ihnen unter hallo@edufy.world.</li>
  </ul>
  ```
- **Z. 139 (Datenschutz):**
  `Ihre E-Mail-Adresse hat uns Ihr Kind angegeben; wir nutzen sie nur für diese Anfrage. Wenn Sie entscheiden, speichern wir als Nachweis Ihre Entscheidung mit Zeitpunkt, Ihren Namen, Ihre E-Mail-Adresse, Ihre Bestätigung der Sorgeberechtigung und die Version dieses Textes – nach Widerruf oder Löschung des Kontos höchstens bis zum Ende des dritten Kalenderjahres. Als Nachweis speichern wir weder Ihre IP-Adresse noch Ihre Browserkennung; technisch bedingte Server-Protokolle unserer Dienstleister werden nach kurzer Zeit gelöscht. Verantwortlich ist [Firma inkl. Rechtsform, Anschrift]. Ihre Rechte und alle Einzelheiten: <a href="datenschutz.html#eltern-freigabe" target="_blank" rel="noopener">Datenschutzerklärung, Abschnitt „Eltern-Freigabe“ (öffnet in neuem Tab)</a>.`
- **Z. 145:**
  `Mit Ihrer Freigabe darf <span class="js-vorname">Ihr Kind</span> das Edufy-Konto nutzen. Sie können die Freigabe jederzeit widerrufen.`
- **Z. 153 (Häkchen):**
  `Ich bin für <span class="js-vorname">dieses Kind</span> sorgeberechtigt (zum Beispiel Mutter, Vater oder Vormund). Ich bin einverstanden, dass <span class="js-vorname">mein Kind</span> das Edufy-Konto wie oben beschrieben nutzt und Edufy die oben genannten Angaben dafür verarbeitet. [Nach Anwaltsantwort Frage 22 ggf. ergänzen: „Haben wir das Sorgerecht gemeinsam, handle ich im Einverständnis mit dem anderen Elternteil.“]`
- **Z. 166 und 302 (Modus „Nicht freigeben“):**
  `Wenn Sie nicht freigeben, löschen wir das Konto von [Vorname] mit allen Angaben. [Vorname] bekommt vorher eine kurze Nachricht. Ihr Kind kann später – spätestens ab 16 Jahren selbst – ein neues Konto anlegen.`¹
  Das Häkchen „Außerdem das Konto … löschen“ (Z. 168) entfällt dann, weil die Ablehnung die Löschung schon einschließt.
- **Neu, Button unter „Nicht freigeben“ und als einzige Aktion bei Zustand „ersetzt“ (Z. 343–347):**
  `Ich kenne dieses Kind nicht` – Text dazu: `Dann löschen wir Ihre E-Mail-Adresse aus dieser Anfrage und schicken an diese Adresse keine weiteren Anfragen. Das Konto des Kindes löschen wir dadurch nicht – das Kind kann die Adresse seiner Eltern korrigieren.`
- **Z. 292 (Modus „widerrufen“):**
  `Wenn Sie widerrufen, löschen wir das Konto von [Vorname] mit allen Angaben. Das lässt sich nicht rückgängig machen.`¹
- **Z. 327 (Status „bestätigt“):**
  `… Bitte heben Sie die E-Mail mit dem Link auf. Widerrufen können Sie auch per E-Mail an hallo@edufy.world.`
- **Z. 399 (nach dem Freigeben):**
  `' ' + vorname + ' kann das Edufy-Konto jetzt nutzen. Widerrufen können Sie jederzeit über den Link in Ihrer E-Mail oder per E-Mail an hallo@edufy.world.'` (statt „ohne Einschränkungen“)
- **Neu, Zustand „Kind inzwischen 16“** (Token gilt nicht mehr, 3.3):
  `Ihr Kind ist inzwischen 16 Jahre alt und kann nach dem Datenschutzrecht selbst entscheiden. Deshalb können Sie die Freigabe hier nicht mehr widerrufen. Wenn Sie etwas klären möchten, schreiben Sie uns bitte an hallo@edufy.world.`
- **TEXT_VERSION (Z. 198):** `eltern-freigabe-v2-[JJJJ-MM-TT]`

¹ = abhängig von M-2. Bei Option A: „bleibt das Konto eingeschränkt“ statt „löschen wir das Konto“, und die 30-Tage-Sätze entfallen.

### E-SK-3 · Registrierung (registrierung-schueler.html)
- **Z. 132:** `<li><span><strong>Wenig Daten:</strong> Wir fragen nur deinen Vornamen, Geburtsmonat und -jahr, Klasse, Schulform und deine E-Mail-Adresse. Keinen Nachnamen, keine Adresse, keine Noten.</span></li>`
- **Z. 133:** `<li><span><strong>Unternehmen sehen dich nicht:</strong> Unternehmen bekommen von uns keine Daten über dich. Kontakt zu Unternehmen gibt es bei Edufy noch nicht – und später nur, wenn du ihn selbst startest.</span></li>`
- **Z. 245:** `Du bist jünger als 16. Dann fragen wir deine Eltern, ob sie einverstanden sind – so schützt das Datenschutzrecht Kinder und Jugendliche. So geht es:`
- **Z. 247:** `<li>Du gibst die E-Mail-Adresse von deiner Mutter, deinem Vater oder einer anderen Person ein, die das Sorgerecht für dich hat (zum Beispiel ein Vormund).</li>`
- **Z. 249:** `<li>Sie gibt dein Konto frei – oder lehnt ab. Lehnt sie ab, löschen wir dein Konto.¹</li>`
- **Z. 251:** `<p>Bis dahin kannst du schon alles ansehen und dir eine Merkliste anlegen. Ohne Freigabe löschen wir dein Konto nach 30 Tagen.¹</p>`
- **Z. 254:** `E-Mail-Adresse deiner Mutter, deines Vaters oder einer anderen sorgeberechtigten Person`
- **Z. 255:** `Bitte nicht deine eigene Adresse und keine Adresse, die du selbst liest. Sag deinen Eltern am besten gleich Bescheid, dass eine E-Mail von Edufy kommt.`
- **Z. 281–285 (Datenschutzhinweis):**
  ```
  <li>Wir speichern, was du hier eingibst, und deine Merkliste. Dazu kommen technische Angaben für die Anmeldung, zum Beispiel wann du dich zuletzt angemeldet hast.</li>
  <li>Wir verkaufen keine Daten. Unternehmen bekommen von uns keine Daten über dich.</li>
  <li>Du kannst dein Konto jederzeit selbst löschen. Dann löschen wir dein Profil, deine Merkliste und deinen Zugang.</li>
  </ul>
  <a href="[Link zur Kurzinfo E-SK-6]">Datenschutz kurz erklärt</a> · Alles ganz genau steht in der <a href="datenschutz.html#registrierung-schueler" target="_blank" rel="noopener">Datenschutzerklärung (öffnet in neuem Tab)</a>. Fragen? <a href="mailto:hallo@edufy.world">hallo@edufy.world</a>
  ```
  Versionskennung des Hinweises: `schueler-dsh-v1-[JJJJ-MM-TT]` (speichern, R-S13).
- **Nutzungsbedingungen** (sobald vorhanden, P0-3), unmittelbar vor dem Button:
  `Mit „Konto kostenlos anlegen“ gelten unsere <a href="[Link]">Nutzungsbedingungen</a>.`
  Das ist bewusst keine Checkbox. Zivilrechtlich genügt der deutliche Hinweis vor Vertragsschluss (§ 305 Abs. 2 BGB). Frage 22 betrifft auch das.

### E-SK-4 · Dashboard (dashboard-schueler.html)
- **Z. 165:** bis eine Merken-Funktion existiert:
  `Du hast dir noch nichts gemerkt. Bald kannst du auf den Seiten zu Berufen, Studium und Förderungen Einträge auf deine Merkliste setzen.`
- **Z. 172:** `Das haben wir über dich gespeichert:`
- **Z. 174:** `Außerdem deine E-Mail-Adresse, dein Passwort (nicht lesbar gespeichert) und technische Anmeldedaten, zum Beispiel wann du dich zuletzt angemeldet hast. Etwas stimmt nicht? Schreib uns an … Mehr dazu in der Datenschutzerklärung.`
- **Z. 179:** `Wenn du dein Konto löschst, löschen wir sofort dein Profil, deine Merkliste und deinen Zugang. Haben deine Eltern dein Konto freigegeben, heben wir nur den Nachweis darüber noch eine Zeit lang auf (siehe Datenschutzerklärung). Das Löschen lässt sich nicht rückgängig machen.`
- **Z. 745:** `Dein Profil, deine Merkliste und dein Zugang sind gelöscht. Du kannst jederzeit ein neues Konto anlegen.`
- **Z. 525:** `Du kannst alle Funktionen nutzen, die es bei Edufy schon gibt.`
- **Z. 526:** `Kontakt zu Unternehmen gibt es noch nicht. Wenn die Funktion kommt, entscheidest du selbst, ob und wem du schreibst – wenn du jünger als 16 bist, erst nachdem deine Eltern auch dafür zugestimmt haben.`
- **Z. 580–581 (ab 16):** Überschrift `Du bist jetzt 16 – ab jetzt entscheidest du selbst.` und Text `Ab 16 brauchst du nach dem Datenschutzrecht keine Zustimmung deiner Eltern mehr, um Edufy zu nutzen. Sprich trotzdem gern mit ihnen darüber.`
- **Z. 547–551:** nur bei M-2 Option A oder C. Nach einer Ablehnung den Button „Andere Adresse angeben“ ausblenden (R-S7). Text: `Deine Eltern haben die Freigabe abgelehnt. Wenn sie es sich anders überlegen, kannst du ihnen eine neue E-Mail schicken. Eine andere Adresse geht nach einer Ablehnung nur über hallo@edufy.world.`
- **Neu, Vorwarnung (M-2 B, ab Tag 21):** `Deine Eltern haben noch nicht zugestimmt. Ohne ihre Freigabe löschen wir dein Konto am [Datum]. Sag ihnen Bescheid oder schick die E-Mail noch einmal.`

### E-SK-5 · Benachrichtigung an das Kind vor einer Löschung durch die Eltern (neue Mail, nach 3.7 (4))
```
Betreff: Dein Edufy-Konto wurde gelöscht
Hallo [Vorname],
ein Elternteil hat die Freigabe für dein Edufy-Konto abgelehnt oder zurückgenommen. Deshalb haben wir dein Konto mit deiner Merkliste gelöscht. Sprich am besten mit deinen Eltern darüber. Ab 16 kannst du selbst entscheiden und ein neues Konto anlegen.
Fragen? hallo@edufy.world
Dein Edufy-Team
```

### E-SK-6 · Kindgerechte Datenschutz-Kurzinfo (132 Wörter; Verlinkung Registrierung, Dashboard, DSE Nr. 12)
```
Datenschutz bei Edufy – kurz erklärt

Edufy ist kostenlos. Für dein Konto speichern wir deinen Vornamen, Monat und Jahr deiner Geburt, deine Klasse, deine Schulform, deine E-Mail-Adresse und deine Merkliste. Name und PLZ deiner Schule nur, wenn du sie angibst.

Bist du unter 16? Dann fragen wir deine Eltern per E-Mail, ob sie einverstanden sind. Ab 16 entscheidest du selbst.

Wir verkaufen deine Daten nicht. Unternehmen bekommen von uns keine Daten über dich.

Deine Daten liegen auf Servern von Firmen, die für uns arbeiten. Sie dürfen die Daten nicht für sich nutzen.

Du darfst jederzeit fragen, was wir über dich gespeichert haben. Du darfst Fehler berichtigen lassen. Und du kannst dein Konto selbst löschen. Schreib uns einfach: hallo@edufy.world.

Du findest etwas unfair? Dann darfst du dich bei einer Datenschutz-Behörde beschweren.

Verantwortlich: [Firma, Ort]. Alles genau: Datenschutzerklärung.
```
Sobald es die Kontaktfunktion gibt, den Satz „Unternehmen bekommen …“ anpassen und eine neue Version anlegen.

### E-SC-1 · Hinweisbox auf allen vier Inhaltsseiten (oberhalb der Quellenbox) – Pilot-Bedingung
Zusätzlich das jeweilige Kopffeld `hinweis_oeffentlich` und bei jedem Eintrag dessen `hinweis_oeffentlich` ausgeben.
```
Gut zu wissen: Wir stellen diese Angaben sorgfältig zusammen und prüfen sie regelmäßig an den genannten amtlichen Quellen. Beträge und Regeln können sich aber ändern, und Fehler sind nicht ganz auszuschließen. Verbindlich sind nur die Auskünfte und Bescheide der zuständigen Stellen. Das ist eine Orientierung, keine Beratung.
```

### E-SC-2 · Vergütungstabelle, Hinweis unter der Tabelle (berufe.html:596; ersetzt den heutigen Satz)
```
Tariflicher Durchschnitt laut BIBB (Stand 1. Oktober 2025, Bereich [IH/Hw/FB/ÖD/Lw]). Was du wirklich bekommst, steht in deinem Ausbildungsvertrag. Betriebe ohne Tarifvertrag dürfen höchstens 20 % unter dem Tarif liegen, der für ihre Branche und Region gilt, und müssen mindestens die gesetzliche Mindestausbildungsvergütung zahlen.
```
In `hinweis_oeffentlich` aller Berufe ebenso „unter dem Tarif, der für ihre Branche und Region gilt“ statt „darunter“.

### E-SC-3 · Friseur bzw. jeder Wert unter der Mindestvergütung (direkt unter der Tabelle, hervorgehoben)
```
Achtung: Diese tariflichen Durchschnittswerte liegen unter der gesetzlichen Mindestausbildungsvergütung. Für Ausbildungen, die 2026 beginnen, sind das mindestens 724 € im 1., 854 € im 2. und 977 € im 3. Jahr; für Beginn 2027 mindestens 764 €, 902 € und 1.031 €. Weniger darf nur ein Betrieb zahlen, der an einen Tarifvertrag gebunden ist. Betriebe ohne Tarifvertrag müssen mindestens die Mindestvergütung zahlen.
Quelle: § 17 Berufsbildungsgesetz; Bekanntmachungen der Mindestvergütung für 2026 und 2027 (Bundesgesetzblatt).
```
Die Beträge **jährlich zum 1. November** an der Bekanntmachung prüfen (Wiedervorlage in QUELLEN.md ergänzen, heute steht „1. Januar“).

### E-SC-4 · Berufe, Einleitung (berufe.html:195)
`Was machst du in der Ausbildung, wie lange dauert sie und was verdienen Azubis im Schnitt? Such dir einen Beruf aus – ohne Anmeldung.`

### E-SC-5 · Linkbeschriftung Förderungen (foerderungen.html:569)
- Regel: „Zur offiziellen Stelle“ nur, wenn der Link zu einer Behörde, Kammer, Stiftung des Bundes oder Körperschaft führt. Sonst `Zur Übersicht ([Herausgeber])`.
- Meisterprämie: `Zur Übersicht (Deutsche Handwerks Zeitung)`, bis die Sekundärquelle durch eine amtliche oder Kammer-Übersicht ersetzt ist (QUELLEN.md, Lücke 7).
- Wohngeld: Link auf die Informationsseite des zuständigen Bundesministeriums bzw. den Wohngeldrechner ändern (URL zu prüfen), Beschriftung `Zur offiziellen Stelle`. Den Gesetzestext nur in der Quellenzeile verlinken.

### E-SC-6 · Selbstcheck (foerderungen.html:229–230, 530–531)
- Z. 229: `<strong>Unverbindliche Orientierung – kein Bescheid, keine Beratung</strong>`
- Z. 230: `Der Check zeigt dir nur, welche Förderungen du dir genauer ansehen solltest. Ob du eine Förderung bekommst und wie viel, entscheidet allein die zuständige Stelle. Deine Antworten bleiben in deinem Browser und werden nicht an uns gesendet.`
- Z. 530: `Deine Orientierung`
- Z. 531: `Unverbindlich – kein Bescheid, keine Beratung. Die Entscheidung trifft die zuständige Stelle. Deine Antworten werden nicht gespeichert.`
- Z. 532: `Könnte zu dir passen – prüf die Voraussetzungen`

### E-SC-7 · Wohngeld (foerderungen.json:291)
```
Wichtig für Azubis und Studierende: Wenn deine Ausbildung oder dein Studium grundsätzlich mit BAB bzw. BAföG gefördert werden kann, bekommst du in der Regel kein Wohngeld – auch dann nicht, wenn dein Antrag nur wegen des Einkommens abgelehnt wurde. Ausnahmen gibt es zum Beispiel, wenn du die Förderung nur als Darlehen bekommst oder wenn in deinem Haushalt jemand ohne diesen Anspruch lebt (etwa dein eigenes Kind).
```
Zeile 292 (die bisherige Ausnahmeliste) entfällt. Vor `geprueft:true` am Gesetzestext § 20 Abs. 2 WoGG prüfen.

### E-SC-8 · Navigator (navigator.html:10, 229)
- Z. 229: `Drei kurze Fragen – dann siehst du, welche Wege es für dich geben kann. Deine Antworten werden nicht an uns gesendet; sie stehen nur in der Adresszeile deines Browsers, damit du dein Ergebnis teilen kannst.`
- Z. 10 (Meta): `In drei Schritten zu möglichen Bildungswegen: Schulform, Klasse, Interesse. Ohne Anmeldung, deine Antworten werden nicht an uns gesendet.`
- Footer der Content-Seiten („ohne Anmeldung, ohne Tracking, ohne Cookies“): unverändert zulässig.

### E-SC-9 · Duale Studiengänge (studium.json, `nc_hinweis`)
`… Die Hochschule prüft zusätzlich die Hochschulzugangsberechtigung; einen festen NC gibt es in der Regel nicht.`

### E-SC-10 · „Stand“ solange ungeprüft (Quellenbox aller Seiten)
Solange in der Datei ein Eintrag `geprueft:false` hat:
`Inhalte im Aufbau – einzelne Angaben prüfen wir noch an den amtlichen Quellen.`
„Stand der Inhalte: [Monat/Jahr]“ erst nach der dokumentierten Prüfung.

---

## 7. Ersetzungstexte Datenschutzerklärung (E-DS-9 bis E-DS-18)

Nummerierung im Anschluss an E-DS-1 bis E-DS-8 aus L-001. Der PM entscheidet, ob neue Hauptnummern eingefügt werden. Mein Vorschlag:
- Nr. 6 wird „Registrierung und Nutzerkonten“ mit den Unterabschnitten Förderverein, Schülerkonto und Eltern-Freigabe.
- Neue Nr. 8 „E-Mail-Versand“ und neue Nr. 9 „Inhaltsseiten“. Die bisherigen Nr. 8–15 werden zu 10–17.
- Die Verweise unten nutzen Anker, keine Nummern.

### E-DS-9 · Neuer Unterabschnitt in Nr. 6: Schülerkonto
```html
<h3 id="registrierung-schueler">Schülerkonto</h3>
<p><strong>Welche Daten:</strong></p>
<ul>
  <li>Pflichtangaben: Vorname, Geburtsmonat und -jahr (kein Geburtstag), Klasse, Schulform, E-Mail-Adresse und Passwort (wird von Supabase nur als kryptografischer Hash gespeichert).</li>
  <li>Freiwillig: Name und Postleitzahl der Schule.</li>
  <li>Bei unter 16-Jährigen: die E-Mail-Adresse eines Elternteils (siehe „Eltern-Freigabe“).</li>
  <li>Merkliste: welche Berufe, Studiengänge und Förderungen gemerkt wurden, mit Zeitpunkt.</li>
  <li>Kontostand: eingeschränkt oder freigegeben, Art und Zeitpunkt der Freischaltung, Zeitpunkt der Registrierung und Version des dabei angezeigten Datenschutzhinweises.</li>
  <li>Technische Kontodaten: Zeitpunkt der Registrierung, der E-Mail-Bestätigung und der letzten Anmeldung. <span class="ph">[BITTE PRÜFEN: IP-Adressen in Supabase-Auth-Audit-Logs, Speicherdauer]</span></li>
</ul>
<p><strong>Ablauf:</strong> Bis die E-Mail-Adresse bestätigt ist, speichern wir die Formularangaben – bei unter 16-Jährigen einschließlich der Eltern-Adresse – vorübergehend in den Metadaten des Kontos. Nach der Bestätigung übernehmen wir sie in die Datenbank und löschen sie aus den Metadaten. Konten, deren E-Mail-Adresse nicht innerhalb von 7 Tagen bestätigt wird, löschen wir. Nach der Anmeldung speichert der Browser ein Anmelde-Token (siehe „Cookies und lokaler Speicher“).</p>
<ul>
  <li>Zweck: Bereitstellung des Kontos und der Merkliste, Anzeige passender Inhalte (z.&nbsp;B. Bildungswege für die Schulform) und Prüfung, ob die Zustimmung der Eltern nötig ist.</li>
  <li>Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO (Nutzungsverhältnis nach unseren <a href="[Link]">Nutzungsbedingungen</a>). Solange bei unter 16-Jährigen die Entscheidung der Eltern aussteht, Art. 6 Abs. 1 lit. f DSGVO: Unser berechtigtes Interesse ist es, das vom Kind begonnene Freigabeverfahren durchzuführen. Dafür nutzen wir nur die genannten Angaben, geben sie an niemanden weiter und löschen das Konto, wenn innerhalb von 30 Tagen keine Freigabe erfolgt. <span class="ph">[BITTE PRÜFEN nach Anwaltsantwort Fragen 4 und 20]</span></li>
  <li>Pflichtangaben: Es gibt keine gesetzliche Pflicht, uns diese Daten zu geben. Ohne die Pflichtangaben können wir aber kein Konto anlegen.</li>
  <li>Empfänger: Supabase als Auftragsverarbeiter (Datenbank, Anmeldung, Bestätigungs- und Passwort-E-Mails) und unser E-Mail-Versanddienst (siehe „E-Mail-Versand“). Unternehmen, Fördervereine und Schulen erhalten keine Daten aus dem Schülerkonto.</li>
  <li>Speicherdauer: bis zur Löschung des Kontos. Das Konto kann jederzeit im Dashboard unter „Konto löschen“ gelöscht werden; Profil, Merkliste und Zugang löschen wir dann sofort, aus Datensicherungen nach spätestens <span class="ph">[BITTE AUSFÜLLEN: Tage laut Supabase]</span>. Konten von unter 16-Jährigen ohne Freigabe löschen wir nach 30 Tagen, nach Ablehnung oder Widerruf durch die Eltern sofort. Konten ohne Anmeldung in den letzten 24 Monaten löschen wir nach vorheriger Nachricht. <span class="ph">[BITTE PRÜFEN: Entscheidungen M-2 und M-7]</span></li>
  <li>Wir bewerten Schülerinnen und Schüler nicht und treffen keine automatisierten Entscheidungen (Art. 22 DSGVO).</li>
</ul>
```

### E-DS-10 · Neuer Unterabschnitt in Nr. 6: Eltern-Freigabe (Art.-14-Information)
```html
<h3 id="eltern-freigabe">Eltern-Freigabe bei Schülerinnen und Schülern unter 16 Jahren</h3>
<p>Legt ein Kind unter 16 Jahren ein Konto an, gibt es die E-Mail-Adresse eines Elternteils an. Diese Daten erhalten wir also nicht von Ihnen, sondern von Ihrem Kind.</p>
<p><strong>Welche Daten:</strong> Ihre E-Mail-Adresse. Wenn Sie entscheiden: Ihre Entscheidung (Freigabe, Ablehnung, Widerruf) mit Zeitpunkt, Ihr Vor- und Nachname, Ihre Bestätigung der Sorgeberechtigung sowie die Versionen der E-Mail und der Seite, die Sie gesehen haben. Für den persönlichen Link speichern wir nur einen nicht umkehrbaren Prüfwert (Hash), nicht den Link selbst. Ihre IP-Adresse und Browserkennung speichern wir nicht als Nachweis.</p>
<p><strong>Ablauf:</strong> Wir senden Ihnen eine E-Mail mit einem persönlichen Link. Zum Freigeben ist er 14 Tage gültig; ablehnen und widerrufen können Sie jederzeit, auch per E-Mail an <a href="mailto:hallo@edufy.world">hallo@edufy.world</a>. Auf der Seite zeigen wir Ihnen die Angaben Ihres Kindes. Je Konto verschicken wir höchstens 3, an dieselbe Adresse höchstens 5 Anfragen in 24 Stunden. Ab dem 16. Geburtstag Ihres Kindes gilt der Link nicht mehr zum Widerrufen oder Löschen, weil Ihr Kind dann nach Art. 8 Abs. 1 DSGVO selbst entscheiden kann.</p>
<ul>
  <li>Zweck: Einholen und Nachweis Ihrer Zustimmung, Schutz vor Missbrauch.</li>
  <li>Rechtsgrundlage: Für die Nutzung Ihrer E-Mail-Adresse Art. 6 Abs. 1 lit. f DSGVO – unser berechtigtes Interesse und das Ihres Kindes ist es, Ihre Zustimmung einzuholen. Ihre Freigabe ist Ihre Zustimmung als gesetzliche Vertretung zur Nutzung des Kontos durch Ihr Kind (Art. 8 Abs. 1 DSGVO, § 108 BGB). Den Nachweis bewahren wir nach Art. 6 Abs. 1 lit. f DSGVO in Verbindung mit Art. 7 Abs. 1 DSGVO auf. <span class="ph">[BITTE PRÜFEN nach Anwaltsantwort Fragen 20 und 22]</span></li>
  <li>Empfänger: Supabase und unser E-Mail-Versanddienst als Auftragsverarbeiter. Ihr Kind sieht in seinem Konto Ihre E-Mail-Adresse und den Stand der Anfrage, nicht Ihren Namen.</li>
  <li>Speicherdauer: Reagieren Sie nicht, löschen wir Ihre Adresse mit dem Konto nach spätestens 30 Tagen. Wurde ein neuer Link verschickt oder ist ein Link abgelaufen, löschen wir die Adresse aus der alten Anfrage nach 7 Tagen. Wählen Sie „Ich kenne dieses Kind nicht“, löschen wir Ihre Adresse sofort aus der Anfrage; damit Sie keine weiteren Anfragen bekommen, speichern wir 12 Monate lang nur einen nicht umkehrbaren Prüfwert Ihrer Adresse. Eine Ablehnung löschen wir mit dem Konto. Eine erteilte Freigabe speichern wir, solange das Konto besteht; nach Widerruf oder Löschung des Kontos bewahren wir den Nachweis mit eingeschränktem Zugriff bis zum Ende des dritten darauffolgenden Kalenderjahres auf, um nachweisen zu können, dass die Zustimmung vorlag (Art. 17 Abs. 3 lit. e DSGVO). <span class="ph">[BITTE PRÜFEN nach Anwaltsantwort Frage 24]</span></li>
  <li>Ihre Rechte: siehe „Ihre Rechte“. Sie können der Nutzung Ihrer Adresse jederzeit widersprechen; dann schließen wir die Anfrage.</li>
</ul>
```

### E-DS-11 · Merkliste
In E-DS-9 enthalten. Kein eigener Abschnitt nötig, solange die Merkliste nur im Konto liegt und nicht ausgewertet wird. Sobald sie für Empfehlungen oder Statistiken genutzt wird, kommt ein eigener Abschnitt dazu (E-DS-8 Profiling aus L-001).

### E-DS-12 · Neue Nr. „E-Mail-Versand“ und Ergänzung Nr. 7 (Supabase)
- **Nr. 7, erster Satz:**
  `Für die Speicherung der Wartelisten-, Registrierungs- und Schülerkontodaten (einschließlich Eltern-Freigaben und Merkliste) sowie für die Anmeldung nutzen wir den Dienst Supabase als Auftragsverarbeiter nach Art. 28 DSGVO.`
- **Neue Nr.:**
```html
<h2 id="email-versand">E-Mail-Versand</h2>
<p>Bestätigungs- und Passwort-E-Mails verschickt <span class="ph">[BITTE PRÜFEN: Supabase oder eigener SMTP-Dienst]</span>. Die E-Mail an Eltern verschickt eine Server-Funktion bei Supabase („Edge Function“) über den E-Mail-Dienst <span class="ph">[BITTE AUSFÜLLEN: Anbieter, Sitz, Auftragsverarbeitungsvertrag vom …, ggf. Drittlandgrundlage]</span>. Die Funktion erzeugt den persönlichen Link, speichert davon nur einen Prüfwert und protokolliert weder den Link noch E-Mail-Adressen. Öffnungen und Klicks werten wir nicht aus. Der Anbieter speichert Versandprotokolle für <span class="ph">[BITTE AUSFÜLLEN]</span>. <span class="ph">[BITTE PRÜFEN: Region der Edge Function (EU); Tracking beim Anbieter abgeschaltet]</span></p>
<p>Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO (Konto) bzw. lit. f DSGVO (Eltern-Freigabe).</p>
```

### E-DS-13 · Neue Nr. „Inhaltsseiten ohne Anmeldung“
```html
<h2 id="inhaltsseiten">Berufe, Studium, Förderungen und Bildungsweg-Navigator</h2>
<p>Diese Seiten können Sie ohne Konto nutzen. Wir setzen dort keine Cookies, speichern nichts im Speicher Ihres Browsers und binden keine fremden Dienste ein. Die Inhalte lädt Ihr Browser als Datei von unserem Server; dabei entstehen nur die Server-Logfiles (siehe „Hosting“). Ihre Antworten im Förder-Selbstcheck werden nur in Ihrem Browser ausgewertet und nicht an uns übertragen. Im Bildungsweg-Navigator steht Ihre Auswahl (Schulform, Klasse, Interesse) im Teil der Adresse hinter dem Zeichen „#“. Dieser Teil wird nicht an unseren Server übertragen, kann aber in Ihrem Browserverlauf stehen und ist enthalten, wenn Sie den Link teilen. Links zu anderen Stellen öffnen deren Websites in einem neuen Fenster; dabei übermitteln wir keine Herkunftsadresse (Referrer). Für die Inhalte dieser Websites sind deren Anbieter verantwortlich.</p>
```

### E-DS-14 · Nr. 12 „Kinder und Jugendliche“ (datenschutz.html:186–188), vollständig ersetzen – Pilot-Bedingung
```html
<p>Edufy richtet sich auch an Schülerinnen und Schüler ab 13 Jahren. Bei Minderjährigen erheben wir nur die Daten, die wir für das Konto brauchen (siehe „Schülerkonto“), und nutzen sie nicht für Werbung.</p>
<p><strong>Unter 16 Jahren:</strong> Das Konto ist eingeschränkt, bis ein sorgeberechtigtes Elternteil über einen Link per E-Mail zustimmt (siehe „Eltern-Freigabe“). Ohne Zustimmung löschen wir das Konto nach 30 Tagen; lehnen die Eltern ab oder widerrufen sie ihre Freigabe, löschen wir es sofort. <strong>Ab 16 Jahren</strong> können Schülerinnen und Schüler selbst entscheiden (Art. 8 Abs. 1 DSGVO).</p>
<p>Unternehmen erhalten von uns keine personenbezogenen Daten von Schülerinnen und Schülern. Eine Funktion zur Kontaktaufnahme mit Unternehmen gibt es noch nicht. Bevor sie startet, ergänzen wir diese Erklärung und holen bei unter 16-Jährigen eine gesonderte Zustimmung der Eltern ein.</p>
<p>In die Warteliste können sich Schülerinnen und Schüler erst ab 16 Jahren selbst eintragen; für Jüngere können sich die Eltern vormerken lassen.</p>
<p><a href="[Link]">Datenschutz kurz erklärt – für Schülerinnen und Schüler</a></p>
```
(Die Sätze zu 30 Tagen und „sofort“ gelten nach M-2 B.)

### E-DS-15 · Nr. 15 „Cookies und lokaler Speicher“ (datenschutz.html:207), vollständig ersetzen
```html
<p>Wir setzen keine Cookies und nutzen keine Analyse- oder Werbedienste. Wenn Sie sich anmelden (als Förderverein oder mit einem Schülerkonto), speichert Ihr Browser ein Anmelde-Token von Supabase im lokalen Speicher („localStorage“), damit Sie angemeldet bleiben; es wird beim Abmelden gelöscht. Während der Registrierung merkt sich Ihr Browser Ihre E-Mail-Adresse im Sitzungsspeicher („sessionStorage“), damit Sie die Bestätigungs-E-Mail erneut anfordern können. Auf der Seite für die Eltern-Freigabe hält Ihr Browser den persönlichen Link im Sitzungsspeicher, damit Sie die Seite neu laden können; wir entfernen ihn zugleich aus der Adresszeile. Einträge im Sitzungsspeicher werden beim Schließen des Browser-Tabs automatisch gelöscht und nicht an uns übertragen. Im Bildungsweg-Navigator steht Ihre Auswahl nur in der Adresszeile (siehe „Berufe, Studium, Förderungen und Bildungsweg-Navigator“). All das ist für die von Ihnen gewünschte Funktion unbedingt erforderlich (§ 25 Abs. 2 Nr. 2 TDDDG); eine Einwilligung ist dafür nicht nötig. <span class="ph">[BITTE PRÜFEN: Gültigkeitsdauer des Tokens laut Supabase-Einstellungen]</span></p>
```

### E-DS-16 · Nr. 9 „Rechtsgrundlagen im Überblick“ (datenschutz.html:168, 170, 172)
- Z. 168: `<li>Art. 6 Abs. 1 lit. b DSGVO – Vertragserfüllung (Nutzerkonten von Fördervereinen und Schülerinnen und Schülern, Leistungen der Plattform).</li>`
- Z. 170: `<li>Art. 6 Abs. 1 lit. f DSGVO – berechtigtes Interesse (Betrieb und Sicherheit der Website; Kommunikation mit Ansprechpersonen von Fördervereinen; freiwillige Telefonnummer; Eltern-Freigabeverfahren; Schülerkonto bis zur Entscheidung der Eltern; Nachweis erteilter Freigaben).</li>`
- Z. 172: `<p>Bei Kindern unter 16 Jahren holen wir für die Nutzung des Schülerkontos die Zustimmung eines sorgeberechtigten Elternteils ein (vgl. Art. 8 DSGVO; siehe „Eltern-Freigabe“).</p>`

### E-DS-17 · Nr. 10 „Speicherdauer“ (datenschutz.html:175), anhängen
`Für Schülerkonten und Eltern-Freigaben gelten die Fristen in den Abschnitten „Schülerkonto“ und „Eltern-Freigabe“.`

### E-DS-18 · Nr. 11 „Empfänger“ (datenschutz.html:178–181)
- Z. 178: `Ihre Daten verarbeiten in unserem Auftrag die oben genannten technischen Dienstleister (Vercel, Supabase, E-Mail-Versanddienst [Name]) als Auftragsverarbeiter. Andere Empfänger gibt es nur in den folgenden Fällen:`
- Z. 180: `<li>Unternehmen: derzeit keine personenbezogenen Daten von Schülerinnen und Schülern. Geplant sind anonyme Statistiken je Schule; persönliche Angaben sollen Unternehmen künftig nur erhalten, wenn eine Schülerin oder ein Schüler selbst Kontakt aufnimmt – bei unter 16-Jährigen nur nach gesonderter Freigabe der Eltern.</li>`
- Neu: `<li>Eltern: Bei unter 16-Jährigen erhält die angegebene Eltern-Adresse eine E-Mail mit dem Vornamen des Kindes; auf der Freigabe-Seite sieht sie die Angaben aus dem Schülerkonto.</li>`
- Inhaltsverzeichnis (Z. 80–91) um die neuen Abschnitte ergänzen.

---

## 8. Offene Punkte (intern)

1. **Prüfung aller Inhalte an der Primärquelle.** Heute sind 0 % geprüft, weil amtliche Seiten in der Agentenumgebung gesperrt waren. Mindestens nötig:
   - die BIBB-Excel 2025 für alle 141 Werte
   - SBB, bafoeg.de, aufstiegs-bafoeg.de, familienportal.de
   - § 20 WoGG
   - die Bekanntmachungen zur Mindestvergütung 2026 und 2027
   - die KMK-Beschlüsse für `bildungswege.json`

   Erst dann `geprueft:true` setzen. Owner: Marcus bzw. Content-Redaktion mit Zugriff.
2. **Merken-Funktion auf den Content-Seiten:** Sie fehlt (R-S17). Wenn sie kommt, gilt Folgendes: Die Inhaltsseiten laden dann für angemeldete Nutzer Supabase. E-DS-13 („binden keine fremden Dienste ein“, „speichern nichts“) ist dann für angemeldete Nutzer anzupassen.
3. **Umsetzung der Fristen** (3.6) erfordert Schemaänderungen: eigene Nachweis-Tabelle, Sperrliste, Cron oder Edge Function für Löschungen. Owner: edufy-dev-schueler nach PM-Freigabe.
4. **Wiedervorlage QUELLEN.md:** Die Mindestvergütung zum 1. November statt zum 1. Januar prüfen, weil die Bekanntmachung bis 1. November erscheint. Neu aufnehmen: Linkcheck aller externen Links vierteljährlich.
5. Der Text des **Info-Mails an die Eltern bei der Kontaktaufnahme** (M-3) und der **gesonderten Kontakt-Freigabe** entsteht erst mit dem Unternehmensmodul (U-002). Dann ist eine neue Legal-Prüfung nötig, einschließlich DSA (Briefing Frage 15).
6. Prüfen, ob Supabase-Auth Bestätigungs-Mails an Kinder über den Standard-Mailserver von Supabase verschickt werden (Anbieter, Region). Wenn ja, in E-DS-12 nennen.
7. In dieser Sitzung nicht abrufbar (DNS gesperrt): `gesetze-im-internet.de` und `edpb.europa.eu`. Damit das geprüft werden kann, müssen beide Hosts in den Netzwerkeinstellungen der Sitzung freigegeben werden. Bis dahin sind die so gekennzeichneten Normtexte und die EDSA-Randnummern „zu prüfen“.

---

## 9. Live- und Pilot-Blocker Schülerbereich (Checkliste)

Status heute: **interner Test mit Testdaten zulässig, Pilot mit echten Schülerinnen und Schülern blockiert.**

### P0 – vor dem ersten echten Schülerkonto
- [ ] P0-1 **Anwalt:** Briefing-Fragen 3, 4, 5, 7 sowie neue Fragen 19–25 beantwortet. Texte E-SK-1, E-SK-2 und E-DS-9 bis E-DS-18 freigegeben.
- [ ] P0-2 **GmbH gegründet**, Impressum vollständig, Datenschutzerklärung ohne Platzhalter und mit E-DS-9 bis E-DS-18, kindgerechte Kurzinfo (E-SK-6) veröffentlicht und verlinkt.
- [ ] P0-3 **Nutzungsbedingungen für Schülerinnen, Schüler und Eltern** (Briefing, Liefergegenstand 4) liegen vor, sind in der Registrierung verlinkt (E-SK-3), und ihre Version wird gespeichert.
- [ ] P0-4 **DSFA** abgeschlossen, **DSB** benannt und geschult (Marcus, offene Entscheidung), Verzeichnis der Verarbeitungstätigkeiten mit den Verarbeitungen „Schülerkonto“ und „Eltern-Freigabe“.
- [ ] P0-5 **AV-Verträge** mit Supabase, Vercel und dem **Mail-Anbieter** (M-6) abgeschlossen. Supabase-Region EU, Region der Edge Function geprüft, Transfer-Folgenabschätzung dokumentiert.
- [ ] P0-6 **Entscheidungen M-2 und M-3** getroffen und umgesetzt: Freigabe nur für das Konto, Kontaktfunktion gesondert, Fristen für wartende und abgelehnte Konten.
- [ ] P0-7 **Korrekturen im Eltern-Verfahren** umgesetzt: R-S1, R-S2, R-S4, R-S5, R-S6, R-S7(a), R-S10, R-S11, R-S13.
- [ ] P0-8 **Löschroutinen** aktiv: unbestätigte Konten (7 Tage), wartende Konten (30 Tage), ersetzte Eltern-Adressen (7 Tage), Nachweis-Fristen. Frist der Datensicherungen dokumentiert.
- [ ] P0-9 **Postfach hallo@edufy.world** funktioniert. Es ist der zugesagte zweite Weg für Widerruf und Löschung. Ein Support-Prozess für Anliegen von Eltern ab 16 und für „Ich kenne das Kind nicht“ ist festgelegt.
- [ ] P0-10 **Inhalte:** alle angezeigten Werte, Voraussetzungen und Bildungswege an der Primärquelle geprüft, `hinweis_oeffentlich` wird ausgegeben (E-SC-1), Hinweis zur Mindestvergütung (E-SC-3), Linkbeschriftungen (E-SC-5), „Stand“-Regel (E-SC-10).
- [ ] P0-11 **Testrunde edufy-test-schueler** (Lena 15, Jonas 18) mit Testdaten durchlaufen. Dazu gehören: falsche Eltern-Adresse, Ablehnung, Widerruf, 16. Geburtstag während einer offenen Anfrage, Löschung durch Eltern und durch das Kind.
- [ ] P0-12 **Schulrecht:** Bevor Schülerinnen und Schüler über Fördervereine oder Schulen angesprochen werden, sind die zulässigen Verteilwege für Einladungslinks geklärt (Briefing Frage 2 c).

### P1 – kurz nach dem Pilotstart bzw. vor dem Unternehmensmodul
- [ ] Sperrliste „Ich kenne dieses Kind nicht“ (R-S15), Plausibilitätshinweis Alter und Klasse (3.1 b), Auffälligkeitsprüfung (3.1 c).
- [ ] Hinweis zum 16. Geburtstag im Dashboard (E-SK-4), Benachrichtigung an das Kind vor einer Löschung (E-SK-5).
- [ ] Merken-Funktion auf den Content-Seiten und Anpassung von E-DS-13.
- [ ] M-1, M-5 und M-7 entschieden.
- [ ] Vor der Kontaktfunktion: gesonderte Eltern-Freigabe, Info-Mail bei jeder Kontaktaufnahme, Prüfung nach DSA, neue Legal-Prüfung.

---

## 10. Fragenkatalog für den Anwalt (Fortsetzung des Briefings, Fragen 19–30)

Die Fragen schließen an die Fragen 1–18 des Briefings `docs/legal/2026-11-25-anwalts-briefing.md` an. Gruppen wie im Briefing. Das Briefing selbst ändere ich nicht.

### Gruppe I – vor Pilotstart zwingend (Schülerbereich)

**Frage 19 – Eltern-Freigabe: Verfahren im Einzelnen (Art. 8 Abs. 2 DSGVO; Ergänzung zu Frage 3)**
Das Verfahren besteht aus folgenden Elementen:
- Das Kind gibt eine Eltern-Adresse an, die nicht die eigene ist.
- Wir schicken einen Link, der 14 Tage gültig ist. Gespeichert wird nur sein Hash.
- Die Eltern geben ihren Namen an und bestätigen die Sorgeberechtigung.
- Gespeichert werden Zeitpunkt und Textversion.
- Rate-Limit: 3 Mails je Konto bzw. 5 je Adresse in 24 Stunden.

Bekannte Schwächen: Das Alter ist eine Selbstauskunft, das Kind kann eine zweite eigene Adresse angeben, Name und Sorgeberechtigung werden nicht geprüft.
- Genügt das für ein Konto **ohne** Außenwirkung (Inhalte, Merkliste)?
- Was ist zusätzlich nötig, wenn ein Kind unter 16 später **selbst Kontakt zu Unternehmen** aufnimmt? Wir planen eine gesonderte Freigabe und eine Info-Mail an die Eltern bei jeder Kontaktaufnahme. Braucht es einen zweiten Kanal, z. B. einen SMS-Code?
- Ist eine „Vorab-Freigabe“ für eine noch nicht beschriebene Funktion wirksam?

*Vorläufige Einschätzung:* Für das Konto heute: ja. Für den Kontakt: nur mit gesonderter Freigabe und Info-Mail bei jeder Kontaktaufnahme. Einen zweiten Kanal halten wir für unverhältnismäßig. Eine Vorab-Freigabe halten wir für unwirksam.

**Frage 20 – Rechtsgrundlage und Höchstdauer des wartenden Kontos (Art. 6 Abs. 1 lit. b, f DSGVO; § 108 BGB)**
Trägt Art. 6 Abs. 1 lit. f (hilfsweise lit. b Alt. 2) die Speicherung von Vorname, Geburtsmonat und -jahr, Klasse, Schulform, freiwilliger Schule und PLZ sowie Merkliste, bis die Eltern entscheiden? Ist eine Höchstdauer von 30 Tagen angemessen? Darf das Konto nach einer **ausdrücklichen Ablehnung** eingeschränkt weiterbestehen, oder ist zu löschen?
*Vorläufige Einschätzung:* lit. f, befristet auf 30 Tage. Nach einer Ablehnung löschen.

**Frage 21 – Übergang mit 16 (Art. 8 Abs. 1 DSGVO; §§ 1626 ff. BGB)**
- Darf ein Kind, das inzwischen sicher 16 ist, sein Konto selbst freischalten, auch wenn die Eltern vorher abgelehnt hatten?
- Wirkt ein Widerruf der Eltern, der **nach** dem 16. Geburtstag erklärt wird, noch?
- Dürfen Eltern eines 16- oder 17-Jährigen die Löschung verlangen, und wie gehen wir mit solchen Anfragen um?
- Müssen wir das Kind mit 16 zur eigenen Bestätigung auffordern?

*Vorläufige Einschätzung:* Selbstfreischaltung ja. Der spätere Widerruf der Eltern wirkt datenschutzrechtlich nicht mehr. Anfragen von Eltern ab 16 prüfen wir im Einzelfall über den Support. Ein freundlicher Hinweis an das Kind genügt.

**Frage 22 – Geschäftsfähigkeit und Nutzungsbedingungen (§§ 106–108, 1629, 1687 BGB; Art. 8 Abs. 3 DSGVO; Ergänzung zu Frage 4)**
- Wie müssen die Nutzungsbedingungen gestaltet sein, damit der Vertrag für 13- bis 17-Jährige möglichst „lediglich rechtlich vorteilhaft“ ist? Beispiele: keine Zahlungspflicht, keine Rechteeinräumung, keine Haftung, Verhaltensregeln nur als Hausrecht. Ist das überhaupt erreichbar?
- Ist die Eltern-Freigabe zugleich die Genehmigung nach § 108 BGB?
- Genügt die Erklärung **eines** Elternteils bei gemeinsamer Sorge (Alltagsangelegenheit?), oder braucht es den Zusatz „im Einverständnis mit dem anderen Elternteil“?
- Wie verhält es sich bei Pflegeeltern (§ 1688 BGB)?
- Ist ein Hinweis auf die Nutzungsbedingungen vor dem Button (ohne Checkbox) ausreichend?

*Vorläufige Einschätzung:* Mit schlanken Nutzungsbedingungen ist das Risiko gering, aber nicht ausgeschlossen. Die Freigabe ist zugleich Genehmigung. Wir würden den Zusatz zur gemeinsamen Sorge aufnehmen.

**Frage 23 – Information der Eltern (Art. 14 DSGVO) und Inhalt der Mail**
- Genügt die Kurzinformation in der Mail (Herkunft der Adresse, Zweck, Rechtsgrundlage, Nachweis, Rechte, Verantwortlicher) mit Link auf den Abschnitt der DSE für Art. 14 Abs. 3 lit. b?
- Ist es richtig, die Einzelangaben des Kindes aus Gründen der Datensparsamkeit **nicht** in die Mail aufzunehmen, sondern nur auf der Freigabe-Seite zu zeigen?

*Vorläufige Einschätzung:* ja zu beidem.

**Frage 24 – Aufbewahrung des Freigabe-Nachweises (Art. 5 Abs. 2, 7 Abs. 1, 17 Abs. 3 lit. e DSGVO)**
- Ist es zulässig und geboten, den Nachweis einer erteilten Freigabe (Eltern-Name, -Adresse, Zeitpunkt, Textversionen) nach Widerruf oder Kontolöschung bis zum Ende des dritten Kalenderjahres aufzubewahren, mit beschränktem Zugriff und ohne übrige Kontodaten?
- Sind die übrigen Fristen angemessen: 7 Tage für ersetzte Adressen, 12 Monate für einen Hash in der Sperrliste, 7 Tage für unbestätigte Konten, 24 Monate Inaktivität?

*Vorläufige Einschätzung:* ja. Die 3 Jahre orientieren sich an §§ 195, 199 BGB und § 31 Abs. 2 Nr. 1 OWiG.

**Frage 25 – Löschung durch einen Elternteil über den Link (Art. 12 Abs. 6, 17 DSGVO)**
Reicht der Besitz des Links als Legitimation für die Löschung des Kontos eines unter 16-jährigen Kindes, wenn das Kind vorher benachrichtigt wird? Wir planen: keine Löschung über ersetzte Links und keine Löschung ab 16.
*Vorläufige Einschätzung:* ja.

**Frage 26 – Mindestalter 13 (keine Norm; ErwG 38)**
Gibt es rechtliche Bedenken gegen ein Mindestalter von 13 oder alternativ von 12 Jahren? Gibt es Anforderungen, wenn jüngere Kinder (Klasse 5 und 6) über die Schulen angesprochen werden?
*Vorläufige Einschätzung:* Das ist eine Produktentscheidung. Bei Werbung in Schulen greift Frage 2.

### Gruppe II – vor Veröffentlichung der Inhaltsseiten

**Frage 27 – Inhalte: UWG-Anwendbarkeit und Haftung (§ 2 Abs. 1 Nr. 2, §§ 3 Abs. 4, 5, 5a UWG; § 7 Abs. 1 DDG; § 675 Abs. 2 BGB)**
- Sind die redaktionellen Inhalte einer Plattform, die durch Unternehmenszahlungen finanziert wird, geschäftliche Handlungen?
- Welche Hinweise genügen, um eine Haftung für fehlerhafte Förder- oder Vergütungsangaben gering zu halten? Unser Vorschlag: Sorgfalts- und Verbindlichkeitshinweis E-SC-1, Quelle und Stand je Angabe.
- Darf der BIBB-Tarifdurchschnitt für Friseure, der unter der Mindestausbildungsvergütung liegt, mit dem Hinweis E-SC-3 angezeigt werden (§ 17 Abs. 3, 4 BBiG)?

*Vorläufige Einschätzung:* Eine geschäftliche Handlung ist vertretbar anzunehmen, deshalb gilt der strenge Maßstab. Mit E-SC-1 und E-SC-3 halten wir das Risiko für gering.

**Frage 28 – Förder-Selbstcheck und RDG (§§ 2, 3, 6 RDG; BGH I ZR 113/20)**
Ist ein clientseitiger Ja/Nein-Check, der Förderungen in „könnte passen“, „unklar“ und „eher nicht“ einordnet, ohne Berechnung und ohne Antragshilfe, eine Rechtsdienstleistung? Wo liegt für uns die Grenze, z. B. bei einer individuellen BAB-Berechnung oder einer Chat-Beratung?
*Vorläufige Einschätzung:* Keine Rechtsdienstleistung. Eine individuelle Berechnung oder Beratung würden wir nicht anbieten.

**Frage 29 – Kindgerechte Kurzinformation (Art. 12 Abs. 1 DSGVO, ErwG 58)**
Genügt die Kurzinformation E-SK-6 als erste Ebene neben der vollständigen DSE? Muss sie bei der Registrierung aktiv angezeigt werden, oder reicht ein Link?
*Vorläufige Einschätzung:* Ein Link unmittelbar im Formular reicht.

### Gruppe III – Technik und Dienstleister

**Frage 30 – Mail-Versand und Edge Functions (Art. 28, 44 ff. DSGVO; Ergänzung zu Frage 7)**
- Empfehlen Sie für die Eltern-Mails wegen der Zielgruppe einen Anbieter mit Sitz und Verarbeitung in der EU, oder genügt ein US-Anbieter mit DPF bzw. SCC?
- Ist eine Edge Function ohne festgelegte EU-Region eine Drittlandübermittlung, die gesondert abzusichern ist?

*Vorläufige Einschätzung:* EU-Anbieter und EU-Region bevorzugen. Bei US-Anbietern Transfer-Folgenabschätzung dokumentieren.

---

## 11. Quellen

Abruf am 2026-11-25 über die Websuche. `gesetze-im-internet.de` und `edpb.europa.eu` waren direkt nicht abrufbar (DNS gesperrt). Die Inhalte stammen deshalb aus Suchtreffern bzw. aus Vorwissen und sind als „zu prüfen“ gekennzeichnet.

- Mindestausbildungsvergütung 2026 (724/854/977/1.014 €), BIBB-Pressemitteilung vom 13.10.2025: https://www.bibb.de/de/pressemitteilung_212952.php · https://www.bibb.de/dokumente/pdf/pmmindestausbildungsverg%c3%bctung2026.pdf · https://www.bibb.de/mindestausbildungsverguetung · Gegenprobe: https://www.handwerksblatt.de/betriebsfuehrung/mindestausbildungsverguetung-fuer-auszubildende-steigt-2026-auf-724-euro · https://www.ihk.de/hannover/hauptnavigation/ausbildung-und-weiterbildung/ausbildung/ausbildung-a-z/ausbildungsverguetung-5194568
- Mindestausbildungsvergütung 2027 (764/902/1.031/1.070 €), Bekanntmachung vom 30.09.2026, BGBl. 2026 I Nr. 287: https://www.bibb.de/de/pressemitteilung_229684.php · https://www.gesetze-im-internet.de/bbimindvergfbek_2027/BJNR11F0A0026.html (nicht abrufbar) · https://www.handwerksblatt.de/betriebsfuehrung/mindestausbildungsverguetung-die-neuen-saetze-fuer-2027-stehen-fest
- Tarifvorrang (tarifgebundene Betriebe dürfen darunter liegen), laut BIBB in den Suchtreffern; Normtext § 17 Abs. 3, 4 BBiG aus Vorwissen, zu prüfen: https://www.gesetze-im-internet.de/bbig_2005/__17.html (nicht abrufbar)
- § 20 Abs. 2 WoGG (Ausschluss „dem Grunde nach“, Ausnahme Volldarlehen, Ablehnung der Höhe nach): https://www.hamburg.de/resource/blob/190036/12ff18b345f7f011098cc2ca9f93c82e/d-wohngeld-studium-ausbildung-pdf-data.pdf · https://www1.wiesbaden.de/microsites/kjc/downloads/Wohngeld-Merkblatt_fuer_Schueler_Auszubildende_und_Studierende.pdf · https://www.wohngeld.org/wohngeldgesetz-wogg/paragraph20/ · Gesetzestext https://www.gesetze-im-internet.de/wogg/__20.html (nicht abrufbar)
- EDSA-Leitlinien 05/2020 zur Einwilligung, Abschnitt 7.1.4 (Kinder), Rn. 121–123 (Wechsel der Rechtsgrundlage): https://www.edpb.europa.eu/our-work-tools/our-documents/guidelines/guidelines-052020-consent-under-regulation-2016679_en (nicht abrufbar; Inhalt sinngemäß aus Vorwissen und Sekundärzusammenfassungen, z. B. https://ecovis.lt/?p=3263 → zu prüfen)
- Rechtsprechung (Vorwissen, zu prüfen): BGH, Urt. v. 09.09.2021 – I ZR 113/20 („Smartlaw“, Vertragsgenerator keine Rechtsdienstleistung); BGH, Urt. v. 18.06.2015 – I ZR 74/14 („Haftung für Hyperlinks“).
- Normen: DSGVO Art. 4 Nr. 11, 5, 6, 7, 8, 12, 13, 14, 17, 21, 22, 25, 28, 35, 44 ff.; ErwG 38, 58; BDSG § 38; TDDDG § 25; BGB §§ 106–108, 113, 195, 199, 305, 309 Nr. 7, 327, 675, 1626, 1629, 1687, 1688; BBiG § 17; WoGG § 20; UWG §§ 2, 3, 5, 5a; DDG §§ 5, 7–10; RDG §§ 2, 3, 6; OWiG § 31.
- Interne Grundlagen: `docs/BACKLOG.md`, `docs/CHANGELOG.md` (S-002 bis S-004), `docs/content/QUELLEN.md`, L-001, L-002, Anwalts-Briefing vom 25.11.2026.
