# Content-Datenformat Schülerbereich (Sprint 3)

Alle Inhalte liegen als statisches JSON unter `data/` (kein Login nötig, keine Schülerdaten → datensparsam).
Jede Datei hat einen Kopf mit `stand` und `quellen`; jeder Zahlenwert ist belegt oder ausdrücklich `"geprueft": false`.

Gemeinsame Felder:
- `quelle`: `{ "titel": "...", "herausgeber": "...", "url": "...", "stand": "JJJJ-MM" }`
- `geprueft`: `true` nur, wenn der Wert an der Primärquelle abgelesen wurde; sonst `false` + `hinweis`.

## data/berufe.json
```json
{
  "stand": "2026-11",
  "quellen": [ { "titel": "...", "herausgeber": "BIBB", "url": "...", "stand": "2025-10" } ],
  "berufe": [
    {
      "id": "kaufmann-buero",                // kebab-case, eindeutig
      "name": "Kaufmann/-frau für Büromanagement",
      "bereich": "Kaufmännisch",             // feste Liste: Kaufmännisch, Handwerk, Industrie/Technik, IT, Gesundheit/Soziales, Gastro/Tourismus, Handel, Bau, Logistik, Medien/Gestaltung, Öffentlicher Dienst, Landwirtschaft/Umwelt
      "kurz": "1–2 Sätze, Du-Ansprache, Klasse-9-verständlich",
      "taetigkeiten": ["3–5 Stichpunkte"],
      "dauer_monate": 36,
      "schulabschluss_typisch": "mittlerer Schulabschluss",   // rechtlich meist keiner vorgeschrieben → so formulieren
      "verguetung": { "jahr1": 0, "jahr2": 0, "jahr3": 0, "jahr4": null, "einheit": "EUR brutto/Monat, tariflicher Durchschnitt", "quelle": {}, "geprueft": false },
      "staerken": ["3 Stichpunkte"],
      "aufstieg": [ { "abschluss": "Fachwirt/-in (IHK)", "dqr": 6 } ],
      "aehnlich": ["id", "id"]
    }
  ]
}
```

## data/studium.json
`studiengaenge[]`: `id, name, art ("Studium"|"Duales Studium"), bereich, kurz, dauer_semester, zugang (z. B. "Abitur / Fachhochschulreife / beruflich Qualifizierte"), nc_hinweis (Text, keine erfundenen NC-Werte), perspektiven[], aehnlich[]`.

## data/foerderungen.json
`foerderungen[]`: `id, name, fuer (z. B. "Azubis, die nicht bei den Eltern wohnen"), art ("Zuschuss"|"Darlehen"|"Stipendium"|"Prämie"), betrag_text (z. B. "bedarfsabhängig" oder "bis zu 9.135 € über 3 Jahre"), voraussetzungen[], selbstcheck[] (Ja/Nein-Fragen für unverbindliche Ersteinschätzung), antrag_bei, link, quelle, geprueft`.

## data/bildungswege.json
`schulformen[]` (Hauptschule/Mittelschule, Realschule, Gesamtschule, Gymnasium …) und `wege[]`:
`{ id, von: {schulform, klasse_min}, schritte: [ {titel, dauer_monate, abschluss} ], ziel_dqr, ziel_beispiele: [beruf/studium-ids], hinweis_laender }`.
Länderunterschiede nur allgemein benennen („je nach Bundesland“), nichts erfinden.

## Ergänzungen (PM, nach S-004)
- `hinweis` ist **intern** (Prüfvermerke, Quellenprobleme) und wird nie angezeigt.
- Neues optionales Feld `hinweis_oeffentlich` (Text für Schüler, z. B. „Betriebe ohne Tarif dürfen bis zu 20 % darunter liegen“) – wird auf den Seiten angezeigt.
- Selbstcheck: `selbstcheck` ist ein Array aus Strings **oder** Objekten `{ "frage": "...", "erwartet": "ja"|"nein" }`. Konvention: Antwort = `erwartet` (Default „ja“) bedeutet „Voraussetzung erfüllt“. Keine Wissensfragen („Weißt du, ob …“) – nur Fragen zur eigenen Situation.
- `schulabschluss_typisch` bleibt Freitext, soll aber mit einer der Stufen beginnen: „ohne Abschluss möglich“, „Hauptschulabschluss“, „mittlerer Schulabschluss“, „Fachhochschulreife“, „Abitur“.

