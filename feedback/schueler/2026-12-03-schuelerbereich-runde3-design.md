# Testbericht Schülerbereich – Runde 3: Design „Edufy 2.0“ (2026-12-03)

**Getestet:** index.html (aus Schülersicht), berufe.html, studium.html, foerderungen.html, navigator.html, vergleich.html, angebote.html, registrierung-schueler.html, dashboard-schueler.html, eltern-freigabe.html (kurz aus Elternsicht). Stand nach D-002/D-004/D-005 sowie S-011 bis S-015.

**Methode:**
- Lokaler Server (`python3 -m http.server 19800`) und Playwright/Chromium (Node).
- Lena: 390 px, Touch, Dunkelmodus. Jonas: 1280 px hell und dunkel, zusätzlich 390 px.
- Stubs aus `tests/e2e/stubs/supabase-schueler.js` mit Fake-Konfiguration (wie in `tests/e2e/schueler_konto_design.test.py`), dazu die echte `js/schueler-konto.js`.
- Szenarien:
  - nicht angemeldet,
  - angemeldet mit Status „wartet_auf_eltern“: Plan im Navigator speichern, den gespeicherten Plan danach im Dashboard mit 2 von 6 erledigten Schritten anzeigen,
  - Eltern-Seite mit gültigem Token.
- Ergebnis: keine JS-Fehler, kein horizontales Scrollen. Screenshots liegen nur im Scratchpad.

---

## Kurzfazit je Persona

**Lena (15, Realschule Kl. 9, Handy, Dunkelmodus) – Note 2 (Runde 2: 2−)**
Der neue Look kommt bei ihr an: Navy/Orange wirkt nicht wie eine Behördenseite, der Dunkelmodus ist nachts angenehm und gut lesbar. Die Icons in den Karten (Dauer, Geld) helfen beim Überfliegen. Der größte Fortschritt ist der Plan: Er hat jetzt 6 echte Schritte („Termin bei der Berufsberatung“, „Praktikum in Klasse 9“ …), die sie abhaken kann. Die Suche findet jetzt auch „Kinder“, „Erzieher“ und „Pflege“.
Was sie noch bremst:
- Das Menü mischt „Jobs & Ausbildung“ mit „Für Unternehmen“, und „Angebote“ steht doppelt drin. Wo die Ausbildungsberufe stehen, findet sie erst unter „Entdecken“.
- Bis zum ersten Feld der Registrierung muss sie noch weiter scrollen als in Runde 2.
- Auf der Startseite steht „Schüler ab 16 vorregistrieren, jünger: Eltern fragen“. Das widerspricht dem Schülerkonto.

**Jonas (18, Abitur, Desktop + Handy) – Note 2− (Runde 2: 3+)**
Seine beiden Hauptkritikpunkte sind gelöst:
- Der Navigator zeigt bei „IT & Computer“ alle drei Wege (Studium, dual, Ausbildung) mit „Start: jetzt möglich“.
- Der Vergleich hat jetzt Abschluss, Bewerbung und Geld beim dualen Studium. Auf dem Desktop stehen die Zeilen exakt auf gleicher Höhe.

Die Seite wirkt seriös, die Datenschutzerklärung erklärt sogar den Speicher für Hell/Dunkel. Weiter stören ihn:
- Auf der Eltern-Seite und im Impressum steht beim Verantwortlichen weiter ein Platzhalter.
- Die Startseite ist auf dem Handy sehr lang (ca. 17.500 px) und spricht abwechselnd Schüler, Eltern und Firmen an (du/Sie).
- Einige Feature-Kacheln führen auf die falsche Seite.

---

## Abgleich mit Runde 2

