"""Playwright (Python): Design „Edufy 2.0“ im Schülerkonto (D-002) – registrierung-schueler.html, dashboard-schueler.html,
eltern-freigabe.html. Prüft: Wurzelklasse/CSS, keine Hex-Werte/DM-Schriften/Emojis in den Seiten, axe (WCAG 2.1 AA) für die
ganze Seite in Hell und Dunkel, kein horizontales Scrollen bei 320/390/1280 px, Klickflächen ≥ 44 px im Inhalt,
sichtbarer Fokus, Wizard-Schrittanzeige (ed-steps inkl. Zwischenschritt Eltern), Status-Banner, Plan-Fortschritt (ed-progress).
Screenshots: $EDUFY_TEST_SHOTS/schueler-konto-design. Aufruf: python3 tests/e2e/schueler_konto_design.test.py"""
import json, os, re, sys, datetime
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lib'))
import edufy_pw as E
from playwright.sync_api import sync_playwright

STUB = E.stub('supabase-schueler.js')
CONFIG = "window.EDUFY_SUPABASE = { url: 'https://stub.supabase.co', anonKey: 'anon' };"
srv, BASE = E.server(21)
YEAR = datetime.date.today().year
P = E.Pruefer()
pruef = P.pruef
SHOTS = E.shot_dir('schueler-konto-design')
AXE_PFAD = os.path.join(E.E2E, 'node_modules', 'axe-core', 'axe.min.js')
AXE = open(AXE_PFAD, encoding='utf-8').read() if os.path.exists(AXE_PFAD) else None
SEITEN = ['registrierung-schueler.html', 'dashboard-schueler.html', 'eltern-freigabe.html']
SID = '11111111-2222-3333-4444-555555555555'
KURZINFO = "return { data: params.p_school_id === '" + SID + "' ? { gueltig: true, school_id: '" + SID + "', schulname: 'Goethe-Gymnasium', ort: 'Musterstadt' } : { gueltig: false }, error: null };"

# ---------- statisch ----------
for s in SEITEN:
    html = open(os.path.join(E.REPO, s), encoding='utf-8').read()
    ohne_shell = re.sub(r'<!-- ED-SHELL:(\w+):START.*?<!-- ED-SHELL:\1:END -->', '', html, flags=re.S)
    pruef(s + ': body.ed-root, kein ed-legacy', re.search(r'<body[^>]*class="[^"]*ed-root', html) and 'ed-legacy' not in html)
    pruef(s + ': css/edufy-konto.css nach Basis-CSS', html.find('css/edufy-konto.css') > html.find('css/edufy-base.css') > 0)
    hexe = re.findall(r'#[0-9A-Fa-f]{3,8}\b', ohne_shell)
    pruef(s + ': keine Hex-Farben', not hexe, hexe[:5])
    pruef(s + ': kein <style>-Block, keine DM-Schriften', '<style' not in ohne_shell and 'DM Sans' not in html and 'DM Serif' not in html)
    alt = re.findall(r'class="(?:[^"]*\s)?(notice|btn|btn-primary|btn-secondary|btn-danger|btn-link|site-header|footer-inner|skip|card|field)(?=[\s"])', ohne_shell)
    alt += re.findall(r"'(notice|notice-\w+|btn btn-\w+|btn-row|btn-link|badge|choice|visually-hidden)'", ohne_shell)
    pruef(s + ': keine alten Klassen', not alt, alt[:5])
    emoji = [c for c in ohne_shell if ord(c) >= 0x2600 and c not in '→']
    pruef(s + ': keine Emojis/Symbolzeichen', not emoji, emoji[:5])
css = open(os.path.join(E.REPO, 'css', 'edufy-konto.css'), encoding='utf-8').read()
pruef('edufy-konto.css: keine Hex-Farben', not re.findall(r'#[0-9A-Fa-f]{3,8}\b', css))

