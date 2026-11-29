# Testbericht Schülerbereich – Runde 2 (2026-11-29)

**Getestet:** berufe.html, studium.html, foerderungen.html, navigator.html, vergleich.html (neu), registrierung-schueler.html, dashboard-schueler.html, eltern-freigabe.html. Stand nach S-005 (Konto) und S-006 (Inhaltsseiten).
**Methode:** Lokaler Server (`python3 -m http.server 8080`) und Playwright/Chromium mit 390 px (mobil, Touch) und 1280 px.
- Inhaltsseiten: `js/schueler-konto.js` per `page.route` durch einen Stub von `window.edufyKonto` ersetzt. Modi: nicht angemeldet, angemeldet ok, LIMIT, GESPERRT, NETZWERK.
- Kontoseiten: `js/supabase-config.js` und `js/vendor/supabase-js-2.45.4.js` durch einen Fake-Client ersetzt. Getestet wurden die Registrierung U16, das Dashboard „wartet auf Eltern“ mit Merkliste und Plan und die Eltern-Seite mit gültigem Link. Zusätzlich einmal ohne Stub (nicht konfiguriert).
- Ergebnis: keine JS-Fehler in der Konsole, kein horizontales Scrollen bei 390 px.

---

## Kurzfazit je Persona

**Lena (15, Realschule Kl. 9, Handy) – Note 2− (Runde 1: 4+)**
Die Suche versteht jetzt ihre Wörter. Mit „kreativ“ (7), „draußen“ (7) und „Tiere“ (2) hat sie in unter 2 Minuten drei passende Berufe, und fast überall steht eine Zahl, die als „vorläufig“ gekennzeichnet ist. Der Navigator zeigt ihr zuerst die drei naheliegenden Wege (MSA → Ausbildung, FOS, Berufliches Gymnasium), Fachbegriffe sind erklärt, der Rest ist eingeklappt.
Das Konto lohnt sich jetzt (Merken, Pläne, „du kannst sofort loslegen“), und die Eltern-Mail schreckt sie nicht mehr ab. Gebremst wird sie noch durch:
- die Filterbox auf dem Handy (erste Karte erst bei ca. 800 px),
- das Registrierungsformular, das erst nach 1,4 Bildschirmen beginnt,
- den gespeicherten Plan, der nur „Mittlerer Schulabschluss → Ausbildung“ enthält und keine Schritte, die sie wirklich erledigen kann.

**Jonas (18, Abitur, Desktop + Handy) – Note 3+ (Runde 1: 3−)**
Die neue Vergleichsseite beantwortet seine Hauptfrage weitgehend: Fachinformatiker, Informatik und Informatik (dual) stehen nebeneinander, mit Dauer, Zugang, Geld bzw. BAföG-Hinweis. Der Selbstcheck (Studium: 7 Fragen) liefert ihm endlich „könnte passen“ für BAföG, Deutschlandstipendium und Kindergeld. Die vorläufigen Werte akzeptiert er, weil sie klar gekennzeichnet sind und die Quelle genannt ist.
Was ihn noch stört:
- Mit dem Interesse „Informatik“ oder „Wirtschaft“ blendet der Navigator ausgerechnet „Abitur → Ausbildung“ bzw. „Abitur → Studium“ aus.
- Jede Karte sagt ihm „Start: ab Klasse 10“.
- Im Vergleich fehlen der Abschluss und der Bewerbungszeitpunkt.
- Auf der Eltern-Seite und im Impressum steht weiter „[Firma inkl. Rechtsform, Anschrift]“.

---

## Abgleich mit Runde 1

