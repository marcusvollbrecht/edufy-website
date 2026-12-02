# Edufy Designsystem (D-001)

Stand 2026-12-02 · Owner: edufy-design · Status: **Entwurf, wartet auf Freigabe durch Marcus** (danach D-002 Rollout).

Wunsch Marcus: helle Grautöne als Basis, Gelbtöne, Pink/Lila als Akzente, eigene Icons statt Standard-Icons/Emojis.

| Datei | Inhalt |
|---|---|
| `css/edufy-tokens.css` | Farb-, Typo-, Abstands-, Radius-, Schatten-Tokens (`--ed-*`) |
| `css/edufy-base.css` | Reset, Typografie, Komponenten (Klassen `ed-*`) |
| `assets/icons/*.svg` | 32 eigene Icons, einzeln |
| `assets/icons/sprite.svg` | dieselben Icons als `<symbol>`-Sprite (`#ed-i-NAME`) |
| `docs/design/vorschau.html` | Vorschau aller Bausteine + 3 Beispiel-Ausschnitte (Hero, Berufe-Karte, Förderverein-Schritt) |

Einbinden (Reihenfolge wichtig, Pfade relativ zur Seite):

```html
<link rel="stylesheet" href="fonts/fonts.css">
<link rel="stylesheet" href="css/edufy-tokens.css">
<link rel="stylesheet" href="css/edufy-base.css">
<body class="ed-root">
```

Element-Stile (h1, a, p …) greifen **nur innerhalb `.ed-root`**. Eine Seite kann die Dateien also schon einbinden, ohne dass sich etwas ändert – erst `class="ed-root"` bzw. die `ed-`-Klassen schalten das neue Design ein.

## 1 Prinzipien

1. **Ruhige Basis, klare Akzente.** Seiten sind warmes Hellgrau/Weiß; Farbe kommt gezielt: Gelb = Marke und Markierung, Lila = Handlung (Buttons, Links, Fokus), Pink = Akzent/Emotion.
2. **Barrierefreiheit vor Optik.** Jede Text-Kombination ≥ 4,5:1, Bedienelement-Ränder und Fokus ≥ 3:1 – berechnet, siehe Tabelle unten. Gelb ist nie Textfarbe auf Hell; auf Gelb steht immer dunkler Text.
3. **Eine Sprache für 12 bis 58.** Fließtext 17 px, Bedienelemente ≥ 44 px, Labels fett und über dem Feld, Fehlermeldung mit Text + Icon + Rahmen (nie nur Farbe). Funktioniert am Handy der Schüler und für Petra am Laptop.
4. **Eigenständig statt Standard.** Eigene Icons mit gelber Akzentfläche, Serif-Überschriften mit gelber Unterstreichung (`.ed-swash`), Logo-Punkt in Gelb/Pink.
5. **Schrittweise umstellbar.** Präfix `ed-`, keine globalen Seiteneffekte, Tokens getrennt von Komponenten.
6. **Alles lokal.** Keine CDNs, keine externen Schriften/Icons; Vorschau lädt nur lokale Dateien (geprüft: 0 externe Requests).

## 2 Schriften

**Beibehalten: DM Sans + DM Serif Display** (bereits lokal unter `fonts/`, SIL OFL 1.1). Begründung: DM Sans ist rund, freundlich und sehr gut lesbar (auch Ziffern in Tabellen), DM Serif Display gibt den Überschriften Charakter und passt mit der gelben Unterstreichung gut zum neuen Look. Ein Wechsel brächte keinen Vorteil, aber Aufwand und Risiko.
Regel: Serif nur für h1/h2 und große Zahlen, alles andere DM Sans.

## 3 Farbpalette