| # | Befund Runde 2 | Stand | Bemerkung |
|---|---|---|---|
| P0 | Supabase nicht konfiguriert | offen (erwartet) | Hinweis „Anlegen … noch nicht freigeschaltet“ ist klar. Mit Stub laufen Registrierung, Plan speichern, Dashboard und Eltern-Seite durch. |
| P1 | Navigator-Interessenfilter blendet Wege aus | **behoben** | 11 Oberbegriffe statt 19. Es wird sortiert statt gefiltert („Die anderen Wege zeigen wir trotzdem“). Gymnasium + fertig + IT ergibt Studium, dual und Ausbildung. Gymnasium Kl. 12 + Wirtschaft ergibt 4 Wege. |
| P1 | Verantwortlicher/Impressum Platzhalter | **offen** | Weiter „Verantwortlich ist [Firma inkl. Rechtsform, Anschrift]“ und „[BITTE AUSFÜLLEN …]“ im Impressum und in der Datenschutzerklärung. Neu ist der Footer „Interner Test – Pilot in Vorbereitung“, für den internen Test ist das ausreichend. |
| P2 | Filterbox auf dem Handy | **behoben** | Ein Suchfeld plus aufklappbarer „Filter“. Die erste Karte steht bei ca. 500 px statt 808 px. |
| P2 | Registrierung beginnt zu spät | **verschlechtert** | Das Formular beginnt bei ca. 1.380 px, das erste Feld „Vorname“ bei ca. 1.760 px (Runde 2: ca. 1.180 px). Siehe P1 unten. |
| P2 | Plan ohne echte Schritte | **behoben** | 6 konkrete Schritte, keine vorbefüllte Notiz, Fortschrittsbalken. |
| P2 | „Start: ab Klasse 10“ bei Kl. 13/fertig | **behoben** | Dort steht jetzt „Start: jetzt möglich“ (bei Kl. 12 nicht ganz korrekt, P3). |
| P2 | Vergleich: Abschluss/Bewerbung/Geld dual/bündig | **behoben** | Alle Zeilen sind da und auf dem Desktop bündig. Für dual gibt es einen Satz zum Geld plus die Mindestvergütung bei ausbildungsintegrierenden Studiengängen. |
| P2 | Vergleichsauswahl: `<select>` mit 79 Einträgen | **offen** | Jetzt sind es 87 Einträge. |
| P2 | Vergütungshinweise mehrfach | **weitgehend behoben** | Ein Block plus „Mehr zu diesen Zahlen“ (Kfz). Der `tarifText` ist weiter ein langer Absatz. |
| P2 | „keine Angabe“ statt Mindestvergütung | **behoben** | TFA zeigt die Tabelle „Gesetzliches Minimum 724/764 €“. |
| P2 | Suche: Kinder/Erzieher/Sport/Pflege | **behoben** | Kinder liefert 3 Treffer, Erzieher 2, Sport 2, Pflege 10 mit Pflegefachmann/-frau zuerst. Erzieher/-in mit Hinweis zu PiA. |
| P2 | GESPERRT-Text | **behoben** | „Dein Konto ist gesperrt … Schreib uns …“ |
| P2 | Selbstcheck-Fragen BAB/BAföG, Einkommen | **offen** | Beide Fragen stehen unverändert da. |
| P2 | Navigator-Beispiele passend zum Interesse | **behoben** | Gesundheit ergibt MFA, Kaufmann/-frau im Gesundheitswesen, PKA, TFA und ZFA. |
| P2 | Hinweisdichte | **teilweise** | „Gut zu wissen“ ist kürzer. Auf vergleich.html gibt es aber einen großen gelben „Achtung“-Kasten bei Friseur/-in (siehe P2). |
| P2 | Dashboard: Absender/Betreff der Eltern-Mail | **offen** | Die Spam-Ordner-Bitte ist da, Absender und Betreff fehlen. |
| P2 | Navigator Realschule Kl. 11–13, Förderschule | **offen** | Für die Realschule werden weiter Kl. 5–13 angeboten. Die Förderschule fehlt weiter in der Liste. |
| P3 | Merken auf Karten | **offen** | Auf der Karte gibt es nur die Checkbox „Vergleichen“. |
| P3 | DQR in Zielzeile | **teilweise** | Bei Ausbildungswegen steht jetzt „Ziel: Berufsabschluss“, bei Studienwegen weiter „DQR-Stufe 6 (wie Bachelor und Meister/-in)“. Das ist okay. |
| P3 | NC-Satz dual / Pflege-Klammern / Plan-Notizhinweis | nicht erneut geprüft bzw. erledigt | Der Notizhinweis passt jetzt, weil die Notizen leer sind. |
| P3 | „Schon dabei? Anmelden“ | **geändert** | Der Link auf der Seite ist entfallen. Der Login steht nur noch im Header-Menü „Login → Schüler/-in“ (siehe P3). |
| P3 | Schule/PLZ nicht änderbar | offen | |
| P3 | Footer „ohne Tracking“ auf Kontoseiten | **teilweise** | Steht auf den Inhaltsseiten. Auf Registrierung und Dashboard fehlt der Satz weiterhin. |

---

## Leitfragen Design

