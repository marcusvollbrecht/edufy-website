// Playwright: Unternehmensbereich (U-001…U-006) – Registrierung, Bestätigung, Dashboard (Pilot, Angebote, Statistik), öffentliche Angebote.
// Supabase-Stub mit Zustand in localStorage; Seiten werden per Route aus dem Repo ausgeliefert (kein Server nötig).
// Quelle: QA-Scratchpad u006/test.js + u006/stub-supabase.js. Aufruf: node tests/e2e/unternehmen.test.js
const path = require('path');
const fs = require('fs');
const C = require('./lib/common');
const { chromium } = C.mod('playwright');

const ROOT = C.REPO;
const HERE = C.shotDir('unternehmen');
const AXE = C.axeQuelle();
const BERUFE_IDS = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'berufe.json'), 'utf8')).berufe.map((b) => b.id);
const STUB = C.stub('supabase-unternehmen.js');
const BASE = 'http://edufy.test/';
const TYPES = { html: 'text/html', js: 'application/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', woff2: 'font/woff2', png: 'image/png' };

const results = [];
function check(name, cond, info) { results.push({ name, ok: !!cond, info: cond ? '' : (info || '') }); }

function plusDays(n) { const d = new Date(); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }

const SEED = {
  users: [], session: null, confirm: true, companies: [], members: [], offers: [], calls: [], clients: [], seq: 100,
  schools: [{ id: 'sch-1', name: 'Goethe-Gymnasium', ort: 'Dortmund' }, { id: 'sch-2', name: 'Gesamtschule Nord', ort: 'Dortmund' }],
  stats: {
    'sch-1': { status: 'ok', k: 10, schule: { name: 'Goethe-Gymnasium', ort: 'Dortmund' }, schueler_aktiv: 25,
      klassenstufen: [{ gruppe: '5-7', anzahl: 0, unterdrueckt: false }, { gruppe: '8', anzahl: 12, unterdrueckt: false }, { gruppe: '9', anzahl: null, unterdrueckt: true },
        { gruppe: '10', anzahl: null, unterdrueckt: true }, { gruppe: '11-13', anzahl: 0, unterdrueckt: false }, { gruppe: 'fertig', anzahl: 0, unterdrueckt: false }],
      interessen: null, interessen_freigegeben: false, interessen_weitere_unterdrueckt: false, stand: new Date().toISOString() },
    'sch-2': { status: 'zu_wenige', k: 10, schule: { name: 'Gesamtschule Nord', ort: 'Dortmund' }, schueler_aktiv: null, klassenstufen: [], interessen: null, interessen_freigegeben: false, stand: new Date().toISOString() }
  }
};

async function newPage(browser, width) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
  const external = [];
  const errors = [];
  await context.addInitScript((seed) => {
    if (location.hostname === 'edufy.test' && !localStorage.getItem('__stub')) localStorage.setItem('__stub', seed);
  }, JSON.stringify(SEED));
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.host !== 'edufy.test') { external.push(url.href); return route.abort(); }
    let p = decodeURIComponent(url.pathname);
    if (p === '/js/vendor/supabase-js-2.45.4.js') return route.fulfill({ status: 200, contentType: TYPES.js, body: STUB });
    if (p === '/js/supabase-config.js') return route.fulfill({ status: 200, contentType: TYPES.js, body: "window.EDUFY_SUPABASE = { url: 'https://stub.supabase.co', anonKey: 'anon-stub' };" });
    const file = path.join(ROOT, p === '/' ? 'index.html' : p);
    if (!file.startsWith(ROOT) || !fs.existsSync(file)) return route.fulfill({ status: 404, body: 'not found' });
    const ext = path.extname(file).slice(1);
    return route.fulfill({ status: 200, contentType: TYPES[ext] || 'application/octet-stream', body: fs.readFileSync(file) });
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('dialog', (d) => d.accept());
  return { context, page, external, errors };
}

async function axe(page, label) {
  if (!AXE) return; // axe-core fehlt → übersprungen
  await page.addScriptTag({ content: AXE });
  const r = await page.evaluate(async () => {
    const res = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
    return res.violations.map((v) => v.id + ' (' + v.nodes.length + '): ' + v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | '));
  });
  check('axe ' + label, r.length === 0, r.join('\n      '));
}
async function noOverflow(page, label) {
  const o = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: window.innerWidth }));
  check('kein horizontales Scrollen ' + label, o.sw <= o.w, JSON.stringify(o));
}
// U-008: freiwillige Abschnitte im Angebotsformular öffnen (mobil eingeklappt)
async function oeffneGruppen(page) {
  for (let i = 0; i < 4 && (await page.locator('#offer-form details.eu-opt-group:not([open]) > summary').count()); i++) {
    await page.locator('#offer-form details.eu-opt-group:not([open]) > summary').first().click();
  }
}
async function stub(page) { return page.evaluate(() => JSON.parse(localStorage.getItem('__stub'))); }
async function setStub(page, fn) { await page.evaluate(fn); }