| Token | Hex | Rolle |
|---|---|---|
| `--ed-weiss` | `#FFFFFF` | Karten, Felder |
| `--ed-grau-50` | `#FAF8F5` | Seitenhintergrund (`--ed-bg`) |
| `--ed-grau-100` | `#F3F0EB` | Flächen, Sektionswechsel (`--ed-surface-alt`) |
| `--ed-grau-200` | `#E7E3DC` | Linien (`--ed-line`) |
| `--ed-grau-300` | `#D3CEC5` | dekorative Ränder |
| `--ed-grau-500` | `#7E776D` | Ränder von Feldern/Bedienelementen (`--ed-control-border`) – **kein Text** |
| `--ed-grau-600` | `#5C564E` | Nebentext (`--ed-text-muted`) |
| `--ed-grau-800` | `#36322D` | Hover-Rand |
| `--ed-grau-900` | `#1F1C19` | Text (`--ed-text`), Footer-Fläche |
| `--ed-gelb-100` | `#FFF5D1` | Hinweisfläche, Kategorie Ausbildung |
| `--ed-gelb-300` | `#FFE27A` | Markierung, sekundärer Button, aktive Navigation (`--ed-highlight`) |
| `--ed-gelb-500` | `#F7C21B` | Markenpunkt, Icon-Akzent – **nur Dekoration** |
| `--ed-lila-100` | `#F1EAFB` | Tint, Info-Fläche |
| `--ed-lila-500` | `#8C5BD6` | Grafik (Fortschritt, Icons) |
| `--ed-lila-700` | `#5B2E9E` | Primär-Button, Links, Fokus (`--ed-primary`, `--ed-link`, `--ed-focus`) |
| `--ed-lila-800` | `#4A2484` | Hover |
| `--ed-pink-100` | `#FDE7F0` | Tint, Kategorie Förderung |
| `--ed-pink-500` | `#E0428C` | Grafik-Akzent |
| `--ed-pink-700` | `#A3175A` | Akzent-Text, Link-Hover (`--ed-accent`) |
| `--ed-gruen-100/700` | `#E5F3EA` / `#1D6B43` | Status ok |
| `--ed-rot-100/700` | `#FCEAE8` / `#AE2318` | Status Fehler |
| `--ed-braun-700` | `#6E4A00` | Warntext auf Gelb |
| `--ed-apri-100/700` | `#FCE6D7` / `#8A3A0E` | Kategorie Förderverein |
| `--ed-schiefer-100/700` | `#E6E8EB` / `#3B4552` | Kategorie Unternehmen |

### Semantische Tokens (diese in Seiten verwenden)

`--ed-bg`, `--ed-surface`, `--ed-surface-alt`, `--ed-surface-gelb`, `--ed-line`, `--ed-line-strong`, `--ed-control-border`, `--ed-text`, `--ed-text-muted`, `--ed-heading`, `--ed-primary`, `--ed-primary-hover`, `--ed-primary-text`, `--ed-primary-tint`, `--ed-link`, `--ed-link-hover`, `--ed-accent`, `--ed-accent-fill`, `--ed-accent-tint`, `--ed-highlight`, `--ed-highlight-hover`, `--ed-highlight-text`, `--ed-brand-dot`, `--ed-focus`, `--ed-focus-on-dark`, `--ed-icon-accent`, `--ed-ok`/`-bg`, `--ed-warn`/`-bg`, `--ed-bad`/`-bg`, `--ed-info`/`-bg`, Kategorien `--ed-cat-{ausbildung|studium|foerderung|verein|unternehmen}-{bg|text|fill}`, dunkle Fläche `--ed-dark-bg|text|muted|link`.

Weitere Tokens: Typo `--ed-font`, `--ed-font-head`, `--ed-fs-xs … --ed-fs-3xl` (13/15/17/20/24 px, h2 28–36 px, h1 36–56 px fluid), `--ed-lh-*`, `--ed-fw-*`; Abstände `--ed-space-1 … 8` (4–64 px), `--ed-gutter`, `--ed-maxw`, `--ed-maxw-text`, `--ed-tap` (44 px); Radien `--ed-radius-sm|-|lg|pill` (8/14/22/999 px); Schatten `--ed-shadow-sm|-|lg`; Bewegung `--ed-ease`, `--ed-dur`.

**Dark Mode:** bewusst nicht enthalten. Die Palette ist für hell optimiert; ein sauberer Dark Mode braucht eigene Lila/Pink-Stufen und eine zweite Kontrastrunde. Vorschlag: nach dem Rollout als eigenes Ticket.

## 4 Kontraste (WCAG 2.1, berechnet)

Berechnet mit der WCAG-Formel (relative Luminanz, sRGB) per Skript, nicht geschätzt. Soll: Text 4,5:1, Grafik/Ränder/Fokus 3:1.