## Ergänzungen S-006 (Seiten-Korrekturrunde, 2026-11-29)
- `berufe[].stichworte`, `studiengaenge[].stichworte`: Array aus Alltagsbegriffen/Interessen (z. B. „Tiere“, „Handy“, „kreativ“, „draußen“, „Menschen helfen“). Die Suche vergleicht **Wortanfänge** (kein Teilstring mitten im Wort) mit Name > Stichworten > übrigen Texten; Treffer im Namen zuerst.
- `berufe[].verguetung.tarifbereich`: `"IH" | "Hw" | "FB" | "ÖD" | "Lw" | null` – Zuständigkeitsbereich der BIBB-Zeile; wird im Hinweis unter der Vergütungstabelle genannt (Legal E-SC-2). `null`, wenn kein Wert vorliegt.
- Optional bei Berufen, Studiengängen, Förderungen und Wegen: `hinweis_oeffentlich` (wird angezeigt); der Kopf-`hinweis_oeffentlich` jeder Datei erscheint in der Hinweisbox „Gut zu wissen“.
- Selbstcheck: Objekte `{ "frage", "erwartet": "ja"|"nein", "haupt": true }`. `haupt` = Hauptvoraussetzung: Sind alle Hauptfragen passend beantwortet und widerspricht keine Antwort, gilt „Könnte zu dir passen“ (offene Nebenfragen werden als „Hängt außerdem davon ab“ genannt). Fragen sind für Planende formuliert („Wirst du …“, „Planst du …“); gleiche Formulierung = eine Frage (Deduplizierung).
- `foerderungen[].selbstcheck_vorhaben`: Array aus `"ausbildung" | "studium" | "dual" | "fortbildung" | "alle"` – zu welchem Vorhaben (erste Frage im Selbstcheck) die Förderung passt. Nur dazu passende Fragen werden gezeigt.
- `foerderungen[].link`: Button „Zur offiziellen Stelle“ nur bei Behörden, Kammern, Bundesstiftungen, Körperschaften (E-SC-5). Sonst optional `link_amtlich: false` + `link_herausgeber` → „Zur Übersicht (Herausgeber)“, oder `link: null` (Quelle bleibt in der Quellenzeile).
- `bildungswege.wege[]`: `stufe` (`"einstieg"` = naheliegend, `"spaeter"` = erst nach einer Ausbildung, eingeklappt unter „Und danach?“), `reihenfolge` (Zahl, kleiner = weiter oben; je Schulform-Kopie eigen), optional `von.klasse_max` (Weg nur bis zu dieser Klasse anzeigen). Neuer Grundweg `abitur-ausbildung` (Kopien für Gymnasium, Gesamtschule, Berufliches Gymnasium, FOS).
- Vorläufige Werte: Seiten mit Beträgen (berufe, foerderungen, vergleich) haben oben im Script `const VORLAEUFIGE_WERTE_ZEIGEN`. `true` zeigt Werte mit `geprueft:false` gekennzeichnet als „vorläufig“; vor dem öffentlichen Start auf `false` setzen oder Werte prüfen.

## Ergänzungen S-011..S-013 (Seiten, 2026-12-02)
- `berufe[].art`: `"dual"` (BBiG/HwO, Standard) | `"schulisch"` (Berufsfachschule/Fachschule/Pflegeschule, eigenes Berufsgesetz) | `"beamtenausbildung"` (z. B. Polizei). Die gesetzliche Mindestausbildungsvergütung (§ 17 BBiG) wird **nur** bei `"dual"` als Untergrenze gezeigt, wenn kein Tarifwert vorliegt (Kennzeichnung „gesetzliches Minimum“, Werte `MINDESTVERGUETUNG` in den Seiten, Legal-Review Sprint 3 Abschnitt 5.2).
- `berufe[].verguetung.kurz_text` (optional, nur nicht-duale Berufe ohne Betrag): Kurzangabe für Karte/Detail/Vergleich, z. B. „Ausbildungsvergütung vom Träger (Betrag noch offen)“. Beträge nur mit Quelle, sonst `null` + `geprueft:false`.
- `berufe[].abschluss`, `berufe[].bewerbung`, `studiengaenge[].abschluss`, `studiengaenge[].bewerbung` (optional, Text): Zeilen „Abschluss“ und „Bewerbung“ in vergleich.html; ohne Angabe gelten allgemeine Standardtexte je Art.
- `verguetung.hinweis_oeffentlich` enthält nur noch Zusatzinfos (z. B. andere Zuständigkeitsbereiche); der Tarif-Hinweis E-SC-2 kommt aus der Seite. Angezeigt eingeklappt unter „Mehr zu diesen Zahlen“.
- `bildungswege.interessen[]`: `{ id, name, bereiche[], stichworte[], ids[] }` – gemeinsame Oberbegriffe für Berufe und Studium im Navigator (Schritt 3, max. ~10). Ein Eintrag passt, wenn sein `bereich` in `bereiche` steht, seine id in `ids` oder eines seiner `stichworte` in `stichworte`. Der Navigator **sortiert** passende Wege nach oben und filtert nicht.
- `bildungswege.wege[].ziel_art`: `"ausbildung" | "schulisch" | "studium" | "dual" | "fortbildung"`; `zugang_stufe`: 1 (Hauptschulabschluss), 2 (mittlerer), 3 (Abitur/FHR) oder `null`. Bei gesetzter Stufe füllt der Navigator die Beispiele zum gewählten Interesse aus berufe.json/studium.json auf (Berufe bis zu dieser Abschluss-Stufe; Studium nur bei Stufe 3). `ziel_art` steuert außerdem Bewerbungshinweis und die abhakbaren Plan-Schritte.
- Neuer Grundweg `schulische-ausbildung` (+ Kopien für Hauptschule, Schulart mit mehreren Bildungsgängen, Gesamtschule, Gymnasium).

