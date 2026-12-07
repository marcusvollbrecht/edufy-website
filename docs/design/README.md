# Edufy Designsystem „Edufy 2.0“ (D-001)

Stand 2026-12-03 · Owner: edufy-design · Status: **freigegeben (Marcus 2026-12-03), Rollout D-002 abgeschlossen, Konsolidierung D-004 umgesetzt** (Abschnitt 10).
Grundlage: Design-Entscheidung Marcus 2026-12-02 (`docs/BACKLOG.md`), Styleguide `docs/design/vorschlag-b-edufy-2.html`, Moodboard (Beschreibung durch PM). Vorschlag A (Grau/Gelb/Pink) ist verworfen und vollständig ersetzt.

| Datei | Inhalt |
|---|---|
| `css/edufy-tokens.css` | Farb-, Typo-, Abstands-, Radius-, Schatten-Tokens (`--ed-*`), Hell + Dunkel |
| `css/edufy-base.css` | Reset, Typografie, Komponenten (Klassen `ed-*`), keine Hex-Werte |
| `fonts/fonts.css` | `@font-face` Montserrat + Inter (lokal); DM-Schriften seit D-004 entfernt |
| `assets/logo/*.svg` | Signet, Logo (mit/ohne Claim, hell/invers), App-Icon, Favicon |
| `assets/icons/*.svg`, `assets/icons/sprite.svg` | 46 eigene Icons, einzeln und als Sprite `#ed-i-NAME`; Logo-Symbole `#ed-logo`, `#ed-logo-signet` |
| `docs/design/vorschau.html` | Vorschau: Beispiel-Startseite (Header, Hero, Feature-Leiste), Logo, Farben, Typo, Icons, Komponenten, Berufe-Karte, Förderverein-Schritt, Hell/Dunkel-Umschalter |
| `docs/design/kontrast-check.py` | Kontrastprüfung direkt aus `edufy-tokens.css` (hell + dunkel), Exit 1 bei Verstoß |
| `tools/shell-head.html`, `tools/shell-header.html`, `tools/shell-footer.html`, `tools/shell.py` | Gemeinsamer Header/Footer aller Seiten (G-001), siehe Abschnitt 6a |
| `js/edufy-shell.js` | Verhalten des Headers: Menüs, Mobilmenü, Darstellung Hell/Dunkel/System, Suche |

Einbinden (Reihenfolge wichtig, Pfade relativ zur Seite) – seit D-004 komplett über den Marker `ED-SHELL:HEAD` (`tools/shell-head.html`: theme-color, Favicon, Schriften, Tokens, Basis, Shell-Skript), danach **das Bereichs-CSS**:

```html
<!-- ED-SHELL:HEAD:START --> … fonts.css, edufy-tokens.css, edufy-base.css, edufy-shell.js … <!-- ED-SHELL:HEAD:END -->
<link rel="stylesheet" href="css/edufy-<bereich>.css">   <!-- landing | inhalte | konto | foerderverein | unternehmen -->
<body class="ed-root">
```

Seit G-001 (2026-12-03) binden **alle Seiten** Tokens, Basis-CSS und `js/edufy-shell.js` über den Marker `ED-SHELL:HEAD` am Ende von `<head>` ein (Abschnitt 6a); noch nicht umgestellte Seiten tragen `<html class="ed-legacy">` (hält `color-scheme: light`, damit Formularfelder alter Seiten im Dark Mode nicht dunkel werden). Element-Stile (h1, a, p …) greifen **nur innerhalb `.ed-root`**. Eine Seite kann die Dateien schon einbinden, ohne dass sich etwas ändert – erst `class="ed-root"` bzw. die `ed-`-Klassen schalten das neue Design ein. Achtung: `edufy-tokens.css` setzt `color-scheme` am `:root` – auf noch nicht umgestellten Seiten erst im Schritt „Bereinigen“ einbinden (siehe Rollout), sonst färben Browser-Formularelemente im Dark Mode dunkel.

## 1 Prinzipien

1. **Barrierefreiheit vor Optik.** Text ≥ 4,5 : 1, große Schrift ≥ 3 : 1, Bedienelement-Ränder/Fokus/informative Grafik ≥ 3 : 1 – per Skript berechnet (Abschnitt 4), in Hell **und** Dunkel. Ziele ≥ 44 px, Fokus immer sichtbar (3 px), Zustände nie nur über Farbe.
2. **Navy trägt, Orange bewegt, Blau handelt.** Dunkelblau #0B2D5C für Marke, Überschriften, Hero/Footer. Orange #FF7A00 für die eine wichtigste Handlung und Akzente. Blau #2563EB für Aktionen und Links.
3. **Auf Orange steht dunkler Text.** `--ed-on-accent` #151C28 (6,54 : 1). Weiß auf Orange (2,61 : 1) ist verboten für Text. Orange als Schrift auf Hell nur als `--ed-accent-text` #A84A00.
4. **Zwei Berufswelten, gleichwertig.** Büro & Dienstleistungen (Navy-Hälfte) und Handwerk & Technik (Orange-Hälfte) erscheinen gleich groß, gleich oft, in gleicher Reihenfolge der Aktionen. „White/Blue Collar“ nur intern; auf der Website „Büro & Dienstleistungen“, „Handwerk & Technik“.
5. **Schrittweise umstellbar.** Präfix `ed-`, keine globalen Nebenwirkungen, Tokens getrennt von Komponenten; dunkle Flächen über `.ed-on-dark` (Hero und Footer automatisch).
6. **Alles lokal.** Keine CDNs, keine Google-Fonts, keine fremden Icons. Vorschau geprüft: 0 externe Requests.
7. **Keine Fotos ohne Rechte.** Illustrationen als SVG (Hero: Kompass + Weggabelung). Fotos liefert Marcus später mit Bildrechten; dann Alt-Text beschreibt die Tätigkeit.

## 2 Schriften

| Rolle | Schrift | Gewichte | Datei |
|---|---|---|---|
| Überschriften, Wortmarke | **Montserrat** (variabel) | 600 SemiBold, 700 Bold, 800 ExtraBold | `fonts/montserrat-latin-wght-normal.woff2` (38 KB) |
| Text, Formulare, Navigation | **Inter** (variabel) | 400 Regular, 500 Medium, 600 SemiBold, 700 Bold (Eyebrow) | `fonts/inter-latin-wght-normal.woff2` (48 KB) |

Quelle: Fontsource `@fontsource-variable/montserrat` 5.3.0 und `@fontsource-variable/inter` 5.3.0 (npm), Teilmenge „latin“ (Deutsch inkl. Umlaute, ß, „ “, –, €). Lizenz SIL OFL 1.1: `fonts/OFL-Montserrat.txt`, `fonts/OFL-Inter.txt`. Kein Request an Google. DM Sans/DM Serif Display (Dateien, `@font-face`, Lizenztexte) sind seit D-004 entfernt; `datenschutz.html` Nr. 4 nennt Montserrat und Inter.

Skala (`--ed-fs-*`): xs 13 · sm 14 · base 16 (Zeilenhöhe 1,62) · lg 18 · xl 22 · 2xl 28–46 (h2, fluid) · 3xl 34–64 (h1/Hero, fluid) · display 40–92 (nur Showcase). Überschriften Laufweite −0,025 em, h1 −0,03 em.

## 3 Tokens

### Palette (Paletten-Tokens nur in Ausnahmen verwenden)

| Token | Hex | Rolle |
|---|---|---|
| `--ed-navy` | `#0B2D5C` | Marke, Headlines, Hero, Footer, App-Icon |
| `--ed-navy-900` | `#081F40` | tiefer Navy (Reserve) |
| `--ed-orange` | `#FF7A00` | Akzentfläche, CTA, Icon-Akzent, Logo-Spitze/-Punkt |
| `--ed-orange-hover` | `#FF8F2E` | Hover Orange-Button (heller, damit Text ≥ 7 : 1) |
| `--ed-orange-text` | `#A84A00` | Orange als Schrift auf Hell |
| `--ed-orange-100` | `#FFF1E5` | Orange-Tint (Bereich Ausbildung) |
| `--ed-blue` / `-hover` / `-focus` / `-100` | `#2563EB` / `#1D4ED8` / `#1746B0` / `#EAF1FC` | Aktion, Hover + Textlinks, Fokus, Soft-Fläche |
| `--ed-mist` / `--ed-mist-200` | `#F3F5F8` / `#E9EEF5` | Seitenfläche, Sektionswechsel |
| `--ed-line-light` | `#CDD7E4` | Trennlinien (dekorativ) |
| `--ed-control-light` | `#63758D` | Ränder von Feldern/Schaltern |
| `--ed-slate` | `#374151` | Anthrazit, Nebentext |
| `--ed-ink` | `#151C28` | Text auf Orange |
| `--ed-white` | `#FFFFFF` | Karten, Invers |
| Status | `#176044`/`#E6F4EC` · `#815000`/`#FFF4E0` · `#A61B29`/`#FDECEE` | ok · warn · bad |

### Semantische Tokens (diese in Seiten verwenden)