- **Modern und vertrauenswürdig, passend für Jugendliche?** Ja.
  - Lena: „Sieht aus wie eine richtige App.“ Gut wirken das Navy-Band als Seitenkopf, die orangefarbenen Hauptbuttons, die Rundungen und die Kompass-Grafik mit „Büro/Handwerk“.
  - Jonas: wirkt seriös, nicht verspielt.
  - Was den Eindruck bremst: Die Startseite ist eher eine Pitch-Seite für alle Zielgruppen (Fördervereine, Pilotunternehmen, „Fünf Hürden“) als ein Einstieg für Schüler.
- **Findet Lena über die Navigation ihren Weg?** Meistens.
  - „Entdecken → Berufe“ und „Orientieren → Bildungsweg-Navigator“ findet sie, die Untertitel im Menü helfen sehr.
  - „Jobs & Ausbildung“ führt sie in die Irre: Sie erwartet dort Ausbildungsberufe, bekommt aber die leere Angebotsseite und „Für Unternehmen“.
  - Login und Registrieren als Menüs mit Rollen sind gut. Das orange „Registrieren“ ist klar.
- **Icons verständlich?** Inhalts-Icons (Dauer, Geld, Merken, Plan): ja. Header-Icons: teilweise.
  - Auf dem Handy ist „Abmelden“ im Dashboard nur ein Pfeil-Icon.
  - Am Desktop ist „Darstellung“ nur ein Halbkreis-Icon.
  - Die Lupe führt direkt in die Berufesuche. Das ist praktisch, Studiengänge findet man darüber aber nicht.
- **Dunkelmodus?** Angenehm. Ausreichende Kontraste, keine grellen Flächen. Der gelbe Warnkasten im Dashboard ist im Dunkeln gut lesbar, aber sehr groß (siehe P2).
- **Erledigte Plan-Schritte durchgestrichen + Haken?** Für Lena eher gut („fühlt sich nach Fortschritt an“), zusammen mit dem Fortschrittsbalken „2 von 6“. Durchgestrichen ist allerdings die zweizeilige fette Überschrift, die dadurch schwer lesbar wird. Ein grüner Haken-Badge plus abgeschwächte Farbe wäre klarer. Darunter stehen weiter Datum und Notiz offen (siehe P2).
- **Navigator, Vergleich, Merken im neuen Look?**
  - Navigator: 3-Schritte-Anzeige und Zeitleiste mit Punkten sind sehr verständlich.
  - Vergleich am Desktop: stark. Am Handy stehen die Karten untereinander (ca. 3.500 px bei 3 Einträgen), Quervergleichen geht da nicht.
  - Merken: klar beschriftet, aber nur auf den Detailseiten.

---

## Befunde Runde 3

### P0 – blockiert Abschluss
- [P0] registrierung-schueler.html / dashboard-schueler.html / eltern-freigabe.html: gesamt — Supabase ist nicht konfiguriert; laut Projektstand (nur interne Tests) ist das erwartet. Mit Stub laufen alle Abläufe durch, es gibt keinen neuen Blocker — Vor dem internen Test `js/supabase-config.js` befüllen, Schema und Edge Functions einspielen und einmal Ende-zu-Ende mit echter Mail testen.

### P1 – viele brechen ab
- [P1] registrierung-schueler.html: mobil, Einstieg — Vor dem ersten Feld (ca. 1.760 px bei 390 px) stehen:
  - Seitenkopf,
  - Nutzenkasten,
  - grüner Kasten mit 4–5 Datenschutz-Punkten (ca. 560 px),
  - Konfig-Hinweis,
  - Schrittanzeige mit Erklärtext.

  Das ist schlechter als in Runde 2 (1.180 px). Lena tippt auf „Registrieren → Schülerkonto“ und sieht zwei Bildschirme lang nur Text. Hier bricht sie ab — Den Nutzenkasten neben bzw. über das Formular, den grünen Datenschutzkasten als `<details>` „Was passiert mit meinen Daten?“ einklappen, den Formularanfang auf dem Handy unter 900 px bringen.
- [P1] eltern-freigabe.html: Abschnitt „Datenschutz“ / impressum.html / datenschutz.html — „Verantwortlich ist [Firma inkl. Rechtsform, Anschrift]“, dazu 10+ „[BITTE AUSFÜLLEN …]“. Für den internen Test ist das tragbar, der Footer „Interner Test“ hilft. Vor dem ersten echten Elternkontakt ist es ein Blocker (offen aus Runde 2) — Den Verantwortlichen nach der GmbH-Gründung eintragen. Bis dahin auf der Eltern-Seite zusätzlich sichtbar „Testbetrieb – bitte nicht mit echten Daten“.