**Highlights**
- Primär-Button Weiß auf Lila-700: **9,02:1** (Hover 11,19:1)
- Sekundär-Button Text auf Gelb-300: **13,25:1**
- Haupttext auf dem ungünstigsten hellen Grund (Gelb-300): **13,25:1**, Nebentext: **5,67:1**
- Lila-700-Text auf allen hellen Gründen: **≥ 7,05:1**, Pink-700-Text: **≥ 5,80:1**
- Fokusring Lila-700: **≥ 7,05:1** auf allen hellen Flächen; im Footer Gelb-300 auf Grau-900: **13,25:1**
- Feldrand Grau-500: **≥ 3,89:1** auf allen Flächen, auf denen Felder stehen
- Gelb-500 auf Weiß: 1,66:1 → ausschließlich Dekoration (Icon-Akzent, Markenpunkt), trägt nie Information

**Vollständige Tabelle**

| Kombination | Vordergrund | Hintergrund | Kontrast | Soll | Ergebnis |
|---|---|---|---:|---:|---|
| Haupttext --ed-text auf weiss | `#1F1C19` | `#FFFFFF` | 16,96:1 | 4,50:1 | erfüllt |
| Haupttext --ed-text auf grau-50 | `#1F1C19` | `#FAF8F5` | 16,00:1 | 4,50:1 | erfüllt |
| Haupttext --ed-text auf grau-100 | `#1F1C19` | `#F3F0EB` | 14,92:1 | 4,50:1 | erfüllt |
| Haupttext --ed-text auf gelb-100 | `#1F1C19` | `#FFF5D1` | 15,53:1 | 4,50:1 | erfüllt |
| Haupttext --ed-text auf gelb-300 | `#1F1C19` | `#FFE27A` | 13,25:1 | 4,50:1 | erfüllt |
| Haupttext --ed-text auf lila-100 | `#1F1C19` | `#F1EAFB` | 14,46:1 | 4,50:1 | erfüllt |
| Haupttext --ed-text auf pink-100 | `#1F1C19` | `#FDE7F0` | 14,43:1 | 4,50:1 | erfüllt |
| Nebentext --ed-text-muted auf weiss | `#5C564E` | `#FFFFFF` | 7,25:1 | 4,50:1 | erfüllt |
| Nebentext --ed-text-muted auf grau-50 | `#5C564E` | `#FAF8F5` | 6,84:1 | 4,50:1 | erfüllt |
| Nebentext --ed-text-muted auf grau-100 | `#5C564E` | `#F3F0EB` | 6,38:1 | 4,50:1 | erfüllt |
| Nebentext --ed-text-muted auf gelb-100 | `#5C564E` | `#FFF5D1` | 6,64:1 | 4,50:1 | erfüllt |
| Nebentext --ed-text-muted auf gelb-300 | `#5C564E` | `#FFE27A` | 5,67:1 | 4,50:1 | erfüllt |
| Nebentext --ed-text-muted auf lila-100 | `#5C564E` | `#F1EAFB` | 6,18:1 | 4,50:1 | erfüllt |
| Nebentext --ed-text-muted auf pink-100 | `#5C564E` | `#FDE7F0` | 6,17:1 | 4,50:1 | erfüllt |
| Link/Primär-Text --ed-link auf weiss | `#5B2E9E` | `#FFFFFF` | 9,02:1 | 4,50:1 | erfüllt |
| Link/Primär-Text --ed-link auf grau-50 | `#5B2E9E` | `#FAF8F5` | 8,50:1 | 4,50:1 | erfüllt |
| Link/Primär-Text --ed-link auf grau-100 | `#5B2E9E` | `#F3F0EB` | 7,93:1 | 4,50:1 | erfüllt |
| Link/Primär-Text --ed-link auf gelb-100 | `#5B2E9E` | `#FFF5D1` | 8,26:1 | 4,50:1 | erfüllt |
| Link/Primär-Text --ed-link auf gelb-300 | `#5B2E9E` | `#FFE27A` | 7,05:1 | 4,50:1 | erfüllt |
| Link/Primär-Text --ed-link auf lila-100 | `#5B2E9E` | `#F1EAFB` | 7,69:1 | 4,50:1 | erfüllt |
| Link/Primär-Text --ed-link auf pink-100 | `#5B2E9E` | `#FDE7F0` | 7,67:1 | 4,50:1 | erfüllt |
| Akzent-Text --ed-accent auf weiss | `#A3175A` | `#FFFFFF` | 7,43:1 | 4,50:1 | erfüllt |
| Akzent-Text --ed-accent auf grau-50 | `#A3175A` | `#FAF8F5` | 7,01:1 | 4,50:1 | erfüllt |
| Akzent-Text --ed-accent auf grau-100 | `#A3175A` | `#F3F0EB` | 6,53:1 | 4,50:1 | erfüllt |
| Akzent-Text --ed-accent auf gelb-100 | `#A3175A` | `#FFF5D1` | 6,80:1 | 4,50:1 | erfüllt |
| Akzent-Text --ed-accent auf gelb-300 | `#A3175A` | `#FFE27A` | 5,80:1 | 4,50:1 | erfüllt |
| Akzent-Text --ed-accent auf lila-100 | `#A3175A` | `#F1EAFB` | 6,33:1 | 4,50:1 | erfüllt |
| Akzent-Text --ed-accent auf pink-100 | `#A3175A` | `#FDE7F0` | 6,32:1 | 4,50:1 | erfüllt |
| Primär-Button: Weiß auf --ed-primary | `#FFFFFF` | `#5B2E9E` | 9,02:1 | 4,50:1 | erfüllt |
| Primär-Button Hover: Weiß auf lila-800 | `#FFFFFF` | `#4A2484` | 11,19:1 | 4,50:1 | erfüllt |
| Sekundär-Button: Text auf --ed-highlight | `#1F1C19` | `#FFE27A` | 13,25:1 | 4,50:1 | erfüllt |
| Ghost-Button Hover: lila-800 auf lila-100 | `#4A2484` | `#F1EAFB` | 9,54:1 | 4,50:1 | erfüllt |
| Deaktiviert: grau-600 auf grau-200 (ausgenommen, trotzdem lesbar) | `#5C564E` | `#E7E3DC` | 5,67:1 | 4,50:1 | erfüllt |
| Text auf Gelb-500 (Markenpunkt-Fläche) | `#1F1C19` | `#F7C21B` | 10,24:1 | 4,50:1 | erfüllt |
| Status ok: gruen-700 auf gruen-100 | `#1D6B43` | `#E5F3EA` | 5,67:1 | 4,50:1 | erfüllt |
| Status warn: braun-700 auf gelb-100 | `#6E4A00` | `#FFF5D1` | 7,28:1 | 4,50:1 | erfüllt |
| Status Fehler: rot-700 auf rot-100 | `#AE2318` | `#FCEAE8` | 5,92:1 | 4,50:1 | erfüllt |
| Status Fehler: rot-700 auf Weiß | `#AE2318` | `#FFFFFF` | 6,88:1 | 4,50:1 | erfüllt |
| Status info: lila-700 auf lila-100 | `#5B2E9E` | `#F1EAFB` | 7,69:1 | 4,50:1 | erfüllt |
| Kategorie Ausbildung: braun-700 auf gelb-100 | `#6E4A00` | `#FFF5D1` | 7,28:1 | 4,50:1 | erfüllt |
| Kategorie Studium: lila-700 auf lila-100 | `#5B2E9E` | `#F1EAFB` | 7,69:1 | 4,50:1 | erfüllt |
| Kategorie Förderung: pink-700 auf pink-100 | `#A3175A` | `#FDE7F0` | 6,32:1 | 4,50:1 | erfüllt |
| Kategorie Förderverein: apri-700 auf apri-100 | `#8A3A0E` | `#FCE6D7` | 6,48:1 | 4,50:1 | erfüllt |
| Kategorie Unternehmen: schiefer-700 auf schiefer-100 | `#3B4552` | `#E6E8EB` | 7,92:1 | 4,50:1 | erfüllt |
| Kategorie-Texte auf Weiß: apri-700 | `#8A3A0E` | `#FFFFFF` | 7,80:1 | 4,50:1 | erfüllt |
| Kategorie-Texte auf Weiß: schiefer-700 | `#3B4552` | `#FFFFFF` | 9,73:1 | 4,50:1 | erfüllt |
| Footer: grau-200 auf grau-900 | `#E7E3DC` | `#1F1C19` | 13,26:1 | 4,50:1 | erfüllt |
| Footer: Nebentext #B5AEA4 auf grau-900 | `#B5AEA4` | `#1F1C19` | 7,72:1 | 4,50:1 | erfüllt |
| Footer: Link gelb-300 auf grau-900 | `#FFE27A` | `#1F1C19` | 13,25:1 | 4,50:1 | erfüllt |
| Gedrückter Chip: grau-50 auf grau-900 | `#FAF8F5` | `#1F1C19` | 16,00:1 | 4,50:1 | erfüllt |
| Fokusring lila-700 auf Weiß | `#5B2E9E` | `#FFFFFF` | 9,02:1 | 3,00:1 | erfüllt |
| Fokusring lila-700 auf grau-100 | `#5B2E9E` | `#F3F0EB` | 7,93:1 | 3,00:1 | erfüllt |
| Fokusring lila-700 auf gelb-300 | `#5B2E9E` | `#FFE27A` | 7,05:1 | 3,00:1 | erfüllt |
| Fokusring lila-700 auf lila-100 | `#5B2E9E` | `#F1EAFB` | 7,69:1 | 3,00:1 | erfüllt |
| Fokusring gelb-300 auf grau-900 (Footer) | `#FFE27A` | `#1F1C19` | 13,25:1 | 3,00:1 | erfüllt |
| Feldrand grau-500 auf Weiß | `#7E776D` | `#FFFFFF` | 4,42:1 | 3,00:1 | erfüllt |
| Feldrand grau-500 auf grau-50 | `#7E776D` | `#FAF8F5` | 4,17:1 | 3,00:1 | erfüllt |
| Feldrand grau-500 auf grau-100 | `#7E776D` | `#F3F0EB` | 3,89:1 | 3,00:1 | erfüllt |
| Feldrand grau-500 auf gelb-100 | `#7E776D` | `#FFF5D1` | 4,05:1 | 3,00:1 | erfüllt |
| Fehlerrand rot-700 auf rot-100 | `#AE2318` | `#FCEAE8` | 5,92:1 | 3,00:1 | erfüllt |
| Sekundär-Button-Rand grau-900 auf grau-50 | `#1F1C19` | `#FAF8F5` | 16,00:1 | 3,00:1 | erfüllt |
| Fortschritt lila-500 auf Spur grau-200 | `#8C5BD6` | `#E7E3DC` | 3,58:1 | 3,00:1 | erfüllt |
| Fortschritt pink-500 auf Spur grau-200 | `#E0428C` | `#E7E3DC` | 3,08:1 | 3,00:1 | erfüllt |
| Schritt aktiv lila-700 auf grau-50 | `#5B2E9E` | `#FAF8F5` | 8,50:1 | 3,00:1 | erfüllt |
| Grafik lila-500 auf Weiß | `#8C5BD6` | `#FFFFFF` | 4,58:1 | 3,00:1 | erfüllt |
| Grafik pink-500 auf Weiß | `#E0428C` | `#FFFFFF` | 3,94:1 | 3,00:1 | erfüllt |
| Icon-Linie grau-900 auf gelb-500 (Akzentfläche) | `#1F1C19` | `#F7C21B` | 10,24:1 | 3,00:1 | erfüllt |
| gelb-500 auf Weiß – NUR Dekoration | `#F7C21B` | `#FFFFFF` | 1,66:1 | 3,00:1 | **nur Dekoration** (nie Text/Info) |

