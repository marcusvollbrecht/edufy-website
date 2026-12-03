#!/usr/bin/env python3
"""Edufy G-001: gemeinsamer Header/Footer ohne Build-Pipeline.

Setzt die Vorlagen tools/shell-head.html, tools/shell-header.html und tools/shell-footer.html
statisch in jede Seite im Repo-Root ein – jeweils zwischen die Marker

    <!-- ED-SHELL:HEAD:START -->   … <!-- ED-SHELL:HEAD:END -->     (Ende von <head>)
    <!-- ED-SHELL:HEADER:START --> … <!-- ED-SHELL:HEADER:END -->   (Seitenkopf)
    <!-- ED-SHELL:FOOTER:START --> … <!-- ED-SHELL:FOOTER:END -->   (Fußzeile)

Seitenspezifische Optionen stehen im START-Marker der Seite (nicht hier):
    HEADER: abmelden            → Knopf #btn-logout (hidden) im Konto-Bereich des Kopfs (Desktop rechts,
                                  mobil im Menü; immer mit Text), die Seite blendet ihn ein
    FOOTER: datenschutz=#anker  → Datenschutz-Link mit Sprungziel (z. B. #registrierung-unternehmen)
            hinweis=inhalte     → Zeile „Kostenlos für Schülerinnen und Schüler …“ (Inhaltsseiten)

Automatisch: aria-current="page" auf Links zur aktuellen Seite (ohne ?/#), data-ed-current am
Menüknopf, dessen Panel die aktuelle Seite enthält.

Aufruf:  python3 tools/shell.py           Seiten aktualisieren (nur geänderte Dateien werden geschrieben)
         python3 tools/shell.py --check   nur prüfen; Exit 1, wenn eine Seite von der Vorlage abweicht
Header/Footer ändern = Vorlage ändern + dieses Skript ausführen (siehe docs/design/README.md).
"""
import glob
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOOLS = os.path.join(ROOT, 'tools')

# Navigationspunkt „Lernen“ – ausgeblendet bis Inhalte existieren (Freigabe Marcus 2026-12-03)
ZEIGE_LERNEN = False

HINWEISE = {
    'inhalte': '      <p>Kostenlos für Schülerinnen und Schüler · nutzbar ohne Anmeldung, ohne Tracking, ohne Cookies</p>\n',
}
ABMELDEN = ('      <button type="button" class="ed-btn ed-btn--secondary ed-header__logout" id="btn-logout" hidden>'
            '<svg class="ed-icon" aria-hidden="true" focusable="false"><use href="assets/icons/sprite.svg#ed-i-abmelden"/></svg>'
            '<span class="ed-header__logout-text">Abmelden</span></button>\n')

MARKER = re.compile(r'<!-- ED-SHELL:(HEAD|HEADER|FOOTER):START([^>]*?)-->\n?(.*?)<!-- ED-SHELL:\1:END -->', re.S)
OPT_ERLAUBT = {'HEAD': set(), 'HEADER': {'abmelden'}, 'FOOTER': {'datenschutz', 'hinweis'}}


def vorlage(name):
    with open(os.path.join(TOOLS, 'shell-' + name + '.html'), encoding='utf-8') as f:
        return f.read()


def optionen(text, art, datei):
    opts = {}
    for teil in text.split():
        k, _, v = teil.partition('=')
        if k not in OPT_ERLAUBT[art]:
            raise SystemExit('%s: unbekannte Option „%s“ im Marker ED-SHELL:%s' % (datei, k, art))
        opts[k] = v or True
    return opts


def bedingung(html, name, an):
    muster = re.compile(r'<!-- ED-SHELL:IF:%s -->\n(.*?)<!-- ED-SHELL:ENDIF:%s -->\n' % (name, name), re.S)
    return muster.sub(lambda m: m.group(1) if an else '', html)


def aktuell(html, seite):
    """aria-current an Links zur Seite selbst; data-ed-current am Menüknopf des Panels."""
    html = re.sub(r'<a ([^>]*?)href="%s"' % re.escape(seite), r'<a \1href="%s" aria-current="page"' % seite, html)
    for m in re.finditer(r'<(ul|div) class="ed-nav__panel[^"]*" id="([^"]+)"[^>]*>(.*?)</\1>', html, re.S):
        if 'aria-current="page"' in m.group(3):
            html = html.replace('aria-controls="%s" data-ed-toggle>' % m.group(2),
                                'aria-controls="%s" data-ed-toggle data-ed-current>' % m.group(2))
    return html


def baustein(art, opts, seite):
    if art == 'HEAD':
        return vorlage('head')
    if art == 'HEADER':
        html = bedingung(vorlage('header'), 'LERNEN', ZEIGE_LERNEN)
        html = html.replace('<!-- ED-SHELL:SLOT:ABMELDEN -->\n', ABMELDEN if opts.get('abmelden') else '')
    else:
        html = vorlage('footer')
        hinweis = opts.get('hinweis')
        if hinweis and hinweis not in HINWEISE:
            raise SystemExit('%s: unbekannter Hinweis „%s“' % (seite, hinweis))
        html = html.replace('<!-- ED-SHELL:SLOT:HINWEIS -->\n', HINWEISE[hinweis] if hinweis else '')
        anker = opts.get('datenschutz')
        html = html.replace('{{DATENSCHUTZ}}', 'datenschutz.html' + (anker if isinstance(anker, str) else ''))
    if '{{' in html or 'ED-SHELL:SLOT' in html:
        raise SystemExit('Vorlage %s: Platzhalter nicht ersetzt' % art)
    return aktuell(html, seite)


def verarbeite(pfad):
    seite = os.path.basename(pfad)
    with open(pfad, encoding='utf-8') as f:
        alt = f.read()
    gefunden = set()

    def ersetze(m):
        art = m.group(1)
        if art in gefunden:
            raise SystemExit('%s: Marker ED-SHELL:%s doppelt' % (seite, art))
        gefunden.add(art)
        opts = optionen(m.group(2), art, seite)
        return '<!-- ED-SHELL:%s:START%s-->\n%s<!-- ED-SHELL:%s:END -->' % (art, m.group(2), baustein(art, opts, seite), art)

    neu = MARKER.sub(ersetze, alt)
    fehlt = {'HEAD', 'HEADER', 'FOOTER'} - gefunden
    return seite, alt, neu, fehlt


def main(argv):
    pruefen = '--check' in argv
    fehler = 0
    for pfad in sorted(glob.glob(os.path.join(ROOT, '*.html'))):
        seite, alt, neu, fehlt = verarbeite(pfad)
        if fehlt:
            print('FEHLT   %s: Marker %s' % (seite, ', '.join(sorted(fehlt))))
            fehler += 1
        elif alt != neu:
            if pruefen:
                print('ABWEICHUNG %s (python3 tools/shell.py ausführen)' % seite)
                fehler += 1
            else:
                with open(pfad, 'w', encoding='utf-8') as f:
                    f.write(neu)
                print('aktualisiert %s' % seite)
        else:
            print('ok      %s' % seite)
    if fehler:
        print('%d Seite(n) nicht aktuell' % fehler)
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
