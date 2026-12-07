"""Playwright (Python): Inhaltsseiten für Schüler – Berufe, Studium, Förderungen (Selbstcheck), Navigator, Vergleich;
Merken/Plan über window.edufyKonto (Stub angemeldet/nicht angemeldet/Datei fehlt sowie echte js/schueler-konto.js),
Fehlercodes der Konto-API, Schalter VORLAEUFIGE_WERTE_ZEIGEN. Quelle: QA-Scratchpad s015/basetest/test_all.py + harness.py
(an den aktuellen Stand angepasst, u. a. S-012). Aufruf: python3 tests/e2e/schueler_inhalte.test.py"""
import json, os, sys, re
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lib'))
import edufy_pw as E
from playwright.sync_api import sync_playwright

httpd, BASE = E.server(6)
# Anzahl Berufe aus den Daten (S-012 hat die Liste erweitert; früher fest 50)
N_BERUFE = len(json.load(open(os.path.join(E.REPO, 'data', 'berufe.json'), encoding='utf-8'))['berufe'])

STUB = """
window.__konto = { calls: [], merk: {} };
window.edufyKonto = {
  ready: Promise.resolve({ angemeldet: %(angemeldet)s }),
  merken: function (typ, id) { window.__konto.calls.push(['merken', typ, id]); if (window.__konto.merkFehler) { return Promise.resolve({ ok: false, fehler: window.__konto.merkFehler }); } window.__konto.merk[typ + ':' + id] = true; return Promise.resolve({ ok: true }); },
  entfernen: function (typ, id) { window.__konto.calls.push(['entfernen', typ, id]); delete window.__konto.merk[typ + ':' + id]; return Promise.resolve({ ok: true }); },
  istGemerkt: function (typ, id) { return Promise.resolve(!!window.__konto.merk[typ + ':' + id]); },
  liste: function () { return Promise.resolve([]); },
  planSpeichern: function (p) { window.__konto.calls.push(['planSpeichern', p]); return Promise.resolve(window.__konto.planFehler ? { ok: false, fehler: window.__konto.planFehler } : { ok: true, id: 'x' }); }
};
"""

class Ctx:
    def __init__(self, pw, width, konto=None, js_enabled=True):
        """konto: None = Datei fehlt (404), 'aus' = Stub nicht angemeldet, 'an' = Stub angemeldet"""
        self.browser = E.browser(pw)
        mobile = width < 600
        self.ctx = self.browser.new_context(viewport={'width': width, 'height': 844 if mobile else 900},
                                            is_mobile=mobile, has_touch=mobile, java_script_enabled=js_enabled)
        self.errors, self.console_errors, self.external = [], [], []
        def route(r):
            url = r.request.url
            if not url.startswith(BASE):
                self.external.append(url); return r.abort()
            if url.split('?')[0].endswith('js/schueler-konto.js'):
                if konto == 'echt':
                    return r.continue_()
                if konto is None:
                    return r.fulfill(status=404, body='')
                return r.fulfill(status=200, content_type='application/javascript',
                                 body=STUB % {'angemeldet': 'true' if konto == 'an' else 'false'})
            return r.continue_()
        self.ctx.route('**/*', route)
        self.page = self.ctx.new_page()
        self.page.on('pageerror', lambda e: self.errors.append(str(e)))
        def con(m):
            if m.type == 'error' and 'schueler-konto.js' not in m.text and 'Failed to load resource' not in m.text:
                self.console_errors.append(m.text)
        self.page.on('console', con)

    def goto(self, path):
        self.page.goto(BASE + path)
        self.page.wait_for_load_state('networkidle')

    def overflow(self):
        return self.page.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')

    def close(self):
        self.browser.close()

P = E.Pruefer()
def check(cond, msg):
    P.pruef(msg, cond)

def names(p, sel):
    return p.eval_on_selector_all(sel, 'els=>els.map(e=>e.textContent.trim())')

def common(c, label):
    check(c.overflow() <= 0, f'{label}: kein horizontaler Overflow ({c.overflow()})')
    check(not c.errors, f'{label}: keine JS-Fehler {c.errors}')
    check(not c.console_errors, f'{label}: keine Konsolenfehler {c.console_errors}')
    check(not c.external, f'{label}: keine externen Requests {c.external}')

SUCHE = {  # Feedback-Testfälle: erwartete Treffer (Berufe) bzw. Studium-Vorschläge
    'Tiere': ['Tiermedizinische/-r Fachangestellte/-r'],
    'Kinder': [], 'Handy': ['Fachinformatiker/-in'], 'Gaming': ['Fachinformatiker/-in'],
    'Mode': ['Kaufmann/-frau im Einzelhandel'], 'Menschen helfen': ['Medizinische/-r Fachangestellte/-r'],
    'draußen': ['Gärtner/-in', 'Dachdecker/-in'], 'kreativ': ['Mediengestalter/-in Digital und Print'],
    'Pflege': ['Medizinische/-r Fachangestellte/-r'], 'Polizei': [], 'Erzieher': [],
}
NICHT = {'Tiere': ['Dachdecker/-in', 'Industriemechaniker/-in', 'Tischler/-in']}

