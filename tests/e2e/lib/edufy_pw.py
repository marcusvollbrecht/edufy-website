"""Gemeinsame Hilfen für die Python-Playwright-Tests (Schülerbereich).

- server(versatz): statischer Server fürs Repo auf 127.0.0.1:(EDUFY_TEST_PORT or 18900) + versatz
- browser(p): Chromium starten; nutzt EDUFY_TEST_CHROMIUM, sonst Playwright-Standard, sonst einen
  passenden Browser unter PLAYWRIGHT_BROWSERS_PATH (z. B. wenn Python- und Node-Playwright verschiedene Versionen haben)
- Pruefer: pruef(name, ok, info) und ende(titel) mit Ausgabe "ERGEBNIS <bestanden> <fehlgeschlagen>"
"""
import functools
import glob
import http.server
import os
import sys
import tempfile
import threading

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
E2E = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))


class _Leise(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


def server(versatz=0, root=REPO):
    port = int(os.environ.get('EDUFY_TEST_PORT', '18900')) + versatz
    handler = functools.partial(_Leise, directory=root)
    http.server.ThreadingHTTPServer.allow_reuse_address = True
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', port), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, 'http://127.0.0.1:%d/' % port


def browser(p):
    exe = os.environ.get('EDUFY_TEST_CHROMIUM')
    if exe:
        return p.chromium.launch(executable_path=exe)
    try:
        return p.chromium.launch()
    except Exception as erst:  # Browser-Version passt nicht zur Python-Playwright-Version
        basis = os.environ.get('PLAYWRIGHT_BROWSERS_PATH') or os.path.expanduser('~/.cache/ms-playwright')
        kandidaten = sorted(glob.glob(os.path.join(basis, 'chromium-*', 'chrome-linux*', 'chrome'))) + \
            sorted(glob.glob(os.path.join(basis, 'chromium_headless_shell-*', 'chrome-*', 'chrome-headless-shell')))
        for k in reversed(kandidaten):
            try:
                return p.chromium.launch(executable_path=k)
            except Exception:
                continue
        raise erst


def stub(name):
    with open(os.path.join(E2E, 'stubs', name), encoding='utf-8') as f:
        return f.read()


def shot_dir(name):
    d = os.path.join(os.environ.get('EDUFY_TEST_SHOTS') or os.path.join(tempfile.gettempdir(), 'edufy-e2e-shots'), name)
    os.makedirs(d, exist_ok=True)
    return d


class Pruefer:
    def __init__(self):
        self.ergebnisse = []

    def pruef(self, name, ok, info=''):
        self.ergebnisse.append((name, bool(ok), info))
        if os.environ.get('EDUFY_TEST_VERBOSE'):
            print(('  ok   ' if ok else '  FAIL ') + name)

    def ende(self, titel):
        fehl = [e for e in self.ergebnisse if not e[1]]
        for n, _ok, info in fehl:
            print('  FAIL', n, info)
        print('%s: %d bestanden, %d fehlgeschlagen' % (titel, len(self.ergebnisse) - len(fehl), len(fehl)))
        print('ERGEBNIS %d %d' % (len(self.ergebnisse) - len(fehl), len(fehl)))
        sys.stdout.flush()
        return 1 if fehl else 0