Neu berechnen: Paletten-Hex in `css/edufy-tokens.css` ändern und die Formel `(L1 + 0,05) / (L2 + 0,05)` für die Paare oben erneut anwenden (Skript lag im Agenten-Scratchpad; bei Bedarf ins Repo übernehmen, z. B. `docs/design/kontrast.py`).

## 5 Komponenten (`css/edufy-base.css`)

| Baustein | Klassen | Hinweise |
|---|---|---|
| Wurzel | `.ed-root` | auf `<body>` – aktiviert Reset + Element-Typo |
| Layout | `.ed-container`, `.ed-section`, `.ed-section--alt`, `.ed-grid`, `.ed-row`, `.ed-stack` | Grid min. 17 rem pro Spalte, mobil einspaltig |
| Typo | `.ed-h1…h4`, `.ed-lead`, `.ed-muted`, `.ed-small`, `.ed-fine`, `.ed-kicker`, `.ed-swash`, `.ed-mark`/`<mark>`, `.ed-tabular` | `.ed-swash` = kursive Serif mit gelber Unterstreichung |
| Links | `<a>` in `.ed-root`, `.ed-link` | Lila, unterstrichen, Hover Pink |
| Buttons | `.ed-btn` (primär), `--secondary` (gelb), `--ghost`, `--text`, `--sm`, `--block`, `[disabled]` | Pill-Form, min. 44 px, Hover mit gelbem/lila „Schatten-Strich“ |
| Formular | `.ed-field`, `.ed-label`, `.ed-opt`, `.ed-hint`, `.ed-input`, `.ed-select`, `.ed-textarea`, `.ed-error`, `.ed-field--error`, `[aria-invalid]`, `.ed-fieldset`, `.ed-choices`/`.ed-choice`, `.ed-check` | Felder 48 px hoch; Fehler = roter 2-px-Rahmen + Fläche + Text mit Icon |
| Karten | `.ed-card`, `--raised`, `--link`, `__head`, `__title`, `__foot`, `__stretch` | `__stretch` macht ganze Karte klickbar |
| Chips/Badges | `.ed-chip` (Filter, `aria-pressed`), `.ed-badge` + `--ausbildung/--studium/--foerderung/--verein/--unternehmen` | |
| Status-Pills | `.ed-pill--ok/--warn/--bad/--info` | Punkt + Text, nie nur Farbe |
| Hinweisboxen | `.ed-note` (info), `--warn`, `--ok`, `--bad`, `__title` | Icon links, `role="note"` |
| Header/Nav | `.ed-header`, `__inner`, `.ed-logo`, `.ed-nav`, `.ed-nav__list`, `.ed-nav__link` (`aria-current="page"` = gelb), `.ed-nav__toggle` (`aria-expanded` öffnet Liste unter 48 rem) | sticky, hell |
| Footer | `.ed-footer` (+ `.ed-on-dark`), `__cols`, `__muted` | einzige dunkle Fläche |
| Tabs | `.ed-tabs`, `.ed-tab[aria-selected]` | Segment-Optik; JS für Tastatur (Pfeile) liefert die Seite |
| Fortschritt | `.ed-progress` + `__bar`, `.ed-steps` (Wizard, `li.is-done`, `aria-current="step"`) | mobil nur aktueller Schritt beschriftet |
| Tabelle | `.ed-table-wrap`, `.ed-table`, `.ed-num` | Zahlen rechtsbündig, tabellarische Ziffern |
| Icons | `.ed-icon`, `--sm`, `--lg`, `--pink`, `--lila`, `--plain`, `.ed-icon-tile` | |
| Hilfen | `.ed-skip`, `.ed-visually-hidden`, `.ed-divider`, `.ed-blob` | |
| Bewegung | `prefers-reduced-motion` schaltet Übergänge/Transforms ab | |