with sync_playwright() as pw:
    for width in (390, 1280):
        for konto in (None, 'aus', 'an'):
            L = f'[{width}px, Konto={konto}]'
            c = Ctx(pw, width, konto); p = c.page
            # ---------------- Berufe
            c.goto('berufe.html')
            check(p.inner_text('#count') == '%d Berufe gefunden' % N_BERUFE, L + ' Berufe geladen (' + p.inner_text('#count') + ')')
            check('was verdienen Azubis im Schnitt' in p.inner_text('#hero'), L + ' E-SC-4 Einleitung')
            check(p.is_visible('text=Gut zu wissen:'), L + ' E-SC-1 Hinweisbox sichtbar')
            check('Inhalte im Aufbau' in p.inner_text('#sources'), L + ' E-SC-10 Stand ungeprüft')
            nav = p.locator('[data-ed-header]')  # seit G-001 gemeinsamer Header: Login-/Registrieren-Menü
            check(nav.locator('#ed-login a[href="dashboard-schueler.html"]').count() == 1 and nav.locator('#ed-registrieren a[href="registrierung-schueler.html"]').count() == 1, L + ' Anmelden/Konto anlegen in Navigation')
            if konto == 'an':
                for q, exp in SUCHE.items():
                    p.fill('#q', q)
                    got = names(p, '#list .ed-card h2')
                    ok = all(e in got for e in exp) and not any(n in got for n in NICHT.get(q, []))
                    extra = names(p, '#cross a') + ([p.inner_text('#missing')[:30]] if p.is_visible('#missing') else [])
                    check(ok and (got or extra), f'{L} Suche „{q}“ → {got[:4]} | {extra[:3]}')
                p.fill('#q', '')
            # Vergleich-Checkboxen
            p.locator('#list .cmp input').nth(0).check()
            p.locator('#list .cmp input').nth(1).check()
            href = p.get_attribute('.compare-bar a.ed-btn--accent', 'href')
            check(p.is_visible('.compare-bar') and href.startswith('vergleich.html#beruf='), L + ' Vergleichsleiste ' + href)
            p.locator('#list .cmp input').nth(2).check()
            check(p.locator('#list .cmp input:disabled').count() == N_BERUFE - 3, L + ' max. 3 auswählbar')
            check(c.overflow() <= 0, L + ' kein Overflow mit Vergleichsleiste')
            # Detail Friseur
            p.goto(BASE + 'berufe.html#friseur'); p.wait_for_timeout(250)
            t = p.inner_text('#detail-view')
            check('vorläufig – Quelle BIBB 2025, Prüfung läuft' in t and '623' in t, L + ' vorläufige Werte mit Kennzeichnung')
            check('Gesetzliches Minimum: 724 € im 1. Jahr' in t.replace('\xa0', ' ') and 'So viel muss dir ein Betrieb ohne Tarifvertrag mindestens zahlen' in t, L + ' E-SC-3/S-017 Mindestvergütung zuerst als Betrag')
            mb = p.locator('#detail-view .mindest-box')
            check(mb.count() == 1 and 'ed-note--warn' not in (mb.get_attribute('class') or '') and mb.locator('details:not([open])').count() == 1, L + ' S-017 Mindest-Hinweis dezent (ed-note, Erklärung eingeklappt)')
            mb.locator('summary').click()
            check('Diese tariflichen Durchschnittswerte liegen unter der gesetzlichen Mindestausbildungsvergütung' in p.inner_text('#detail-view'), L + ' S-017 Erklärung aufklappbar')
            check('Bereich Handwerk (Hw)' in t and 'höchstens 20 % unter dem Tarif' in t, L + ' E-SC-2 Text')
            p.click('.btn-merken'); p.wait_for_timeout(250)
            st = p.inner_text('.merken-status')
            if konto == 'an':
                check('Auf deiner Merkliste' in st and p.evaluate('window.__konto.calls')[-1] == ['merken', 'beruf', 'friseur'], L + ' Merken Beruf (angemeldet)')
                check('Von der Merkliste entfernen' in p.inner_text('.btn-merken'), L + ' Button-Status gemerkt')
                p.click('.btn-merken'); p.wait_for_timeout(200)
                check(p.evaluate('window.__konto.calls')[-1] == ['entfernen', 'beruf', 'friseur'], L + ' Entfernen')
            else:
                check('Zum Merken anmelden oder Konto anlegen' in st and p.locator('.merken-status a[href="registrierung-schueler.html"]').count() == 1, L + ' Merken ohne Anmeldung → Hinweis + Links')
            p.goto(BASE + 'berufe.html#fachinformatiker'); p.wait_for_timeout(200)
            check(p.locator('#detail-view .mindest-box').count() == 0, L + ' kein Mindest-Hinweis bei Fachinformatiker')
            common(c, L + ' berufe')
            # ---------------- Studium
            c.goto('studium.html#dual-informatik'); p.wait_for_timeout(200)
            t = p.inner_text('#detail-view')
            check('Geld während des Studiums' in t and 'in der Regel nicht' in t, L + ' Studium Detail: Geld + E-SC-9')
            p.click('.btn-merken'); p.wait_for_timeout(200)
            if konto == 'an':
                check(p.evaluate('window.__konto.calls')[-1] == ['merken', 'studium', 'dual-informatik'], L + ' Merken Studium')
            p.goto(BASE + 'studium.html'); p.wait_for_timeout(200)
            p.fill('#q', 'Kinder')
            check('Soziale Arbeit' in names(p, '#list .ed-card h2'), L + ' Studium-Suche Kinder')
            common(c, L + ' studium')
            # ---------------- Förderungen
            c.goto('foerderungen.html')
            check('Unverbindliche Orientierung – kein Bescheid, keine Beratung' in p.inner_text('#selbstcheck'), L + ' E-SC-6 Hinweis')
            wohn = p.inner_text('#f-wohngeld')
            check('nur als Darlehen' in wohn and 'Zur offiziellen Stelle' in wohn, L + ' E-SC-7 Wohngeld + Link')
            check(p.get_attribute('#f-wohngeld a.ed-btn:not(.ed-btn--secondary)', 'href').startswith('https://www.bmwsb.bund.de'), L + ' Wohngeld-Link BMWSB')
            check(p.locator('#f-meisterpraemie a.ed-btn:not(.ed-btn--secondary)').count() == 0, L + ' Meisterprämie ohne „offizielle Stelle“')
            check('vorläufig' in p.inner_text('#f-bafoeg-studium'), L + ' Förderbetrag vorläufig gekennzeichnet')
            p.click('#check-start')
            p.check('input[name="vorhaben"][value="studium"]')
            n_vis = p.locator('#questions fieldset').count()
            check(1 <= n_vis <= 10, f'{L} Selbstcheck Studium: {n_vis} Fragen sichtbar')
            legends = names(p, '#questions legend')
            def ans(text_part, val):
                for i, lg in enumerate(legends):
                    if text_part in lg:
                        p.locator('#questions fieldset').nth(i).locator(f'input[value="{val}"]').check(); return
                raise Exception('Frage fehlt: ' + text_part)
            ans('Vollzeit', 'ja'); ans('gute Noten', 'ja'); ans('jünger als 25', 'ja'); ans('Voraussetzungen für BAB oder BAföG', 'ja')
            p.click('#check-form button[type="submit"]'); p.wait_for_timeout(200)
            r = p.inner_text('#check-result')
            passt = r.split('Könnte zu dir passen')[1].split('Unklar')[0].split('Passt nach')[0] if 'Könnte zu dir passen' in r else ''
            check('Deine Orientierung' in r and 'BAföG (Studium)' in passt, L + ' Jonas: BAföG „könnte passen“')
            check('Wohngeld' in r.split('Passt nach deinen Antworten eher nicht')[1] if 'eher nicht' in r else False, L + ' Jonas: Wohngeld eher nicht (mit Grund)')
            p.check('input[name="vorhaben"][value="fortbildung"]')
            check(p.is_visible('#more-btn') and p.locator('#questions fieldset').count() <= 8, L + ' Fortbildung: Rest progressiv')
            p.click('#more-btn')
            check(p.is_visible('#questions-more fieldset'), L + ' weitere Fragen aufklappbar')
            for h in ('bab', 'f-bab'):
                p.goto(BASE + 'foerderungen.html#' + h); p.wait_for_timeout(300)
                ok = p.evaluate("document.activeElement && document.activeElement.id") == 'f-bab'
                top = p.evaluate("document.getElementById('f-bab').getBoundingClientRect().top")
                check(ok and -5 < top < 300, f'{L} Anker #{h} (top={top:.0f})')
            p.goto(BASE + 'foerderungen.html'); p.wait_for_timeout(200)
            p.locator('#f-kindergeld .btn-merken').click(); p.wait_for_timeout(200)
            if konto == 'an':
                check(p.evaluate('window.__konto.calls')[-1] == ['merken', 'foerderung', 'kindergeld'], L + ' Merken Förderung')
            common(c, L + ' foerderungen')
            # ---------------- Navigator
            # S-017: Klassen je Schulform, Förderschule
            c.goto('navigator.html'); p.wait_for_timeout(150)
            sf_labels = names(p, '#sf-opts label')
            check(any('Förderschule' in x for x in sf_labels), L + ' S-017 Förderschule in der Liste')
            def klassen_fuer(sf):
                p.check('input[name="schulform"][value="' + sf + '"]')
                return p.eval_on_selector_all('#klasse option', 'os => os.map(o => o.value).filter(Boolean)')
            k_rs = klassen_fuer('realschule')
            check(k_rs == ['5', '6', '7', '8', '9', '10', 'fertig'], L + ' S-017 Realschule Kl. 5–10 ' + str(k_rs))
            check(klassen_fuer('gymnasium')[-2:] == ['13', 'fertig'], L + ' S-017 Gymnasium bis 13')
            check(klassen_fuer('fachoberschule') == ['11', '12', '13', 'fertig'], L + ' S-017 FOS 11–13')
            check(klassen_fuer('fachschule') == ['fertig'], L + ' S-017 Fachschule nur „fertig“')
            setk = lambda v: p.eval_on_selector('#klasse', '(s, v) => { s.value = v; }', v)
            setk('fertig'); klassen_fuer('realschule')
            check(p.input_value('#klasse') == 'fertig', L + ' S-017 passende Auswahl bleibt beim Schulformwechsel')
            klassen_fuer('fachoberschule'); setk('13'); klassen_fuer('realschule')
            check(p.input_value('#klasse') == '', L + ' S-017 unpassende Klasse wird zurückgesetzt')
            check('5 bis 10' in p.inner_text('#klasse-hint'), L + ' S-017 Hinweis Klassen')
            c.goto('navigator.html#schulform=realschule&klasse=12'); p.wait_for_timeout(150)
            check(p.is_hidden('#results') or not p.locator('#res-list .weg').count(), L + ' S-017 Realschule Kl. 12 per Link nicht übernommen')
            c.goto('navigator.html#schulform=foerderschule&klasse=9'); p.wait_for_timeout(200)
            fw = names(p, '#res-list .weg h3')
            check(fw and fw[0].startswith('Förderschule → Berufsvorbereitung') and any('Fachpraktiker' in x for x in fw), L + ' S-017 Förderschule-Wege ' + str(fw[:3]))
            c.goto('navigator.html#schulform=realschule&klasse=9')
            p.wait_for_timeout(200)
            first = names(p, '#res-list .weg h3')
            check(first and first[0].startswith('Mittlerer Schulabschluss → duale Ausbildung'), L + ' Realschule Kl. 9: erster Weg ' + (first[0] if first else '-'))
            check(not any('Master Professional' in x for x in first), L + ' DQR-7-Weg nicht unter den naheliegenden')
            body = p.inner_text('#results')
            check(body.count('beginnt ab Klasse') == 0 and body.count('Die meisten dieser Wege starten ab Klasse 10') == 1, L + ' Klassenhinweis einmal')
            check(p.locator('details.later').count() == 1, L + ' „Und danach?“ eingeklappt')
            check(p.locator('#res-terms details.begriffe').count() == 1 and 'DQR' in p.inner_text('#res-terms'), L + ' Begriffe erklärt')
            p.locator('#res-list .weg').first.locator('button').click(); p.wait_for_timeout(250)
            if konto == 'an':
                call = p.evaluate('window.__konto.calls')[-1]
                ok = call[0] == 'planSpeichern' and call[1]['weg_id'] == 'msa-ausbildung' and call[1]['auswahl']['klasse'] == '9' and len(call[1]['schritte']) >= 2 and call[1]['titel']
                check(ok, L + ' Plan speichern ' + json.dumps(call[1], ensure_ascii=False)[:120])
            else:
                check('Zum Speichern des Plans anmelden' in p.inner_text('#res-list .weg >> nth=0'), L + ' Plan ohne Anmeldung → Hinweis')
            p.goto(BASE + 'navigator.html#schulform=gymnasium&klasse=13'); p.wait_for_timeout(250)
            w = names(p, '#res-list .weg h3')
            check(any('duale Ausbildung' in x and x.startswith('Abitur') for x in w) and not any(x.startswith('Mittlerer') for x in w), L + ' Gymnasium 13: Abitur → Ausbildung, kein MSA-Weg ' + str(w))
            common(c, L + ' navigator')
            # ---------------- Vergleich
            c.goto('vergleich.html#beruf=friseur,fachinformatiker&studium=dual-informatik')
            cols = p.locator('.cmp-col')
            check(cols.count() == 3, L + ' Vergleich: 3 Spalten')
            boxes = [cols.nth(i).bounding_box() for i in range(3)]
            side = abs(boxes[0]['y'] - boxes[1]['y']) < 2
            check(side == (width >= 760), L + ' Vergleich: ' + ('nebeneinander' if side else 'untereinander'))
            t = p.inner_text('#cmp-list')
            check('vorläufig' in t and 'Mindestausbildungsvergütung' in t and 'Praxispartner' in t, L + ' Vergleich: Vergütung/vorläufig/dual')
            check(p.is_disabled('#add-suche'), L + ' Vergleich voll → Suche gesperrt')
            check(p.locator('select#add-select').count() == 0, L + ' S-017 keine lange Auswahlliste mehr')
            cols.nth(0).locator('button', has_text='Entfernen').click(); p.wait_for_timeout(100)
            check(p.evaluate('location.hash') == '#beruf=fachinformatiker&studium=dual-informatik', L + ' Fragment nach Entfernen ' + p.evaluate('location.hash'))
            # S-017: Suche mit Gruppen, Treffer per Tastatur hinzufügen
            p.fill('#add-suche', 'Betriebswirt'); p.wait_for_timeout(50)
            check(p.locator('#add-treffer button[data-wert="studium:bwl"]').count() == 1 and 'Treffer' in p.inner_text('#add-status'), L + ' S-017 Suche findet BWL')
            p.fill('#add-suche', '')
            p.check('input[name="add-art"][value="dual"]')
            werte = p.eval_on_selector_all('#add-treffer button', 'bs => bs.map(b => b.dataset.wert)')
            check(werte and all(w.startswith('studium:') for w in werte) and 'studium:bwl' not in werte, L + ' S-017 Gruppe „Duales Studium“ ' + str(werte[:3]))
            dual_drin = p.locator('#add-treffer button[data-wert="studium:dual-informatik"]')
            check(dual_drin.count() == 1 and dual_drin.is_disabled() and 'schon im Vergleich' in dual_drin.inner_text(), L + ' S-017 schon gewählt → gesperrt')
            p.check('input[name="add-art"][value="alle"]')
            p.fill('#add-suche', 'Betriebswirt'); p.press('#add-suche', 'Enter')
            check(p.evaluate('document.activeElement && document.activeElement.dataset.wert') == 'studium:bwl', L + ' S-017 Enter springt zum ersten Treffer')
            p.keyboard.press('Enter'); p.wait_for_timeout(100)
            check(p.evaluate("document.activeElement && document.activeElement.closest('#cmp-studium-bwl') !== null") and p.input_value('#add-suche') == '', L + ' S-017 Vergleich voll → Fokus auf neuen Eintrag')
            check('studium=dual-informatik,bwl' in p.evaluate('location.hash') and 'BAföG' in p.inner_text('#cmp-list'), L + ' hinzufügen Studium + BAföG-Hinweis')
            more = p.get_attribute('#cmp-more a >> nth=0', 'href')
            p.click('#cmp-more a >> nth=0'); p.wait_for_timeout(300)
            check(p.is_visible('.compare-bar') and '2 von 3' not in p.inner_text('.compare-bar') and '3 von 3' in p.inner_text('.compare-bar'), L + ' Auswahl in Berufeliste übernommen ' + more)
            c.goto('vergleich.html')
            check(p.is_visible('#cmp-empty'), L + ' Vergleich leer: Hinweis')
            p.fill('#add-suche', 'Koch'); p.press('#add-suche', 'Enter'); p.keyboard.press('Enter'); p.wait_for_timeout(100)
            check(p.evaluate('document.activeElement && document.activeElement.id') == 'add-suche' and 'beruf=koch' in p.evaluate('location.hash'), L + ' S-017 nach Hinzufügen Fokus zurück in die Suche')
            check(p.locator('select').count() == 0, L + ' S-017 Vergleich ohne <select>')
            common(c, L + ' vergleich')
            c.close()

    # ---------------- S-020: Navigator – Mehrfachauswahl Interessen (Wunsch Marcus 2026-12-07)
    def passend_zu(p):
        """je naheliegendem Weg die Zahl der Interessen in „passend zu …“ (0 = kein Treffer)"""
        return p.eval_on_selector_all('#res-list .weg', '''ws => ws.map(w => {
            const s = w.querySelector('.tl-goal .tl-sub'); const t = s ? s.textContent : '';
            return t.indexOf('passend zu') === -1 ? 0 : (t.split('„').length - 1); })''')
    def beispiele(p):
        return p.eval_on_selector_all('#res-list .weg', 'ws => ws.map(w => Array.from(w.querySelectorAll(".link-list a")).map(a => a.getAttribute("href")))')
    def gewaehlt(p):
        return p.eval_on_selector_all('input[name="bereich"]:checked', 'is => is.map(i => i.value)')
    for width in (390, 1280):
        L = f'[{width}px] S-020'
        c = Ctx(pw, width, 'an'); p = c.page
        c.goto('navigator.html')
        p.check('input[name="schulform"][value="realschule"]'); p.click('#next')
        p.select_option('#klasse', '9'); p.click('#next')
        check(p.is_visible('#step3') and p.text_content('#stepper') == 'Schritt 3 von 3', L + ' Schritt 3 sichtbar')
        check(p.evaluate("document.querySelector('#step3').tagName") == 'FIELDSET' and p.inner_text('#step3 legend') == 'Was interessiert dich?', L + ' fieldset/legend')
        n_cb = p.locator('#bereich-opts input[type="checkbox"][name="bereich"]').count()
        check(n_cb >= 5 and p.locator('#bereich-opts input[type="radio"]').count() == 0, L + f' Checkboxen statt Radios ({n_cb})')
        check(p.locator('#bereich-opts label.ed-choice > input[type="checkbox"]').count() == n_cb, L + ' jede Checkbox im <label> (ed-choice)')
        check('Mehrfachauswahl möglich' in p.inner_text('#bereich-hint') and 'bis zu 3' in p.inner_text('#bereich-hint'), L + ' Hinweis Mehrfachauswahl')
        check(p.get_attribute('#step3', 'aria-describedby') == 'bereich-hint', L + ' Hinweis per aria-describedby')
        # Tastatur: Fokus liegt auf der ersten Checkbox, Leertaste wählt, Tab geht weiter, Fokus sichtbar
        check(p.evaluate("document.activeElement && document.activeElement.name") == 'bereich', L + ' Fokus auf erster Checkbox')
        p.keyboard.press('Space')
        check(gewaehlt(p) == ['it'], L + ' Leertaste wählt „IT & Computer“ ' + str(gewaehlt(p)))
        p.keyboard.press('Tab'); p.keyboard.press('Space')
        check(gewaehlt(p) == ['it', 'technik'], L + ' Tab + Leertaste wählt das nächste ' + str(gewaehlt(p)))
        ol = p.evaluate("getComputedStyle(document.activeElement.closest('label')).outlineStyle")
        check(ol not in ('none', ''), L + ' Fokus sichtbar (outline ' + ol + ')')
        p.keyboard.press('Space')  # Technik wieder abwählen
        # Obergrenze 3 mit freundlichem Hinweis
        for v in ('handwerk', 'gesundheit'):
            p.check('input[name="bereich"][value="' + v + '"]')
        check(p.inner_text('#bereich-limit') == '', L + ' 3 gewählt → kein Hinweis')
        p.click('label[for="' + p.get_attribute('input[name="bereich"][value="handel"]', 'id') + '"]')
        check(not p.is_checked('input[name="bereich"][value="handel"]') and len(gewaehlt(p)) == 3, L + ' 4. Interesse wird nicht gewählt')
        check('bis zu 3 Interessen' in p.inner_text('#bereich-limit') and p.get_attribute('#bereich-limit', 'role') == 'status', L + ' Hinweis Obergrenze (role=status)')
        p.uncheck('input[name="bereich"][value="gesundheit"]')
        check(p.inner_text('#bereich-limit') == '', L + ' Hinweis verschwindet nach Abwahl')
        # Ergebnis mit zwei Interessen
        p.click('#next'); p.wait_for_timeout(200)
        h = p.evaluate('location.hash')
        check(h == '#schulform=realschule&klasse=9&interesse=it,handwerk', L + ' Fragment interesse=a,b ' + h)
        summ = p.inner_text('#res-summary')
        check('Interessen: IT & Computer, Handwerk & Bau' in summ, L + ' Zusammenfassung ' + summ)
        check('Wege mit Beispielen zu „IT & Computer“ oder „Handwerk & Bau“ stehen oben' in p.inner_text('#res-note'), L + ' Hinweis „A“ oder „B“')
        pz = passend_zu(p)
        check(pz and pz[0] >= 1 and pz == sorted(pz, reverse=True), L + ' sortiert nach Zahl der Treffer ' + str(pz))
        check(any(x == 2 for x in pz), L + ' mind. ein Weg passt zu beiden ' + str(pz))
        bsp = beispiele(p)
        check(all(len(b) <= 6 and len(b) == len(set(b)) for b in bsp), L + ' Beispiele ≤ 6, ohne Dubletten')
        erster = p.inner_text('#res-list .weg >> nth=0')
        check('passend zu „IT & Computer“ oder „Handwerk & Bau“' in erster and 'fachinformatiker' in ' '.join(bsp[0]), L + ' Beispiele aus beiden Interessen ' + str(bsp[0]))
        p.locator('#res-list .weg').first.locator('button').click(); p.wait_for_timeout(250)
        call = p.evaluate('window.__konto.calls')[-1]
        check(call[0] == 'planSpeichern' and call[1]['auswahl'] == {'schulform': 'realschule', 'klasse': '9', 'bereich': 'it,handwerk'}, L + ' Plan speichert IDs ' + json.dumps(call[1]['auswahl'], ensure_ascii=False))
        # „Auswahl ändern“: Formular von vorn, Wahl bleibt erhalten
        p.click('#restart'); p.click('#next'); p.click('#next')
        check(gewaehlt(p) == ['it', 'handwerk'] and p.evaluate("document.activeElement && document.activeElement.value") == 'it', L + ' Auswahl ändern: Haken bleiben, Fokus auf erstem Haken')
        common(c, L + ' Mehrfachauswahl')
        # drei Interessen: „A“, „B“ oder „C“
        c.goto('navigator.html#schulform=realschule&klasse=9&interesse=it,gesundheit,handwerk'); p.wait_for_timeout(200)
        check('zu „IT & Computer“, „Gesundheit, Soziales & Erziehung“ oder „Handwerk & Bau“ stehen oben' in p.inner_text('#res-note'), L + ' Hinweis bei 3 Interessen')
        check(p.inner_text('#res-summary').count('Interessen: ') == 1, L + ' Zusammenfassung bei 3 Interessen')
        c.goto('navigator.html#schulform=realschule&klasse=9&interesse=it,gesundheit,handwerk,handel'); p.wait_for_timeout(200)
        check(gewaehlt(p) == ['it', 'gesundheit', 'handwerk'] and p.evaluate('location.hash').endswith('interesse=it,gesundheit,handwerk'), L + ' Link mit 4 Interessen → die ersten 3')
        # alte Links (ein Wert) und gespeicherte Pläne (Name, auch mit Komma)
        for frag, erw in (('interesse=it', ['it']), ('bereich=IT', ['it']), ('bereich=IT%20%26%20Computer', ['it']),
                          ('bereich=Gesundheit%2C%20Soziales%20%26%20Erziehung', ['gesundheit']),
                          ('bereich=it%2Chandwerk', ['it', 'handwerk']), ('bereich=Natur%2C+Tiere+%26+Umwelt%2CIT+%26+Computer', ['it', 'natur']),
                          ('interesse=unbekannt', [])):
            c.goto('navigator.html#schulform=realschule&klasse=9&' + frag); p.wait_for_timeout(150)
            ok = p.is_visible('#results') and sorted(gewaehlt(p)) == sorted(erw)
            summ = p.inner_text('#res-summary')
            if len(erw) == 1:
                ok = ok and 'Interesse: ' in summ and 'Interessen:' not in summ
            if not erw:
                ok = ok and 'Interesse' not in summ and 'interesse=' not in p.evaluate('location.hash')
            check(ok, L + ' alter/gespeicherter Link ' + frag + ' → ' + str(gewaehlt(p)))
        check('passend zu „IT & Computer“' not in p.inner_text('#results'), L + ' unbekanntes Interesse ignoriert')
        # keine Auswahl: wie bisher ohne Interesse
        c.goto('navigator.html')
        p.check('input[name="schulform"][value="realschule"]'); p.click('#next')
        p.select_option('#klasse', '9'); p.click('#next'); p.click('#next'); p.wait_for_timeout(200)
        t = p.inner_text('#results')
        check(p.is_visible('#results') and p.evaluate('location.hash') == '#schulform=realschule&klasse=9', L + ' ohne Auswahl weiter ' + p.evaluate('location.hash'))
        check('Interesse' not in p.inner_text('#res-summary') and 'passend zu' not in t and 'noch keine Beispiele' not in t, L + ' ohne Auswahl: keine Interessen-Texte')
        check(names(p, '#res-list .weg h3')[0].startswith('Mittlerer Schulabschluss → duale Ausbildung'), L + ' ohne Auswahl: Reihenfolge wie bisher')
        p.locator('#res-list .weg').first.locator('button').click(); p.wait_for_timeout(250)
        check(p.evaluate('window.__konto.calls')[-1][1]['auswahl']['bereich'] is None, L + ' ohne Auswahl: Plan bereich = null')
        # keine Beispiele zu den gewählten Interessen
        c.goto('navigator.html#schulform=foerderschule&klasse=9&interesse=it,wirtschaft'); p.wait_for_timeout(200)
        check('Zu „IT & Computer“ oder „Wirtschaft & Verwaltung“ haben wir für deine Schulform noch keine Beispiele' in p.inner_text('#res-note'), L + ' Hinweis ohne Beispiele (2 Interessen)')
        check('Zu „IT & Computer“ oder „Wirtschaft & Verwaltung“ haben wir bei diesem Weg noch keine Beispiele.' in p.inner_text('#res-list .weg >> nth=0'), L + ' Karte ohne Beispiele (2 Interessen)')
        common(c, L + ' alte Links/keine Auswahl')
        if width == 390:
            c.goto('navigator.html')
            p.check('input[name="schulform"][value="realschule"]'); p.click('#next')
            p.select_option('#klasse', '9'); p.click('#next')
            for v in ('it', 'handwerk', 'gesundheit', 'natur'):
                p.locator('input[name="bereich"][value="' + v + '"]').click()
            p.keyboard.press('Shift+Tab'); p.keyboard.press('Tab')  # Fokus per Tastatur → sichtbarer Fokusrahmen
            check(c.overflow() <= 0, L + ' Schritt 3 ohne Overflow bei 390 px')
            if os.environ.get('EDUFY_TEST_SHOTS'):
                os.makedirs(os.environ['EDUFY_TEST_SHOTS'], exist_ok=True)
                p.set_viewport_size({'width': 390, 'height': 1600}); p.evaluate('window.scrollTo(0, 0)'); p.wait_for_timeout(100)
                p.screenshot(path=os.path.join(os.environ['EDUFY_TEST_SHOTS'], 'navigator-mehrfach-390.png'))
        c.close()

    # ---------------- Fehlercodes der Konto-API und echte Datei js/schueler-konto.js
    c = Ctx(pw, 390, 'an'); p = c.page
    c.goto('navigator.html#schulform=realschule&klasse=9')
    p.evaluate("window.__konto.planFehler = 'LIMIT'")
    p.locator('#res-list .weg').first.locator('button').click(); p.wait_for_timeout(200)
    t = p.inner_text('#res-list .weg >> nth=0')
    check('schon 3 Pläne' in t and 'Gespeichert' not in t, 'LIMIT beim Plan → Meldung, nicht „Gespeichert“')
    call = p.evaluate('window.__konto.calls')[-1][1]
    check(set(call['schritte'][0].keys()) == {'titel', 'erledigt', 'faellig_am', 'notiz'}, 'Plan-Schritte im API-Format ' + str(call['schritte'][0]))
    p.evaluate("window.__konto.planFehler = 'GESPERRT'")
    p.locator('#res-list .weg').nth(1).locator('button').click(); p.wait_for_timeout(200)
    check('gesperrt' in p.inner_text('#res-list .weg >> nth=1') and 'hallo@edufy.world' in p.inner_text('#res-list .weg >> nth=1'), 'GESPERRT beim Plan → Meldung')
    c.goto('berufe.html#koch'); p.wait_for_timeout(200)
    p.evaluate("window.__konto.merkFehler = 'NETZWERK'")
    p.click('.btn-merken'); p.wait_for_timeout(200)
    check('Keine Verbindung' in p.inner_text('.merken-status') and 'Merken' in p.inner_text('.btn-merken'), 'NETZWERK beim Merken → Meldung')
    common(c, 'Fehlercodes'); c.close()
    for width in (390, 1280):
        c = Ctx(pw, width, 'echt'); p = c.page
        for pg in ('berufe.html#friseur', 'studium.html#bwl', 'foerderungen.html', 'navigator.html#schulform=gymnasium&klasse=13', 'vergleich.html#beruf=koch'):
            c.goto(pg); p.wait_for_timeout(150)
            p.locator('.btn-merken, .weg button').first.click(); p.wait_for_timeout(300)
            check('anmelden oder Konto anlegen' in p.inner_text('.merken-status >> nth=0'), f'[{width}] echte schueler-konto.js ({pg}): Hinweis ohne Anmeldung')
        check(p.evaluate('typeof window.edufyKonto') == 'object', f'[{width}] echte Datei geladen')
        common(c, f'[{width}] echte Konto-Datei'); c.close()

    # ---------------- vorläufige Werte AUS (Schalter false)
    for width in (390, 1280):
        c = Ctx(pw, width, 'aus'); p = c.page
        def flip(route):
            r = route.fetch(); body = r.text().replace('const VORLAEUFIGE_WERTE_ZEIGEN = true;', 'const VORLAEUFIGE_WERTE_ZEIGEN = false;')
            route.fulfill(response=r, body=body)
        for pg in ('berufe.html', 'foerderungen.html', 'vergleich.html'):
            p.route('**/' + pg, flip)
        c.goto('berufe.html')
        check('wird noch geprüft' in p.inner_text('#list') and '(vorläufig)' not in p.inner_text('#list'), f'[{width}] aus: Karten ohne Beträge')
        p.goto(BASE + 'berufe.html#friseur'); p.wait_for_timeout(200)
        t = p.inner_text('#detail-view')
        check('623' not in t and 'Wir prüfen die Zahlen gerade' in t and 'Gesetzliches Minimum: 724' not in t, f'[{width}] aus: Detail ohne Beträge')
        c.goto('foerderungen.html')
        check('992' not in p.inner_text('#f-bafoeg-studium') and 'wird noch geprüft' in p.inner_text('#f-bafoeg-studium'), f'[{width}] aus: Förderbetrag verborgen')
        c.goto('vergleich.html#beruf=friseur')
        check('623' not in p.inner_text('#cmp-list') and 'wird noch geprüft' in p.inner_text('#cmp-list'), f'[{width}] aus: Vergleich ohne Beträge')
        common(c, f'[{width}] aus')
        c.close()

httpd.shutdown()
sys.exit(P.ende('Schüler-Inhaltsseiten'))