| # | Befund Runde 1 | Stand | Bemerkung |
|---|---|---|---|
| P0 | Konto ohne Supabase nicht nutzbar | offen (erwartet) | Hinweise weiter klar („Anmeldung … noch nicht freigeschaltet“). Mit Fake-Client laufen alle Abläufe sauber durch. |
| P1 | Kein Merken-Button | **behoben** | Merken auf allen Detailseiten, auf Förderkarten und im Vergleich. Ohne Login erscheint der Hinweis „Anmelden oder kostenloses Konto anlegen“. LIMIT, GESPERRT und NETZWERK werden verständlich gemeldet. Auf den Berufe- und Studiumskarten gibt es nur „Vergleichen“, kein Merken (siehe P3). |
| P1 | Suche (Teilwörter, keine Synonyme) | **weitgehend behoben** | Wortanfänge plus Stichworte. „Tiere“ liefert jetzt 2 statt 11 Treffer, ohne Dachdecker. „Handy“, „kreativ“, „draußen“, „Gaming“ und „Menschen helfen“ treffen. Bei 0 Treffern kommen Querverweise zum Studium, ein Polizei-Hinweis und der Navigator. Lücken: „Kinder“, „Erzieher“, „Sport“ (0 Ausbildungen), siehe P2. |
| P1 | Vergütung überall „wird noch geprüft“ | **behoben (vorläufig)** | 44 von 50 Berufen zeigen Werte mit „(vorläufig)“. 6 Berufe zeigen „keine Angabe“, darunter Tiermedizinische/-r Fachangestellte/-r und Steuerfachangestellte/-r. Kein einziger Wert ist `geprueft:true`. |
| P1 | Navigator: DQR 7 zuerst, Hinweis auf jeder Karte | **behoben** für Realschule Kl. 9 | Reihenfolge passt, „Und danach?“ ist eingeklappt, Begriffe werden erklärt, der Klassenhinweis steht einmal oben. Neues Problem beim Interessenfilter, siehe P1. |
| P1 | Kein Vergleich Ausbildung/dual/Studium | **teilweise** | vergleich.html funktioniert (bis 3 Einträge, gemischt, Auswahl nur im URL-Fragment, mobil ohne Querscrollen). Es fehlen Abschluss/DQR, der Bewerbungszeitpunkt und Zahlen zur Vergütung im dualen Studium. Die Zeilen der Karten stehen nicht auf gleicher Höhe. |
| P1 | Selbstcheck 24 Fragen, fast nur „unklar“ | **behoben** | Zuerst kommt die Frage nach dem Vorhaben, danach 7–8 Fragen im Futur. Es gibt die Stufen „könnte passen“, „passt eher nicht“ mit Begründung und „anderes Vorhaben“. Einzelne Fragen sind noch schwer verständlich (P2). |
| P1 | Kein Link zu Registrierung/Anmeldung | **behoben** | „Anmelden“ und „Konto anlegen“ stehen im Header aller Inhaltsseiten. Kontextbezogene Hinweise erscheinen bei Merken und bei „Plan speichern“. |
| P1 | Mehrwert des Kontos unklar | **weitgehend behoben** | Der Kasten „Das bringt dir dein Konto heute“ und der Satz „Du kannst trotzdem sofort loslegen“ machen den Nutzen klar. Der Plan ist inhaltlich noch dünn (P2). |
| P1 | Impressum/Datenschutz Platzhalter | **teilweise** | Die Datenschutzerklärung hat jetzt Abschnitte zu Schülerkonto, Eltern-Freigabe und Kurzinfo für Schüler, einschließlich 24 Monate Inaktivität. Impressum und Verantwortlicher sind weiter Platzhalter, auch auf eltern-freigabe.html. Auch die Datenschutzerklärung enthält noch Platzhalter („[BITTE PRÜFEN …]“, Frist für unbestätigte Konten). |
| P2 | Fortschritt „1 von 3“ → „2 von 4“ | **behoben** | Durchgehend „Schritt x von 3“ plus „Zwischenschritt: Deine Eltern fragen“, vorher angekündigt. |
| P2 | Eltern reagieren nicht / Löschfrist | **teilweise** | Der Text dazu steht in Registrierung, Dashboard und Eltern-Seite. Die Löschroutinen (S-009) sind noch offen. |
| P2 | Zwei Mails für U16 | **teilweise** | Der Hinweis „Öffne die E-Mail am besten auf diesem Gerät“ ist ergänzt. Es bleibt bei zwei Mails. |
| P2 | Klasse „fertig mit der Schule“ / Schulform-Listen | **weitgehend behoben** | „Ich bin schon fertig mit der Schule“ gibt es jetzt in Registrierung und Navigator, FOS/BOS/Berufliches Gymnasium in der Registrierung. Im Navigator fehlt weiter die Förderschule. Für die Realschule bietet der Navigator Klasse 11–13 an. |
| P2 | Navigator Schritt 3: 18 doppelte Interessen | **offen** | Weiter 19 Optionen („IT“/„Informatik“, „Kaufmännisch“/„Wirtschaft“ …). Das verursacht jetzt den P1-Befund (siehe unten). Ist als S-011 bereits eingeplant. |
| P2 | Gymnasium Kl. 13: kein Abitur → Ausbildung | **behoben** | Der Weg ist da, „Abitur → Studium“ steht jetzt oben. „Start: ab Klasse 10“ ist für Kl. 13 falsch (P2). |
| P2 | Filterbox füllt den Handy-Bildschirm | **offen** | Die erste Karte liegt weiter bei ca. 808 px (S-011). |
| P2 | Abschluss-Filter grenzt kaum ein | **offen (entschärft)** | Die Suche mit Interessen ersetzt den Filter praktisch. |
| P2 | Fachbegriffe | **behoben** | „Begriffe kurz erklärt“ in Navigator, Berufe und Studium. DQR wird mit „nicht, wie viel du verdienst“ erklärt, gut. |
| P2 | hinweis_oeffentlich nicht angezeigt | **behoben** | „Gut zu wissen“ und „Inhalte im Aufbau“ werden auf allen Seiten gezeigt. Jetzt eher zu viel davon (P2). |
| P2 | Merkliste-Link Förderung `#<id>` | **behoben** | `foerderungen.html#f-bab` springt richtig zur Förderung. |
| P2 | Selbstcheck ohne Begründung | **behoben** | Zum Beispiel „Du hast bei … mit ‚Ja‘ geantwortet“ und „Noch offen: …“. |
| P2 | Eltern-Seite: Betreiber, Speicherdauer, Nichtstun | **teilweise** | Speicherdauer und „Wenn Sie nicht reagieren …“ sind ergänzt, ebenso der Satz „Kontakt zu Unternehmen … fragen wir Sie gesondert“. Der Betreiber ist weiter ein Platzhalter. |
| P3 | Fieldset-Legenden Selbstcheck | behoben | |
| P3 | Lange Ziel-Chips / „(Duales Studium)“ doppelt | behoben im Navigator | Der Typ steht jetzt als eigene Zeile. In der Vergleichsauswahl gibt es noch „Pflege (primärqualifizierendes Pflegestudium) (dual)“. |
| P3 | „Schon dabei? Anmelden“ unauffällig | offen | |
| P3 | Schule/PLZ nicht änderbar | offen | Ändern geht weiter nur per Mail. |
| P3 | Footer ohne „ohne Tracking“ auf Kontoseiten | offen | |