| Token | Hell | Dunkel | Zweck |
|---|---|---|---|
| `--ed-bg` | `#F3F5F8` | `#081525` | Seitenhintergrund |
| `--ed-surface` | `#FFFFFF` | `#10243D` | Karten, Header, Felder |
| `--ed-surface-alt` | `#E9EEF5` | `#0D1D33` | Sektionswechsel, Tabellenkopf |
| `--ed-soft` | `#EAF1FC` | `#192F50` | Hover, Pills, Icon-Kacheln, Info |
| `--ed-text` / `--ed-heading` | `#0B2D5C` | `#F4F7FF` | Text, Überschriften, Icon-Linien |
| `--ed-text-muted` | `#374151` | `#CBD7E9` | Nebentext |
| `--ed-line` | `#CDD7E4` | `#364D69` | Trenner, Kartenrand (dekorativ) |
| `--ed-control` | `#63758D` | `#8097B4` | Feld-/Schalterrand (≥ 3 : 1) |
| `--ed-primary` / `--ed-on-primary` | `#0B2D5C` / `#FFFFFF` | gleich | Markenfläche |
| `--ed-action` / `-hover` / `--ed-on-action` | `#2563EB` / `#1D4ED8` / `#FFFFFF` | `#9DBDFF` / `#B9D0FF` / `#10243D` | Primär-Button |
| `--ed-link` / `--ed-link-hover` | `#1D4ED8` / `#0B2D5C` | `#9DBDFF` / `#D6E2FF` | Textlinks (bewusst eine Stufe dunkler als der Button: 5,75 : 1 auch auf `--ed-surface-alt`) |
| `--ed-accent` / `-hover` / `--ed-on-accent` | `#FF7A00` / `#FF8F2E` / `#151C28` | gleich | Orange-Button |
| `--ed-accent-text` / `--ed-accent-soft` | `#A84A00` / `#FFF1E5` | `#FFB46B` / `#33220F` | Orange als Schrift, Orange-Tint |
| `--ed-focus` | `#1746B0` | `#B2CBFF` | Fokusring 3 px |
| `--ed-ok`/`-bg`, `--ed-warn`/`-bg`, `--ed-bad`/`-bg`, `--ed-info`/`-bg` | s. Palette | `#83E0B0`/`#12352A`, `#FFD18C`/`#36280F`, `#FFABB1`/`#3D1A22`, `#9DBDFF`/`#192F50` | Hinweise, Pills, Fehler |
| `--ed-icon-accent` | `#FF7A00` | gleich | Akzent der Icons |
| `--ed-logo-ink` / `--ed-logo-word` | `#0B2D5C` | `#F4F7FF` | Ring/Spitzen bzw. Wortmarke im Sprite-Logo |
| `--ed-dark-*` | Navy-Fläche: Text `#FFFFFF`, muted `#DFEAFB`, Link `#B2CBFF`, Akzent `#FF7A00`, Fokus `#FFD18C`, Rahmen `#DFEAFB`, Deko `#7193C0` | gleich | Hero/Footer (über `.ed-on-dark`) |
| `--ed-footer-bg` | `#0B2D5C` | `#050E1C` | Footer |

**Bereichsfarben** (`--ed-cat-<bereich>-bg|-text|-fill`, Klasse `.ed-bubble--<bereich>`): Ausbildung = Orange-Tint/`#8A3F00`, Studium = Blau-Tint/`#1D4ED8`, Förderung = Grün-Tint/`#176044`, Förderverein (`verein`) = Navy-Tint `#DDE5F1`/Navy, Unternehmen = Stein `#E4E7EC`/Anthrazit; im Dark Mode jeweils dunkle Tints mit hellen Textstufen. `-fill` nur für Grafik.

**Weitere Tokens:** Abstände `--ed-space-1 … 8` (4/8/12/16/24/32/48/64 px), `--ed-gutter` (16–48 px fluid), `--ed-maxw` 76 rem, `--ed-maxw-text` 42 rem, `--ed-tap` 44 px, `--ed-focus-width` 3 px; Radien `--ed-radius-sm` 8, `--ed-radius` 16, `--ed-radius-lg` 24, `--ed-radius-pill`; Schatten `--ed-shadow-sm|-|lg` (Dunkel: transparent); Bewegung `--ed-ease`, `--ed-dur` 160 ms.

### Dark Mode

- Automatisch über `prefers-color-scheme: dark`, solange `<html>` nicht `data-theme="light"` trägt; manuell über `<html data-theme="dark">`.
- Beide Dark-Blöcke in `edufy-tokens.css` müssen identisch sein – `kontrast-check.py` prüft das.
- Umschalter im gemeinsamen Header (G-001, Standard „Wie System“ laut Freigabe Marcus 2026-12-03): Wert in `localStorage` unter `edufy-theme` (`light`/`dark`; „Wie System“ = Eintrag löschen, Zugriff in try/catch), `js/edufy-shell.js` wird synchron im `<head>` geladen und setzt `data-theme` vor dem ersten Rendern (kein Aufblitzen, kein Inline-Script nötig). Auf `ed-legacy`-Seiten folgen bis zum Rollout nur Header und Footer dem Modus, der alte Seiteninhalt bleibt hell. `localStorage` ist hier technisch notwendig für eine vom Nutzer gewählte Einstellung (§ 25 Abs. 2 Nr. 2 TDDDG) – bei Einführung im Produkt in der Datenschutzerklärung erwähnen (edufy-dev-landing).
- Hero und Footer bleiben in beiden Modi Navy; das Logo-Signet behält seine weiße Innenscheibe.

## 4 Kontraste (WCAG 2.x, berechnet)

Berechnet mit `python3 docs/design/kontrast-check.py --md` (relative Luminanz sRGB, Werte aus der CSS-Datei, nicht abgeschrieben). Soll: Text 4,5 : 1; Grafik/Ränder/Fokus 3 : 1; „Deko“ = kein Soll, nur dokumentiert. Ergebnis: **88 Paare × 2 Modi, alle Pflichtpaare erfüllt** (Stand D-005).

Wichtigste Werte: Orange-Button #151C28 auf #FF7A00 **6,54 : 1** (Hover 7,50) · Weiß auf Orange **2,61 : 1 → nie Text** · Orange-Wörter im Hero auf Navy **5,20 : 1** · Primär-Button Weiß auf Blau **5,17 : 1** · Textlink auf Sektion **5,75 : 1** · Feldrand ≥ **4,04 : 1** · Fokusring ≥ **7,09 : 1** (Navy-Fläche: Gelb #FFD18C **9,55 : 1**) · Dark Mode Text ≥ **12,53 : 1**.

Hinweis Icons/Logo: Linien in `currentColor` (Navy 13,60 : 1 bzw. hell 14,60 : 1) tragen die Bedeutung; der orange Akzent (2,61 : 1 auf Weiß) ist rein dekorativ. Im Logo ist die Wortmarke Navy (13,60 : 1); orange Spitze/Punkt sind Deko.

**Vollständige Tabelle** (erzeugt mit `--md`):