## Ergänzungen S-017 (2026-12-03)
- `bildungswege.schulformen[].navigator_klassen`: `[von, bis]` (Zahlen) = Klassen, die der Navigator in Schritt 2 für diese Schulform anbietet; `[]` = nur „Ich bin schon fertig mit der Schule“ (z. B. Fachschule). Ohne Feld: 5–13. Neue Schulform `foerderschule` (Förderschule / Förderzentrum) mit eigenen Wegen (`foerderschule-berufsvorbereitung`, `esa-ausbildung--foerderschule`, `foerderschule-fachpraktiker`, `aufstieg-bachelor-professional--foerderschule`).

## S-019 Arbeitsmarkt (2026-12-07): data/arbeitsmarkt.json, data/arbeitsmarkt-zuordnung.json

Schemas (abgestimmt mit edufy-arbeitsmarkt, Grundlage A-001 Abschnitt 3.2 und Kammern-Bericht Abschnitt 2):
`docs/content/arbeitsmarkt.schema.json`, `docs/content/arbeitsmarkt-zuordnung.schema.json`.
Prüfung: `node tests/daten/arbeitsmarkt_schema.test.js` (läuft in `tests/run-all.sh syntax`).

- **Zuordnung** je Beruf (alle Ids aus `berufe.json`): `kldb2010` (5-Steller-Kandidaten, leer = Gattung offen),
  `kldb2010_berufsgruppe` (3-Steller), `luecken` (L1–L8), `zustaendige_stelle` (`ihk`, `hwk`, `lw`, `oed`, `fb_aerzte`,
  `fb_zahnaerzte`, `fb_tieraerzte`, `fb_rechtsanwaelte`, `fb_steuerberater`, `fb_apotheker`, `keine`; Hauptbereich zuerst),
  optional `zustaendige_stelle_hinweis_oeffentlich` (≤ 200 Zeichen, wird angezeigt), `geprueft`, `geprueft_am`,
  `hinweis` (intern, solange ungeprüft mit „zu prüfen“). Angezeigt wird die zuständige Stelle mit Prüfvermerk.
- **Werte:** Kopf `stand`, `status` (`keine_daten` → `berufe` leer | `daten`), `quellen`, `regionen` (DE + Länder 01–16;
  Agenturbezirke erst Stufe 2), `berufe[]` mit `id`, `kldb2010`, optional `gilt_fuer_berufsgruppe` (L1, wird angezeigt),
  `werte[]` je Region (`ausbildungsmarkt.kategorie`, `engpass.status`, `quelle`, `eigene_berechnung`, `geprueft`,
  `freigabe`) und `historie[]` (nur anhängen). Angezeigt werden nur Werte mit `freigabe.status = "freigegeben"`, nur als
  Kategorie (keine Zahlen); `zurueckgezogen` → „Diese Angabe wird gerade überprüft“.
- Abweichungen zum Entwurf 3.2: Kopffeld `status`; `regionswert` verlangt `eigene_berechnung` und `geprueft`;
  `ausbildungsmarkt` verlangt `kategorie`, `engpass` verlangt `analysejahr` und `status`; `historie_status.grund` optional;
  `additionalProperties: false` (Tippfehler fallen im Test auf).
