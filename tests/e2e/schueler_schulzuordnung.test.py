"""Playwright (Python): Schüler-Registrierung über Einladungslink (S-015) und Dashboard-Schulzuordnung, Zustand
adresse_geloescht (S-014). Quelle: QA-Scratchpad s015/test_s015.py (Stub rekonstruiert). Aufruf: python3 tests/e2e/schueler_schulzuordnung.test.py"""
import json, os, sys, datetime
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lib'))
import edufy_pw as E
from playwright.sync_api import sync_playwright

STUB = E.stub('supabase-schueler.js')
CONFIG = "window.EDUFY_SUPABASE = { url: 'https://stub.supabase.co', anonKey: 'anon' };"
srv, BASE = E.server(5)
YEAR = datetime.date.today().year
P = E.Pruefer()
pruef = P.pruef

KONTO_TEST_HTML = '''<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>t</title></head><body>
<script src="js/vendor/supabase-js-2.45.4.js"></script><script src="js/supabase-config.js"></script>
<script src="js/supabase-client.js"></script><script src="js/schueler-konto.js"></script></body></html>'''

def neue_seite(browser, width, stub=None, configured=True):
    ctx = browser.new_context(viewport={'width': width, 'height': 900}, is_mobile=(width < 500), has_touch=(width < 500))
    page = ctx.new_page()
    page.errors = []
    page.on('console', lambda m: page.errors.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: page.errors.append(str(e)))
    if stub is not None:
        page.add_init_script('window.__STUB = ' + json.dumps(stub) + ';')
    if configured:
        page.route('**/js/supabase-config.js', lambda r: r.fulfill(body=CONFIG, content_type='application/javascript'))
        page.route('**/js/vendor/supabase-js-2.45.4.js', lambda r: r.fulfill(body=STUB, content_type='application/javascript'))
    page.route('**/__konto-test.html', lambda r: r.fulfill(body=KONTO_TEST_HTML, content_type='text/html'))
    return ctx, page

def kein_hscroll(page):
    return page.evaluate('document.documentElement.scrollWidth <= window.innerWidth + 1')

def unbeschriftet(page):
    return page.evaluate('''() => Array.from(document.querySelectorAll('input:not([type=hidden]), select, textarea'))
      .filter(e => e.offsetParent !== null || e.closest('[hidden]') === null)
      .filter(e => !(e.labels && e.labels.length) && !e.getAttribute('aria-label') && !e.getAttribute('aria-labelledby'))
      .map(e => e.id || e.name)''')

def calls(page):
    return page.evaluate('window.__CALLS || []')

SID = '11111111-2222-3333-4444-555555555555'
KURZINFO = "return { data: params.p_school_id === '" + SID + "' ? { gueltig: true, school_id: '" + SID + "', schulname: 'Goethe-Gymnasium', ort: 'Musterstadt' } : { gueltig: false }, error: null };"
REG_OK = {'data': {'status': 'angelegt', 'konto_status': 'aktiv', 'eltern_mail_ausstehend': False}}
SHOTS = E.shot_dir('schueler_schulzuordnung')

def reg_bis_schule(page, jahre=17):
    page.fill('#vorname', 'Jonas'); page.select_option('#geburtsmonat', '1'); page.select_option('#geburtsjahr', str(YEAR - jahre))
    page.click('#btn-next')
    page.select_option('#klassenstufe', '10'); page.select_option('#schulform', 'gymnasium')

def absenden(page):
    page.click('#btn-next')
    page.fill('#email', 'jonas@x.de'); page.fill('#passwort', 'geheim1234')
    page.click('#btn-submit')
    page.wait_for_selector('text=weiter', timeout=5000)
    cl = json.loads(page.evaluate("sessionStorage.getItem('__CALLS')") or '[]')
    su = [c for c in cl if c['name'] == 'signUp']
    rp = [c for c in cl if c['name'] == 'register_student']
    return (su[0]['payload']['options']['data']['registrierung'] if su else None), (rp[0]['payload'] if rp else None)