### P2 – stört
- [P2] Header: Menü „Jobs & Ausbildung“ — Es enthält „Angebote für Schüler“ (dieselbe Seite wie „Entdecken → Angebote“) und „Für Unternehmen“. Lena erwartet hier die Ausbildungsberufe. Die Unternehmensregistrierung neben „Angebote für Schüler“ verwirrt sie, Jonas findet die Doppelung unaufgeräumt — Das Menü in „Praktika & Ausbildungsplätze“ umbenennen oder Angebote nur dort führen. „Für Unternehmen“ in den Footer bzw. ins Registrieren-Menü verschieben (dort steht es schon).
- [P2] index.html: Feature-Kacheln unter dem Hero — „Stärken erkennen – Talente nutzen“ verlinkt auf den Navigator, der keine Stärken abfragt, sondern Schule, Klasse und Interesse. „Weg finden“ verlinkt auf vergleich.html statt auf den Navigator. „Durchstarten“ führt zur leeren Angebotsseite. Lena fühlt sich veräppelt — Die Kacheln auf echte Funktionen ausrichten: „Berufe entdecken → berufe“, „Weg finden → navigator“, „Vergleichen → vergleich“, „Förderung → foerderungen“. „Stärken erkennen“ erst bei echter Funktion.
- [P2] index.html: Warteliste vs. Schülerkonto — Im Wartelisten-Formular gibt es „Schülerin / Schüler (ab 16 Jahren)“ mit „Du bist jünger als 16? Dann können sich deine Eltern hier für dich vormerken lassen“. Gleichzeitig verlinkt die Seite auf „Schülerkonto anlegen“ mit Eltern-Freigabe für U16. Lena weiß nicht, was sie tun soll; auch der Hero sagt „Geplant sind … Berufsorientierung“, obwohl Berufe, Navigator und Vergleich schon funktionieren — Für Schüler auf der Startseite einen einzigen Weg nennen (Konto bzw. „ohne Anmeldung loslegen“). Die Warteliste nur für Eltern, Lehrkräfte und Firmen. Im Hero sagen, was es schon gibt.
- [P2] index.html: Länge und Ansprache — Bei 390 px ist die Seite ca. 17.500 px lang, mit 4 Zielgruppen, 9 geplanten Funktionen, Pilotunternehmen und Fördervereinen. Die Ansprache wechselt zwischen „du“ und „Sie“. Für Lena ist nach dem Hero Schluss — Unter dem Hero einen klaren Schülerblock (3 Einstiege, „kostenlos, ohne Anmeldung“) und die restlichen Zielgruppen tiefer oder auf eigene Seiten.
- [P2] dashboard-schueler.html: Plan auf dem Handy — Jeder der 6 Schritte zeigt dauerhaft Checkbox, Datumsfeld und Notizfeld. Ein Plan ist dadurch ca. 1.700 px lang, und auch erledigte Schritte behalten die leeren Felder — Pro Schritt nur Checkbox und Titel zeigen, „Termin/Notiz hinzufügen“ aufklappbar. Erledigte Schritte kompakt mit Haken-Badge statt durchgestrichener Überschrift.
- [P2] vergleich.html: Auswahl auf dem Handy — Ein `<select>` mit 87 Einträgen (offen aus Runde 2) — Suchfeld oder Vorauswahl „Ausbildung / Studium / dual“. Alternativ ein Link „+ aus der Berufesuche hinzufügen“.
- [P2] vergleich.html / berufe.html: Friseur/-in (und andere Berufe mit BIBB-Wert unter dem Minimum) — Ein großer gelber Kasten „Achtung: Diese tariflichen Durchschnittswerte liegen unter der gesetzlichen Mindestausbildungsvergütung …“ steht mitten im Vergleich. Lena versteht „was bekomme ich denn jetzt?“ nicht — Den höheren Wert direkt nennen („Du bekommst mindestens 724 € im 1. Jahr“) und die Erklärung einklappen.
- [P2] foerderungen.html: Selbstcheck „Ausbildung“ — Unverändert aus Runde 2: „Wird deine Ausbildung oder dein Studium grundsätzlich mit BAB oder BAföG gefördert werden können …?“ und „Wird dein Einkommen niedrig sein?“. Jonas und Lena klicken „Weiß nicht“. Dazu kommt die doppelte Verneinung „nicht mehr bei deinen Eltern wohnen?“ — Umformulieren wie in Runde 2 vorgeschlagen bzw. die Antwort aus „Vorhaben“ ableiten. Die Wohnfrage positiv formulieren: „Wirst du in der Ausbildung ausziehen?“
- [P2] dashboard-schueler.html: Eltern-Status — Die Spam-Ordner-Bitte ist gut. Absender und Betreff der Mail fehlen weiter (offen). Der Warnkasten ist bei 390 px ca. 600 px hoch und schiebt Merkliste und Plan nach unten — Absender und Betreff nennen. Den Text um „Und wenn deine Eltern nicht reagieren?“ einklappen.
- [P2] navigator.html: Schritt 2 Klassenliste — Realschule bietet Kl. 5–13, die Förderschule fehlt (offen) — Klassen je Schulform begrenzen, Förderschule ergänzen.