## 6 Icons

**Stil:** 24×24-viewBox, 2-px-Linie mit runden Enden/Ecken in `currentColor`, darunter **eine Akzentfläche** in `var(--ed-icon-accent, #F7C21B)` (Standard Gelb). Gegenstands-Icons haben die Akzentfläche im Motiv (z. B. Lesezeichen versetzt hinterlegt, Uhr mit gefülltem Viertel), Bedien-Icons (Pfeil, Menü, Schließen) tragen den „Edufy-Punkt“. Dateigröße je Icon 0,5–1 KB, Sprite 13,7 KB.

**Namen (32):** beruf, studium, foerderung, navigator, vergleich, merken, plan, schule, foerderverein, unternehmen, eltern, datenschutz, mail, suche, filter, info, warnung, haken, schliessen, menue, pfeil-rechts, pfeil-links, kalender, ort, dauer, abschluss, interesse, stern, nutzer, abmelden, teilen, qr.

**Einbinden (empfohlen, Sprite – Farbe über CSS steuerbar):**

```html
<svg class="ed-icon" aria-hidden="true" focusable="false"><use href="assets/icons/sprite.svg#ed-i-merken"/></svg>
```

- Linienfarbe = `color` des Elternelements; Akzent über Klasse `ed-icon--pink`, `ed-icon--lila`, `ed-icon--plain` (ohne Akzent) oder `style="--ed-icon-accent: …"`.
- Dekorativ (neben Text) immer `aria-hidden="true"`. Steht ein Icon allein (Icon-Button), bekommt der **Button** ein `aria-label` bzw. `.ed-visually-hidden`-Text.
- Externer Sprite funktioniert über http(s) (Vercel), **nicht** beim Öffnen per `file://` in Chrome. Die Vorschau bettet den Sprite deshalb inline ein.
- Als `<img src="assets/icons/beruf.svg" alt="">` nutzbar, dann aber Linien schwarz und Akzent Standard-Gelb (CSS-Variablen wirken nicht in `<img>`).
- Akzentflächen tragen nie Information; ein Icon muss auch mit `--plain` verständlich sein.
- Neue Icons: gleiche Regeln (2-px-Linie, max. eine Akzentfläche, Rand 2 px frei), einzeln speichern und Sprite ergänzen.