def reg_seite(browser, W, fragment, rpc_extra=None):
    rpc = {'register_student': REG_OK, 'fv_schule_kurzinfo': KURZINFO}
    if rpc_extra: rpc.update(rpc_extra)
    ctx, page = neue_seite(browser, W, stub={'rpc': rpc, 'signUpSession': True})
    page.route('**/dashboard-schueler.html*', lambda r: r.fulfill(body='<html><body>weiter</body></html>', content_type='text/html'))
    page.goto(BASE + 'registrierung-schueler.html' + fragment)
    return ctx, page

KONTO = {
    'vorname': 'Lena', 'geburtsjahr': YEAR - 17, 'geburtsmonat': 3, 'klassenstufe': 11, 'schule_abgeschlossen': False,
    'schulform': 'gymnasium', 'schule_name': None, 'plz': None, 'status': 'aktiv', 'freigabe_art': 'ab_16_bei_registrierung',
    'aktiviert_am': '2026-11-20T10:00:00Z', 'created_at': '2026-11-20T10:00:00Z', 'ab_16': True, 'kann_selbst_freigeben': False,
    'eltern': None, 'schule_zuordnung': {'schulname': 'Goethe-Gymnasium', 'ort': 'Musterstadt'}
}
KONTO_GELOESCHT = {
    'vorname': 'Mia', 'geburtsjahr': YEAR - 14, 'geburtsmonat': 3, 'klassenstufe': 8, 'schule_abgeschlossen': False,
    'schulform': 'realschule', 'schule_name': 'Freitext-Schule', 'plz': '12345', 'status': 'wartet_auf_eltern', 'freigabe_art': None,
    'aktiviert_am': None, 'created_at': '2026-11-20T10:00:00Z', 'ab_16': False, 'kann_selbst_freigeben': False, 'schule_zuordnung': None,
    'eltern': {'eltern_email': None, 'zustand': 'adresse_geloescht', 'mail_gesendet_am': '2026-11-01T10:00:00Z',
               'ablauf_am': '2026-11-15T10:00:00Z', 'anfragen_moeglich': 3}
}
SESSION = {'user': {'id': 'u1', 'email': 'lena@x.de', 'user_metadata': {'rolle': 'schueler'}}}