---

## Befunde Runde 2

### P0 – blockiert Abschluss
- [P0] registrierung-schueler.html / dashboard-schueler.html / eltern-freigabe.html: gesamt — Wie in Runde 1 ist Supabase nicht konfiguriert; das ist laut Projektstand erwartet. Mit Fake-Client funktionieren alle Abläufe: Registrierung U16 mit Validierung, Dashboard mit Merkliste, Vergleichslink und Plan, Eltern-Seite. Es gibt keinen neuen Blocker — Vor dem internen Test `js/supabase-config.js` befüllen, `supabase_setup.sql` einspielen, die Edge Function deployen und den Ablauf einmal Ende-zu-Ende mit echter Mail testen.

### P1 – viele brechen ab
- [P1] navigator.html: Interessenfilter (Schritt 3) — Der Filter prüft nur den Bereich der `ziel_beispiele` eines Weges. Weil die Bereiche von Berufen und Studium verschieden heißen, fallen passende Wege heraus:
  - Gymnasium + „schon fertig“ + **Informatik**: Es fehlt „Abitur → duale Ausbildung“, obwohl Fachinformatiker/-in als Beispiel drinsteht (Bereich „IT“).
  - Gymnasium Kl. 12 + **Wirtschaft**: Es erscheint nur 1 Weg (duales Studium). „Abitur → Studium“ (Beispiele ohne BWL) und „Abitur → Ausbildung“ (Bankkaufmann = „Kaufmännisch“) fehlen.

  Für Jonas, der genau Ausbildung, dual und Studium abwägen will, ist das irreführend: Es sieht aus, als gäbe es für Informatik keine Ausbildung — Interessen auf 8–10 gemeinsame Oberbegriffe abbilden (z. B. „IT/Informatik“ → IT + Informatik), wie in S-011 geplant. Bis dahin nach Interesse nur **sortieren** statt filtern und die Beispiele im Weg danach ordnen (für die Beispiele passiert das schon).