## 7 Rollout-Plan (D-002)

Voraussetzungen: Freigabe D-001 durch Marcus, Sprint 4 abgeschlossen, PM-Freigabe je Datei. G-001 (gemeinsame Navigation) sollte direkt mit `ed-header`/`ed-footer` gebaut werden, damit die Navigation nur einmal angefasst wird.

### Vorgehen je Seite (3 Stufen)

1. **Einbinden:** drei `<link>` in den `<head>` (keine sichtbare Änderung).
2. **Alias-Schicht:** im bestehenden `:root` der Seite die alten Variablen auf neue Tokens zeigen lassen (Tabelle unten). Sofort neuer Look bei minimalem Diff. Achtung bei dunklen Flächen (Navy-Header/Hero): dort helle Schrift → diese Blöcke nicht aliasen, sondern auf `ed-header`/hellen Hero umbauen.
3. **Bereinigen:** Komponenten auf `ed-`-Klassen umstellen, Emojis/Unicode-Icons durch Sprite-Icons ersetzen, lokale CSS-Duplikate und alle Hex-Werte entfernen, `body class="ed-root"`. Danach Kontrast-Stichprobe, `docs/validate.sh`, Screenshots 390/1280.

### Mapping alte Variablen → neue Tokens

Familie A (index, berufe, studium, foerderungen, navigator, vergleich, datenschutz, impressum):