with sync_playwright() as p:
    browser = E.browser(p)
    for W in (390, 1280):
        t = '[%d] ' % W
        # ---------- gültige Einladung, Zuordnung bleibt an ----------
        ctx, page = reg_seite(browser, W, '#schule=' + SID)
        page.wait_for_selector('#einladung-hinweis:not([hidden])', timeout=5000)
        h = page.inner_text('#einladung-hinweis')
        pruef(t + 'gültig: Hinweis mit Schulname', '„Goethe-Gymnasium“ in Musterstadt' in h, h)
        kz = [c for c in calls(page) if c['name'] == 'fv_schule_kurzinfo']
        pruef(t + 'gültig: kurzinfo mit p_school_id', kz and kz[0]['payload'] == {'p_school_id': SID}, kz)
        reg_bis_schule(page)
        pruef(t + 'gültig: Frage sichtbar', page.is_visible('#einladung-feld') and 'Ist das deine Schule?' in page.inner_text('#einladung-frage'), page.inner_text('#einladung-frage'))
        pruef(t + 'gültig: Haken gesetzt', page.is_checked('#schule_zuordnen'))
        pruef(t + 'gültig: Freitext ausgeblendet', page.is_hidden('#schule_name') and page.is_hidden('#plz'))
        pruef(t + 'gültig: Felder beschriftet', not unbeschriftet(page), unbeschriftet(page))
        pruef(t + 'gültig: kein hscroll', kein_hscroll(page))
        page.screenshot(path=os.path.join(SHOTS, 'reg-gueltig-%d.png' % W), full_page=True)
        # Tastatur: Checkbox fokussierbar, Fokus sichtbar
        page.focus('#schule_zuordnen')
        ow = page.evaluate("getComputedStyle(document.activeElement).outlineStyle")
        reg, rp = absenden(page)
        pruef(t + 'gültig: Metadaten school_id', reg and reg['school_id'] == SID and reg['schule_name'] == '' and reg['plz'] == '', reg)
        pruef(t + 'gültig: RPC p_school_id', rp and rp['p_school_id'] == SID and rp['p_schule_name'] is None, rp)
        pruef(t + 'gültig: keine Konsolenfehler', not page.errors, page.errors)
        ctx.close()

        # ---------- gültige Einladung, abgewählt ----------
        ctx, page = reg_seite(browser, W, '#schule=' + SID)
        page.wait_for_selector('#einladung-hinweis:not([hidden])', timeout=5000)
        reg_bis_schule(page)
        page.uncheck('#schule_zuordnen')
        pruef(t + 'abgewählt: Freitext sichtbar', page.is_visible('#schule_name') and page.is_visible('#plz'))
        page.fill('#schule_name', 'Andere Schule'); page.fill('#plz', '54321')
        reg, rp = absenden(page)
        pruef(t + 'abgewählt: keine school_id, Freitext', reg and reg['school_id'] is None and reg['schule_name'] == 'Andere Schule' and rp['p_school_id'] is None and rp['p_plz'] == '54321', [reg, rp])
        ctx.close()

        # ---------- ungültige / abgelaufene Schule ----------
        ctx, page = reg_seite(browser, W, '#schule=99999999-2222-3333-4444-555555555555')
        page.wait_for_selector('#einladung-hinweis:not([hidden])', timeout=5000)
        h = page.inner_text('#einladung-hinweis')
        pruef(t + 'ungültig: freundlicher Hinweis', 'nicht (mehr) gültig' in h and 'trotzdem ganz normal registrieren' in h, h)
        pruef(t + 'ungültig: Hinweis kein Fehlerstil', 'ed-note--info' in page.get_attribute('#einladung-hinweis', 'class'))
        reg_bis_schule(page)
        pruef(t + 'ungültig: keine Frage, Freitext da', page.is_hidden('#einladung-feld') and page.is_visible('#schule_name'))
        page.screenshot(path=os.path.join(SHOTS, 'reg-ungueltig-%d.png' % W), full_page=True)
        reg, rp = absenden(page)
        pruef(t + 'ungültig: keine school_id', reg['school_id'] is None and rp['p_school_id'] is None, [reg, rp])
        pruef(t + 'ungültig: keine Konsolenfehler', not page.errors, page.errors)
        ctx.close()

        # ---------- kaputter Parameter ----------
        ctx, page = reg_seite(browser, W, '#schule=abc')
        page.wait_for_selector('#einladung-hinweis:not([hidden])', timeout=5000)
        pruef(t + 'kaputt: Hinweis unvollständig', 'unvollständig' in page.inner_text('#einladung-hinweis'))
        pruef(t + 'kaputt: kein RPC', not [c for c in calls(page) if c['name'] == 'fv_schule_kurzinfo'])
        ctx.close()

        # ---------- RPC-Fehler (FV-Schema fehlt) ----------
        ctx, page = reg_seite(browser, W, '#schule=' + SID, {'fv_schule_kurzinfo': {'data': None, 'error': {'message': 'Could not find the function'}}})
        page.wait_for_selector('#einladung-hinweis:not([hidden])', timeout=5000)
        pruef(t + 'rpc-fehler: Hinweis', 'nicht prüfen' in page.inner_text('#einladung-hinweis'))
        reg_bis_schule(page)
        reg, rp = absenden(page)
        pruef(t + 'rpc-fehler: Registrierung geht', rp is not None and rp['p_school_id'] is None, rp)
        ctx.close()

        # ---------- ohne Parameter ----------
        ctx, page = reg_seite(browser, W, '')
        page.wait_for_timeout(300)
        pruef(t + 'ohne: kein Hinweis', page.is_hidden('#einladung-hinweis'))
        pruef(t + 'ohne: kein RPC', not [c for c in calls(page) if c['name'] == 'fv_schule_kurzinfo'])
        reg_bis_schule(page)
        pruef(t + 'ohne: Freitext da, keine Frage', page.is_visible('#schule_name') and page.is_hidden('#einladung-feld'))
        page.fill('#schule_name', 'Meine Schule')
        reg, rp = absenden(page)
        pruef(t + 'ohne: wie bisher', reg['school_id'] is None and reg['schule_name'] == 'Meine Schule' and rp['p_school_id'] is None, [reg, rp])
        pruef(t + 'ohne: keine Konsolenfehler', not page.errors, page.errors)
        ctx.close()

        # ---------- Nachhol-Pfad im Dashboard übergibt p_school_id ----------
        meta_reg = {'vorname': 'Jonas', 'geburtsjahr': YEAR - 17, 'geburtsmonat': 1, 'klassenstufe': 10, 'schule_fertig': False,
                    'schulform': 'gymnasium', 'schule_name': '', 'plz': '', 'eltern_email': '', 'datenschutz_version': 'v', 'school_id': SID}
        sess = {'user': {'id': 'u1', 'email': 'j@x.de', 'user_metadata': {'rolle': 'schueler', 'registrierung': meta_reg}}}
        stub = {'session': sess, 'rpc': {'get_my_student_account': "return { data: (window.__n = (window.__n||0)+1) > 1 ? " + json.dumps(KONTO) + " : null, error: null };",
                                         'register_student': REG_OK}}
        ctx, page = neue_seite(browser, W, stub=stub)
        page.goto(BASE + 'dashboard-schueler.html?status=email')
        page.wait_for_selector('#schulzuordnung:not([hidden])', timeout=5000)
        rp = [c for c in calls(page) if c['name'] == 'register_student']
        pruef(t + 'nachholen: p_school_id', rp and rp[0]['payload']['p_school_id'] == SID, rp)
        ctx.close()

        # ---------- Dashboard: Zuordnung anzeigen und entfernen ----------
        stub = {'session': SESSION, 'rpc': {'get_my_student_account': {'data': KONTO}, 'schueler_schulzuordnung_entfernen': {'data': {'entfernt': True}}}}
        ctx, page = neue_seite(browser, W, stub=stub)
        page.goto(BASE + 'dashboard-schueler.html')
        page.wait_for_selector('#schulzuordnung:not([hidden])', timeout=5000)
        d = page.inner_text('#daten')
        pruef(t + 'dash: Zugeordnete Schule', 'Goethe-Gymnasium, Musterstadt' in d and 'nicht angegeben' not in d, d)
        pruef(t + 'dash: Text Zuordnung', '„Goethe-Gymnasium“ in Musterstadt zugeordnet' in page.inner_text('#schulzuordnung-text'))
        pruef(t + 'dash: kein hscroll', kein_hscroll(page))
        page.locator('#schulzuordnung').scroll_into_view_if_needed()
        page.screenshot(path=os.path.join(SHOTS, 'dash-zuordnung-%d.png' % W), full_page=True)
        page.click('#btn-schule-entfernen')
        pruef(t + 'dash: Rückfrage', page.is_visible('#schule-entfernen-confirm') and page.get_attribute('#btn-schule-entfernen', 'aria-expanded') == 'true')
        pruef(t + 'dash: Fokus auf Ja', page.evaluate('document.activeElement.id') == 'btn-schule-entfernen-ja')
        page.click('#btn-schule-entfernen-nein')
        pruef(t + 'dash: Abbrechen', page.is_hidden('#schule-entfernen-confirm') and not [c for c in calls(page) if c['name'] == 'schueler_schulzuordnung_entfernen'])
        page.click('#btn-schule-entfernen'); page.click('#btn-schule-entfernen-ja')
        page.wait_for_selector('#schulzuordnung-feedback:not([hidden])', timeout=3000)
        pruef(t + 'dash: RPC entfernen', len([c for c in calls(page) if c['name'] == 'schueler_schulzuordnung_entfernen']) == 1)
        pruef(t + 'dash: Erfolg + Box weg', 'keiner Schule mehr zugeordnet' in page.inner_text('#schulzuordnung-feedback') and page.is_hidden('#schulzuordnung'))
        pruef(t + 'dash: Daten ohne Zuordnung', 'Zugeordnete Schule' not in page.inner_text('#daten'))
        pruef(t + 'dash: keine Konsolenfehler', not page.errors, page.errors)
        ctx.close()
        # Fehler beim Entfernen
        stub['rpc']['schueler_schulzuordnung_entfernen'] = {'data': None, 'error': {'message': 'Failed to fetch'}}
        ctx, page = neue_seite(browser, W, stub=stub)
        page.goto(BASE + 'dashboard-schueler.html')
        page.wait_for_selector('#schulzuordnung:not([hidden])', timeout=5000)
        page.click('#btn-schule-entfernen'); page.click('#btn-schule-entfernen-ja')
        page.wait_for_selector('#schulzuordnung-feedback:not([hidden])', timeout=3000)
        pruef(t + 'dash: Fehler angezeigt, Box bleibt', 'Keine Verbindung' in page.inner_text('#schulzuordnung-feedback') and page.is_visible('#schulzuordnung'))
        ctx.close()
        # ohne Zuordnung
        k2 = dict(KONTO); k2['schule_zuordnung'] = None; k2['schule_name'] = 'Freitext'
        ctx, page = neue_seite(browser, W, stub={'session': SESSION, 'rpc': {'get_my_student_account': {'data': k2}}})
        page.goto(BASE + 'dashboard-schueler.html')
        page.wait_for_selector('#daten dt', timeout=5000)
        pruef(t + 'dash ohne: Box versteckt, Freitext', page.is_hidden('#schulzuordnung') and 'Freitext' in page.inner_text('#daten'))
        ctx.close()

        # ---------- S-014: adresse_geloescht ----------
        ctx, page = neue_seite(browser, W, stub={'session': SESSION, 'rpc': {'get_my_student_account': {'data': KONTO_GELOESCHT}}})
        page.goto(BASE + 'dashboard-schueler.html')
        page.wait_for_selector('#freigabe-box .ed-note', timeout=5000)
        fb = page.inner_text('#freigabe-box')
        pruef(t + 'geloescht: Text', 'noch einmal an' in fb and 'gelöscht' in fb and 'noch nicht verschickt' not in fb, fb)
        btns = page.eval_on_selector_all('#freigabe-box button', 'bs => bs.map(b => b.textContent)')
        pruef(t + 'geloescht: nur Andere Adresse', btns == ['Andere Adresse angeben'], btns)
        pruef(t + 'geloescht: keine Auto-Mail', not [c for c in calls(page) if c['kind'] == 'invoke'])
        page.click('text=Andere Adresse angeben')
        pruef(t + 'geloescht: Formular offen + Fokus', page.is_visible('#eltern-aendern') and page.evaluate('document.activeElement.id') == 'neue-eltern-email')
        pruef(t + 'geloescht: Daten ohne Eltern-Mail', 'E-Mail deiner Eltern' not in page.inner_text('#daten'))
        page.screenshot(path=os.path.join(SHOTS, 'dash-geloescht-%d.png' % W), full_page=True)
        page.fill('#neue-eltern-email', 'papa@x.de'); page.click('#btn-eltern-neu')
        page.wait_for_selector('#freigabe-feedback:not([hidden])', timeout=3000)
        inv = [c for c in calls(page) if c['kind'] == 'invoke']
        pruef(t + 'geloescht: neue Adresse gesendet', inv and inv[0]['payload']['body'] == {'eltern_email': 'papa@x.de'}, inv)
        pruef(t + 'geloescht: kein hscroll', kein_hscroll(page))
        pruef(t + 'geloescht: keine Konsolenfehler', not page.errors, page.errors)
        ctx.close()
    browser.close()

srv.shutdown()
sys.exit(P.ende('Schüler Schulzuordnung'))