- [P1] eltern-freigabe.html: Abschnitt „Datenschutz“ / impressum.html — Dort steht „Verantwortlich ist [Firma inkl. Rechtsform, Anschrift]“, im Impressum weiter „[BITTE AUSFÜLLEN …]“. Eltern sollen hier eine rechtlich relevante Einwilligung geben, ohne zu wissen, wem. Jonas prüft genau das. Laut Backlog hängt es an der GmbH-Gründung; für den internen Test ist es tragbar, vor jedem Kontakt mit echten Eltern aber ein Blocker — Bis zur GmbH als „Testbetrieb – kein öffentliches Angebot“ kennzeichnen. Vor dem ersten echten Elternkontakt den Verantwortlichen eintragen (Marcus/Legal).

### P2 – stört
- [P2] berufe.html: mobil, Filterbox — Unverändert aus Runde 1. Bei 390 px beginnt die erste Karte bei ca. 808 px, Lena sieht beim Öffnen keinen Beruf — Auf dem Handy nur das Suchfeld zeigen, Bereich/Abschluss/Dauer unter „Filter“ einklappen (S-011).
- [P2] registrierung-schueler.html: mobil, Einstieg — Das Formular beginnt erst bei ca. 1.180 px, davor stehen Nutzenkasten, vier Datenschutz-Absätze und der Konfig-Hinweis. Die Inhalte sind gut, aber Lena muss 1,5 Bildschirme scrollen, bevor sie etwas tun kann — Nutzen auf 3 Punkte kürzen und darunter direkt den Button „Los geht's“ bzw. Schritt 1 zeigen. Die Datenschutz-Punkte als aufklappbares „Was passiert mit meinen Daten?“ oder an den Schluss in „Kurz zum Datenschutz“ verschieben (dort stehen sie ohnehin).
- [P2] navigator.html → dashboard-schueler.html: Inhalt des gespeicherten Plans — Gespeichert werden nur die Stationen des Weges als Schritte („Mittlerer Schulabschluss (Realschulabschluss)“, „Duale Ausbildung im Betrieb …“). Die Beschreibung landet im Notizfeld („Abschluss: Mittlerer Schulabschluss“, 35/280 Zeichen). Lena hat danach nichts zu tun, was sie abhaken kann. Gerade der Plan soll der Grund für das Konto sein — Pro Weg 3–5 konkrete Schritte vorschlagen, z. B. „Praktikum in Klasse 9/10 suchen“, „Termin bei der Berufsberatung machen“, „Bewerbung bis … (meist 1 Jahr vor Start)“, „gemerkte Berufe vergleichen“. Die Weg-Info nicht ins Notizfeld der Schülerin schreiben.
- [P2] navigator.html: Ergebniskarten Gymnasium Kl. 12/13 und „schon fertig“ — Jede Karte zeigt „Start: ab Klasse 10“. Für Jonas ist das Unsinn — Die Startzeile ausblenden, wenn die gewählte Klasse ≥ `klasse_min` ist oder „fertig“ gewählt wurde. Stattdessen „Jetzt möglich“ bzw. beim dualen Studium „Bewerbung meist 12–15 Monate vorher“ zeigen.
- [P2] vergleich.html: Spalten — Jonas fehlen für seine Entscheidung vier Dinge:
  - eine Zeile **Abschluss** (Berufsabschluss DQR 4 / Bachelor DQR 6 / Bachelor + ggf. Berufsabschluss),
  - eine Zeile **Bewerbung** („dual: beim Betrieb ca. 1 Jahr vorher“ steht nur auf der Studium-Detailseite),
  - beim dualen Studium irgendeine Orientierung zum Geld,
  - Zeilen auf gleicher Höhe, damit man auf dem Desktop quer lesen kann. „Aufstieg/Perspektiven“ mischt Fortbildungen (Ausbildung) und Berufsfelder (Studium).

  Vorschlag: Feste Zeilen in gleicher Reihenfolge (Art, Dauer, Abschluss, Zugang, Bewerbung, Geld, Danach) als echte Tabelle bzw. als CSS-Grid mit Subgrid auf dem Desktop. Für dual einen BIBB-AusbildungPlus-Hinweis oder eine Spanne mit „vorläufig“ zeigen.