# ---------- Browser ----------
KONTO_WARTET = {
    'vorname': 'Lena', 'geburtsjahr': YEAR - 15, 'geburtsmonat': 3, 'klassenstufe': 9, 'schule_abgeschlossen': False,
    'schulform': 'realschule', 'schule_name': None, 'plz': None, 'status': 'wartet_auf_eltern', 'freigabe_art': None,
    'aktiviert_am': None, 'created_at': '2026-11-20T10:00:00Z', 'ab_16': False, 'kann_selbst_freigeben': False,
    'schule_zuordnung': {'schulname': 'Goethe-Gymnasium', 'ort': 'Musterstadt'},
    'eltern': {'eltern_email': 'mama@x.de', 'zustand': 'gesendet', 'mail_gesendet_am': '2026-11-28T10:00:00Z',
               'ablauf_am': '2026-12-12T10:00:00Z', 'anfragen_moeglich': 2}
}
KONTO_AKTIV = dict(KONTO_WARTET, status='aktiv', freigabe_art='eltern', aktiviert_am='2026-11-25T10:00:00Z', eltern=None)
KONTO_GELOESCHT = dict(KONTO_WARTET, schule_zuordnung=None, eltern={'eltern_email': None, 'zustand': 'adresse_geloescht', 'anfragen_moeglich': 3})
SESSION = {'user': {'id': 'u1', 'email': 'lena@x.de', 'user_metadata': {'rolle': 'schueler'}}}
TABLES = {
    'student_favorites': [
        {'id': 'f1', 'student_id': 'u1', 'typ': 'beruf', 'ref_id': 'koch', 'created_at': '2026-11-28T10:05:00Z'},
        {'id': 'f3', 'student_id': 'u1', 'typ': 'studium', 'ref_id': 'informatik', 'created_at': '2026-11-28T10:03:00Z'},
        {'id': 'f4', 'student_id': 'u1', 'typ': 'foerderung', 'ref_id': 'bafoeg', 'created_at': '2026-11-28T10:02:00Z'}],
    'student_plans': [{'id': 'p1', 'student_id': 'u1', 'titel': 'Mittlerer Schulabschluss → duale Ausbildung', 'weg_id': 'msa-ausbildung',
                       'auswahl': {'schulform': 'realschule', 'klasse': '9', 'bereich': None},
                       'schritte': [{'titel': 'Mittlerer Schulabschluss', 'erledigt': False, 'faellig_am': None, 'notiz': ''},
                                    {'titel': 'Ausbildung suchen', 'erledigt': True, 'faellig_am': '2027-02-01', 'notiz': 'Tierarzt'}],
                       'updated_at': '2026-11-28'}]
}
KIND = {'vorname': 'Lena', 'geburtsmonat': 3, 'geburtsjahr': YEAR - 15, 'klassenstufe': 9, 'schule_abgeschlossen': False,
        'schulform': 'realschule', 'schule_name': None, 'plz': None, 'email_maskiert': 'l***@x.de', 'konto_seit': '2026-11-20', 'konto_status': 'wartet_auf_eltern'}
OFFEN = {'zustand': 'offen', 'kind': KIND, 'ablauf_am': '2026-12-12T10:00:00Z', 'aktionen': {'freigeben': True, 'ablehnen': True, 'widerrufen': False, 'unbekannt': True}}


def neue_seite(browser, width, schema, stub=None):
    ctx = browser.new_context(viewport={'width': width, 'height': 900}, color_scheme=schema, is_mobile=(width < 500), has_touch=(width < 500))
    page = ctx.new_page()
    page.errors = []
    page.on('console', lambda m: page.errors.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: page.errors.append(str(e)))
    page.add_init_script('window.__STUB = ' + json.dumps(stub or {}) + ';')
    page.route('**/js/supabase-config.js', lambda r: r.fulfill(body=CONFIG, content_type='application/javascript'))
    page.route('**/js/vendor/supabase-js-2.45.4.js', lambda r: r.fulfill(body=STUB, content_type='application/javascript'))
    return ctx, page


def axe(page, label):
    if not AXE:
        return
    page.add_script_tag(content=AXE)
    v = page.evaluate('''async () => {
      const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
      return r.violations.map(v => v.id + ' (' + v.nodes.length + '): ' + v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' | '));
    }''')
    pruef(label + ': axe ohne Verstöße', not v, v)