| alt | Hex alt | neu |
|---|---|---|
| `--navy` (Text/Überschrift) | `#0B1F3A` | `--ed-text` |
| `--navy` (Header-/Hero-Fläche) | `#0B1F3A` | `--ed-bg` bzw. `--ed-surface-alt` (Header hell), Footer `--ed-dark-bg` |
| `--teal`, `--teal-dark` (Button-Fläche) | `#0D9488`, `#0B7A70` | `--ed-primary` |
| `--teal-darker` | `#095E57` | `--ed-primary-hover` |
| `--teal-text` | `#0F766E` | `--ed-link` |
| `--teall`, `--teal-on-dark` | `#5EEAD4`, `#14B8A6` | `--ed-dark-link` (auf dunkel) / `--ed-brand-dot` (Deko) |
| `--gold` | `#F59E0B` | `--ed-brand-dot` / `--ed-highlight` |
| `--gold-text` | `#B45309` | `--ed-warn` |
| `--coral` | `#F43F5E` | `--ed-accent-fill` |
| `--coral-dark` | `#BE123C` | `--ed-accent` (Akzent) bzw. `--ed-bad` (Fehler) |
| `--coral-light` | `#FB7185` | entfällt (nur auf dunkel) → `--ed-dark-link` |
| `--green` / `--green-text` | `#10B981` / `#047857` | `--ed-gruen-700` / `--ed-ok` |
| `--purp` / `--purp-dark` | `#8B5CF6` / `#6D28D9` | `--ed-lila-500` / `--ed-lila-700` |
| `--white` | `#FFFFFF` | `--ed-surface` |
| `--off` | `#F8FAFC` | `--ed-bg` |
| `--slate`, `--slate-text` | `#64748B`, `#475569` | `--ed-text-muted` |
| `--slate-light` | `#94A3B8` | `--ed-dark-muted` |
| `--dark` | `#1E293B` | `--ed-text` |
| `--card` | `#112030` | `--ed-surface` (Phone-Mockup wird hell) |
| `--border` | `#E2E8F0` | `--ed-line` (Deko) / `--ed-control-border` (Felder) |
| `--focus` | `#0B1F3A` / `#FDE68A` | `--ed-focus` / `--ed-focus-on-dark` |