- [P2] vergleich.html: Auswahl auf dem Handy — Ein `<select>` mit 79 Einträgen in zwei Gruppen ist auf dem Handy mühsam, Lena scrollt lange — Ein Suchfeld wie auf berufe.html (gleiche Stichwortsuche) oder zuerst „Ausbildung / Studium / dual“ wählen lassen.
- [P2] berufe.html: Detail „Ausbildungsvergütung“ (z. B. Kfz-Mechatroniker/-in) — Die Hinweise wiederholen sich drei- bis viermal: „vorläufig …“, `tarifText` („Betriebe ohne Tarifvertrag … 20 % …“), der Datensatz-Hinweis mit fast demselben Satz und dazu „Gut zu wissen“ mit „Stand 1. Oktober 2025“. Lena liest das nicht. Jonas findet die Dopplung unprofessionell und den Satz „Für Industrie und Handel nennt die Tabelle einen höheren Gesamtdurchschnitt (ca. 1.311 €)“ verwirrend — Ein Satz unter der Tabelle („vorläufig – BIBB 2025, Prüfung läuft. Was du bekommst, steht im Vertrag.“) und den Rest unter „Mehr zu diesen Zahlen“ einklappen. Datensatz-`hinweis` und `tarifText` nicht beide zeigen.
- [P2] berufe.html: Berufe ohne Wert (Tiermedizinische/-r Fachangestellte/-r, Steuerfachangestellte/-r, Anlagenmechaniker/-in SHK, Rechtsanwaltsfachangestellte/-r, PKA, Systemgastronomie) — Auf der Karte steht „Vergütung: keine Angabe“. Im Detail stehen zwei Sätze mit derselben Aussage, dazu „Es gilt mindestens die gesetzliche Mindestausbildungsvergütung“, aber ohne Betrag. TFA ist Lenas Treffer bei „Tiere“ — Den Mindestbetrag direkt nennen („mindestens 724 € im 1. Jahr bei Beginn 2026“), die Funktion `mindestTabelle()` gibt es schon. Auf der Karte „mind. 724 €“ statt „keine Angabe“.
- [P2] berufe.html: Suche, Lücken bei Lenas typischen Wünschen — „Kinder“, „Erzieher“ und „Sport“ liefern 0 Ausbildungen. Bei „Kinder“ und „Erzieher“ kommen nur Studiengänge (Lehramt, Pädagogik), die für eine Realschülerin weit weg sind. Pflegefachfrau/-mann, Erzieher/-in, Sozialassistent/-in und Kinderpfleger/-in fehlen, weil sie schulisch bzw. nicht BBiG sind. „Pflege“ zeigt Berufskraftfahrer, Friseur und Gärtner vor dem Pflegestudium — Für die häufigsten Suchwörter ohne Treffer einen kurzen Hinweis wie bei „Polizei“ ergänzen („Erzieher/-in ist eine schulische Ausbildung – mehr bei …“). Mittelfristig schulische Ausbildungen und Pflege aufnehmen (eigene Kennzeichnung „schulisch“, Vergütung je nach Beruf). Treffer in `stichworte` vor Treffern im Fließtext sortieren.
- [P2] berufe.html / studium.html / foerderungen.html / navigator.html: Fehlertext GESPERRT — „Dein Konto ist gerade eingeschränkt (z. B. weil die Freigabe deiner Eltern noch fehlt)“. Laut SQL (`edufy_schueler_konto_nutzbar`) dürfen wartende Konten aber merken und Pläne speichern, GESPERRT kommt nur bei `status = gesperrt`. Lena denkt, sie müsse erst ihre Eltern fragen — Den Text auf „Dein Konto ist gesperrt. Schreib uns an hallo@edufy.world.“ ändern, passend zum Dashboard.
- [P2] foerderungen.html: Selbstcheck-Fragen — „Wird deine Ausbildung oder dein Studium grundsätzlich mit BAB oder BAföG gefördert werden können – auch wenn du wegen des Einkommens nichts bekommst?“ kann weder Jonas noch Lena beantworten. „Wird dein Einkommen niedrig sein?“ ist zu unbestimmt — Die Wohngeld-Frage aus den anderen Antworten ableiten (Studium/Ausbildung in Vollzeit ⇒ meist förderfähig) oder umformulieren: „Machst du eine Ausbildung oder ein Studium in Vollzeit?“. Beim Einkommen eine Spanne anbieten („weniger als ca. … € im Monat“) oder „weiß nicht“ als Standard.
- [P2] navigator.html: Beispiele bei Interesse — Bei Realschule Kl. 9 + „Gesundheit/Soziales“ zeigt der einzige Weg Medizinische/-r Fachangestellte/-r, danach aber Büromanagement, Industriekaufmann, Fachinformatiker und Elektroniker. Mehr Gesundheitsberufe gibt es nicht — Bei gewähltem Interesse nur Beispiele aus dem Bereich zeigen und aus berufe.json auffüllen (z. B. ZFA, TFA, Kaufmann/-frau im Gesundheitswesen).
- [P2] alle Inhaltsseiten: Hinweisdichte — Jede Seite hat „Gut zu wissen“ (4 Sätze), „Inhalte im Aufbau“, eine Quellenliste mit 4–8 Einträgen, und jede Detailseite noch einmal alles. Auf vergleich.html steht unter Quellen auch „Sekundärquellen (ausbildung123.de, azubimeter.de), nicht BIBB“ — das senkt Jonas' Vertrauen in die übrigen BIBB-Werte, obwohl es nur einen Beruf betrifft — Den allgemeinen Hinweis einmal pro Seite und kurz halten. Die Sekundärquelle nur beim betroffenen Beruf nennen.
- [P2] dashboard-schueler.html: Eltern-Status (Lena) — Der Text ist gut. Es fehlt aber ein Weg, den Eltern den Link selbst zu zeigen (Lena sitzt neben ihrer Mutter, die Mail ist im Spam). „E-Mail erneut senden“ hilft da wenig — Prüfen (mit Legal), ob ein Hinweis „Zeig deinen Eltern diese Seite: [Absender, Betreff]“ reicht. Absender und Betreff der Mail im Dashboard nennen, damit die Eltern sie finden.
- [P2] navigator.html: Schulform-/Klassenliste — Für die Realschule werden Klasse 11–13 angeboten, die Förderschule fehlt (in der Registrierung ist sie vorhanden) — Klassen je Schulform begrenzen, Förderschule ergänzen.