def pruefe_layout(page, label, datei):
    ov = page.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')
    pruef(label + ': kein horizontales Scrollen', ov <= 0, ov)
    klein = page.evaluate('''() => Array.from(document.querySelectorAll('main button, main .ed-btn, main input[type=checkbox], main select, main input:not([type=checkbox])'))
      .filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden')
      .map(e => { const z = e.type === 'checkbox' ? e.closest('label') : e; const r = z.getBoundingClientRect(); return [(e.id || e.textContent || '').trim().slice(0, 25), Math.round(r.height)]; })
      .filter(x => x[1] < 44)''')
    pruef(label + ': Bedienelemente im Inhalt ≥ 44 px hoch', not klein, klein)
    schrift = page.evaluate("getComputedStyle(document.querySelector('main h1')).fontFamily + ' / ' + getComputedStyle(document.querySelector('main p')).fontFamily")
    pruef(label + ': Montserrat/Inter', 'Montserrat' in schrift and 'Inter' in schrift, schrift)
    page.screenshot(path=os.path.join(SHOTS, datei), full_page=True)


def fokus_sichtbar(page, sel, label):
    # per Tastatur fokussieren (Shift+Tab, Tab), damit :focus-visible greift
    page.focus(sel)
    page.keyboard.press('Shift+Tab')
    page.keyboard.press('Tab')
    pruef(label + ': Tab erreicht ' + sel, page.evaluate('document.activeElement && document.activeElement.matches(%s)' % json.dumps(sel)))
    o = page.evaluate("(() => { const cs = getComputedStyle(document.activeElement); return [cs.outlineStyle, parseFloat(cs.outlineWidth)]; })()")
    pruef(label + ': Fokus sichtbar ' + sel, o[0] != 'none' and o[1] >= 2, o)