Familie B (registrierung-*, *-bestaetigung, eltern-freigabe, dashboard-schueler, warteliste-bestaetigt):

| alt | neu |
|---|---|
| `--navy` | `--ed-text` (Text) / `--ed-primary` (aktiver Schritt) |
| `--teal`, `--teal-dark` | `--ed-primary`, `--ed-primary-hover` |
| `--teall` | `--ed-brand-dot` |
| `--gold` | `--ed-brand-dot` |
| `--white`, `--off` | `--ed-surface`, `--ed-bg` |
| `--text`, `--muted` | `--ed-text`, `--ed-text-muted` |
| `--on-dark` | `--ed-dark-muted` |
| `--border` (`#CBD5E1`, auch Feldrand) | `--ed-control-border` (Felder!) / `--ed-line` |
| `--error`, `--error-bg` | `--ed-bad`, `--ed-bad-bg` |
| `--ok-bg`, `--info-bg`, `--warn-bg` | `--ed-ok-bg`, `--ed-info-bg`, `--ed-warn-bg` |
| `--font`, `--font-head` | `--ed-font`, `--ed-font-head` |

Hinweis: Der alte Feldrand `#CBD5E1` hatte auf Weiß nur ca. 1,5:1 – mit `--ed-control-border` (4,42:1) wird das gleich mit behoben.

### Reihenfolge und Aufwand (Schätzung, je Seite inkl. Prüfung)

| # | Seiten | Grund | Hex/Emoji heute | Aufwand |
|---|---|---|---|---|
| 1 | `registrierung-foerderverein.html`, `foerderverein-bestaetigung.html` | Primärer Go-to-Market-Kanal, Formular-Komponenten fertig | 27+31 Hex, 3 Emoji | 0,5 + 0,5 Tag |
| 2 | `registrierung-unternehmen.html`, `unternehmen-bestaetigung.html` | gleiche Formular-Familie | 25+33 Hex, 4 Emoji | 0,5 + 0,5 Tag |
| 3 | `berufe.html`, `studium.html`, `foerderungen.html`, `navigator.html`, `vergleich.html` | Schüler-Kerninhalte; teilen fast identisches CSS → dabei gemeinsames `css/edufy-content.css` herauslösen | je ~55–60 Hex, je 3 Emoji | 1,5 Tage für die erste, je 0,5 für die weiteren = 3,5 Tage |
| 4 | `registrierung-schueler.html`, `eltern-freigabe.html`, `dashboard-schueler.html` | Konto-Flow, Fortschritt/Plan nutzt `ed-progress`, `ed-steps` | 27/30/37 Hex | 0,5/0,5/1 Tag |
| 5 | `index.html`, `warteliste-bestaetigt.html` | größter Umbau (dunkler Hero, Phone-Mockup, 46 Emojis → Icons) | 49 Hex, 46 Emoji / 27 Hex | 1,5 + 0,25 Tag |
| 6 | `datenschutz.html`, `impressum.html` | reine Textseiten | 18+18 Hex | 0,25 + 0,25 Tag |
| – | G-001 Navigation/Footer für alle Seiten | einmalig mit `ed-header`/`ed-footer` | – | 1 Tag |

**Summe: ca. 11–12 Personentage** (Design-Agent + jeweiliger Bereichsentwickler), plus je eine Testrunde der Test-User (Lena/Jonas, Petra, Unternehmen).

## 8 Offene Punkte für Marcus

- Freigabe Palette (Lila als Handlungsfarbe, Gelb als Marke, Pink als Akzent) und Icon-Stil.
- Logo: aktuell Wortmarke „Edufy“ in DM Serif Display mit gelb-pinkem Punkt (nur CSS). Falls ein echtes Logo gewünscht ist, als eigenes Ticket (dann auch `favicon.svg` neu).
- Dark Mode später als eigenes Ticket?