### P3 – Kosmetik
- [P3] Header mobil (dashboard-schueler.html): Abmelden — Nur ein Pfeil-Icon, der Text ist versteckt. Lena hält es für „zurück“ — Bei 390 px „Abmelden“ ins Menü verschieben oder ein Kurzlabel zeigen.
- [P3] Header Desktop: Darstellung — Das Halbkreis-Icon allein ist nicht selbsterklärend (mobil steht „Darstellung“ daneben) — Tooltip/`title` oder Sonne/Mond je nach aktivem Modus.
- [P3] Header: Lupe — Sie führt immer nach berufe.html#q. Jonas sucht „Informatik“ und landet bei den Ausbildungen — `aria-label` und Ziel klar machen („Berufe durchsuchen“) oder eine gemeinsame Suche für Berufe und Studium.
- [P3] berufe.html / studium.html: Karten — Weiter kein Merken auf der Karte (offen).
- [P3] navigator.html: Beispiel-Chips mobil — Trennungen wie „Fachinformati-ker/-in“, „Industriekauf-mann/-frau“ in schmalen Pillen sind schwer lesbar — Chips auf volle Breite, `hyphens: manual` für Berufsnamen.
- [P3] navigator.html: Gymnasium Kl. 12 — „Start: jetzt möglich“ stimmt vor dem Abitur nicht ganz. Bei „fertig“ zeigt der Weg weiter die „Gymnasiale Oberstufe“ und „ca. 8 Jahre“ — Bei Kl. 12 „Start: nach dem Abitur“. Bei „fertig“ erledigte Stationen ausblenden und die Dauer ab jetzt rechnen.
- [P3] vergleich.html: mobil — Die Karten stehen untereinander (3 Einträge ≈ 3.500 px). Ein Quervergleich ist nicht möglich — Optional ein Umschalter „nach Zeile vergleichen“ (z. B. nur „Geld“ für alle).
- [P3] registrierung-schueler.html: Login-Link — Der Textlink „Schon dabei? Anmelden“ ist weg. Wer schon ein Konto hat, muss über „Login → Schüler/-in“ — Einen kleinen Link „Du hast schon ein Konto? Anmelden“ über Schritt 1.
- [P3] Kontoseiten: Footer — Auf Registrierung und Dashboard fehlt weiter „ohne Tracking, ohne Cookies“, auf den Inhaltsseiten steht es.
- [P3] dashboard-schueler.html: Schule/PLZ nicht selbst änderbar (offen).

---

## Was gut funktioniert (beibehalten)
- Seitenkopf als Navy-Band mit kurzer Erklärung („ohne Anmeldung“, „Antworten werden nicht an uns gesendet“). Das schafft Vertrauen.
- Menü-Untertitel („Welcher Weg passt zu deinem Abschluss?“, „Kostenlos, für Merkliste und Plan“). Gerade für Lena ist das die beste Orientierungshilfe.
- Plan aus dem Navigator mit konkreten Schritten und Bestätigung „Gespeichert. In deinem Konto kannst du die Schritte abhaken …“.
- Vergleich am Desktop: bündige Zeilen, Bewerbung und Abschluss. Das ist für Jonas der Kern der Seite.
- Ehrliche Kennzeichnung „vorläufig – Quelle BIBB 2025“ und „gesetzliches Minimum“.
- Datenschutzerklärung erklärt den Eintrag `edufy-theme`. Jonas ist zufrieden.
- Angebote leer, aber ehrlich („noch nicht online“) und mit gut erklärter anonymer Zählung.

---

*Hinweis: Dies ist ein simulierter Test mit Personas und gestubbtem Backend (Fake-Supabase-Client aus `tests/e2e/stubs/`). Er ersetzt keine Tests mit echten Schülerinnen, Schülern und Eltern. Vor allem die Wirkung des Designs auf Jugendliche, die Navigation „Jobs & Ausbildung“ und die Abbruchquote bei der Registrierung sollten mit echten Nutzern geprüft werden, sobald das laut Projektentscheidung zulässig ist.*