| Kombination | Tokens | Hell | Dunkel | Soll |
|---|---|---|---|---|
| Text auf Seite | `--ed-text` / `--ed-bg` | `#0B2D5C`/`#F3F5F8` **12,45** ✓ | `#F4F7FF`/`#081525` **17,12** ✓ | 4,50 |
| Text auf Karte | `--ed-text` / `--ed-surface` | `#0B2D5C`/`#FFFFFF` **13,60** ✓ | `#F4F7FF`/`#10243D` **14,60** ✓ | 4,50 |
| Text auf Sektion | `--ed-text` / `--ed-surface-alt` | `#0B2D5C`/`#E9EEF5` **11,67** ✓ | `#F4F7FF`/`#0D1D33` **15,79** ✓ | 4,50 |
| Text auf Soft-Fläche | `--ed-text` / `--ed-soft` | `#0B2D5C`/`#EAF1FC` **11,97** ✓ | `#F4F7FF`/`#192F50` **12,53** ✓ | 4,50 |
| Nebentext auf Seite | `--ed-text-muted` / `--ed-bg` | `#374151`/`#F3F5F8` **9,44** ✓ | `#CBD7E9`/`#081525` **12,62** ✓ | 4,50 |
| Nebentext auf Karte | `--ed-text-muted` / `--ed-surface` | `#374151`/`#FFFFFF` **10,31** ✓ | `#CBD7E9`/`#10243D` **10,76** ✓ | 4,50 |
| Nebentext auf Sektion | `--ed-text-muted` / `--ed-surface-alt` | `#374151`/`#E9EEF5` **8,84** ✓ | `#CBD7E9`/`#0D1D33` **11,64** ✓ | 4,50 |
| Nebentext auf Soft-Fläche | `--ed-text-muted` / `--ed-soft` | `#374151`/`#EAF1FC` **9,07** ✓ | `#CBD7E9`/`#192F50` **9,23** ✓ | 4,50 |
| Link auf Seite | `--ed-link` / `--ed-bg` | `#1D4ED8`/`#F3F5F8` **6,14** ✓ | `#9DBDFF`/`#081525` **9,75** ✓ | 4,50 |
| Link auf Karte | `--ed-link` / `--ed-surface` | `#1D4ED8`/`#FFFFFF` **6,70** ✓ | `#9DBDFF`/`#10243D` **8,31** ✓ | 4,50 |
| Link auf Sektion | `--ed-link` / `--ed-surface-alt` | `#1D4ED8`/`#E9EEF5` **5,75** ✓ | `#9DBDFF`/`#0D1D33` **8,99** ✓ | 4,50 |
| Link auf Soft-Fläche | `--ed-link` / `--ed-soft` | `#1D4ED8`/`#EAF1FC` **5,90** ✓ | `#9DBDFF`/`#192F50` **7,13** ✓ | 4,50 |
| Link-Hover auf Karte | `--ed-link-hover` / `--ed-surface` | `#0B2D5C`/`#FFFFFF` **13,60** ✓ | `#D6E2FF`/`#10243D` **12,06** ✓ | 4,50 |
| Link-Hover auf Sektion | `--ed-link-hover` / `--ed-surface-alt` | `#0B2D5C`/`#E9EEF5` **11,67** ✓ | `#D6E2FF`/`#0D1D33` **13,04** ✓ | 4,50 |
| Aktionsblau als Text auf Seite (Ghost-Button) | `--ed-action` / `--ed-bg` | `#2563EB`/`#F3F5F8` **4,73** ✓ | `#9DBDFF`/`#081525` **9,75** ✓ | 4,50 |
| Aktionsblau als Text auf Karte (Ghost-Button) | `--ed-action` / `--ed-surface` | `#2563EB`/`#FFFFFF` **5,17** ✓ | `#9DBDFF`/`#10243D` **8,31** ✓ | 4,50 |
| Primär-Button Text | `--ed-on-action` / `--ed-action` | `#FFFFFF`/`#2563EB` **5,17** ✓ | `#10243D`/`#9DBDFF` **8,31** ✓ | 4,50 |
| Primär-Button Hover | `--ed-on-action` / `--ed-action-hover` | `#FFFFFF`/`#1D4ED8` **6,70** ✓ | `#10243D`/`#B9D0FF` **10,08** ✓ | 4,50 |
| Orange-Button Text (#151C28) | `--ed-on-accent` / `--ed-accent` | `#151C28`/`#FF7A00` **6,54** ✓ | `#151C28`/`#FF7A00` **6,54** ✓ | 4,50 |
| Orange-Button Hover | `--ed-on-accent` / `--ed-accent-hover` | `#151C28`/`#FF8F2E` **7,50** ✓ | `#151C28`/`#FF8F2E` **7,50** ✓ | 4,50 |
| Orange-Text auf Seite | `--ed-accent-text` / `--ed-bg` | `#A84A00`/`#F3F5F8` **5,28** ✓ | `#FFB46B`/`#081525` **10,48** ✓ | 4,50 |
| Orange-Text auf Karte | `--ed-accent-text` / `--ed-surface` | `#A84A00`/`#FFFFFF` **5,76** ✓ | `#FFB46B`/`#10243D` **8,94** ✓ | 4,50 |
| Orange-Text auf Orange-Tint | `--ed-accent-text` / `--ed-accent-soft` | `#A84A00`/`#FFF1E5` **5,20** ✓ | `#FFB46B`/`#33220F` **8,71** ✓ | 4,50 |
| Text auf Orange-Tint | `--ed-text` / `--ed-accent-soft` | `#0B2D5C`/`#FFF1E5` **12,28** ✓ | `#F4F7FF`/`#33220F` **14,24** ✓ | 4,50 |
| Erfolg-Hinweis | `--ed-ok` / `--ed-ok-bg` | `#176044`/`#E6F4EC` **6,63** ✓ | `#83E0B0`/`#12352A` **8,45** ✓ | 4,50 |
| Erfolg-Text auf Karte | `--ed-ok` / `--ed-surface` | `#176044`/`#FFFFFF` **7,52** ✓ | `#83E0B0`/`#10243D` **9,88** ✓ | 4,50 |
| Warn-Hinweis | `--ed-warn` / `--ed-warn-bg` | `#815000`/`#FFF4E0` **6,25** ✓ | `#FFD18C`/`#36280F` **10,05** ✓ | 4,50 |
| Warn-Text auf Karte | `--ed-warn` / `--ed-surface` | `#815000`/`#FFFFFF` **6,82** ✓ | `#FFD18C`/`#10243D` **10,99** ✓ | 4,50 |
| Fehler-Hinweis | `--ed-bad` / `--ed-bad-bg` | `#A61B29`/`#FDECEE` **6,55** ✓ | `#FFABB1`/`#3D1A22` **8,55** ✓ | 4,50 |
| Fehler-Text auf Karte | `--ed-bad` / `--ed-surface` | `#A61B29`/`#FFFFFF` **7,47** ✓ | `#FFABB1`/`#10243D` **8,73** ✓ | 4,50 |
| Info-Hinweis | `--ed-info` / `--ed-info-bg` | `#1D4ED8`/`#EAF1FC` **5,90** ✓ | `#9DBDFF`/`#192F50` **7,13** ✓ | 4,50 |
| Text in Erfolg-Box | `--ed-text` / `--ed-ok-bg` | `#0B2D5C`/`#E6F4EC` **11,99** ✓ | `#F4F7FF`/`#12352A` **12,49** ✓ | 4,50 |
| Text in Warn-Box | `--ed-text` / `--ed-warn-bg` | `#0B2D5C`/`#FFF4E0` **12,48** ✓ | `#F4F7FF`/`#36280F` **13,35** ✓ | 4,50 |
| Text in Fehler-Box | `--ed-text` / `--ed-bad-bg` | `#0B2D5C`/`#FDECEE` **11,92** ✓ | `#F4F7FF`/`#3D1A22` **14,31** ✓ | 4,50 |
| Bubble Ausbildung | `--ed-cat-ausbildung-text` / `--ed-cat-ausbildung-bg` | `#8A3F00`/`#FFF1E5` **6,79** ✓ | `#FFB46B`/`#33220F` **8,71** ✓ | 4,50 |
| Bubble Studium | `--ed-cat-studium-text` / `--ed-cat-studium-bg` | `#1D4ED8`/`#EAF1FC` **5,90** ✓ | `#9DBDFF`/`#192F50` **7,13** ✓ | 4,50 |
| Bubble Förderung | `--ed-cat-foerderung-text` / `--ed-cat-foerderung-bg` | `#176044`/`#E6F4EC` **6,63** ✓ | `#83E0B0`/`#12352A` **8,45** ✓ | 4,50 |
| Bubble Förderverein | `--ed-cat-verein-text` / `--ed-cat-verein-bg` | `#0B2D5C`/`#DDE5F1` **10,72** ✓ | `#D6E2F5`/`#1C2C45` **10,74** ✓ | 4,50 |
| Bubble Unternehmen | `--ed-cat-unternehmen-text` / `--ed-cat-unternehmen-bg` | `#374151`/`#E4E7EC` **8,31** ✓ | `#CBD7E9`/`#222B38` **9,82** ✓ | 4,50 |
| Wortmarke im Header | `--ed-logo-word` / `--ed-surface` | `#0B2D5C`/`#FFFFFF` **13,60** ✓ | `#F4F7FF`/`#10243D` **14,60** ✓ | 4,50 |
| Hero: Text auf Navy | `--ed-dark-text` / `--ed-dark-bg` | `#FFFFFF`/`#0B2D5C` **13,60** ✓ | `#FFFFFF`/`#0B2D5C` **13,60** ✓ | 4,50 |
| Hero: Untertext auf Navy | `--ed-dark-muted` / `--ed-dark-bg` | `#DFEAFB`/`#0B2D5C` **11,20** ✓ | `#DFEAFB`/`#0B2D5C` **11,20** ✓ | 4,50 |
| Hero: Orange-Wörter auf Navy | `--ed-dark-accent` / `--ed-dark-bg` | `#FF7A00`/`#0B2D5C` **5,20** ✓ | `#FF7A00`/`#0B2D5C` **5,20** ✓ | 4,50 |
| Hero/Footer: Link auf Navy | `--ed-dark-link` / `--ed-dark-bg` | `#B2CBFF`/`#0B2D5C` **8,34** ✓ | `#B2CBFF`/`#0B2D5C` **8,34** ✓ | 4,50 |
| Footer: Text | `--ed-dark-muted` / `--ed-footer-bg` | `#DFEAFB`/`#0B2D5C` **11,20** ✓ | `#DFEAFB`/`#050E1C` **15,93** ✓ | 4,50 |
| Footer: Link | `--ed-dark-link` / `--ed-footer-bg` | `#B2CBFF`/`#0B2D5C` **8,34** ✓ | `#B2CBFF`/`#050E1C` **11,86** ✓ | 4,50 |
| Feldrand auf Karte | `--ed-control` / `--ed-surface` | `#63758D`/`#FFFFFF` **4,71** ✓ | `#8097B4`/`#10243D` **5,22** ✓ | 3,00 |
| Feldrand auf Seite | `--ed-control` / `--ed-bg` | `#63758D`/`#F3F5F8` **4,31** ✓ | `#8097B4`/`#081525` **6,12** ✓ | 3,00 |
| Feldrand auf Sektion | `--ed-control` / `--ed-surface-alt` | `#63758D`/`#E9EEF5` **4,04** ✓ | `#8097B4`/`#0D1D33` **5,65** ✓ | 3,00 |
| Schalterrand auf Soft-Fläche | `--ed-control` / `--ed-soft` | `#63758D`/`#EAF1FC` **4,15** ✓ | `#8097B4`/`#192F50` **4,48** ✓ | 3,00 |
| Fokusring auf Seite | `--ed-focus` / `--ed-bg` | `#1746B0`/`#F3F5F8` **7,57** ✓ | `#B2CBFF`/`#081525` **11,26** ✓ | 3,00 |
| Fokusring auf Karte | `--ed-focus` / `--ed-surface` | `#1746B0`/`#FFFFFF` **8,27** ✓ | `#B2CBFF`/`#10243D` **9,60** ✓ | 3,00 |
| Fokusring auf Sektion | `--ed-focus` / `--ed-surface-alt` | `#1746B0`/`#E9EEF5` **7,09** ✓ | `#B2CBFF`/`#0D1D33` **10,38** ✓ | 3,00 |
| Fokusring auf Soft-Fläche | `--ed-focus` / `--ed-soft` | `#1746B0`/`#EAF1FC` **7,28** ✓ | `#B2CBFF`/`#192F50` **8,24** ✓ | 3,00 |
| Fokusring auf Navy (Hero) | `--ed-dark-focus` / `--ed-dark-bg` | `#FFD18C`/`#0B2D5C` **9,55** ✓ | `#FFD18C`/`#0B2D5C` **9,55** ✓ | 3,00 |
| Fokusring im Footer | `--ed-dark-focus` / `--ed-footer-bg` | `#FFD18C`/`#0B2D5C` **9,55** ✓ | `#FFD18C`/`#050E1C` **13,58** ✓ | 3,00 |
| Rahmen-Button auf Navy | `--ed-dark-control` / `--ed-dark-bg` | `#DFEAFB`/`#0B2D5C` **11,20** ✓ | `#DFEAFB`/`#0B2D5C` **11,20** ✓ | 3,00 |
| Primär-Button-Fläche gegen Karte | `--ed-action` / `--ed-surface` | `#2563EB`/`#FFFFFF` **5,17** ✓ | `#9DBDFF`/`#10243D` **8,31** ✓ | 3,00 |
| Orange-Button gegen Navy | `--ed-accent` / `--ed-dark-bg` | `#FF7A00`/`#0B2D5C` **5,20** ✓ | `#FF7A00`/`#0B2D5C` **5,20** ✓ | 3,00 |
| Icon-Linie (currentColor) auf Karte | `--ed-text` / `--ed-surface` | `#0B2D5C`/`#FFFFFF` **13,60** ✓ | `#F4F7FF`/`#10243D` **14,60** ✓ | 3,00 |
| Signet-Ring im Header | `--ed-logo-ink` / `--ed-surface` | `#0B2D5C`/`#FFFFFF` **13,60** ✓ | `#F4F7FF`/`#10243D` **14,60** ✓ | 3,00 |
| Status-Punkt ok | `--ed-ok` / `--ed-ok-bg` | `#176044`/`#E6F4EC` **6,63** ✓ | `#83E0B0`/`#12352A` **8,45** ✓ | 3,00 |
| Fehler-Rahmen | `--ed-bad` / `--ed-bad-bg` | `#A61B29`/`#FDECEE` **6,55** ✓ | `#FFABB1`/`#3D1A22` **8,55** ✓ | 3,00 |
| Trennlinie (dekorativ) | `--ed-line` / `--ed-surface` | `#CDD7E4`/`#FFFFFF` **1,45** | `#364D69`/`#10243D` **1,81** | Deko |
| Icon-Akzent Orange (dekorativ) | `--ed-icon-accent` / `--ed-surface` | `#FF7A00`/`#FFFFFF` **2,61** | `#FF7A00`/`#10243D` **5,99** | Deko |
| Weiß auf Orange – NIE für Text | `--ed-white` / `--ed-orange` | `#FFFFFF`/`#FF7A00` **2,61** | `#FFFFFF`/`#FF7A00` **2,61** | Deko |
| Illustration-Linien auf Navy (dekorativ) | `--ed-dark-deco` / `--ed-dark-bg` | `#7193C0`/`#0B2D5C` **4,30** | `#7193C0`/`#0B2D5C` **4,30** | Deko |

## 5 Logo

Dateien in `assets/logo/` (Wortmarke und Claim als **Pfade** aus Montserrat ExtraBold 800 bzw. SemiBold 600 – unabhängig von installierten Schriften, keine Textlayout-Unterschiede zwischen Browsern):

| Datei | Verwendung |
|---|---|
| `edufy-logo.svg` | Primär: Signet + „Edufy.“ + Claim „BILDUNG · BERUF · PERSPEKTIVE“, auf Weiß/Hellgrau |
| `edufy-logo-invers.svg` | Invers: Schrift weiß, Punkt orange, Ring/Spitzen weiß – auf Navy (Footer, dunkle Flächen) |
| `edufy-logo-kompakt.svg`, `edufy-logo-kompakt-invers.svg` | ohne Claim (Header, kleine Flächen) |
| `edufy-signet.svg`, `edufy-signet-invers.svg` | nur Kompass |
| `edufy-app-icon.svg` | Signet invers auf Navy-Quadrat (Radius 22 %), 512er Raster – Quelle für PNG-Exporte (180/192/512) |
| `favicon.svg` | vereinfachtes Signet für 16/32 px (ohne Innensymbole, sonst Pixelbrei) |
| Sprite `#ed-logo`, `#ed-logo-signet` | für Inline-Nutzung im Header: Farben folgen `--ed-logo-ink`/`--ed-logo-word` (Dark Mode automatisch) |

Aufbau Signet (64er Raster): vier Spitzen (oben/unten/links Navy, rechts Orange), Ring Navy 3,5 px, weiße Innenscheibe, darin links Navy-Hälfte mit Dokument (Zeilen) + Mauszeiger (Büro & Dienstleistungen), rechts Orange-Hälfte mit Zahnrad + Schraubenschlüssel (Handwerk & Technik). Der Generator liegt nicht im Repo (Scratchpad); Änderungen an der Geometrie bitte über edufy-design.

**Regeln**
- Schutzraum rundum: ½ Signetbreite (bei 64 px hohem Logo 32 px). Nichts ragt hinein, auch keine Navigation.
- Mindestgrößen: Signet mit Innensymbolen **40 px** (darunter `favicon.svg`), Kompakt-Logo **112 px** breit, Logo mit Claim **200 px** breit (Claim sonst < 6 px hoch → weglassen).
- Header: `<a class="ed-logo" href="index.html" aria-label="Edufy – Startseite"><svg viewBox="0 0 206 64" aria-hidden="true" focusable="false"><use href="assets/icons/sprite.svg#ed-logo"/></svg></a>` (40 px hoch).
- Nicht verzerren, nicht umfärben, keine Schatten/Konturen, orange Spitze immer rechts, Punkt immer orange. Auf Fotos nur mit ruhiger Navy- oder Weißfläche darunter.
- Alt-Text: „Edufy“ (bzw. mit Claim „Edufy – Bildung, Beruf, Perspektive“); als Link „Edufy – Startseite“.
- Root-`favicon.svg` ist seit G-001 = `assets/logo/favicon.svg` und auf allen Seiten eingebunden. `assets/logo/apple-touch-icon.png` (180 × 180, aus `edufy-app-icon.svg` ohne Eckenradius – iOS rundet selbst) ist seit D-005 über `tools/shell-head.html` auf allen Seiten eingebunden. `og-image.png` (1200 × 630, Navy, Logo invers, Claim „Dein Kompass für Bildung und Beruf.“ mit orangen Schlüsselwörtern, Hero-Illustration) wurde lokal per Playwright aus einer Vorlage mit den echten Tokens/Schriften gerendert; Vorlage und Renderskript liegen wie der Logo-Generator nicht im Repo (Scratchpad edufy-design).

## 6 Komponenten (`css/edufy-base.css`)

| Baustein | Klassen | Hinweise |
|---|---|---|
| Wurzel | `.ed-root` | auf `<body>` – Reset + Element-Typo |
| Layout | `.ed-container`, `.ed-section`, `--alt`, `__head`, `.ed-grid` (auto), `--2`, `--3`, `.ed-row`, `.ed-stack`, `.ed-divider` | Schwellen 40 rem / 64 rem |
| Typo | `.ed-h1…h4`, `.ed-display`, `.ed-lead`, `.ed-muted`, `.ed-small`, `.ed-fine`, `.ed-eyebrow`, `.ed-hl` (Schlüsselwort Orange), `.ed-tabular` | `.ed-hl` auf Hell = #A84A00, auf Navy = #FF7A00 |
| Buttons | `.ed-btn` (Primär blau), `--accent` (Orange, dunkler Text), `--secondary` (Rahmen), `--ghost`, `--danger` (Löschen/Kündigen/Ablehnen: Rahmen + Text Fehlerfarbe, Hover Fehlerfläche), `--sm`, `--lg`, `--block`, `--icon`, `[disabled]`, `[aria-pressed]`, `[aria-busy]` | Radius 8 px, min. 44 px; `--sm` (36 px) nur mit Abstand. Hover-Regeln stehen in `:where()` – Varianten gewinnen immer (D-004: Ghost-Hover war blau auf blau) |
| Formular | `.ed-field`, `.ed-label`, `.ed-opt`, `.ed-hint`, `.ed-input`, `.ed-select`, `.ed-textarea`, `.ed-error`, `.ed-field--error`/`[aria-invalid=true]`, `.ed-fieldset`, `.ed-choices`/`.ed-choice`, `.ed-check` | Felder 48 px; Fehler = 2-px-Rahmen + Fläche + Text mit Icon. `.ed-error` leer = unsichtbar (auch Muster `<svg>` + leeres `<span>`); ohne `<svg>`-Kind (Text per JS) kommt das Warn-Symbol als CSS-Maske. Auf `.ed-on-dark`: Felder `--ed-dark-field`, Status-Tokens wie im Dunkelmodus |
| Hinweise | `.ed-note`, `--ok`, `--warn`, `--bad`, `__title`, `--block`, `--symbol`, `--sm` | Mit `<svg>` + `<div>`: Flex mit Symbol. Ohne `<svg>` automatisch Block (Text und Links fließen). `--block`: ohne Symbol, erstes `<strong>` = Titel – für Inhalte per `textContent`. `--symbol`: wie `--block`, Symbol je Typ als Maske (info/haken/warnung). Randstreifen + Titeltext, nie nur Farbe |
| Karten | `.ed-card`, `--raised`, `--link`, `__head`, `__title`, `__meta`, `__foot`, `__stretch` | `__stretch` macht ganze Karte klickbar, Buttons bleiben bedienbar; `__meta li` oben bündig (mehrzeilige Angaben) |
| Bubbles/Pills/Chips | `.ed-bubble` (+ `--ausbildung/--studium/--foerderung/--verein/--unternehmen`), `.ed-pill` (+ `--ok/--warn/--bad/--neutral`; neutral = hohler Punkt + Rand für Entwurf/offen/beendet), `.ed-chip[aria-pressed]` | Pill mit Punkt, Chip mit gezeichnetem Haken – nie nur Farbe |
| Tabs | `.ed-tabs[role=tablist]`, `.ed-tab[aria-selected]`, `.ed-tabpanel` | Pfeiltasten/Home/End-JS siehe Vorschau |
| Fortschritt | `.ed-progress` + `__bar` (role=progressbar), `.ed-steps` (`li.is-done`, `aria-current="step"` bzw. `li.is-current`, `.ed-steps__label`), `li.ed-steps__zwischen`, `.ed-steps--vertical` (`.ed-steps__title`/`h3`, `.ed-steps__text`/`p`) | Zustände **nur** `is-done` (erledigt, gezeichneter Haken) und `aria-current="step"` (vorgelesen; `is-current` nur Optik) – kein `done`/`current`. Waagrecht: mobil nur aktueller Schritt beschriftet. Zwischenschritt: kleiner Punkt, zählt nicht mit. Senkrecht: Nummer links, Linie, Titel + Text |
| Akkordeon | `.ed-details` | `<details>/<summary>` |
| Tabelle | `.ed-table-wrap`, `.ed-table`, `.ed-num` | Zahlen rechtsbündig, tabellarische Ziffern |
| Header/Nav | `.ed-header[data-ed-header]`, `__inner`, `__menu`, `__tools`, `__auth`, `__icon`, `__btn`, `__logout`, `.ed-logo`, `.ed-nav`, `__list`, `__item`, `__toggle[data-ed-current]`, `__panel`, `a[aria-current=page]`, `.ed-theme` (`__toggle`, `__panel`, `__opt`) | Disclosure-Muster, s. u.; Vorlage `tools/shell-header.html`. (`__actions`, `__cta`, `.ed-hide-mobile` nur noch in der Vorschau) |
| Seitenkopf (D-005) | `.ed-pagehead` (automatisch dunkel), optional `.ed-eyebrow`, `h1`, `.ed-lead`/`__lead`; mit Symbol/Status: `__inner`, `__icon`, `__body`, `__aside` | **Alle Seiten außer Startseite** (Hero) und einladung.html (Hero in `<main>`): schmales Navy-Band als erstes Kind von `<main>`, genau eine h1 darin. In schmalen Spalten (fv-main, konto, eu-main, lp-confirm) läuft die Fläche per `box-shadow` + `clip-path` bis an den Fensterrand, Text bündig mit dem Inhalt; ganzseitig mit `.ed-container` innen (Inhalts-, Rechtsseiten). `main:has(> .ed-pagehead:first-child)` ohne Innenabstand oben. Mobil (< 40 rem) kompakter, Symbol aus. Leerer Lead ausgeblendet. Kontraste: h1 13,60 · Lead 11,20 · Eyebrow 5,20 · Fokus 9,55 (beide Modi). forced-colors: Trennlinie unten; Druck: ohne Fläche, dunkle Schrift, Linie unten. Ersetzt `.page-hero` (inhalte), `.konto-kopf`, `.eu-title`, `.lp-confirm h1`, `.ed-prose h1` |
| Hero | `.ed-hero` (automatisch dunkel), `__grid`, `__title`, `__lead`, `__actions`, `__art` | Navy, SVG-Illustration rechts; Startseite seit D-006 mit szenischem Hintergrundbild (`.lp-hero__bg`, Abschnitt 12) |
| Feature-Leiste | `.ed-features` (ul), `.ed-feature`, `__title`, `__text`, `.ed-icon-tile` | weiße Karte, überlappt den Hero |
| Footer | `.ed-footer` (automatisch dunkel), `__grid`, `__brand`, `__cols`, `__col`, `__title`, `__bottom`, `__pilot` | enthält dieselben Links wie die Dropdowns (No-JS-Rückfall); Vorlage `tools/shell-footer.html` |
| Shell-Abschirmung | `.ed-shell` (+ `.ed-root`) auf Header/Footer | schützt vor alten Element-Selektoren der Seiten (`h2`, `ul`, `li`, `a:hover`, `footer nav` …) |
| Dunkle Fläche | `.ed-on-dark` | setzt Text-/Link-/Fokus-Tokens lokal um |
| Icons | `.ed-icon`, `--sm`, `--lg`, `--xl`, `--plain`, `.ed-icon-tile`, `--accent` | |
| Hilfen | `.ed-skip`, `.ed-visually-hidden` | |
| Lesetext | `.ed-prose` (+ `__wrap`, `--ed-measure` 36 rem ≈ 70 Zeichen), `.ed-draft` (mit `.ed-note--warn`), `.ed-ph` (Platzhalter) | Rechtsseiten; Platzhalter mit Fläche, Rahmen, fett, gestrichelt unterstrichen |
| Fokus programmatisch | `[tabindex="-1"]` (Überschriften, Statusboxen) | nach Mausklick keine Markierung; sonst Statusboxen 2 px gestrichelter Rahmen, Überschriften 2 px gestrichelt unterstrichen, Farbe `--ed-focus` (≥ 3 : 1); `main[tabindex=-1]` ohne Rahmen |
| Bewegung/Druck | `prefers-reduced-motion` schaltet Übergänge ab; Druck: **helle Tokens global** (auch aus dem Dunkelmodus, Spezifität 0,2,1), dunkle Markenflächen werden helles Papier, Header/Footer/Skip-Link aus | Bereichs-CSS ergänzt nur Druckmodus/Briefkopf |

### Navigation (Header) – Verhalten

- Hauptpunkte „Entdecken ▾ · Orientieren ▾ · Jobs & Ausbildung ▾“ sowie „Login ▾“ (Rahmen), „Registrieren ▾“ (orange) und „Darstellung“ sind `<button aria-expanded aria-controls data-ed-toggle>` (Disclosure, **kein** `role="menu"`). Panels sind normale Linklisten in der Tab-Reihenfolge; „Darstellung“ ist eine Radiogruppe (Pfeiltasten nativ).
- Enter/Leertaste öffnet, Escape schließt und setzt den Fokus auf den Auslöser, Klick außerhalb → zu; immer nur ein Panel offen. Fokus verlässt einen Punkt → zu (nur Desktop; mobil würde das Zuklappen beim Antippen des nächsten Knopfs die Liste unter dem Finger verschieben).
- Unter **72 rem (1152 px)**: Knopf „Menü“/„Schließen“ (`aria-expanded`, `aria-controls="ed-nav ed-auth"`) blendet Navigation und darunter Darstellung/Login/Registrieren ein, Panels klappen als Akkordeon auf, Escape schließt das Menü und gibt den Fokus an den Knopf zurück. DOM-Reihenfolge Logo → Menüknopf → Navigation → Suche → Konto, damit Tab nach dem Öffnen direkt in die Navigation führt. Die Schwelle liegt bei 72 statt 64 rem, weil die volle Leiste ca. 1.120 px braucht.
- Offenes Mobilmenü höher als der Bildschirm: Header scrollt selbst (`max-height: 100dvh`).
- Sticky-Header: `:root:has(.ed-header)` setzt `scroll-padding-top`, damit fokussierte Felder nicht verdeckt werden (WCAG 2.4.11).
- Ohne JavaScript bleiben die Panels zu und „Darstellung“ ist ausgeblendet; alle Ziele (auch alle Logins/Registrierungen) sind über den Footer erreichbar.
- Angemeldet: Seiten mit Option `abmelden` haben `#btn-logout` (hidden) im Header; blendet die Seite ihn ein, verschwinden Login/Registrieren (`:has()`), unter 30 rem nur Symbol (Name bleibt).
- Script: `js/edufy-shell.js` (ohne Template-Literals/Regex, keine Inline-Handler, CSP `script-src 'self'` reicht).

## 6a Gemeinsamer Header/Footer (G-001) – so funktioniert er

**Header/Footer ändern = Vorlage ändern + `python3 tools/shell.py` ausführen** (danach `tests/run-all.sh e2e`, mindestens `node tests/e2e/shell.test.js`).

- Vorlagen: `tools/shell-head.html` (theme-color hell/dunkel, Favicon, `fonts/fonts.css`, Tokens, Basis-CSS, `js/edufy-shell.js`), `tools/shell-header.html`, `tools/shell-footer.html`. `tools/` ist per `.vercelignore` vom Deployment ausgenommen.
- Jede Seite im Repo-Root enthält das Markup **statisch** (ohne JS sichtbar, SEO, kein Layoutsprung) zwischen `<!-- ED-SHELL:HEAD|HEADER|FOOTER:START … -->` und `<!-- ED-SHELL:…:END -->`. Nicht von Hand zwischen den Markern ändern – `tools/shell.py --check` (läuft in `tests/e2e/shell.test.js`) meldet jede Abweichung.
- Seitenspezifisches steht als Option im START-Marker der Seite: `HEADER:START abmelden` (Knopf `#btn-logout`), `FOOTER:START datenschutz=#anker` (Datenschutz-Link mit Abschnitt), `hinweis=inhalte` (Zeile „Kostenlos … ohne Tracking, ohne Cookies“). Seitenspezifische Inhalte außerhalb der Marker (Quellen, Login-Hinweise) bleiben in der Seite.
- Automatisch: `aria-current="page"` auf allen Links zur aktuellen Seite (ohne `?`/`#`), `data-ed-current` am Menüknopf, dessen Panel die Seite enthält (Unterstrich in Orange zusätzlich zur Schrift, nicht nur Farbe).
- **Menü (G-010):** Hauptnavigation nur „Entdecken“ (Berufe, Studium, Förderungen, Angebote) und „Orientieren“ (Navigator, Vergleichen). Das frühere Menü „Jobs & Ausbildung“ ist entfallen (Angebote standen doppelt, „Für Unternehmen“ passte nicht neben Schülerangebote); Unternehmen finden ihren Weg über „Registrieren → Unternehmen (Pilot)“, „Login → Unternehmen“ und die Footer-Spalte „Für Unternehmen“.
- **Keine Nur-Symbol-Knöpfe im Kopf (G-010):** „Darstellung“ immer mit sichtbarem Text. „Abmelden“ (`HEADER:START abmelden`) steht im Konto-Bereich `.ed-header__auth`: Desktop rechts mit Symbol + Text, mobil (< 72rem) im geöffneten Menü als volle Zeile. Suche: Name „Berufe suchen“ als Text im Link (kein `aria-label`), `title="Berufe durchsuchen"` als Tooltip; Text sichtbar ab 80rem, darunter nur Symbol. Platz im Kopf bei 72rem (1152 px): ca. 110 px frei – wer „Lernen“ einschaltet, muss die Einzeiligkeit bei 1152 px prüfen (`shell.test.js`, Block „G-010“).
- „Lernen“ ist in der Vorlage vorbereitet (`ED-SHELL:IF:LERNEN`) und per Konstante `ZEIGE_LERNEN = False` in `tools/shell.py` ausgeblendet (Freigabe Marcus 2026-12-03), bis Inhalte existieren.
- Suche: Link `berufe.html#q` (Name „Berufe suchen“) – `js/edufy-shell.js` setzt den Fokus ins Suchfeld `#q` (auch auf berufe.html selbst ohne Neuladen). Andere Seiten können später eigene Suchfelder als `input[type=search]` mit Anker anbieten.
- `data-keep-qs` an Inhaltslinks: die Inhaltsseiten hängen im Beispielmodus `?beispiel=1` an (wie bisher).
- Seit Abschluss von D-002 gibt es keine `ed-legacy`-Seiten mehr; die Regel `html.ed-legacy` ist aus der Basis entfernt. Header/Footer tragen weiterhin `.ed-root.ed-shell`.
- **Bereichs-CSS** (`css/edufy-<bereich>.css`) steht **direkt nach** `<!-- ED-SHELL:HEAD:END -->` – nie davor, sonst gewinnen Basisregeln gleicher Spezifität. Seiten enthalten kein `<style>` und keine `style="…"`-Attribute (CSP `style-src 'self'`); Breiten per JS nur über `element.style.x = …` (CSSOM, von CSP nicht betroffen). Geprüft in `tests/e2e/design_konsistenz.test.js`.
- **theme-color:** zwei Metas aus der Vorlage (`data-ed-theme-color`, Medienabfrage hell/dunkel, Werte = `--ed-theme-color` = Kopfzeilenfläche). `js/edufy-shell.js` setzt bei manueller Wahl beide auf den berechneten Token und stellt bei „Wie System“ die Vorlagenwerte wieder her – keine Farbwerte in Seiten oder Skript. Ändert sich `--ed-surface`, die beiden Werte in `tools/shell-head.html` anpassen (Test `shell.test.js` vergleicht).
- Neue Seite: Marker aus einer bestehenden Seite kopieren (HEAD vor `</head>`, HEADER nach dem Skip-Link, FOOTER nach `</main>`), `python3 tools/shell.py`, Seite in den Footer/Header-Vorlagen verlinken, falls sie in die Navigation gehört.

Kontraste der neuen Elemente (aus Abschnitt 4, hell/dunkel): Menütext `--ed-text` auf `--ed-surface` 13,60/14,60 · aktive Seite im Panel `--ed-text` auf `--ed-soft` 11,97/12,53 · Radio-Rand `--ed-control` auf `--ed-surface` 4,71/5,22 · Radio gewählt `--ed-action` 5,17/8,31 · Login-Rahmen `--ed-control` 4,71/5,22 · „Registrieren“ `--ed-on-accent` auf `--ed-accent` 6,54 (Fläche gegen dunklen Header 5,99; gegen weißen Header 2,61 – Knopf ist über seine Beschriftung erkennbar, wie in der Vorschau) · Footer-Links `--ed-dark-link` auf `--ed-footer-bg` 8,34/11,86 · Footer-Überschrift Weiß 13,60/≥ 15,9 · Fokusring `--ed-focus` ≥ 7,09 bzw. im Footer `--ed-dark-focus` 9,55/13,58. Geprüft zusätzlich mit axe (WCAG 2.1 AA) in Hell, Dunkel und System in `tests/e2e/shell.test.js`.

## 7 Icons

**Stil:** 24er Raster, 2 px Linie, runde Enden/Ecken in `currentColor`; **eine** Akzentfläche oder -linie in `var(--ed-icon-accent, #FF7A00)`. Der Akzent trägt nie Information – jedes Icon ist mit `ed-icon--plain` (ohne Akzent) verständlich. In Buttons, Hinweisen, Bubbles und Fehlermeldungen wird der Akzent automatisch zur Linienfarbe bzw. ausgeblendet.

**Namen (46)** – Marken-/Themen-Icons: `orientierung` (Kompass), `bildung` (Doktorhut), `beruf` (Koffer), `white-collar` (Laptop mit Cursor), `blue-collar` (Schraubenschlüssel + Schraubendreher), `praxis` (Zahnrad), `unternehmen` (Personengruppe), `perspektive` (Balkendiagramm), `staerken` (Zielscheibe mit Pfeil), `weg` (Route), `durchstarten` (Rakete).
Inhalt/UI (alle bisherigen Namen beibehalten): `studium`, `foerderung`, `navigator`, `vergleich`, `merken`, `plan`, `schule`, `foerderverein`, `eltern`, `datenschutz`, `mail`, `suche`, `filter`, `info`, `warnung`, `haken`, `schliessen`, `menue`, `pfeil-rechts`, `pfeil-links`, `kalender`, `ort`, `dauer`, `abschluss`, `interesse`, `stern`, `nutzer`, `abmelden`, `teilen`, `qr`. Neu: `pfeil-unten` (Dropdown), `extern` (externer Link), `sonne`, `mond` (Darstellung), `lernen` (D-004: aufgeschlagenes Buch mit orangem Lesezeichen – Nachhilfe, Lernplattformen, später Navigationspunkt „Lernen“).
Bedeutungswechsel gegenüber Vorschlag A: `beruf` = Koffer (vorher Werkzeugkoffer), `studium` = Hochschulgebäude (Doktorhut ist jetzt `bildung`), `unternehmen` = Personengruppe (laut Moodboard).

```html
<svg class="ed-icon" aria-hidden="true" focusable="false"><use href="assets/icons/sprite.svg#ed-i-merken"/></svg>
```

- Dekorativ (neben Text) immer `aria-hidden="true" focusable="false"`. Icon-Buttons bekommen `aria-label` am Button.
- Externer Sprite funktioniert über http(s), nicht per `file://` in Chrome – die Vorschau bettet ihn deshalb ein.
- `<img src="assets/icons/beruf.svg" alt="">` geht auch, dann Linie schwarz und Akzent Standard-Orange (CSS-Variablen wirken nicht in `<img>`).
- Keine Emojis oder Unicode-Symbole als Icons (auch nicht ✓ in CSS – Haken werden gezeichnet).

## 8 Rollout-Plan (D-002)

Voraussetzungen: Freigabe D-001 durch Marcus, PM-Freigabe je Datei. **G-001 (gemeinsame Navigation) zuerst bzw. zusammen mit Schritt 1**, damit Header/Footer nur einmal angefasst werden.

### 8.1 Gemeinsame Header/Footer-Komponente (G-001) – **umgesetzt 2026-12-03**, siehe Abschnitt 6a

- Markup einmal definieren (Header wie Vorschau, Footer mit allen Bereichslinks + Impressum/Datenschutz), Verhalten in `js/edufy-shell.js` (umgesetzt: Menüs, Mobilmenü, Darstellung, Suche).
- Ohne Build-Pipeline: Markup je Seite statisch einfügen (kein clientseitiges Nachladen – sonst Layoutsprung und Inhalt ohne JS weg). Ein Prüfskript in `tests/` vergleicht Header/Footer aller Seiten mit der Vorlage, damit sie nicht auseinanderlaufen.
- Rollen-Login (G-001): Knopf „Login“ führt auf eine Auswahl Schüler/Förderverein/Unternehmen; „Registrieren“ (orange) ebenso. Angemeldet: `nutzer`-Icon + Name, Menü mit Dashboard und „Abmelden“.
- Navigationsziele (Vorschlag, PM entscheidet): Entdecken → berufe, studium, foerderungen, angebote · Orientieren → navigator (+ Selbstcheck), vergleich · Lernen → vorerst Inhalte aus navigator/Bewerbungs-Tipps, sonst Punkt ausblenden, bis Inhalte existieren · Jobs & Ausbildung → angebote.html.

### 8.2 Vorgehen je Seite (3 Stufen, je Seite ein Commit)

1. **Einbinden + Alias:** (Tokens/Basis-CSS sind seit G-001 schon über `ED-SHELL:HEAD` eingebunden) im bestehenden `:root` der Seite die alten Variablen auf neue Tokens zeigen lassen (Tabellen unten). Sofort neue Farben bei minimalem Diff. Dark Mode bleibt in dieser Stufe aus: `<html data-theme="light">` setzen.
2. **Umbauen:** (Header/Footer sind seit G-001 ersetzt) `class="ed-legacy"` von `<html>` entfernen, Komponenten auf `ed-`-Klassen umstellen, Unicode-/Emoji-Zeichen durch Sprite-Icons, `body class="ed-root"`.
3. **Bereinigen:** lokale CSS-Duplikate und **alle Hex-Werte** aus der Seite entfernen (`grep -nE '(^|[^&[:alnum:]_/.#-])#([0-9A-Fa-f]{3,4}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})([^[:alnum:]_-]|$)' seite.html` muss leer sein – das Muster ignoriert Bezeichner wie `#ed-i-…`, `#main`, `&#123;`; als Test: `tests/e2e/design_konsistenz.test.js`), `data-theme="light"` entfernen (Dark Mode an), Kontrast-Stichprobe in beiden Modi, `docs/validate.sh`, betroffene Tests aus `tests/run-all.sh`, Screenshots 390/1280 hell + dunkel.

### 8.3 Mapping alte Variablen → neue Tokens

**Familie A** – Inhaltsseiten: `index`, `berufe`, `studium`, `foerderungen`, `navigator`, `vergleich`, `angebote`, `datenschutz`, `impressum`

| alt | Hex alt | neu |
|---|---|---|
| `--navy` (Text/Überschrift) | `#0B1F3A` | `--ed-text` / `--ed-heading` |
| `--navy` (Header-/Hero-/Footer-Fläche) | `#0B1F3A` | Header → `--ed-surface` (Header wird hell!), Hero → `.ed-hero`, Footer → `.ed-footer` |
| `--teal`, `--teal-dark` (Button-Fläche) | `#0D9488`, `#0B7A70` | `--ed-action` (Haupt-CTA der Seite → `.ed-btn--accent`) |
| `--teal-darker` | `#095E57` | `--ed-action-hover` |
| `--teal-text` | `#0F766E` | `--ed-link` |
| `--teall`, `--teal-on-dark` | `#5EEAD4`, `#14B8A6` | auf Navy `--ed-dark-link`; als Deko `--ed-accent` |
| `--gold` | `#F59E0B` | `--ed-accent` (nur Fläche/Deko) |
| `--gold-text` | `#B45309` | `--ed-warn` (Hinweis) bzw. `--ed-accent-text` (Akzent) |
| `--coral` | `#F43F5E` | `--ed-accent` (Deko) |
| `--coral-dark` | `#BE123C` | `--ed-bad` (Fehler) / `--ed-accent-text` (Akzent) |
| `--coral-light` | `#FB7185` | entfällt (nur auf dunkel) → `--ed-dark-accent` |
| `--green` / `--green-text` | `#10B981` / `#047857` | `--ed-cat-foerderung-fill` / `--ed-ok` |
| `--purp` / `--purp-dark` | `#8B5CF6` / `#6D28D9` | `--ed-cat-studium-fill` / `--ed-cat-studium-text` |
| `--white` | `#FFFFFF` | `--ed-surface` |
| `--off` | `#F8FAFC` | `--ed-bg` |
| `--slate`, `--slate-text` | `#64748B`, `#475569` | `--ed-text-muted` |
| `--slate-light` | `#94A3B8` | auf Navy `--ed-dark-muted`; auf Hell → `--ed-text-muted` (alt nur 2,6 : 1!) |
| `--dark` | `#1E293B` | `--ed-text` |
| `--card` | `#112030` | `--ed-surface` (Phone-Mockup in index wird hell oder SVG-Illustration) |
| `--border` | `#E2E8F0` | `--ed-line` (Deko) / `--ed-control` (Felder!) |
| `--focus` | `#0B1F3A` / `#FDE68A` | `--ed-focus` / auf Navy automatisch `--ed-dark-focus` |
| Schriften `'DM Sans'`, `'DM Serif Display'` | – | `--ed-font`, `--ed-font-head` |

**Familie B** – Formulare/Konten: `registrierung-foerderverein`, `registrierung-schueler`, `registrierung-unternehmen`, `foerderverein-bestaetigung`, `unternehmen-bestaetigung`, `eltern-freigabe`, `einladung`, `schulleitung-zustimmung`, `warteliste-bestaetigt`, `dashboard-schueler`, `dashboard-foerderverein`, `dashboard-unternehmen`

| alt | Hex alt | neu |
|---|---|---|
| `--navy` | `#0B1F3A` | `--ed-text` (Text), `--ed-primary` (Kopfband → wird `.ed-header`), aktiver Schritt → `.ed-steps` |
| `--teal`, `--teal-dark` | `#0B7A70`, `#08625A` | `--ed-action`, `--ed-action-hover` („Weiter“, „Speichern“); Abschluss-CTA eines Flows → `.ed-btn--accent` |
| `--teall` | `#5EEAD4` | `--ed-dark-link` (auf Navy) |
| `--gold` | `#F59E0B` | `--ed-accent` (Deko) |
| `--white`, `--off` | `#FFFFFF`, `#F8FAFC` | `--ed-surface`, `--ed-bg` |
| `--text`, `--muted` | `#1E293B`, `#475569` | `--ed-text`, `--ed-text-muted` |
| `--on-dark` | `#94A3B8` / `#CBD5E1` | `--ed-dark-muted` |
| `--border` (auch Feldrand) | `#CBD5E1` | `--ed-control` (Felder! alt 1,5 : 1) / `--ed-line` (Deko) |
| `--line` | `#E2E8F0` | `--ed-line` |
| `--error`, `--error-bg` | `#B91C1C`, `#FEF2F2` | `--ed-bad`, `--ed-bad-bg` |
| `--ok-bg`, `--info-bg`, `--warn-bg` | `#ECFDF5`, `#F0FDFA`, `#FFFBEB` | `--ed-ok-bg`, `--ed-info-bg`, `--ed-warn-bg` |
| `--font`, `--font-head` | DM Sans / DM Serif Display | `--ed-font`, `--ed-font-head` |

Seiten-eigene Statusfarben (z. B. Badges in Dashboards) → `.ed-pill--ok/--warn/--bad`; Hex-Literale außerhalb von `:root` (heute 18–60 je Seite) in Stufe 3 einzeln auf Tokens umstellen.

### 8.4 Reihenfolge und Aufwand (Schätzung inkl. Prüfung)

| # | Seiten | Grund | Hex heute | Aufwand |
|---|---|---|---|---|
| 0 | G-001 (erledigt 2026-12-03): Header/Footer-Komponente, `js/edufy-shell.js`, Favicon, Prüfung in `tests/e2e/shell.test.js`; offen: Apple-Touch-Icon nach Logo-Freigabe | berührt alle Seiten, einmalig | – | 1,5 Tage |
| 1 | `index.html`, `warteliste-bestaetigt.html` | Startseite trägt den neuen Auftritt (Hero, Feature-Leiste, Kompass-Illustration) | 49 / 27 | 1,5 + 0,25 |
| 2 | `registrierung-foerderverein.html`, `foerderverein-bestaetigung.html`, `einladung.html`, `schulleitung-zustimmung.html`, `dashboard-foerderverein.html` | Go-to-Market-Kanal Förderverein | 27 / 31 / 23 / 35 / 48 | 0,5 je Seite, Dashboard 1 → 3 Tage |
| 3 | `berufe.html`, `studium.html`, `foerderungen.html`, `navigator.html`, `vergleich.html`, `angebote.html` | Schüler-Content (Pilot-Voraussetzung); fast identisches CSS → gemeinsames `css/edufy-content.css` herauslösen | 54–60, angebote 38 | 1,5 erste + je 0,5 → 4 Tage |
| 4 | `registrierung-schueler.html`, `eltern-freigabe.html`, `dashboard-schueler.html` | Konto-Flow, `ed-steps`/`ed-progress` | 31 / 30 / 37 | 0,5 / 0,5 / 1 |
| 5 | `registrierung-unternehmen.html`, `unternehmen-bestaetigung.html`, `dashboard-unternehmen.html` | Unternehmens-Pilot | 29 / 35 / 39 | 0,5 / 0,5 / 1 |
| 6 | `datenschutz.html`, `impressum.html` | Textseiten | 18 / 18 | 0,25 + 0,25 |
| 7 | ✓ D-004 (DM-Schriften entfernt); offen: `og-image.png` neu – Aufräumen: DM-Schriften aus `fonts/` entfernen, `og-image.png` neu (Navy/Kompass), alte Header-/Footer-/Burger-CSS-Reste in den Seiten löschen (Root-`favicon.svg` ist seit G-001 ersetzt) | nach letzter Seite | – | 0,5 |

**Summe ca. 15–16 Personentage** (Design + jeweiliger Bereichsentwickler), danach je eine Testrunde der Test-User (Lena/Jonas, Petra, Unternehmen), Schwerpunkt Dark Mode und Mobilmenü.

## 9 Offene Punkte für Marcus

- Freigabe Logo-Umsetzung (Proportionen Signet/Wortmarke, vereinfachtes Favicon ohne Innensymbole) und Icon-Stil.
- Hero-Illustration als SVG (Kompass + Weggabelung Büro/Handwerk) bis Fotos mit Bildrechten vorliegen – passt das, oder soll der Hero später ein Foto bekommen?
- ~~Navigationspunkt „Lernen“~~ und ~~Dark Mode „wie System“~~: entschieden 2026-12-03 (ausblenden bzw. „wie System“), umgesetzt in G-001.
- Markenrechtliche Prüfung „Edufy“-Wortmarke/Logo (Kollisionsrecherche) vor öffentlichem Start (edufy-legal).

## 10 Konsolidierung nach dem Rollout (D-004, 2026-12-03)

In die Basis übernommen und in den Bereichen gelöscht: `.ed-btn--danger` (ersetzt `lp-btn-danger`, `konto-btn--gefahr`, `fv-btn--gefahr`, `eu-btn--danger`), `.ed-pill--neutral` (`eu-pill--neutral`), `.ed-note--block`/`--symbol`/`--sm` und automatischer Block ohne Symbol (`fv-note`, `fv-note--kurz`, `eu-note`, `eu-note--icon`, `.konto .ed-note:not(:has(…))`, `.wl-form .ed-note`), Masken-Symbole `--ed-mask-*` (`--fv-i-*`), `.ed-error` leer/Symbol (`eu-err`, `konto-err`, `.fv-seite .ed-error::before`, `.form-error:empty`), `.ed-steps--vertical`, `.ed-steps__zwischen`, `is-current` (`fv-steps`, `eu-timeline`, `konto-steps__zwischen`, `.ed-steps li.done`), Rechtsseiten `.ed-prose`/`.ed-draft`/`.ed-ph` (`lp-legal`, `lp-draft`, `ph`), helle Druck-Tokens (Druckblöcke in `edufy-foerderverein.css` und `edufy-konto.css`), Fokus auf `[tabindex=-1]` (sieben Bereichsregeln), Ghost-Hover-Korrektur (`edufy-konto.css`), `[aria-busy]`. Die fünf `<style>`-Blöcke der Förderverein-Seiten stehen jetzt in `css/edufy-foerderverein.css`; damit enthält keine Seite mehr Inline-CSS und alle Seiten mit CSP-Meta haben `style-src 'self'`.

Offene Konsistenzpunkte (bewusst nicht per CSS gelöst): siehe Abschlussbericht D-004 bzw. Backlog.

## 11 Einheitliche Seitenköpfe (D-005, 2026-12-03)

Entscheidung Marcus 2026-12-03: überall schmales Navy-Band (`.ed-pagehead`, Abschnitt 6) statt teils schlichter h1, teils Eyebrow. Rechtsseiten bekommen ein ruhiges Band nur mit h1 und Kurzzeile; der Lesetext darunter bleibt unverändert hell mit `--ed-measure` (Lesefreundlichkeit unberührt, Entwurfsbanner direkt unter dem Band). `.ed-on-dark` setzt zusätzlich `--ed-surface-alt` auf `--ed-dark-field` (neutrale Pill auf Navy 13,51 : 1 statt heller Kasten). Schülerkonto: per JS gefüllte Hinweise tragen `ed-note--symbol` (Status-Banner mit eigenem `<svg>` bewusst ohne). Geprüft in `tests/e2e/seitenkopf.test.js` (alle Seiten × 390/1280 × hell/dunkel, Pixelprobe Fensterrand, Kontraste, Druck, forced-colors).

## 12 Startseite: szenisches Hero-Bild (D-006, 2026-12-07)

Moodboard Marcus 2026-12-07, umgesetzt als eigene Vektorillustration `assets/hero/hero-szene.svg` (1920 × 900, ca. 28 KB, nur Pfade/Verläufe/Muster, keine Rastergrafik, keine Schriften, keine externen Verweise – keine Bildrechte-Frage). Inhalt: Sonnenaufgang rechts, Himmel dunkelblau → orange; links Glas-Bürogebäude (kühles Blau), rechts Rohbau mit Stahlträgern, Kran und Bagger (warmes Orange); Weg teilt sich in einen blau (#2563EB) und einen orange (#FF7A00) leuchtenden Pfad; Schild mit Laptop (blau) bzw. Bagger (orange); Edufy-Kompass (Signet invers, Geometrie aus `assets/logo/edufy-signet-invers.svg`) mit warmem Leuchten; Grün und Blumen am Wegrand. Farben im SVG als Hex (Asset wie die Logos, nicht über Tokens steuerbar); die Seite selbst bleibt hexfrei. Ersetzt die kleine Grafik `.lp-art` (Regeln entfernt).

Einbindung (`index.html`, nur `section#hero`): `<img class="lp-hero__bg" src="assets/hero/hero-szene.svg" alt="" aria-hidden="true" width="1920" height="900" decoding="async">` als erstes Kind des Hero – dekorativ, nicht render-blockierend, nicht lazy (sichtbar beim Laden). Regeln in `css/edufy-landing.css`:

- Bild `position: absolute` hinter dem Inhalt (`isolation: isolate`, `z-index: -2`), `object-fit: cover`, rechtsbündig. Kein Layout-Shift: Höhe des Hero hängt nur am Inhalt (Desktop `min-height: clamp(34rem, 44vw, 44rem)`), nicht am Bild.
- Lesbarkeit: Verlauf `::before` in `--ed-dark-bg`. Desktop (≥ 52 rem) von links: bis 40 % deckend, 48 % 90 %, 56 % 50 %, 63 % 15 %, ab 70 % frei. Tablet/Handy (< 52 rem): Szene als Band unter den Knöpfen (`--lp-scene-h: clamp(18rem, 78vw, 28rem)`), Text steht ganz auf Navy, oben weicher Übergang; Ausschnitt rechtsbündig, Kompass, Gabelung und Schilder bleiben sichtbar. Hero bei 390 px 812 px hoch (vorher 943 px).
- Kontrast gemessen statt geschätzt (`tests/e2e/landing_hero.test.js`): Text im Hero ausblenden, Screenshot, je Textzeile der hellste Bildpunkt dahinter gegen die Textfarbe, 390/768/900/1024/1280/1600/1920 px, hell + dunkel. Minima: Titel weiß **11,71**, orange Schlüsselwörter **4,99** (auf reinem Navy 5,20), Lead **8,48**, Badge **10,14**, Knopf „So funktioniert Edufy“ **13,06** – alle ≥ 4,5 : 1. Gegenprobe ohne Verlauf: Titel bis 1,42 : 1 (Test schlägt an).
- Hell/Dunkel: unverändert Navy (Bild und Verlauf identisch). Druck und `forced-colors`: Bild und Verlauf aus. Keine Animation (auch das optionale Leuchten bewusst statisch – nichts zu beachten bei `prefers-reduced-motion`).
- Kachelleiste darunter unverändert (`.ed-features`: weiße Karte, überlappt den Hero).
- Später möglich: Rasterbild von Marcus ohne Text an gleicher Stelle (`src` tauschen, Seitenverhältnis 1920 × 900 oder `width`/`height` anpassen, Kontrasttest erneut laufen lassen).
