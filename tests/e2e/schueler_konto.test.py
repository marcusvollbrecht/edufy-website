"""Playwright (Python): Schülerkonto – Registrierung (U16/Ü16, Plausibilität), Dashboard (Merkliste, Vergleich, Pläne, ab 16,
unbekannt, gelöscht), Eltern-Freigabe-Seite, edufyKonto-API. Quelle: QA-Scratchpad pw/test_konto.py (Stub rekonstruiert).
Aufruf: python3 tests/e2e/schueler_konto.test.py"""
import json, os, sys, datetime
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lib'))
import edufy_pw as E
from playwright.sync_api import sync_playwright

STUB = E.stub('supabase-schueler.js')
CONFIG = "window.EDUFY_SUPABASE = { url: 'https://stub.supabase.co', anonKey: 'anon' };"
srv, BASE = E.server(4)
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

KONTO_WARTET = {
    'vorname': 'Lena', 'geburtsjahr': YEAR - 15, 'geburtsmonat': 3, 'klassenstufe': 9, 'schule_abgeschlossen': False,
    'schulform': 'realschule', 'schule_name': None, 'plz': None, 'status': 'wartet_auf_eltern', 'freigabe_art': None,
    'aktiviert_am': None, 'created_at': '2026-11-20T10:00:00Z', 'ab_16': False, 'kann_selbst_freigeben': False,
    'eltern': {'eltern_email': 'mama@x.de', 'zustand': 'gesendet', 'mail_gesendet_am': '2026-11-28T10:00:00Z',
               'ablauf_am': '2026-12-12T10:00:00Z', 'anfragen_moeglich': 2}
}
SESSION = {'user': {'id': 'u1', 'email': 'lena@x.de', 'user_metadata': {'rolle': 'schueler'}}}
# created_at so gewählt, dass die Sortierung des Dashboards (neueste zuerst) koch, maurer, informatik, bafoeg ergibt
TABLES = {
    'student_profiles': [{'id': 'u1', 'vorname': 'Lena', 'status': 'wartet_auf_eltern'}],
    'student_favorites': [
        {'id': 'f1', 'student_id': 'u1', 'typ': 'beruf', 'ref_id': 'koch', 'created_at': '2026-11-28T10:05:00Z'},
        {'id': 'f2', 'student_id': 'u1', 'typ': 'beruf', 'ref_id': 'maurer', 'created_at': '2026-11-28T10:04:00Z'},
        {'id': 'f3', 'student_id': 'u1', 'typ': 'studium', 'ref_id': 'informatik', 'created_at': '2026-11-28T10:03:00Z'},
        {'id': 'f4', 'student_id': 'u1', 'typ': 'foerderung', 'ref_id': 'bafoeg', 'created_at': '2026-11-28T10:02:00Z'},
        {'id': 'fx', 'student_id': 'andere', 'typ': 'beruf', 'ref_id': 'fremd', 'created_at': '2026-11-28T10:01:00Z'}],
    'student_plans': [{'id': 'p1', 'student_id': 'u1', 'titel': 'Mittlerer Schulabschluss → duale Ausbildung', 'weg_id': 'msa-ausbildung',
                       'auswahl': {'schulform': 'realschule', 'klasse': '9', 'bereich': 'it,handwerk'},  # S-020: neue Form (IDs)
                       'schritte': [{'titel': 'Mittlerer Schulabschluss', 'erledigt': False, 'faellig_am': None, 'notiz': ''},
                                    {'titel': 'Ausbildung suchen', 'erledigt': True, 'faellig_am': '2027-02-01', 'notiz': 'Tierarzt'}],
                       'updated_at': '2026-11-28'}]
}