### P3 – Kosmetik
- [P3] berufe.html / studium.html: Karten — „Merken“ gibt es nur auf der Detailseite, auf der Karte steht nur „Vergleichen“. Lena will beim Durchscrollen merken — Kleines ☆-Symbol auf der Karte (mit `aria-label`).
- [P3] navigator.html: Zielzeile — „Ziel: DQR-Stufe 4 (wie eine dreijährige Ausbildung)“ beim Weg *zur* Ausbildung erklärt sich selbst im Kreis — Für Einstiegswege den Abschluss nennen („Ziel: Berufsabschluss“) und DQR nur in den Begriffen erklären.
- [P3] studium.html: Detail „Zulassung und NC“ (dual) — Zuerst steht „einen festen NC gibt es in der Regel nicht“, direkt danach der allgemeine Satz „Ob es einen NC gibt und wie hoch er ist …“ — Den allgemeinen NC-Satz beim dualen Studium weglassen.
- [P3] vergleich.html: Auswahl — „Pflege (primärqualifizierendes Pflegestudium) (dual)“ hat doppelte Klammern, „primärqualifizierend“ bleibt unerklärt — Kürzen zu „Pflege (Studium, dual)“.
- [P3] dashboard-schueler.html: Plan-Notizen — Der Hinweis „Schreib bitte keine Gesundheitsdaten …“ ist gut. Er steht aber über vorbefüllten Notizen, die gar nicht von Lena stammen (siehe P2 Plan).
- [P3] registrierung-schueler.html: Kopf — „Schon dabei? Anmelden“ ist weiterhin ein kleiner Textlink (offen aus Runde 1).
- [P3] dashboard-schueler.html: Kontodaten — Schule und PLZ lassen sich nicht selbst nachtragen (offen aus Runde 1).
- [P3] Kontoseiten: Footer — Der Satz „ohne Tracking, ohne Cookies“ fehlt weiterhin (offen aus Runde 1).