with sync_playwright() as p:
    browser = E.browser(p)
    for schema in ('light', 'dark'):
        for W in (320, 390, 1280):
            t = '[%s %d] ' % (schema, W)
            # ---------- Registrierung: Schritt 1 + Fehler ----------
            ctx, page = neue_seite(browser, W, schema, {'rpc': {'fv_schule_kurzinfo': KURZINFO}})
            page.goto(BASE + 'registrierung-schueler.html#schule=' + SID)
            page.wait_for_selector('#einladung-hinweis:not([hidden])', timeout=5000)
            bg = page.evaluate("getComputedStyle(document.body).backgroundColor")
            pruef(t + 'reg: Seitenhintergrund folgt Darstellung', bg == ('rgb(8, 21, 37)' if schema == 'dark' else 'rgb(243, 245, 248)'), bg)
            cur = page.eval_on_selector_all('#wizard-steps li:not([hidden])', 'ls => ls.map(l => (l.getAttribute("aria-current") || "") + (l.classList.contains("is-done") ? "done" : ""))')
            pruef(t + 'reg: ed-steps Schritt 1 aktuell', cur == ['step', '', ''], cur)
            pruefe_layout(page, t + 'reg Schritt 1', 'reg-1-%s-%d.png' % (schema, W))
            axe(page, t + 'reg Schritt 1')
            fokus_sichtbar(page, '#vorname', t + 'reg')
            page.click('#btn-next')
            pruef(t + 'reg: Fehlerzusammenfassung + Feldfehler', page.is_visible('#error-summary') and page.is_visible('#vorname-err'))
            pruef(t + 'reg: leere Feldfehler ausgeblendet', page.is_hidden('#klassenstufe-err >> xpath=..'))
            if W != 320:
                page.screenshot(path=os.path.join(SHOTS, 'reg-1-fehler-%s-%d.png' % (schema, W)), full_page=True)
            axe(page, t + 'reg Fehler')
            # Schritt 2 mit Einladung
            page.fill('#vorname', 'Mia'); page.select_option('#geburtsmonat', '3'); page.select_option('#geburtsjahr', str(YEAR - 14))
            page.click('#btn-next')
            page.select_option('#klassenstufe', '8'); page.select_option('#schulform', 'realschule')
            cur = page.eval_on_selector_all('#wizard-steps li:not([hidden])', 'ls => ls.map(l => (l.getAttribute("aria-current") || "") + (l.classList.contains("is-done") ? "done" : ""))')
            pruef(t + 'reg: U16 zeigt Zwischenschritt-Punkt', cur == ['done', 'step', '', ''], cur)
            pruefe_layout(page, t + 'reg Schritt 2', 'reg-2-einladung-%s-%d.png' % (schema, W))
            axe(page, t + 'reg Schritt 2')
            fokus_sichtbar(page, '#schule_zuordnen', t + 'reg')
            page.click('#btn-next')
            cur = page.eval_on_selector_all('#wizard-steps li:not([hidden])', 'ls => ls.map(l => (l.getAttribute("aria-current") || "") + (l.classList.contains("is-done") ? "done" : ""))')
            pruef(t + 'reg: Eltern-Zwischenschritt aktuell', cur == ['done', 'done', 'step', ''] and page.inner_text('#progress-label').startswith('Zwischenschritt'), cur)
            pruefe_layout(page, t + 'reg Eltern', 'reg-3-eltern-%s-%d.png' % (schema, W))
            axe(page, t + 'reg Eltern')
            page.fill('#eltern_email', 'mama@x.de'); page.click('#btn-next')
            pruef(t + 'reg: Abschluss-Knopf orange', 'ed-btn--accent' in page.get_attribute('#btn-submit', 'class') and page.is_visible('#btn-submit'))
            pruefe_layout(page, t + 'reg Zugang', 'reg-4-zugang-%s-%d.png' % (schema, W))
            axe(page, t + 'reg Zugang')
            pruef(t + 'reg: keine Konsolenfehler', not page.errors, page.errors)
            ctx.close()

            # ---------- Dashboard: wartet auf Eltern (Merkliste, Plan, Schulzuordnung) ----------
            ctx, page = neue_seite(browser, W, schema, {'session': SESSION, 'tables': json.loads(json.dumps(TABLES)), 'rpc': {'get_my_student_account': {'data': KONTO_WARTET}}})
            page.goto(BASE + 'dashboard-schueler.html')
            page.wait_for_selector('.konto-plan', timeout=5000)
            page.wait_for_selector('#merkliste li', timeout=5000)
            pruef(t + 'dash: Banner wartet (warn + Symbol)', page.locator('#freigabe-box .konto-banner.ed-note--warn > svg.ed-icon').count() == 1)
            bub = page.eval_on_selector_all('#merkliste .ed-bubble', 'bs => bs.map(b => b.className)')
            pruef(t + 'dash: Merkliste mit Bereichs-Bubbles', bub == ['ed-bubble ed-bubble--ausbildung', 'ed-bubble ed-bubble--studium', 'ed-bubble ed-bubble--foerderung'], bub)
            pb = page.evaluate("(() => { const b = document.querySelector('#plaene [role=progressbar]'); return [b.getAttribute('aria-valuenow'), b.firstElementChild.style.width]; })()")
            pruef(t + 'dash: Plan-Fortschritt 50 %', pb == ['50', '50%'], pb)
            page.check('#p0s0-erledigt')
            pb = page.evaluate("document.querySelector('#plaene [role=progressbar]').getAttribute('aria-valuenow')")
            pruef(t + 'dash: Fortschritt live 100 %', pb == '100', pb)
            page.uncheck('#p0s0-erledigt')
            pruefe_layout(page, t + 'dash wartet', 'dash-wartet-%s-%d.png' % (schema, W))
            axe(page, t + 'dash wartet')
            fokus_sichtbar(page, '#btn-eltern-senden', t + 'dash')
            page.click('#p0s0-mehr')
            fokus_sichtbar(page, '#p0s0-notiz', t + 'dash')
            fokus_sichtbar(page, '#p0s1-mehr', t + 'dash Termin/Notiz')
            page.click('.konto-plan .konto-plan__aktionen .ed-btn--secondary')
            pruef(t + 'dash: Löschen-Rückfrage mit Gefahr-Knopf', page.is_visible('text=Ja, Plan löschen') and 'ed-btn--danger' in page.get_attribute('text=Ja, Plan löschen', 'class'))
            axe(page, t + 'dash Rückfrage')
            pruef(t + 'dash: keine Konsolenfehler', not page.errors, page.errors)
            ctx.close()

            # ---------- Dashboard: aktiv / adresse_geloescht / Login ----------
            for name, konto, klasse in (('aktiv', KONTO_AKTIV, 'ed-note--ok'), ('adresse-geloescht', KONTO_GELOESCHT, 'ed-note--warn')):
                ctx, page = neue_seite(browser, W, schema, {'session': SESSION, 'tables': {}, 'rpc': {'get_my_student_account': {'data': konto}}})
                page.goto(BASE + 'dashboard-schueler.html')
                page.wait_for_selector('#freigabe-box .konto-banner', timeout=5000)
                pruef(t + 'dash %s: Banner %s' % (name, klasse), klasse in page.get_attribute('#freigabe-box .konto-banner', 'class'))
                pruefe_layout(page, t + 'dash ' + name, 'dash-%s-%s-%d.png' % (name, schema, W))
                axe(page, t + 'dash ' + name)
                ctx.close()
            ctx, page = neue_seite(browser, W, schema, {})
            page.goto(BASE + 'dashboard-schueler.html')
            page.wait_for_selector('#anmelden:not([hidden])', timeout=5000)
            page.click('#btn-login')
            page.wait_for_selector('#login-error:not([hidden])')
            page.click('#btn-forgot-toggle')
            pruefe_layout(page, t + 'dash Login', 'dash-login-%s-%d.png' % (schema, W))
            axe(page, t + 'dash Login')
            ctx.close()

            # ---------- Eltern-Seite ----------
            ctx, page = neue_seite(browser, W, schema, {'rpc': {'get_parental_consent_info': {'data': OFFEN}}})
            page.goto(BASE + 'eltern-freigabe.html#token=' + 'T' * 43)
            page.wait_for_selector('#entscheiden:not([hidden])')
            groesse = page.evaluate("parseFloat(getComputedStyle(document.querySelector('#info-card p')).fontSize)")
            pruef(t + 'eltern: Fließtext ≥ 17 px', groesse >= 17, groesse)
            hoehe = page.evaluate("[document.getElementById('btn-freigeben').getBoundingClientRect().height, document.getElementById('btn-ablehnen-oeffnen').getBoundingClientRect().height]")
            pruef(t + 'eltern: Entscheidungsknöpfe groß und gleich hoch', hoehe[0] >= 50 and abs(hoehe[0] - hoehe[1]) < 1, hoehe)
            page.click('#btn-freigeben')
            pruef(t + 'eltern: Feldfehler sichtbar', page.is_visible('#eltern-name-err') and page.is_visible('#sorgeberechtigt-err'))
            page.click('#btn-ablehnen-oeffnen')
            pruefe_layout(page, t + 'eltern offen', 'eltern-offen-%s-%d.png' % (schema, W))
            axe(page, t + 'eltern offen')
            fokus_sichtbar(page, '#btn-ablehnen', t + 'eltern')
            fokus_sichtbar(page, '#sorgeberechtigt', t + 'eltern')
            if W == 1280 and schema == 'light':
                page.emulate_media(media='print')
                druck = page.evaluate("[getComputedStyle(document.getElementById('info-card')).display, getComputedStyle(document.getElementById('freigabe-form')).display, getComputedStyle(document.querySelector('.ed-header')).display]")
                pruef(t + 'eltern: Druck zeigt Info, ohne Formular/Header', druck == ['flex', 'none', 'none'], druck)
                page.pdf(path=os.path.join(SHOTS, 'eltern-druck.pdf'))
                page.emulate_media(media='screen')
            pruef(t + 'eltern: keine Konsolenfehler', not page.errors, page.errors)
            ctx.close()
    browser.close()

srv.shutdown()
sys.exit(P.ende('Schülerkonto Design (D-002)'))