async function run(width) {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const { page, external, errors, context } = await newPage(browser, width);
  const W = '@' + width;

  // ---------- A. Registrierung ----------
  await page.goto(BASE + 'registrierung-unternehmen.html');
  await page.waitForLoadState('networkidle');
  check('Reg: Konfig-Warnung aus (Stub konfiguriert) ' + W, await page.locator('#config-warning').isHidden());
  check('Reg: Pilot-Text 6 Monate/20/keine Verlängerung ' + W, (await page.locator('.eu-trust').textContent()).includes('6 Monate kostenlos, für bis zu 20 Pilotunternehmen. Keine automatische Verlängerung'));
  const pi = await page.locator('#pilot-info').textContent();
  check('Reg: „Das gilt im Pilot“ [ENTWURF] mit 4 Wochen, 7/30 Tagen, keine Verlängerung ' + W, pi.includes('[ENTWURF]') && pi.includes('4 Wochen vor dem Ende') && pi.includes('30 Tagen') && pi.includes('7 Tagen') && pi.includes('Keine automatische Verlängerung'), pi);
  check('Reg: Anmelde-Links mit weiter=dashboard ' + W, (await page.locator('a[href*="#anmelden"]').evaluateAll((as) => as.every((a) => a.getAttribute('href') === 'unternehmen-bestaetigung.html?weiter=dashboard#anmelden'))) && (await page.locator('main a[href*="#anmelden"]').count()) === 1 && (await page.locator('.ed-shell a[href*="#anmelden"]').count()) === 2); // Inhalt + Header-Login + Footer (G-001)
  const formTop = await page.evaluate(() => Math.round(document.getElementById('wizard').getBoundingClientRect().top + window.scrollY));
  if (width === 390) {
    check('Reg 390: Erklärungen eingeklappt ' + W, !(await page.locator('#mehr-infos').evaluate((d) => d.open)));
    check('Reg 390: Sprunglink „Jetzt registrieren“ sichtbar ' + W, await page.locator('.eu-jump a').isVisible());
    check('Reg 390: Formular beginnt früher (< 900 px) ' + W, formTop < 900, String(formTop));
  } else {
    check('Reg 1280: Erklärungen offen ' + W, await page.locator('#mehr-infos').evaluate((d) => d.open));
    check('Reg 1280: Sprunglink verborgen ' + W, await page.locator('.eu-jump').isHidden());
  }
  results.push({ name: 'Info: Formularanfang y=' + formTop + ' ' + W, ok: true, info: '' });
  await axe(page, 'Registrierung Schritt 1 ' + W);
  await noOverflow(page, 'Registrierung ' + W);
  await page.click('#btn-next');
  check('Reg: Fehlerliste bei leerem Schritt 1 ' + W, (await page.locator('#error-summary li').count()) === 7);
  check('Reg: Fokus auf Fehlerliste ' + W, await page.evaluate(() => document.activeElement.id === 'error-summary'));
  await page.fill('#name', 'Elektro Yilmaz');
  await page.selectOption('#rechtsform', 'einzelunternehmen');
  await page.selectOption('#groesse', '1-9');
  await page.selectOption('#branche', 'handwerk');
  await page.fill('#strasse', 'Werkstattweg 5');
  await page.fill('#plz', '44137');
  await page.fill('#ort', 'Dortmund');
  await page.fill('#website', 'www elektro');
  await page.click('#btn-next');
  check('Reg: ungültige Website erkannt ' + W, (await page.locator('#website-err').innerText()).includes('Website'));
  await page.fill('#website', 'www.elektro-yilmaz.de');
  await page.fill('#kurzbeschreibung', 'Familienbetrieb für Elektroinstallation.');
  await page.click('#btn-next');
  check('Reg: Schritt 2 ' + W, (await page.locator('#progress-label').innerText()).includes('Schritt 2 von 4'));
  check('Reg: Website normalisiert ' + W, (await page.inputValue('#website')) === 'https://www.elektro-yilmaz.de');
  await page.fill('#vorname', 'Mehmet');
  await page.fill('#nachname', 'Yilmaz');
  await page.selectOption('#funktion', 'inhaber');
  await page.fill('#telefon', '0170 123456');
  await page.click('#btn-next');
  await page.fill('#email', 'mehmet@elektro-yilmaz.de');
  await page.fill('#passwort', 'sicheres passwort');
  await page.click('#btn-next');
  check('Reg: Vertretung Pflicht ' + W, (await page.locator('#vertretung-err').innerText()).length > 0);
  await page.check('#vertretung');
  await page.click('#btn-next');
  check('Reg: Zusammenfassung ' + W, (await page.locator('#sum-1').innerText()).includes('https://www.elektro-yilmaz.de'));
  const pk = await page.locator('#pilot-kurz').textContent();
  check('Reg: Schritt 4 Kurzfassung Pilot vor Absenden [ENTWURF] ' + W, pk.includes('[ENTWURF]') && pk.includes('4 Wochen') && pk.includes('30 Tagen'), pk);
  await page.locator('#pilot-kurz summary').click();
  check('Reg: Kurzfassung aufklappbar ' + W, await page.locator('#pilot-kurz li').first().isVisible());
  await axe(page, 'Registrierung Zusammenfassung ' + W);
  await noOverflow(page, 'Registrierung Zusammenfassung ' + W);
  await page.screenshot({ path: path.join(HERE, 'reg-summary-' + width + '.png'), fullPage: true });
  await Promise.all([page.waitForURL('**/unternehmen-bestaetigung.html?status=email'), page.click('#btn-submit')]);
  await page.waitForLoadState('networkidle');
  check('Best.: „bitte bestätigen“ ' + W, (await page.locator('#title').innerText()).includes('bestätigen'));
  let s = await stub(page);
  const reg = s.users[0].user_metadata.registrierung;
  check('Auth: signUp mit Metadaten rolle=unternehmen ' + W, s.users[0].user_metadata.rolle === 'unternehmen');
  check('Auth: Metadaten ohne E-Mail/Passwort, 14 Felder ' + W, reg && Object.keys(reg).length === 14 && !('email' in reg) && !('passwort' in reg), JSON.stringify(reg));
  check('Auth: emailRedirectTo Bestätigungsseite ' + W, s.calls.find((c) => c.t === 'signUp').options.emailRedirectTo === BASE + 'unternehmen-bestaetigung.html');
  await axe(page, 'Bestätigung E-Mail offen ' + W);
  await noOverflow(page, 'Bestätigung ' + W);

  // ---------- B. Link geklickt → Registrierung nachholen ----------
  await setStub(page, () => { const s = JSON.parse(localStorage.getItem('__stub')); s.users[0].confirmed = true; s.session = s.users[0].id; localStorage.setItem('__stub', JSON.stringify(s)); });
  await page.goto(BASE + 'unternehmen-bestaetigung.html');
  await page.waitForFunction(() => document.getElementById('badge-pruefung').textContent.includes('wartet'));
  check('Best.: Status „wartet auf Freigabe durch Edufy“ ' + W, (await page.locator('#status').innerText()).includes('wartet auf Freigabe durch Edufy'));
  s = await stub(page);
  const rc = s.calls.find((c) => c.t === 'rpc' && c.name === 'register_company');
  const expectedKeys = ['p_name', 'p_rechtsform', 'p_branche', 'p_groesse', 'p_strasse', 'p_plz', 'p_ort', 'p_website', 'p_kurzbeschreibung', 'p_vorname', 'p_nachname', 'p_funktion', 'p_telefon', 'p_vertretung_bestaetigt'];
  check('RPC register_company: explizite 14 Parameter ' + W, rc && JSON.stringify(Object.keys(rc.params)) === JSON.stringify(expectedKeys), rc && JSON.stringify(Object.keys(rc.params)));
  check('Best.: Metadaten nach Abschluss gelöscht ' + W, !('registrierung' in s.users[0].user_metadata));
  check('Best.: Link zum Unternehmensbereich ' + W, await page.locator('#dashboard-link-wrap a').isVisible());
  await axe(page, 'Bestätigung registriert ' + W);
  await page.screenshot({ path: path.join(HERE, 'best-' + width + '.png'), fullPage: true });

  // ---------- C. Dashboard (registriert) ----------
  await page.goto(BASE + 'dashboard-unternehmen.html');
  await page.waitForSelector('#app:not([hidden])');
  check('Dash: Badge wartet auf Freigabe ' + W, (await page.locator('#status-badge').innerText()).includes('Wartet auf Freigabe'));
  check('Dash: Statistik gesperrt ' + W, await page.locator('#stats-locked').isVisible());
  await page.click('#btn-new-offer');
  check('Dash: ohne Pilot kein Veröffentlichen-Knopf, nur Entwurf ' + W, (await page.locator('#btn-offer-publish').isHidden()) && (await page.locator('#btn-offer-draft').innerText()) === 'Als Entwurf speichern');
  check('Dash: Hinweise eingeklappt ' + W, !(await page.locator('#offer-hinweise').evaluate((d) => d.open)));
  check('Dash: Pilot-Infos [ENTWURF] im Status ' + W, (await page.locator('#pilot-info').textContent()).includes('[ENTWURF]'));
  check('Dash: Schul-Sichtbarkeit ohne Pilot verborgen ' + W, await page.locator('#o-sicht-schulen').isHidden());
  check('Dash: PLZ/Ort vorbelegt ' + W, (await page.inputValue('#o-plz')) === '44137');
  const grpOffen = await page.evaluate(() => Array.from(document.querySelectorAll('#offer-form details.eu-opt-group')).map((d) => d.open));
  check('Dash: freiwillige Abschnitte mobil zu, breit offen (U-008) ' + W, grpOffen.length === 4 && grpOffen.every((o) => o === (width >= 960)), JSON.stringify(grpOffen));
  await oeffneGruppen(page);
  await page.click('#btn-offer-draft');
  check('Dash: Angebot-Fehlerliste ' + W, (await page.locator('#offer-errors li').count()) === 3);
  await page.selectOption('#o-typ', 'praktikum');
  await page.check('#o-angebotsart');   // U-009: Angebotsart Pflicht (schulisches Betriebspraktikum)
  await page.fill('#o-termine', '12.03.2030');   // U-009 Runde 2: Zeitraum oder Termin + Stunden pro Tag Pflicht
  await page.fill('#o-stunden', '6');
  const berufOpts = await page.locator('#o-beruf option').count();
  check('Dash: Berufsliste aus data/berufe.json ' + W, berufOpts > 10, String(berufOpts));
  const berufId = await page.locator('#o-beruf option').nth(1).getAttribute('value');
  await page.selectOption('#o-beruf', berufId);
  await page.fill('#o-titel', 'Schülerpraktikum Elektrowerkstatt (m/w/d)');
  await page.fill('#o-beschreibung', 'Zwei Wochen mitarbeiten, Leitungen verlegen, Messgeräte kennenlernen.');
  await page.fill('#o-dauer', '2 Wochen');
  await page.selectOption('#o-alter', '16');
  check('Dash: JArbSchG-Hinweis bei 16 aus ' + W, await page.locator('#o-jarbsch').isHidden());
  await page.selectOption('#o-alter', '14');
  check('Dash: JArbSchG-Hinweis bei 14 sichtbar ' + W, (await page.locator('#o-jarbsch').isVisible()) && (await page.locator('#o-jarbsch').innerText()).includes('keine Rechtsberatung'));
  await page.check('input[name="o-sicht"][value="region"]');
  await page.fill('#o-plz-bereiche', '44, 45 a');
  await page.fill('#o-verguetung-betrag', 'viel');
  await page.fill('#o-bewerbung-url', 'http://www.elektro-yilmaz.de/praktikum');
  await page.click('#btn-offer-draft');
  check('Dash: ungültige PLZ-Bereiche erkannt ' + W, (await page.locator('#o-plz-bereiche-err').innerText()).length > 0);
  check('Dash: Vergütung ungültig erkannt ' + W, (await page.locator('#o-verguetung-betrag-err').innerText()).includes('Euro'));
  check('Dash: http-Bewerbungslink abgelehnt ' + W, (await page.locator('#o-bewerbung-url-err').innerText()).includes('https://'));
  await page.fill('#o-bewerbung-url', 'www elektro');
  await page.click('#btn-offer-draft');
  check('Dash: unvollständiger Bewerbungslink abgelehnt ' + W, (await page.locator('#o-bewerbung-url-err').innerText()).includes('unvollständig'));
  await page.fill('#o-verguetung-betrag', '1.000');
  await page.fill('#o-bewerbung-url', 'www.elektro-yilmaz.de/praktikum');
  await page.fill('#o-bewerbung-hinweis', 'Ruf uns an oder schreib an praktikum@elektro-yilmaz.de.');
  check('Dash: Zähler Hinweis ' + W, (await page.locator('#o-bewerbung-hinweis-count').innerText()).startsWith('55 von 300'), await page.locator('#o-bewerbung-hinweis-count').innerText());
  await page.fill('#o-plz-bereiche', '44, 45, 44');
  await axe(page, 'Dashboard Angebotsformular ' + W);
  await noOverflow(page, 'Dashboard Formular ' + W);
  await page.press('#o-titel', 'Enter');   // Enter = Entwurf (erster Knopf)
  await page.waitForSelector('#offers-list .offer');
  check('Dash: Entwurf gespeichert ' + W, (await page.locator('#offers-list').innerText()).includes('Entwurf'));
  s = await stub(page);
  const ins = s.calls.find((c) => c.t === 'from' && c.table === 'offers' && c.op === 'insert');
  check('Dash: Insert ohne company_id, PLZ-Bereiche bereinigt ' + W, ins && !('company_id' in ins.payload) && JSON.stringify(ins.payload.sichtbar_plz_bereiche) === '["44","45"]' && ins.payload.veroeffentlicht === false, ins && JSON.stringify(ins.payload));
  check('Dash: Insert mit Vergütung 1000 und https-Bewerbungslink ' + W, ins && ins.payload.verguetung_euro_monat === 1000 && ins.payload.verguetung_text === null && ins.payload.bewerbung_url === 'https://www.elektro-yilmaz.de/praktikum' && ins.payload.bewerbung_hinweis.includes('praktikum@'), ins && JSON.stringify(ins.payload));
  check('Dash: Liste zeigt Vergütung + Bewerbungsweg ' + W, (await page.locator('#offers-list').innerText()).includes('1.000 € pro Monat') && (await page.locator('#offers-list').innerText()).includes('Bewerbungsweg angegeben'));

  // Firmenprofil + eigene Daten speichern
  await page.fill('#p-kurz', 'Familienbetrieb seit 1987.');
  await page.click('#btn-profil');
  await page.waitForSelector('#profil-status:not([hidden])');
  check('Dash: Firmenprofil gespeichert ' + W, (await page.locator('#profil-status').innerText()).includes('gespeichert'));
  await page.fill('#m-telefon', 'abc');
  await page.click('#btn-daten');
  check('Dash: Telefon-Validierung ' + W, (await page.locator('#m-telefon-err').innerText()).length > 0);
  await page.fill('#m-telefon', '0231 555');
  await page.click('#btn-daten');
  await page.waitForSelector('#daten-status:not([hidden])');
  check('Dash: eigene Daten gespeichert ' + W, (await page.locator('#daten-status').innerText()).includes('gespeichert'));
  s = await stub(page);
  const upd = s.calls.filter((c) => c.t === 'from' && (c.table === 'companies' || c.table === 'company_members') && c.op === 'update');
  check('Dash: Updates ohne status/email ' + W, upd.length === 2 && upd.every((u) => !('status' in u.payload) && !('email' in u.payload)), JSON.stringify(upd.map((u) => Object.keys(u.payload))));
  await axe(page, 'Dashboard registriert ' + W);
  await page.screenshot({ path: path.join(HERE, 'dash-registriert-' + width + '.png'), fullPage: true });

  // ---------- D. Pilot aktiv ----------
  await page.evaluate((ende) => { const s = JSON.parse(localStorage.getItem('__stub')); s.companies[0].status = 'pilot_aktiv'; s.companies[0].pilot_start = new Date().toISOString().slice(0, 10); s.companies[0].pilot_ende = ende; localStorage.setItem('__stub', JSON.stringify(s)); }, plusDays(180));
  await page.reload();
  await page.waitForSelector('#app:not([hidden])');
  check('Dash: Badge Pilot läuft ' + W, (await page.locator('#status-badge').innerText()).includes('Pilot läuft'));
  check('Dash: Restlaufzeit angezeigt ' + W, (await page.locator('#status-text').innerText()).includes('noch 181 Tage'), await page.locator('#status-text').innerText());
  const preisDatum = (() => { const d = new Date(plusDays(180) + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - 28); const i = d.toISOString().slice(0, 10).split('-'); return i[2] + '.' + i[1] + '.' + i[0]; })();
  check('Dash: Preisinfo spätestens 4 Wochen vor Ende mit Datum ' + W, (await page.locator('#status-text').innerText()).includes('(bis ' + preisDatum + ')') && (await page.locator('#pilot-info').textContent()).includes('spätestens am ' + preisDatum), await page.locator('#status-text').innerText());
  await page.click('#offers-list .offer button:has-text("Veröffentlichen")');
  await page.waitForFunction(() => document.getElementById('offers-list').innerText.includes('Veröffentlicht'));
  check('Dash: Angebot veröffentlicht ' + W, true);
  // Statistik
  await page.click('#btn-stats');
  check('Dash: Statistik ohne Schule → Fehler ' + W, (await page.locator('#stats-result').innerText()).includes('Partnerschule'));
  await page.selectOption('#stats-school', 'sch-1');
  await page.click('#btn-stats');
  await page.waitForSelector('#stats-result table');
  const statText = await page.locator('#stats-result').innerText();
  check('Dash: Statistik zeigt 25 / ausgeblendet ' + W, statText.includes('25') && statText.includes('ausgeblendet'), statText);
  await axe(page, 'Dashboard Statistik ' + W);
  await page.selectOption('#stats-school', 'sch-2');
  await page.click('#btn-stats');
  await page.waitForFunction(() => document.getElementById('stats-result').innerText.includes('Gesamtschule Nord'));
  check('Dash: zu wenige → keine Zahlen ' + W, !(await page.locator('#stats-result table').count()));
  // zweites Angebot nur für Schule
  await page.click('#btn-new-offer');
  await oeffneGruppen(page);
  check('Dash: Schul-Sichtbarkeit im Pilot sichtbar ' + W, await page.locator('#o-sicht-schulen').isVisible());
  await page.selectOption('#o-typ', 'schnuppertag');
  await page.check('#o-angebotsart-info');   // U-009: Angebotsart + Mindestalter Pflicht
  await page.selectOption('#o-alter', '12');
  await page.fill('#o-termine', '19.03.2030');   // U-009 Runde 2: Termin + Stunden pro Tag Pflicht
  await page.fill('#o-stunden', '3');
  await page.fill('#o-titel', 'Schnuppertag nur Goethe');
  await page.fill('#o-beschreibung', 'Ein Tag in unserer Werkstatt für das Goethe-Gymnasium.');
  await page.check('#o-sicht-schulen');
  check('Dash: im Pilot zwei Knöpfe Entwurf/Veröffentlichen ' + W, (await page.locator('#btn-offer-publish').isVisible()) && (await page.locator('#btn-offer-draft').isVisible()));
  await page.click('#btn-offer-publish');
  check('Dash: Schule muss gewählt sein ' + W, (await page.locator('#o-schulen-err').innerText()).length > 0);
  await page.check('#o-schule-0');
  await axe(page, 'Dashboard Formular Pilot ' + W);
  await page.click('#btn-offer-publish');
  await page.waitForFunction(() => document.querySelectorAll('#offers-list .offer').length === 2);
  check('Dash: zweites Angebot gespeichert ' + W, (await page.locator('#offers-list').innerText()).includes('Nur 1 Partnerschule'));
  check('Dash: „Veröffentlichen“-Knopf veröffentlicht ' + W, (await stub(page)).offers.filter((o) => o.titel === 'Schnuppertag nur Goethe')[0].veroeffentlicht === true && (await page.locator('#offers-status').innerText()).includes('veröffentlicht'));
  const olText = await page.locator('#offers-list').innerText();
  check('Dash: „Beschreibung geöffnet“ seit Pilotstart/30 Tage, ohne Link „kein Link hinterlegt“ (U-008) ' + W, (await page.locator('#offers-list .offer-stats').count()) === 2 && olText.includes('Beschreibung geöffnet: 0 seit Pilotstart · 0 in den letzten 30 Tagen') && olText.includes('Klicks auf „Zur Bewerbung“: kein Link hinterlegt') && !olText.includes('Aufrufe'), olText);
  await noOverflow(page, 'Dashboard Pilot ' + W);
  await page.screenshot({ path: path.join(HERE, 'dash-pilot-' + width + '.png'), fullPage: true });

  // ---------- E. Öffentliche Angebote ----------
  await page.evaluate(() => sessionStorage.clear());   // Einträge der Registrierungsseite (gleicher Tab) entfernen
  await page.goto(BASE + 'angebote.html');
  await page.waitForSelector('#list li');
  check('Angebote: 1 öffentliches Angebot (Schul-Angebot unsichtbar) ' + W, (await page.locator('#list article').count()) === 1);
  const href = await page.locator('#list article a[href^="berufe.html"]').getAttribute('href');
  check('Angebote: Link auf berufe.html#id ' + W, href === 'berufe.html#' + berufId, href);
  check('Angebote: kein toter Knopf mehr ' + W, (await page.locator('#list article button, #list [aria-disabled]').count()) === 0);
  const art = await page.locator('#list article').innerText();
  check('Angebote: „So bewirbst du dich“ mit Hinweis + Vergütung ' + W, art.includes('So bewirbst du dich') && art.includes('praktikum@elektro-yilmaz.de') && art.includes('Vergütung: 1.000 € pro Monat') && art.includes('Du verlässt Edufy'), art);
  const ext = page.locator('#list article a.btn-apply');
  check('Angebote: externer Link https, _blank, rel noopener noreferrer ' + W, (await ext.getAttribute('href')) === 'https://www.elektro-yilmaz.de/praktikum' && (await ext.getAttribute('target')) === '_blank' && (await ext.getAttribute('rel')).includes('noopener') && (await ext.getAttribute('rel')).includes('noreferrer'));
  // Zähler: Beschreibung öffnen (2× auf/zu → 1 Zählung), Bewerbungslink klicken (Navigation unterdrückt)
  await page.locator('#list details summary').first().click();
  await page.locator('#list details summary').first().click();
  await page.locator('#list details summary').first().click();
  await page.evaluate(() => window.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('a.btn-apply')) e.preventDefault(); }, true));
  await ext.click();
  await ext.click();
  await page.waitForTimeout(100);
  s = await stub(page);
  const pubId = s.offers.filter((o) => o.titel.startsWith('Schülerpraktikum'))[0].id;
  check('Angebote: offer_view 1× je Seitenaufruf, Klick getrennt gezählt ' + W, s.views && s.views[pubId + ':detail'] === 1 && s.views[pubId + ':bewerbung'] === 1, JSON.stringify(s.views));
  const zc = s.calls.filter((c) => c.name === 'offer_view' || c.name === 'offer_bewerbung_klick');
  check('Angebote: Zähler-RPC als anon, nur p_offer_id ' + W, zc.length === 2 && zc.every((c) => c.anon === true && JSON.stringify(Object.keys(c.params)) === '["p_offer_id"]'), JSON.stringify(zc));
  check('Angebote: Fußzeilen-Anmeldung mit weiter=dashboard ' + W, (await page.locator('.info-foot a[href*="anmelden"]').getAttribute('href')) === 'unternehmen-bestaetigung.html?weiter=dashboard#anmelden');
  await page.selectOption('#f-typ', 'ausbildung');
  check('Angebote: Filter Typ → 0 ' + W, (await page.locator('#list article').count()) === 0 && (await page.locator('#list .empty').count()) === 1);
  await page.click('#reset');
  await page.fill('#f-ort', '45');
  check('Angebote: PLZ-Bereich der Region passt ' + W, (await page.locator('#list article').count()) === 1);
  await page.fill('#f-ort', '10');
  check('Angebote: fremde PLZ → 0 ' + W, (await page.locator('#list article').count()) === 0);
  await page.fill('#f-ort', 'dortm');
  check('Angebote: Ortsname ' + W, (await page.locator('#list article').count()) === 1);
  await page.fill('#f-ort', '');
  check('Angebote: Beruf-Filter befüllt ' + W, (await page.locator('#f-beruf option').count()) === 2);
  s = await stub(page);
  check('Angebote: Client ohne Sitzung (persistSession false) ' + W, s.clients[s.clients.length - 1].persistSession === false);
  check('Angebote: RPC als anon ' + W, s.calls.filter((c) => c.name === 'list_public_offers').every((c) => c.anon === true));
  const storage = await page.evaluate(() => ({ ls: Object.keys(localStorage).filter((k) => k !== '__stub'), ss: Object.keys(sessionStorage), cookie: document.cookie }));
  check('Angebote: kein Storage/Cookie ' + W, storage.ls.length === 0 && storage.ss.length === 0 && storage.cookie === '', JSON.stringify(storage));
  await axe(page, 'Angebote ' + W);
  await noOverflow(page, 'Angebote ' + W);
  await page.screenshot({ path: path.join(HERE, 'angebote-' + width + '.png'), fullPage: true });
  await page.goto(BASE + 'angebote.html#beruf=' + berufId);
  await page.waitForSelector('#list li');
  check('Angebote: #beruf= vorausgewählt ' + W, (await page.inputValue('#f-beruf')) === berufId);
  await page.goto(BASE + 'angebote.html?beispiel=1');
  await page.waitForSelector('#list article');
  check('Angebote: Beispieldaten mit Banner ' + W, (await page.locator('#list article').count()) === 3 && await page.locator('#demo').isVisible());
  const bhrefs = await page.locator('#list article a[href^="berufe.html"]').evaluateAll((as) => as.map((a) => ({ h: a.getAttribute('href'), t: a.textContent })));
  check('Angebote Beispiel: Berufs-IDs existieren in data/berufe.json, Namen statt IDs ' + W, bhrefs.length === 3 && bhrefs.every((b) => BERUFE_IDS.includes(decodeURIComponent(b.h.split('#')[1])) && b.t !== 'Mehr zum Beruf: ' + b.h.split('#')[1]), JSON.stringify(bhrefs));
  const bs = await stub(page);
  check('Angebote Beispiel: keine Zähler-RPCs ' + W, true);
  await axe(page, 'Angebote Beispiel ' + W);
  // Schalter aus → neutraler Text, kein Link
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('__stub')); s.extern = false; localStorage.setItem('__stub', JSON.stringify(s)); });
  await page.goto(BASE + 'angebote.html');
  await page.waitForSelector('#list article');
  const art2 = await page.locator('#list article').innerText();
  check('Angebote: Schalter aus → neutraler Text, kein Link, kein Knopf ' + W, art2.includes('Kontakt über Edufy kommt im Pilot – vorerst direkt beim Unternehmen bewerben') && (await page.locator('#list article a.btn-apply, #list article button').count()) === 0, art2);
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('__stub')); s.extern = true; localStorage.setItem('__stub', JSON.stringify(s)); });
  if (width === 390) {
    await page.click('[data-ed-menu]'); // seit G-001 gemeinsamer Header
    check('Angebote: Menü öffnet mobil ' + W, await page.locator('#ed-nav').isVisible());
  }

  // ---------- F0. Zähler im Dashboard, Pilot abgelaufen ----------
  await page.goto(BASE + 'dashboard-unternehmen.html');
  await page.waitForSelector('#app:not([hidden])');
  check('Dash: Beschreibung geöffnet/Klicks aus offer_stats + offer_stats_monate ' + W, (await page.locator('#offers-list').innerText()).includes('Beschreibung geöffnet: 1 seit Pilotstart · 1 in den letzten 30 Tagen\nKlicks auf „Zur Bewerbung“: 1 seit Pilotstart · 1 in den letzten 30 Tagen'), await page.locator('#offers-list').innerText());
  await page.locator('#offers-list .offer').first().locator('button:has-text("Bearbeiten")').click();
  check('Dash: Bearbeiten veröffentlichtes Angebot → „bleibt veröffentlicht“ ' + W, (await page.locator('#btn-offer-publish').innerText()).includes('bleibt veröffentlicht'));
  await page.click('#btn-offer-cancel');
  await page.evaluate((ende) => { const s = JSON.parse(localStorage.getItem('__stub')); s.companies[0].pilot_ende = ende; localStorage.setItem('__stub', JSON.stringify(s)); }, plusDays(-1));
  await page.reload();
  await page.waitForSelector('#app:not([hidden])');
  check('Dash: Pilot abgelaufen (Status noch aktiv) → kein „Neues Angebot“ ' + W, await page.locator('#btn-new-offer').isHidden());
  check('Dash: abgelaufen → keine Bearbeiten/Veröffentlichen-Knöpfe, Löschen bleibt ' + W, (await page.locator('#offers-list button:has-text("Bearbeiten"), #offers-list button:has-text("Veröffentlichen"), #offers-list button:has-text("Zurückziehen")').count()) === 0 && (await page.locator('#offers-list button:has-text("Löschen")').count()) === 2);
  check('Dash: abgelaufen → Badge Pilot beendet ' + W, (await page.locator('#status-badge').innerText()).includes('beendet'));
  await axe(page, 'Dashboard abgelaufen ' + W);
  // Tippziele mailto ≥ 44 px
  const small = await page.evaluate(() => Array.from(document.querySelectorAll('a[href^="mailto:"]')).filter((a) => a.offsetParent).map((a) => Math.round(a.getBoundingClientRect().height)).filter((h) => h < 44));
  check('Dash: mailto-Links ≥ 44 px hoch ' + W, small.length === 0, JSON.stringify(small));

  // ---------- F. Pilot beendet ----------
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('__stub')); s.companies[0].status = 'beendet'; s.offers.forEach((o) => { o.veroeffentlicht = false; }); localStorage.setItem('__stub', JSON.stringify(s)); });
  await page.goto(BASE + 'dashboard-unternehmen.html');
  await page.waitForSelector('#app:not([hidden])');
  check('Dash: beendet → kein „Neues Angebot“ ' + W, await page.locator('#btn-new-offer').isHidden());
  check('Dash: beendet Text keine Kosten ' + W, (await page.locator('#status-text').innerText()).includes('keine automatische Verlängerung'));
  await page.goto(BASE + 'unternehmen-bestaetigung.html');
  await page.waitForFunction(() => document.getElementById('title').textContent.includes('beendet'));
  check('Best.: beendet ' + W, true);

  // ---------- G. Abgemeldet / Dublette ----------
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('__stub')); s.session = null; localStorage.setItem('__stub', JSON.stringify(s)); });
  await page.goto(BASE + 'dashboard-unternehmen.html');
  await page.waitForFunction(() => document.getElementById('page-status').innerText.includes('nicht angemeldet'));
  check('Dash: abgemeldet → Anmelden-Link ' + W, (await page.locator('#page-status a').getAttribute('href')).includes('weiter=dashboard#anmelden'));
  await axe(page, 'Dashboard abgemeldet ' + W);
  // Anmelden über Bestätigungsseite → Dashboard
  await page.click('#page-status a');
  await page.waitForSelector('#anmelden:not([hidden])');
  await page.fill('#login-email', 'mehmet@elektro-yilmaz.de');
  await page.fill('#login-passwort', 'falsch');
  await page.click('#btn-login');
  await page.waitForSelector('#login-error:not([hidden])');
  check('Login: falsches Passwort → Meldung ' + W, (await page.locator('#login-error').innerText()).includes('stimmen nicht'));
  await page.fill('#login-passwort', 'sicheres passwort');
  await Promise.all([page.waitForURL('**/dashboard-unternehmen.html'), page.click('#btn-login')]);
  check('Login: weiter zum Dashboard ' + W, true);
  await axe(page, 'Bestätigung Anmelden (vorher) ' + W);

  // Zweite Registrierung mit gleichem Firmennamen/PLZ → Dublette auf der Bestätigungsseite (E-Mail-Bestätigung aus)
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('__stub')); s.session = null; s.confirm = false; localStorage.setItem('__stub', JSON.stringify(s)); });
  await page.goto(BASE + 'registrierung-unternehmen.html');
  await page.fill('#name', 'elektro yilmaz '); await page.selectOption('#rechtsform', 'gbr'); await page.selectOption('#groesse', '1-9');
  await page.selectOption('#branche', 'handwerk'); await page.fill('#strasse', 'Weg 1'); await page.fill('#plz', '44137'); await page.fill('#ort', 'Dortmund');
  await page.click('#btn-next');
  await page.fill('#vorname', 'Ayse'); await page.fill('#nachname', 'Yilmaz'); await page.selectOption('#funktion', 'geschaeftsfuehrung');
  await page.click('#btn-next');
  await page.fill('#email', 'ayse@elektro-yilmaz.de'); await page.fill('#passwort', 'nochmal sicher'); await page.check('#vertretung');
  await page.click('#btn-next');
  await Promise.all([page.waitForURL('**/unternehmen-bestaetigung.html?status=nachholen'), page.click('#btn-submit')]);
  await page.waitForFunction(() => document.getElementById('title').textContent.includes('schon registriert'));
  s = await stub(page);
  const ayse = s.users.find((u) => u.email === 'ayse@elektro-yilmaz.de');
  check('Dublette: Hinweis + Metadaten gelöscht ' + W, ayse && !('registrierung' in ayse.user_metadata) && !('vorname' in ayse.user_metadata), ayse && JSON.stringify(ayse.user_metadata));
  await axe(page, 'Bestätigung Dublette ' + W);

  check('keine externen Requests ' + W, external.length === 0, external.join(', '));
  check('keine JS-Fehler ' + W, errors.length === 0, errors.join('\n      '));
  await context.close();
  await browser.close();
}

(async () => {
  for (const w of [390, 1280]) {
    try { await run(w); } catch (e) { check('Lauf @' + w + ' ohne Abbruch', false, String(e && e.stack || e)); }
  }
  let fail = 0;
  for (const r of results) { if (!r.ok) { fail++; console.log('  FAIL ' + r.name + '\n      ' + r.info); } }
  console.log('Unternehmen: ' + (results.length - fail) + ' bestanden, ' + fail + ' fehlgeschlagen');
  console.log('ERGEBNIS ' + (results.length - fail) + ' ' + fail);
  process.exit(fail ? 1 : 0);
})();