---

## Antworten auf die Leitfragen
- **Findet Lena in 2 Minuten 3 passende Berufe?** Ja, wenn sie über die Filterbox hinausscrollt: Mit „kreativ“, „draußen“ und „Tiere“ ist das in ca. 1 Minute erledigt, mit Geldangabe. Bei „Kinder“ oder „Pflege“ (typische Wünsche) klappt es noch nicht.
- **Versteht sie den Navigator?** Ja. Drei naheliegende Wege, Klassenhinweis oben, Begriffe aufklappbar. Nur DQR in der Zielzeile ist überflüssig.
- **Genug Grund, die Eltern zu fragen?** Eher ja. Der Nutzenkasten nennt Merkliste, Vergleich und Pläne, und „du kannst sofort loslegen“ nimmt den Druck. Der Vergleich geht aber auch ohne Konto, und der Plan ist inhaltlich dünn. Mit konkreten Plan-Schritten wäre es ein klares Ja.
- **Kann Jonas Ausbildung, dual und Studium vergleichen?** Weitgehend. Die Vergleichsseite trägt, es fehlen Abschluss, Bewerbungszeitpunkt und Geld beim dualen Studium. Der Navigator verfälscht das Bild, sobald er ein Interesse wählt (P1).
- **Vertraut er den vorläufigen Werten?** Bedingt ja. Die Kennzeichnung „vorläufig – Quelle BIBB 2025, Prüfung läuft“ ist ehrlich und klar. Weniger Vertrauen erzeugen die Wiederholungen, die Sekundärquelle in der Quellenliste und der Platzhalter beim Verantwortlichen.

## Was gut funktioniert (beibehalten)
- Merken/Plan-Fehlertexte: LIMIT („Du hast schon 3 Pläne – lösche einen im Dashboard …“), NETZWERK und Anmeldehinweis sind kurz und verständlich und haben Links.
- Registrierung: Mindestalter 12 wird freundlich abgefangen (Dez. 2014 → Hinweis mit Links zu den Inhalten). Validierung mit Zusammenfassung. „Dieselbe Adresse wie die deiner Eltern“ wird erkannt. PLZ-Fehler mit „du kannst das Feld auch leer lassen“.
- Eltern-Seite: Sie macht jetzt klar, dass nur das Konto freigegeben wird und Kontakt zu Unternehmen gesondert erfragt wird. Speicherdauer des Nachweises ist genannt.
- Dashboard: Merkliste mit „Ausgewählte vergleichen“ (Link `vergleich.html#beruf=…&studium=…`) und Förder-Anker `#f-<id>`. Pläne mit Abhaken, Datum und Notiz. Transparente Datenliste.
- Vergleich und Navigator speichern nichts, die Auswahl steht nur im URL-Fragment. Das ist für Jonas überzeugend erklärt.

---

*Hinweis: Dies ist ein simulierter Test mit Personas und gestubbtem Backend (Fake-Supabase-Client, Stub für `window.edufyKonto`). Er ersetzt keine Tests mit echten Schülerinnen, Schülern und Eltern. Vor allem die Abbruchquote beim Eltern-Schritt, die Verständlichkeit der Förderfragen und der Nutzen der Pläne sollten mit echten Nutzern geprüft werden, sobald das laut Projektentscheidung zulässig ist.*
