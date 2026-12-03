#!/usr/bin/env python3
"""Kontrastprüfung der Edufy-Tokens (D-001).

Liest css/edufy-tokens.css, löst var()-Verweise für Hell und Dunkel auf und prüft alle
Farbpaare nach WCAG 2.x (relative Luminanz, sRGB). Ausgabe: Markdown-Tabelle.
Exit-Code 1, wenn ein Pflichtpaar unter dem Soll liegt oder die beiden Dark-Mode-Blöcke
(data-theme und prefers-color-scheme) voneinander abweichen.

Aufruf:  python3 docs/design/kontrast-check.py [--md]
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CSS = open(os.path.join(ROOT, 'css', 'edufy-tokens.css'), encoding='utf-8').read()
CSS = re.sub(r'/\*.*?\*/', '', CSS, flags=re.S)


def block(selector_regex):
    m = re.search(selector_regex + r'\s*\{(.*?)\}', CSS, flags=re.S)
    if not m:
        sys.exit('Block nicht gefunden: ' + selector_regex)
    return dict(re.findall(r'(--ed-[a-z0-9-]+)\s*:\s*([^;]+);', m.group(1)))


light = block(r'(?m)^:root')
dark_attr = block(r':root\[data-theme="dark"\]')
dark_media = block(r':root:not\(\[data-theme="light"\]\)')
dark = dict(light, **dark_attr)


def resolve(tokens, name, depth=0):
    v = tokens[name].strip()
    m = re.fullmatch(r'var\((--ed-[a-z0-9-]+)(?:\s*,\s*([^)]+))?\)', v)
    if m:
        return resolve(tokens, m.group(1), depth + 1)
    return v.upper()


def lum(h):
    h = h.lstrip('#')
    if len(h) == 3:
        h = ''.join(c * 2 for c in h)
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    f = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)


def ratio(a, b):
    la, lb = lum(a), lum(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)


T, G, D = 4.5, 3.0, 0  # Text, Grafik/UI, nur Dekoration (kein Soll)
PAIRS = [
    # (Vordergrund, Hintergrund, Soll, Bezeichnung)
    ('--ed-text', '--ed-bg', T, 'Text auf Seite'),
    ('--ed-text', '--ed-surface', T, 'Text auf Karte'),
    ('--ed-text', '--ed-surface-alt', T, 'Text auf Sektion'),
    ('--ed-text', '--ed-soft', T, 'Text auf Soft-Fläche'),
    ('--ed-text-muted', '--ed-bg', T, 'Nebentext auf Seite'),
    ('--ed-text-muted', '--ed-surface', T, 'Nebentext auf Karte'),
    ('--ed-text-muted', '--ed-surface-alt', T, 'Nebentext auf Sektion'),
    ('--ed-text-muted', '--ed-soft', T, 'Nebentext auf Soft-Fläche'),
    ('--ed-link', '--ed-bg', T, 'Link auf Seite'),
    ('--ed-link', '--ed-surface', T, 'Link auf Karte'),
    ('--ed-link', '--ed-surface-alt', T, 'Link auf Sektion'),
    ('--ed-link', '--ed-soft', T, 'Link auf Soft-Fläche'),
    ('--ed-link-hover', '--ed-surface', T, 'Link-Hover auf Karte'),
    ('--ed-link-hover', '--ed-surface-alt', T, 'Link-Hover auf Sektion'),
    ('--ed-action', '--ed-bg', T, 'Aktionsblau als Text auf Seite (Ghost-Button)'),
    ('--ed-action', '--ed-surface', T, 'Aktionsblau als Text auf Karte (Ghost-Button)'),
    ('--ed-on-action', '--ed-action', T, 'Primär-Button Text'),
    ('--ed-on-action', '--ed-action-hover', T, 'Primär-Button Hover'),
    ('--ed-on-accent', '--ed-accent', T, 'Orange-Button Text (#151C28)'),
    ('--ed-on-accent', '--ed-accent-hover', T, 'Orange-Button Hover'),
    ('--ed-accent-text', '--ed-bg', T, 'Orange-Text auf Seite'),
    ('--ed-accent-text', '--ed-surface', T, 'Orange-Text auf Karte'),
    ('--ed-accent-text', '--ed-accent-soft', T, 'Orange-Text auf Orange-Tint'),
    ('--ed-text', '--ed-accent-soft', T, 'Text auf Orange-Tint'),
    ('--ed-ok', '--ed-ok-bg', T, 'Erfolg-Hinweis'),
    ('--ed-ok', '--ed-surface', T, 'Erfolg-Text auf Karte'),
    ('--ed-warn', '--ed-warn-bg', T, 'Warn-Hinweis'),
    ('--ed-warn', '--ed-surface', T, 'Warn-Text auf Karte'),
    ('--ed-bad', '--ed-bad-bg', T, 'Fehler-Hinweis'),
    ('--ed-bad', '--ed-surface', T, 'Fehler-Text auf Karte'),
    ('--ed-info', '--ed-info-bg', T, 'Info-Hinweis'),
    ('--ed-text', '--ed-ok-bg', T, 'Text in Erfolg-Box'),
    ('--ed-text', '--ed-warn-bg', T, 'Text in Warn-Box'),
    ('--ed-text', '--ed-bad-bg', T, 'Text in Fehler-Box'),
    ('--ed-cat-ausbildung-text', '--ed-cat-ausbildung-bg', T, 'Bubble Ausbildung'),
    ('--ed-cat-studium-text', '--ed-cat-studium-bg', T, 'Bubble Studium'),
    ('--ed-cat-foerderung-text', '--ed-cat-foerderung-bg', T, 'Bubble Förderung'),
    ('--ed-cat-verein-text', '--ed-cat-verein-bg', T, 'Bubble Förderverein'),
    ('--ed-cat-unternehmen-text', '--ed-cat-unternehmen-bg', T, 'Bubble Unternehmen'),
    ('--ed-logo-word', '--ed-surface', T, 'Wortmarke im Header'),
    ('--ed-dark-text', '--ed-dark-bg', T, 'Hero: Text auf Navy'),
    ('--ed-dark-muted', '--ed-dark-bg', T, 'Hero: Untertext auf Navy'),
    ('--ed-dark-accent', '--ed-dark-bg', T, 'Hero: Orange-Wörter auf Navy'),
    ('--ed-dark-link', '--ed-dark-bg', T, 'Hero/Footer: Link auf Navy'),
    ('--ed-dark-muted', '--ed-footer-bg', T, 'Footer: Text'),
    ('--ed-dark-link', '--ed-footer-bg', T, 'Footer: Link'),
    # D-004: Gefahr-Knopf, neutrale Pill, Felder/Status auf dunkler Markenfläche (.ed-on-dark), Browserleiste
    ('--ed-bad', '--ed-surface', T, 'Gefahr-Knopf Text/Rahmen auf Karte'),
    ('--ed-bad', '--ed-bad-bg', T, 'Gefahr-Knopf Hover'),
    ('--ed-text-muted', '--ed-surface-alt', T, 'Pill neutral'),
    ('--ed-dark-text', '--ed-dark-field', T, 'Navy-Fläche: Feldtext'),
    ('--ed-dark-muted', '--ed-dark-field', T, 'Navy-Fläche: Platzhalter'),
    ('--ed-dark-text', '--ed-dark-bad-bg', T, 'Navy-Fläche: Fehlerfeld/-box Text'),
    ('--ed-dark-bad', '--ed-dark-bad-bg', T, 'Navy-Fläche: Fehlertitel'),
    ('--ed-dark-bad', '--ed-dark-bg', T, 'Navy-Fläche: Fehlertext'),
    ('--ed-dark-ok', '--ed-dark-ok-bg', T, 'Navy-Fläche: Erfolg-Hinweis'),
    ('--ed-dark-warn', '--ed-dark-warn-bg', T, 'Navy-Fläche: Warn-Hinweis'),
    ('--ed-dark-info', '--ed-dark-info-bg', T, 'Navy-Fläche: Info-Hinweis'),
    ('--ed-dark-text', '--ed-dark-info-bg', T, 'Navy-Fläche: Text in Info-Box'),
    ('--ed-dark-control', '--ed-dark-field', G, 'Navy-Fläche: Feldrand'),
    ('--ed-dark-focus', '--ed-dark-field', G, 'Navy-Fläche: Fokus auf Feld'),
    ('--ed-logo-word', '--ed-theme-color', T, 'Browserleiste = Kopfzeile (theme-color)'),
    # Grafik / Bedienelemente (WCAG 1.4.11)
    ('--ed-control', '--ed-surface', G, 'Feldrand auf Karte'),
    ('--ed-control', '--ed-bg', G, 'Feldrand auf Seite'),
    ('--ed-control', '--ed-surface-alt', G, 'Feldrand auf Sektion'),
    ('--ed-control', '--ed-soft', G, 'Schalterrand auf Soft-Fläche'),
    ('--ed-focus', '--ed-bg', G, 'Fokusring auf Seite'),
    ('--ed-focus', '--ed-surface', G, 'Fokusring auf Karte'),
    ('--ed-focus', '--ed-surface-alt', G, 'Fokusring auf Sektion'),
    ('--ed-focus', '--ed-soft', G, 'Fokusring auf Soft-Fläche'),
    ('--ed-dark-focus', '--ed-dark-bg', G, 'Fokusring auf Navy (Hero)'),
    ('--ed-dark-focus', '--ed-footer-bg', G, 'Fokusring im Footer'),
    ('--ed-dark-control', '--ed-dark-bg', G, 'Rahmen-Button auf Navy'),
    ('--ed-action', '--ed-surface', G, 'Primär-Button-Fläche gegen Karte'),
    ('--ed-accent', '--ed-dark-bg', G, 'Orange-Button gegen Navy'),
    ('--ed-text', '--ed-surface', G, 'Icon-Linie (currentColor) auf Karte'),
    ('--ed-logo-ink', '--ed-surface', G, 'Signet-Ring im Header'),
    ('--ed-ok', '--ed-ok-bg', G, 'Status-Punkt ok'),
    ('--ed-bad', '--ed-bad-bg', G, 'Fehler-Rahmen'),
    # Nur Dekoration – kein Soll, dokumentiert
    ('--ed-line', '--ed-surface', D, 'Trennlinie (dekorativ)'),
    ('--ed-icon-accent', '--ed-surface', D, 'Icon-Akzent Orange (dekorativ)'),
    ('--ed-white', '--ed-orange', D, 'Weiß auf Orange – NIE für Text'),
    ('--ed-dark-deco', '--ed-dark-bg', D, 'Illustration-Linien auf Navy (dekorativ)'),
    # D-005: Seitenkopf-Band (.ed-pagehead) – Navy in beiden Modi, Tokens wie .ed-on-dark
    ('--ed-dark-text', '--ed-dark-bg', T, 'Seitenkopf: h1 auf Band'),
    ('--ed-dark-muted', '--ed-dark-bg', T, 'Seitenkopf: Lead auf Band'),
    ('--ed-dark-accent', '--ed-dark-bg', T, 'Seitenkopf: Eyebrow auf Band'),
    ('--ed-dark-focus', '--ed-dark-bg', G, 'Seitenkopf: Fokus (h1 tabindex=-1) auf Band'),
    ('--ed-dark-muted', '--ed-dark-field', T, 'Seitenkopf: neutrale Pill auf Band'),
    ('--ed-dark-bg', '--ed-bg', D, 'Seitenkopf-Band gegen Seitenfläche (dekorativ)'),
]


def fmt(x):
    return ('%.2f' % x).replace('.', ',')


def main():
    md = '--md' in sys.argv
    fails = []
    if dark_attr != dark_media:
        diff = sorted(set(dark_attr.items()) ^ set(dark_media.items()))
        fails.append('Dark-Mode-Blöcke weichen ab: ' + ', '.join(k for k, _ in diff))
    rows = []
    for fg, bg, soll, label in PAIRS:
        res = []
        for name, toks in (('hell', light), ('dunkel', dark)):
            a, b = resolve(toks, fg), resolve(toks, bg)
            r = ratio(a, b)
            ok = r >= soll if soll else None
            if ok is False:
                fails.append(f'{label} ({name}): {a} auf {b} = {fmt(r)} < {fmt(soll)}')
            res.append((a, b, r, ok))
        rows.append((label, fg, bg, soll, res))
    if md:
        print('| Kombination | Tokens | Hell | Dunkel | Soll |')
        print('|---|---|---|---|---|')
        for label, fg, bg, soll, res in rows:
            cells = []
            for a, b, r, ok in res:
                mark = '' if ok is None else (' ✓' if ok else ' ✗')
                cells.append(f'`{a}`/`{b}` **{fmt(r)}**{mark}')
            sollt = 'Deko' if not soll else fmt(soll)
            print(f'| {label} | `{fg}` / `{bg}` | {cells[0]} | {cells[1]} | {sollt} |')
    else:
        for label, fg, bg, soll, res in rows:
            print(f'{label:42s} hell {fmt(res[0][2]):>6}  dunkel {fmt(res[1][2]):>6}  Soll {fmt(soll) if soll else "Deko"}')
    if fails:
        print('\nFEHLER:', *fails, sep='\n  ', file=sys.stderr)
        sys.exit(1)
    print(f'\nOK: {len(PAIRS)} Paare × 2 Modi geprüft, Dark-Mode-Blöcke identisch.', file=sys.stderr)


main()