with sync_playwright() as p:
    browser = E.browser(p)
    for W in (390, 1280):
        t = '[%d] ' % W
        # ---------- Registrierung ohne Konfiguration ----------
        ctx, page = neue_seite(browser, W, configured=False)
        page.goto(BASE + 'registrierung-schueler.html')
        pruef(t + 'reg: Hinweis ohne Konfiguration', page.is_visible('#config-warning'))
        # S-017: erstes Feld am Handy unter 900 px, Datenschutz-Punkte eingeklappt, Login-Link
        top = page.evaluate("document.getElementById('vorname').getBoundingClientRect().top + window.scrollY")
        if W == 390:
            pruef(t + 'reg: S-017 erstes Feld unter 900 px (ohne Konfiguration)', top < 900, top)
        pruef(t + 'reg: S-017 Datenschutz-Punkte als <details> eingeklappt', page.locator('details#datenschutz-kurz:not([open])').count() == 1 and 'Was passiert mit meinen Daten?' in page.inner_text('#datenschutz-kurz summary'))
        pruef(t + 'reg: S-017 Login-Link oben', page.locator('.ed-pagehead a[href="dashboard-schueler.html#anmelden"]').count() == 1)
        pruef(t + 'reg: keine Konsolenfehler ohne Konfiguration', not page.errors, page.errors)
        ctx.close()

        # ---------- Registrierung mit Stub (U16) ----------
        ctx, page = neue_seite(browser, W, stub={'rpc': {'register_student': {'data': {'status': 'angelegt', 'eltern_mail_ausstehend': True}}}, 'signUpSession': True})
        page.goto(BASE + 'registrierung-schueler.html')
        pruef(t + 'reg: Fortschritt Start', page.inner_text('#progress-label') == 'Schritt 1 von 3: Über dich', page.inner_text('#progress-label'))
        if W == 390:
            top = page.evaluate("document.getElementById('vorname').getBoundingClientRect().top + window.scrollY")
            pruef(t + 'reg: S-017 erstes Feld unter 900 px', top < 900, top)
        pruef(t + 'reg: Erklärung Zwischenschritt', 'Zwischenschritt' in page.inner_text('#progress-hint'))
        pruef(t + 'reg: Link Kurzinfo', page.locator('a[href="datenschutz.html#kurz-fuer-schueler"]').count() >= 2)
        page.fill('#vorname', 'Lena')
        page.select_option('#geburtsmonat', '1'); page.select_option('#geburtsjahr', str(YEAR - 11))
        page.click('#btn-next')
        pruef(t + 'reg: 11 Jahre zu jung', page.is_visible('#too-young') and 'ab 12' in page.inner_text('#too-young'))
        page.select_option('#geburtsjahr', str(YEAR - 12))
        page.click('#btn-next')
        pruef(t + 'reg: 12 Jahre erlaubt', page.is_visible('[data-step="schule"]'))
        pruef(t + 'reg: Fortschritt Schritt 2', page.inner_text('#progress-label') == 'Schritt 2 von 3: Deine Schule', page.inner_text('#progress-label'))
        opts = page.eval_on_selector_all('#klassenstufe option', 'os => os.map(o => o.value)')
        pruef(t + 'reg: Option fertig', 'fertig' in opts)
        sf = page.eval_on_selector_all('#schulform option', 'os => os.map(o => o.value)')
        pruef(t + 'reg: FOS/Berufl. Gymnasium', 'fachoberschule' in sf and 'berufliches_gymnasium' in sf)
        page.select_option('#klassenstufe', '7'); page.select_option('#schulform', 'gymnasium')
        page.click('#btn-next')
        pruef(t + 'reg: Zwischenschritt Eltern', page.inner_text('#progress-label').startswith('Zwischenschritt'), page.inner_text('#progress-label'))
        eltern_txt = page.inner_text('[data-step="eltern"]')
        pruef(t + 'reg: Text Eltern reagieren nicht', 'nicht reagieren' in eltern_txt and 'nicht gelöscht' in eltern_txt)
        pruef(t + 'reg: E-SK-3 Sorgerecht', 'Sorgerecht' in eltern_txt and 'Lehnt sie ab, löschen wir dein Konto' in eltern_txt)
        page.fill('#eltern_email', 'mama@x.de')
        page.click('#btn-next')
        pruef(t + 'reg: Schritt 3 von 3', page.inner_text('#progress-label') == 'Schritt 3 von 3: Dein Zugang', page.inner_text('#progress-label'))
        ds = page.inner_text('#datenschutz-hinweis')
        pruef(t + 'reg: E-SK-3 Datenschutzhinweis', 'zuletzt angemeldet' in ds and 'Unternehmen bekommen von uns keine Daten' in ds)
        pruef(t + 'reg: Anker registrierung-schueler', page.locator('a[href="datenschutz.html#registrierung-schueler"]').count() == 1)
        pruef(t + 'reg: alle Felder beschriftet', not unbeschriftet(page), unbeschriftet(page))
        pruef(t + 'reg: kein horizontales Scrollen', kein_hscroll(page))
        page.fill('#email', 'lena@x.de'); page.fill('#passwort', 'geheim1234')
        page.click('#btn-submit')
        page.wait_for_url('**/dashboard-schueler.html?status=neu', timeout=5000)
        cl = json.loads(page.evaluate("sessionStorage.getItem('__CALLS')") or '[]')
        inv = [c for c in cl if c['kind'] == 'invoke']
        pruef(t + 'reg: U16 Eltern-Mail EU-Region', inv and inv[0]['payload'].get('region') == 'eu-central-1', inv)
        ctx.close()
        # Aufrufe prüfen (eigener Durchgang, um vor dem Redirect zu lesen)
        ctx, page = neue_seite(browser, W, stub={'rpc': {'register_student': {'data': {'status': 'angelegt', 'konto_status': 'aktiv', 'eltern_mail_ausstehend': False}}}, 'signUpSession': True})
        page.route('**/dashboard-schueler.html*', lambda r: r.fulfill(body='<html><body>weiter</body></html>', content_type='text/html'))
        page.goto(BASE + 'registrierung-schueler.html')
        page.fill('#vorname', 'Jonas'); page.select_option('#geburtsmonat', '1'); page.select_option('#geburtsjahr', str(YEAR - 18))
        page.click('#btn-next'); page.select_option('#klassenstufe', 'fertig'); page.select_option('#schulform', 'gymnasium')
        page.click('#btn-next')
        pruef(t + 'reg: Ü16 direkt Schritt 3', page.inner_text('#progress-label') == 'Schritt 3 von 3: Dein Zugang', page.inner_text('#progress-label'))
        page.fill('#email', 'jonas@x.de'); page.fill('#passwort', 'geheim1234')
        page.click('#btn-submit')
        page.wait_for_selector('text=weiter', timeout=5000)
        cl = json.loads(page.evaluate("sessionStorage.getItem('__CALLS')") or '[]')
        su = [c for c in cl if c['name'] == 'signUp']
        reg = su and su[0]['payload']['options']['data']['registrierung']
        pruef(t + 'reg: Metadaten fertig + DSH-Version', reg and reg['schule_fertig'] is True and reg['klassenstufe'] is None and reg['datenschutz_version'] == 'schueler-dsh-v1-2026-11-29' and reg['eltern_email'] == '', reg)
        rp = [c for c in cl if c['name'] == 'register_student']
        pp = rp and rp[0]['payload']
        pruef(t + 'reg: RPC-Parameter neu', pp and pp['p_schule_fertig'] is True and pp['p_klassenstufe'] is None and pp['p_datenschutz_version'] == 'schueler-dsh-v1-2026-11-29' and pp['p_eltern_email'] is None, pp)
        pruef(t + 'reg: Ü16 keine Eltern-Mail', not [c for c in cl if c['kind'] == 'invoke'])
        ctx.close()

        # ---------- Plausibilitätshinweis ----------
        ctx, page = neue_seite(browser, W, stub={})
        page.goto(BASE + 'registrierung-schueler.html')
        page.fill('#vorname', 'X'); page.select_option('#geburtsmonat', '1'); page.select_option('#geburtsjahr', str(YEAR - 17))
        page.click('#btn-next'); page.select_option('#klassenstufe', '6')
        pruef(t + 'reg: Plausibilitätshinweis Alter/Klasse', page.is_visible('#klasse-hinweis') and 'Geburtsjahr' in page.inner_text('#klasse-hinweis'))
        ctx.close()

        # ---------- Dashboard: wartet, Merkliste, Vergleich, Pläne ----------
        stub = {'session': SESSION, 'tables': json.loads(json.dumps(TABLES)), 'rpc': {'get_my_student_account': {'data': KONTO_WARTET}}}
        ctx, page = neue_seite(browser, W, stub=stub)
        page.goto(BASE + 'dashboard-schueler.html')
        page.wait_for_selector('#merkliste li', timeout=5000)
        page.wait_for_selector('.konto-plan', timeout=5000)
        fb = page.text_content('#freigabe-box')
        pruef(t + 'dash: Eltern reagieren nicht erklärt (eingeklappt)', 'nicht reagieren' in fb and 'nicht gelöscht' in fb and page.locator('#freigabe-box details.konto-banner__mehr:not([open])').count() == 1)
        # S-017: Absender und Betreff der Eltern-Mail (wie Edge Function schueler-eltern-freigabe)
        fbv = page.inner_text('#freigabe-box')
        pruef(t + 'dash: S-017 Absender + Betreff Eltern-Mail', 'hallo@edufy.world' in fbv and 'Bitte um Ihre Entscheidung: Lena möchte Edufy nutzen' in fbv, fbv)
        pruef(t + 'dash: Merkliste nur eigene (4)', page.locator('#merkliste li').count() == 4)
        hrefs = page.eval_on_selector_all('#merkliste a', 'as => as.map(a => a.getAttribute("href"))')
        pruef(t + 'dash: Förder-Link #f-', 'foerderungen.html#f-bafoeg' in hrefs, hrefs)
        pruef(t + 'dash: Vergleichs-Checkboxen nur Beruf/Studium', page.locator('.js-vergleich').count() == 3)
        href = page.get_attribute('#vergleich-link', 'href')
        pruef(t + 'dash: Vergleich-Link', href == 'vergleich.html#beruf=koch,maurer&studium=informatik', href)
        page.locator('.js-vergleich').nth(1).uncheck()
        href = page.get_attribute('#vergleich-link', 'href')
        pruef(t + 'dash: Vergleich-Link nach Abwahl', href == 'vergleich.html#beruf=koch&studium=informatik', href)
        page.locator('.js-vergleich').nth(0).uncheck()
        pruef(t + 'dash: Vergleich ab 2 Einträgen', page.is_hidden('#vergleich-link'))
        page.locator('.js-vergleich').nth(0).check()
        pruef(t + 'dash: Plan angezeigt', 'Mittlerer Schulabschluss → duale Ausbildung' in page.inner_text('#plaene') and '1 von 2 Schritten erledigt' in page.inner_text('#plaene'))
        page.check('#p0s0-erledigt')
        pruef(t + 'dash: Fortschritt live', '2 von 2 Schritten erledigt' in page.inner_text('#plan-fort-0'))
        # S-017: Termin/Notiz eingeklappt, erledigt = Haken-Badge
        pruef(t + 'dash: S-017 Termin/Notiz eingeklappt', page.is_hidden('#p0s0-datum') and page.is_hidden('#p0s0-notiz'))
        pruef(t + 'dash: S-017 Zusammenfassung zeigt Eintrag', 'Termin/Notiz' in page.inner_text('#p0s1-mehr') and 'Termin oder Notiz' in page.inner_text('#p0s0-mehr'))
        pruef(t + 'dash: S-017 Badge erledigt', page.is_visible('#p0s0-titel >> xpath=ancestor::div[contains(@class,"konto-schritt-zeile")][1]//span[contains(@class,"konto-badge-erledigt")]'))
        page.uncheck('#p0s0-erledigt')
        pruef(t + 'dash: S-017 Badge weg nach Abhaken', page.is_hidden('#p0s0-titel >> xpath=ancestor::div[contains(@class,"konto-schritt-zeile")][1]//span[contains(@class,"konto-badge-erledigt")]'))
        page.check('#p0s0-erledigt')
        page.click('#p0s0-mehr')
        page.fill('#p0s0-datum', '2027-06-30')
        page.fill('#p0s0-notiz', 'x' * 300)
        pruef(t + 'dash: Notiz max 280', len(page.input_value('#p0s0-notiz')) == 280)
        page.fill('#p0s0-notiz', 'MSA schaffen')
        page.click('.konto-plan button[type=submit]')
        page.wait_for_selector('.konto-plan .ed-note--ok', timeout=3000)
        upd = [c for c in calls(page) if c['name'] == 'student_plans.update']
        sch = upd and upd[-1]['payload']['payload']['schritte']
        pruef(t + 'dash: Plan speichern sendet Schritte', sch == [{'titel': 'Mittlerer Schulabschluss', 'erledigt': True, 'faellig_am': '2027-06-30', 'notiz': 'MSA schaffen'},
                                                       {'titel': 'Ausbildung suchen', 'erledigt': True, 'faellig_am': '2027-02-01', 'notiz': 'Tierarzt'}], sch)
        nav = page.get_attribute('.konto-plan a.ed-btn--ghost', 'href')
        pruef(t + 'dash: Navigator-Link', nav == 'navigator.html#schulform=realschule&klasse=9&bereich=it%2Chandwerk', nav)
        meta = page.inner_text('.konto-plan__meta')
        pruef(t + 'dash: S-020 Interessen-IDs als Namen', 'Interessen: IT & Computer, Handwerk & Bau' in meta, meta)
        pruef(t + 'dash: alle Felder beschriftet', not unbeschriftet(page), unbeschriftet(page))
        pruef(t + 'dash: kein horizontales Scrollen', kein_hscroll(page))
        page.click('.konto-plan .konto-plan__aktionen .ed-btn--secondary')
        page.click('text=Ja, Plan löschen')
        page.wait_for_selector('#plaene-leer:not([hidden])', timeout=3000)
        pruef(t + 'dash: Plan gelöscht', 'gelöscht' in page.inner_text('#plaene-status'))
        lo = page.inner_text('#h-loeschen >> xpath=..')
        pruef(t + 'dash: Löschtext Nachweis', 'Nachweis' in lo and 'löschen wir sofort alles' not in lo)
        pruef(t + 'dash: Kurzinfo verlinkt', page.locator('a[href="datenschutz.html#kurz-fuer-schueler"]').count() == 1)
        page.click('#merkliste li:nth-child(1) .ed-btn--ghost')
        page.wait_for_function('document.querySelectorAll("#merkliste li").length === 3')
        pruef(t + 'dash: Merkliste entfernen', True)
        pruef(t + 'dash: keine Konsolenfehler', not page.errors, page.errors)
        ctx.close()

        # ---------- Dashboard: 16 geworden ----------
        k16 = dict(KONTO_WARTET); k16.update({'status': 'aktiv', 'freigabe_art': 'selbst_ab_16', 'ab_16': True, 'eltern': None})
        ctx, page = neue_seite(browser, W, stub={'session': SESSION, 'tables': {}, 'rpc': {'get_my_student_account': {'data': k16}}})
        page.goto(BASE + 'dashboard-schueler.html')
        page.wait_for_selector('#freigabe-box .ed-note--ok')
        pruef(t + 'dash: ab 16 Text', 'ab jetzt entscheidest du selbst' in page.inner_text('#freigabe-box'))
        pruef(t + 'dash: Kontaktfunktion E-SK-4', 'erst nachdem deine Eltern auch dafür zugestimmt haben' in page.inner_text('#freigabe-box'))
        ctx.close()

        # ---------- Dashboard: unbekannt ----------
        ku = json.loads(json.dumps(KONTO_WARTET)); ku['eltern'].update({'zustand': 'unbekannt', 'eltern_email': None})
        ctx, page = neue_seite(browser, W, stub={'session': SESSION, 'tables': {}, 'rpc': {'get_my_student_account': {'data': ku}}, 'invoke': {'errorCode': 'EDUFY:ELTERN_EMAIL_GESPERRT'}})
        page.goto(BASE + 'dashboard-schueler.html')
        page.wait_for_selector('#freigabe-box .ed-note--warn')
        pruef(t + 'dash: unbekannt nur neue Adresse', page.locator('#btn-eltern-senden').count() == 0 and page.locator('text=Richtige Adresse angeben').count() == 1)
        page.click('text=Richtige Adresse angeben'); page.fill('#neue-eltern-email', 'papa-m@x.de'); page.click('#btn-eltern-neu')
        page.wait_for_selector('#freigabe-feedback.ed-note--bad')
        pruef(t + 'dash: Sperrliste übersetzt', 'kennt' in page.inner_text('#freigabe-feedback'))
        inv = [c for c in calls(page) if c['kind'] == 'invoke']
        pruef(t + 'dash: invoke mit Region EU', inv and inv[-1]['payload'].get('region') == 'eu-central-1')
        ctx.close()

        # ---------- Dashboard: Konto von Eltern gelöscht ----------
        ctx, page = neue_seite(browser, W, stub={'session': SESSION, 'tables': {}, 'userGone': True, 'rpc': {'get_my_student_account': {'data': None}}})
        page.goto(BASE + 'dashboard-schueler.html')
        page.wait_for_function('document.getElementById("title").textContent.indexOf("nicht mehr") !== -1', timeout=3000)
        pruef(t + 'dash: gelöschtes Konto erklärt', 'Eltern' in page.inner_text('#status'))
        ctx.close()

        # ---------- Eltern-Seite ----------
        kind = {'vorname': 'Lena', 'geburtsmonat': 3, 'geburtsjahr': YEAR - 15, 'klassenstufe': 9, 'schule_abgeschlossen': False,
                'schulform': 'realschule', 'schule_name': None, 'plz': None, 'email_maskiert': 'l***@x.de', 'konto_seit': '2026-11-20', 'konto_status': 'wartet_auf_eltern'}
        offen = {'zustand': 'offen', 'kind': kind, 'ablauf_am': '2026-12-12T10:00:00Z', 'aktionen': {'freigeben': True, 'ablehnen': True, 'widerrufen': False, 'unbekannt': True}}
        ctx, page = neue_seite(browser, W, stub={'rpc': {'get_parental_consent_info': {'data': offen}}, 'invoke': {'data': {'ok': True, 'zustand': 'konto_geloescht', 'art': 'ablehnung', 'kind_informiert': True}}})
        page.goto(BASE + 'eltern-freigabe.html#token=' + 'T' * 43)
        page.wait_for_selector('#entscheiden:not([hidden])')
        info = page.inner_text('#info-card')
        pruef(t + 'eltern: M-3 nur Konto', 'fragen wir Sie gesondert' in info and 'später auch selbst Kontakt' not in info)
        pruef(t + 'eltern: M-4 ab 16 vorab', 'Ab 16 Jahren' in info and 'gilt dann nicht mehr' in info)
        pruef(t + 'eltern: Art. 14 / Widerruf per Mail', 'hallo@edufy.world' in info and 'dritten Kalenderjahres' in info and 'Verantwortlich' in info)
        pruef(t + 'eltern: keine 30-Tage-Löschung', '30 Tagen' not in page.content())
        pruef(t + 'eltern: Anker eltern-freigabe', page.locator('a[href="datenschutz.html#eltern-freigabe"]').count() == 1)
        pruef(t + 'eltern: Ich kenne dieses Kind nicht sichtbar', page.is_visible('#btn-unbekannt'))
        pruef(t + 'eltern: alle Felder beschriftet', not unbeschriftet(page), unbeschriftet(page))
        pruef(t + 'eltern: kein horizontales Scrollen', kein_hscroll(page))
        page.click('#btn-ablehnen-oeffnen')
        pruef(t + 'eltern: Ablehnen = Löschen erklärt', 'löschen wir das Konto' in page.inner_text('#ablehnen') and 'Nachricht' in page.inner_text('#ablehnen'))
        page.click('#btn-ablehnen')
        page.wait_for_selector('#status.ed-note--ok')
        inv = [c for c in calls(page) if c['kind'] == 'invoke']
        pruef(t + 'eltern: Ablehnung über Edge Function', inv and inv[-1]['payload']['body'] == {'aktion': 'eltern_entscheidung', 'token': 'T' * 43}, inv and inv[-1]['payload'])
        pruef(t + 'eltern: Erfolgstext', 'gelöscht' in page.inner_text('#status') and 'informiert' in page.inner_text('#status'))
        pruef(t + 'eltern: keine RPC revoke', not [c for c in calls(page) if c['name'] == 'revoke_parental_consent'])
        pruef(t + 'eltern: keine Konsolenfehler', not page.errors, page.errors)
        ctx.close()

        # Freigeben mit Version
        ctx, page = neue_seite(browser, W, stub={'rpc': {'get_parental_consent_info': {'data': offen}, 'confirm_parental_consent': {'data': {'zustand': 'bestaetigt', 'vorname': 'Lena'}}}})
        page.goto(BASE + 'eltern-freigabe.html#token=' + 'T' * 43)
        page.wait_for_selector('#entscheiden:not([hidden])')
        page.fill('#eltern-name', 'Maria Muster'); page.check('#sorgeberechtigt'); page.click('#btn-freigeben')
        page.wait_for_timeout(300)
        cf = [c for c in calls(page) if c['name'] == 'confirm_parental_consent']
        pruef(t + 'eltern: Textversion v2', cf and cf[0]['payload']['p_text_version'] == 'eltern-freigabe-v2-2026-11-29')
        ctx.close()

        # ab 16
        ctx, page = neue_seite(browser, W, stub={'rpc': {'get_parental_consent_info': {'data': {'zustand': 'ab_16', 'kind': None, 'aktionen': {'freigeben': False, 'ablehnen': False, 'widerrufen': False, 'unbekannt': False}}}}})
        page.goto(BASE + 'eltern-freigabe.html#token=' + 'T' * 43)
        page.wait_for_selector('#status.ed-note--info')
        pruef(t + 'eltern: ab 16 Text', 'inzwischen 16' in page.inner_text('#status') and page.is_hidden('#entscheiden') and page.is_hidden('#ablehnen') and page.is_hidden('#unbekannt'))
        ctx.close()

        # ersetzt → nur „Ich kenne dieses Kind nicht“
        ctx, page = neue_seite(browser, W, stub={'rpc': {'get_parental_consent_info': {'data': {'zustand': 'ersetzt', 'kind': None, 'aktionen': {'freigeben': False, 'ablehnen': False, 'widerrufen': False, 'unbekannt': True}}}, 'parental_consent_unbekannt': {'data': {'zustand': 'unbekannt'}}}})
        page.goto(BASE + 'eltern-freigabe.html#token=' + 'T' * 43)
        page.wait_for_selector('#unbekannt:not([hidden])')
        pruef(t + 'eltern: ersetzt nur unbekannt', page.is_hidden('#ablehnen') and page.is_hidden('#entscheiden') and page.is_hidden('#kind-card'))
        page.click('#btn-unbekannt')
        page.wait_for_selector('#status.ed-note--ok')
        pruef(t + 'eltern: unbekannt bestätigt', 'gelöscht' in page.inner_text('#status'))
        ctx.close()

        # Widerruf, Edge Function ohne Mail-Konfiguration
        best = {'zustand': 'bestaetigt', 'kind': kind, 'bestaetigt_am': '2026-11-25', 'aktionen': {'freigeben': False, 'ablehnen': False, 'widerrufen': True, 'unbekannt': False}}
        ctx, page = neue_seite(browser, W, stub={'rpc': {'get_parental_consent_info': {'data': best}}, 'invoke': {'errorCode': 'EDUFY:MAIL_NICHT_KONFIGURIERT'}})
        page.goto(BASE + 'eltern-freigabe.html#token=' + 'T' * 43)
        page.wait_for_selector('#ablehnen:not([hidden])')
        pruef(t + 'eltern: Widerruf = Löschung', 'Widerrufen und Konto löschen' == page.inner_text('#btn-ablehnen'))
        page.click('#btn-ablehnen')
        page.wait_for_selector('#ablehnen-error:not([hidden])')
        pruef(t + 'eltern: ohne Mailversand keine Löschung, Hinweis', 'technisch nicht möglich' in page.inner_text('#ablehnen-error'))
        ctx.close()

    # ---------- edufyKonto-API ----------
    ctx, page = neue_seite(browser, 1280, configured=False)
    page.goto(BASE + '__konto-test.html')
    r = page.evaluate('''async () => { const r = await window.edufyKonto.ready; const m = await window.edufyKonto.merken('beruf','koch');
        const l = await window.edufyKonto.liste(); const g = await window.edufyKonto.istGemerkt('beruf','koch');
        const p = await window.edufyKonto.planSpeichern({titel:'x', weg_id:'a', auswahl:{}, schritte:[]}); return [r, m, l, g, p]; }''')
    pruef('api: ohne Konfiguration', r == [{'angemeldet': False}, {'ok': False, 'fehler': 'NICHT_ANGEMELDET'}, [], False, {'ok': False, 'fehler': 'NICHT_ANGEMELDET'}], r)
    pruef('api: ohne Konfiguration keine Konsolenfehler', not page.errors, page.errors)
    ctx.close()

    ctx, page = neue_seite(browser, 1280, stub={})
    page.goto(BASE + '__konto-test.html')
    r = page.evaluate('''async () => [await window.edufyKonto.ready, await window.edufyKonto.merken('beruf','koch'), await window.edufyKonto.entfernen('beruf','koch')]''')
    pruef('api: ohne Login', r == [{'angemeldet': False}, {'ok': False, 'fehler': 'NICHT_ANGEMELDET'}, {'ok': False, 'fehler': 'NICHT_ANGEMELDET'}], r)
    ctx.close()

    ctx, page = neue_seite(browser, 1280, stub={'session': SESSION, 'tables': json.loads(json.dumps(TABLES))})
    page.goto(BASE + '__konto-test.html')
    r = page.evaluate('''async () => {
      const K = window.edufyKonto, out = {};
      out.ready = await K.ready;
      out.liste1 = await K.liste();
      out.gem1 = await K.istGemerkt('foerderung', 'bafoeg');
      out.merk = await K.merken('studium', 'medizin');
      out.merkDoppelt = await K.merken('studium', 'medizin');
      out.gem2 = await K.istGemerkt('studium', 'medizin');
      out.ungueltig = await K.merken('kurs', 'x');
      out.ungueltig2 = await K.merken('beruf', 'Koch Ä');
      out.weg = await K.entfernen('beruf', 'koch');
      out.gem3 = await K.istGemerkt('beruf', 'koch');
      out.plan1 = await K.planSpeichern({ titel: 'Abitur → Studium', weg_id: 'abi-studium--gymnasium', auswahl: { schulform: 'gymnasium', klasse: '12', bereich: 'IT' },
                     schritte: [{ titel: 'Abitur', erledigt: false, faellig_am: '2028-06-30', notiz: '' }, { titel: 'Bewerben', erledigt: 'ja' }] });
      out.planNotiz = await K.planSpeichern({ titel: 'X', weg_id: 'a', auswahl: {}, schritte: [{ titel: 'a', erledigt: false, notiz: 'x'.repeat(281) }] });
      out.planDatum = await K.planSpeichern({ titel: 'X', weg_id: 'a', auswahl: {}, schritte: [{ titel: 'a', erledigt: false, faellig_am: '2027-02-30' }] });
      out.plan2 = await K.planSpeichern({ titel: 'B', weg_id: 'b', auswahl: {}, schritte: [] });
      out.plan3 = await K.planSpeichern({ titel: 'C', weg_id: 'c', auswahl: {}, schritte: [] });
      out.liste2 = await K.liste();
      return out; }''')
    pruef('api: ready angemeldet', r['ready'] == {'angemeldet': True, 'status': 'wartet_auf_eltern', 'vorname': 'Lena'}, r['ready'])
    pruef('api: liste nur eigene', len(r['liste1']) == 4 and all(set(x.keys()) == {'typ', 'ref_id'} for x in r['liste1']), r['liste1'])
    pruef('api: istGemerkt', r['gem1'] is True and r['gem2'] is True and r['gem3'] is False)
    pruef('api: merken/doppelt ok', r['merk'] == {'ok': True} and r['merkDoppelt'] == {'ok': True})
    pruef('api: ungültig', r['ungueltig'] == {'ok': False, 'fehler': 'UNGUELTIG'} and r['ungueltig2'] == {'ok': False, 'fehler': 'UNGUELTIG'})
    pruef('api: entfernen', r['weg'] == {'ok': True})
    pruef('api: planSpeichern', r['plan1'].get('ok') is True and bool(r['plan1'].get('id')), r['plan1'])
    pruef('api: Plan Notiz 281 / Datum', r['planNotiz'] == {'ok': False, 'fehler': 'UNGUELTIG'} and r['planDatum'] == {'ok': False, 'fehler': 'UNGUELTIG'})
    pruef('api: Limit 3 Pläne', r['plan2'].get('ok') is True and r['plan3'] == {'ok': False, 'fehler': 'LIMIT'}, [r['plan2'], r['plan3']])
    ins = [c for c in calls(page) if c['name'] == 'student_plans.insert'][0]['payload']['payload']
    pruef('api: Plan normalisiert', ins['schritte'][1] == {'titel': 'Bewerben', 'erledigt': False, 'faellig_am': None, 'notiz': ''} and ins['auswahl'] == {'schulform': 'gymnasium', 'klasse': '12', 'bereich': 'IT'}, ins)
    pruef('api: liste aktualisiert', {'typ': 'studium', 'ref_id': 'medizin'} in r['liste2'] and {'typ': 'beruf', 'ref_id': 'koch'} not in r['liste2'])
    pruef('api: keine Konsolenfehler', not page.errors, page.errors)
    ctx.close()
    browser.close()

srv.shutdown()
sys.exit(P.ende('Schülerkonto'))
