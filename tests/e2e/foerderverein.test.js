// Playwright: Förderverein – Dashboard (Login, Status, Pilot, Einladen, QR), Schulleitungsseite, Einladung, Registrierung (Dublette), ohne Konfiguration.
// Quelle: QA-Scratchpad e2e/run.js + e2e/stub.js. Aufruf: node tests/e2e/foerderverein.test.js
// Playwright-Test (390 px und 1280 px) mit Supabase-Stub, ohne externe Requests.
const path = require('path');
const fs = require('fs');
const C = require('./lib/common');
const { chromium } = C.mod('playwright');
const jsQR = C.mod('jsqr', true);
const PNGmod = C.mod('pngjs', true);
const PNG = PNGmod && PNGmod.PNG;
const AXE = C.axeQuelle();
const STUB = C.stub('supabase-fv.js');
let BASE = '';
const SHOTS = C.shotDir('foerderverein');
const P = C.pruefer();
const ok = P.ok_;

const USER = "{ id: 'u1', email: 'vorsitz@verein.de', user_metadata: { rolle: 'foerderverein' } }";
function dash(status, extra) {
  return `{
    verein: { id: 'v1', vereinsname: 'Förderverein Goethe-Gymnasium e.V.', vereinsregister_nr: 'VR 123', registergericht: 'AG Musterstadt', gemeinnuetzig: true, status: '${status}', status_grund: null, registriert_am: '2026-11-20T10:00:00Z' },
    schule: { id: '11111111-2222-3333-4444-555555555555', name: 'Goethe-Gymnasium Musterstadt', schulform: 'gymnasium', strasse: 'Schulweg 1', plz: '12345', ort: 'Musterstadt', bundesland: 'NW' },
    ich: { vorname: 'Maria', nachname: 'Muster', funktion: 'vorsitz', telefon: null, email: 'vorsitz@verein.de' },
    ansprechpersonen: [{ vorname: 'Maria', nachname: 'Muster', funktion: 'vorsitz', email: 'vorsitz@verein.de', ich: true }],
    einladungen: [],
    schulleitung: null, pilot: null, pilot_version_aktuell: 'pilotvereinbarung-entwurf-v0-2026-12-02', einladungscode: null
    ${extra || ''} }`;
}
function dashScenario(dataSrc, more) {
  return `window.__STUB = { session: { user: ${USER} }, rpc: { get_my_foerderverein: function () { var d = ${dataSrc}; if (window.__patch) window.__patch(d); return { data: d, error: null }; }, fv_pilot_annehmen: { data: { status: 'angenommen', verein_status: 'wartet_auf_schulleitung' }, error: null }, fv_einladung_zurueckziehen: { data: {}, error: null } }, invoke: function (b) { return b.email === 'fehler@x.de' ? { error: 'EDUFY:LIMIT_ERREICHT', status: 429 } : { ok: true }; } ${more || ''} };`;
}

async function neueSeite(browser, width, scenario) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await ctx.newPage();
  const extern = [];
  page.on('request', (r) => { if (!r.url().startsWith(BASE) && !r.url().startsWith('data:')) extern.push(r.url()); });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.route('**/js/vendor/supabase-js-2.45.4.js', (r) => r.fulfill({ contentType: 'application/javascript', body: STUB }));
  await page.route('**/js/supabase-config.js', (r) => r.fulfill({ contentType: 'application/javascript', body: "window.EDUFY_SUPABASE = { url: 'https://stub.supabase.co', anonKey: 'stub' };" }));
  if (scenario) await page.addInitScript({ content: scenario });
  return { ctx, page, extern, errors };
}

async function axe(page, label) {
  if (!AXE) return; // axe-core fehlt → übersprungen
  await page.addScriptTag({ content: AXE });
  const r = await page.evaluate(async () => {
    const res = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
    return res.violations.map((v) => v.id + ': ' + v.nodes.length + ' (' + v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ') + ')');
  });
  ok(r.length === 0, 'axe WCAG AA ' + label + (r.length ? ' → ' + r.join('; ') : ''));
}
async function keinUeberlauf(page, label) {
  const w = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  let wer = '';
  if (w[0] > w[1]) wer = await page.evaluate(() => { const o = []; document.querySelectorAll('body *').forEach((e) => { const b = e.getBoundingClientRect(); if (b.right > window.innerWidth + 1 && b.width > 0) o.push(e.tagName + '#' + e.id + '.' + e.className + ':' + Math.round(b.right)); }); return o.slice(0, 8).join(', '); });
  ok(w[0] <= w[1], 'kein horizontaler Überlauf ' + label + ' (' + w[0] + '/' + w[1] + ') ' + wer);
}
// F-014: erledigte/nachrangige Abschnitte sind eingeklappt – für Formular-Tests alle aufklappen
async function oeffneAbschnitte(page) { await page.evaluate(() => document.querySelectorAll('details.abschnitt').forEach((d) => { d.open = true; })); }
async function calls(page) { return page.evaluate(() => window.__calls); }

async function main() {
  const server = await C.startServer(2);
  BASE = server.base;
  const browser = await chromium.launch();
  try {
    for (const width of [390, 1280]) {
      console.log('\n=== Breite ' + width + ' ===');

      // 1) Dashboard ohne Anmeldung
      {
        const s = await neueSeite(browser, width, 'window.__STUB = { session: null, login: { email: "vorsitz@verein.de", password: "geheim123", user: ' + USER + ' }, rpc: { get_my_foerderverein: { data: ' + dash('registriert') + ', error: null } } };');
        await s.page.goto(BASE + 'dashboard-foerderverein.html');
        await s.page.waitForSelector('#anmelden:not([hidden])');
        ok(await s.page.isVisible('#login-email'), 'Dashboard: Login sichtbar');
        await axe(s.page, 'Dashboard Login ' + width);
        await s.page.fill('#login-email', 'vorsitz@verein.de');
        await s.page.fill('#login-passwort', 'falsch');
        await s.page.click('#btn-login');
        await s.page.waitForSelector('#login-error:not([hidden])');
        ok((await s.page.textContent('#login-error')).includes('stimmen nicht'), 'Dashboard: falsches Passwort → Meldung');
        await s.page.fill('#login-passwort', 'geheim123');
        await s.page.click('#btn-login');
        await s.page.waitForSelector('#dashboard:not([hidden])');
        ok((await s.page.textContent('#title')).includes('Förderverein Goethe'), 'Dashboard: nach Login Vereinsname als Überschrift');
        ok(s.extern.length === 0, 'keine externen Requests');
        ok(s.errors.length === 0, 'keine JS-Fehler ' + s.errors.join(' | '));
        await s.ctx.close();
      }

      // 2) Dashboard Status registriert: Schulleitung anfragen, Pilot, Einladung
      {
        const s = await neueSeite(browser, width, dashScenario(dash('registriert')));
        await s.page.goto(BASE + 'dashboard-foerderverein.html');
        await s.page.waitForSelector('#dashboard:not([hidden])');
        await s.page.screenshot({ path: path.join(SHOTS, 'dashboard-registriert-' + width + '.png'), fullPage: true });
        ok((await s.page.textContent('#status-badge')) === 'Registriert', 'Status-Badge registriert');
        ok(await s.page.getAttribute('#fs-schulleitung', 'aria-current') === 'step', 'Fortschritt: aktueller Schritt Schulleitung');
        ok((await s.page.textContent('#naechste-liste')).includes('Schulleitung'), 'Nächste Schritte nennen Schulleitung');
        ok(await s.page.isHidden('#einladen-aktiv'), 'Einladungslink gesperrt vor aktiv');
        const html = await s.page.content();
        ok(html.indexOf('30 %') === -1 && html.indexOf('30&nbsp;%') === -1, 'kein Prozentsatz im Dashboard');
        await axe(s.page, 'Dashboard registriert ' + width);
        await keinUeberlauf(s.page, 'Dashboard ' + width);
        // Schulleitung: Validierung
        await s.page.fill('#sl-email', 'vorsitz@verein.de');
        await s.page.click('#btn-sl');
        ok((await s.page.textContent('#sl-email-err')).includes('Ansprechperson'), 'Schulleitung: eigene Adresse abgelehnt (Client)');
        ok((await s.page.textContent('#sl-gesprochen-err')).length > 0, 'Schulleitung: Gespräch-Bestätigung Pflicht');
        await s.page.fill('#sl-email', 'Leitung@Schule.de');
        await s.page.check('#sl-gesprochen');
        await s.page.click('#btn-sl');
        await s.page.waitForSelector('#sl-box:not([hidden])');
        let c = await calls(s.page);
        const inv = c.find((x) => x.kind === 'invoke');
        ok(inv && inv.name === 'foerderverein-mails' && inv.args.body.aktion === 'schulleitung_anfragen' && inv.args.body.email === 'leitung@schule.de' && inv.args.region === 'eu-central-1', 'Schulleitung: Edge Function mit richtigem Body + Region');
        // Pilot (seit F-014 eingeklappt, solange die Schulleitung nicht zugestimmt hat → Abschnitte aufklappen)
        await oeffneAbschnitte(s.page);
        await s.page.click('#btn-pilot');
        ok((await s.page.textContent('#pilot-err')).includes('beide'), 'Pilot: Checkboxen Pflicht');
        await s.page.check('#pilot-gelesen');
        await s.page.check('#pilot-vertretung');
        await s.page.click('#btn-pilot');
        await s.page.waitForFunction(() => window.__calls.some((x) => x.name === 'fv_pilot_annehmen'));
        c = await calls(s.page);
        const pa = c.find((x) => x.name === 'fv_pilot_annehmen');
        ok(pa.args.p_version === 'pilotvereinbarung-entwurf-v0-2026-12-02' && pa.args.p_vertretung_bestaetigt === true, 'Pilot: Version + Vertretung übergeben');
        // Einladung mit Fehler
        await s.page.fill('#einladen-email', 'fehler@x.de');
        await s.page.click('#btn-einladen');
        await s.page.waitForSelector('#einladen-box:not([hidden])');
        ok((await s.page.textContent('#einladen-box')).includes('24 Stunden'), 'Einladung: Fehlercode übersetzt (Limit)');
        // Vereinsdaten speichern (explizite Felder)
        await s.page.fill('#v-name', 'FV Goethe neu');
        await s.page.click('#btn-verein');
        await s.page.waitForSelector('#verein-box:not([hidden])');
        c = await calls(s.page);
        const up = c.find((x) => x.kind === 'update' && x.name === 'foerdervereine');
        ok(up && JSON.stringify(Object.keys(up.args.update).sort()) === JSON.stringify(['gemeinnuetzig', 'registergericht', 'vereinsname', 'vereinsregister_nr']) && up.args.update.vereinsname === 'FV Goethe neu', 'Vereinsdaten: nur erlaubte Spalten');
        ok(s.extern.length === 0, 'keine externen Requests');
        ok(s.errors.length === 0, 'keine JS-Fehler ' + s.errors.join(' | '));
        await s.ctx.close();
      }

      // 3) Dashboard aktiv: Einladungslink + QR (dekodiert)
      {
        const data = dash('aktiv', `, schulleitung: { zustand: 'zugestimmt', email: 'leitung@schule.de', angefragt_am: '2026-11-21T10:00:00Z', ablauf_am: '2026-12-21T10:00:00Z', entschieden_am: '2026-11-22T10:00:00Z', name: 'Dr. Rektor', funktion: 'schulleitung', schulkanaele_erlaubt: false }, pilot: { version: 'pilotvereinbarung-entwurf-v0-2026-12-02', angenommen_am: '2026-11-23T10:00:00Z', angenommen_name: 'Maria Muster' }, einladungscode: 'abcdefghjkmn', einladungen: [{ id: 'e1', email: 'kasse@verein.de', erstellt_am: '2026-11-24T10:00:00Z', ablauf_am: '2026-12-08T10:00:00Z', zustand: 'offen' }]`).replace("einladungen: [],", '');
        const s = await neueSeite(browser, width, dashScenario(data));
        await s.page.goto(BASE + 'dashboard-foerderverein.html#einladen');
        await s.page.waitForSelector('#einladen-aktiv:not([hidden])');
        await s.page.screenshot({ path: path.join(SHOTS, 'dashboard-aktiv-' + width + '.png'), fullPage: true });
        const link = await s.page.inputValue('#einladungslink');
        ok(link === BASE + 'einladung.html#code=abcdefghjkmn', 'Einladungslink korrekt: ' + link);
        if (jsQR && PNG) {
          const png = PNG.sync.read(await s.page.locator('#qr-bild').screenshot());
          const qr = jsQR(new Uint8ClampedArray(png.data), png.width, png.height);
          ok(qr && qr.data === link, 'QR-Code dekodiert zum Einladungslink');
        } else console.log('  Hinweis: jsqr/pngjs fehlen – QR-Dekodierung übersprungen');
        ok((await s.page.textContent('#kanaele-hinweis')).includes('hat Ihre Schulleitung nicht freigegeben'), 'Verteilwege: ohne Schulkanäle (Text seit F-014)');
        ok(await s.page.isHidden('#sl-form'), 'nach Zustimmung keine neue Anfrage');
        ok(await s.page.isHidden('#pilot-form'), 'nach Annahme kein Pilot-Formular');
        ok((await s.page.textContent('#einladungen-liste')).includes('kasse@verein.de'), 'offene Einladung gelistet');
        const dl = await s.page.getAttribute('#qr-download', 'href');
        ok(dl.startsWith('data:image/svg+xml'), 'QR-Download als SVG-Data-URL');
        await axe(s.page, 'Dashboard aktiv ' + width);
        await keinUeberlauf(s.page, 'Dashboard aktiv ' + width);
        await s.page.click('#einladungen-liste button:has-text("Zurückziehen")');
        await s.page.waitForFunction(() => window.__calls.some((x) => x.name === 'fv_einladung_zurueckziehen'));
        ok(true, 'Einladung zurückziehen ruft RPC');
        ok(s.extern.length === 0, 'keine externen Requests');
        ok(s.errors.length === 0, 'keine JS-Fehler ' + s.errors.join(' | '));
        await s.ctx.close();
      }

      // 4) Schulleitung-Seite
      {
        const info = "{ zustand: 'offen', schulname: 'Goethe-Gymnasium Musterstadt', ort: 'Musterstadt', bundesland: 'NW', vereinsname: 'FV Goethe', angefragt_von: 'Maria Muster', angefragt_am: '2026-11-21T10:00:00Z', ablauf_am: '2026-12-21T10:00:00Z' }";
        const sc = `window.__STUB = { session: null, rpc: { fv_schulleitung_info: function (p, calls) { var done = calls.some(function (c) { return c.name === 'fv_schulleitung_entscheiden'; }); return { data: done ? { zustand: 'zugestimmt', schulname: 'Goethe-Gymnasium Musterstadt', vereinsname: 'FV Goethe', entschieden_am: '2026-11-22T10:00:00Z', name: 'Dr. Rektor' } : ${info}, error: null }; }, fv_schulleitung_entscheiden: { data: { zustand: 'zugestimmt' }, error: null } } };`;
        const s = await neueSeite(browser, width, sc);
        await s.page.goto(BASE + 'schulleitung-zustimmung.html#token=TOKEN-abcdefghijklmnopqrstuvwxyz');
        await s.page.waitForSelector('#anfrage:not([hidden])');
        ok((await s.page.evaluate(() => window.location.hash)) === '', 'Token aus Adresszeile entfernt');
        ok((await s.page.textContent('#t-land')).includes('§ 99 SchulG NRW'), 'Ländertext NRW');
        const txt = await s.page.textContent('main');
        ok(txt.includes('an den Einnahmen beteiligt') && txt.includes('Vertragliche Pflichten gegenüber Edufy übernimmt die Schule dadurch nicht'), 'K-3-Inhalte vorhanden');
        ok(txt.indexOf('%') === -1, 'kein Prozentsatz');
        await s.page.screenshot({ path: path.join(SHOTS, 'schulleitung-' + width + '.png'), fullPage: true });
        await axe(s.page, 'Schulleitung ' + width);
        await keinUeberlauf(s.page, 'Schulleitung ' + width);
        await s.page.click('#btn-zustimmen');
        ok((await s.page.textContent('#name-err')).length > 0 && (await s.page.textContent('#gremien-err')).length > 0, 'Zustimmung: Pflichtfelder geprüft');
        await s.page.fill('#name', 'Dr. Rektor');
        await s.page.selectOption('#funktion', 'schulleitung');
        await s.page.check('#befugnis');
        await s.page.check('#kenntnis');
        await s.page.check('#gremien-nein'); // F-014: Frage ja/nein/weiß nicht statt Checkbox
        await s.page.click('#btn-zustimmen');
        await s.page.waitForSelector('#widerruf:not([hidden])');
        const c = await calls(s.page);
        const e = c.find((x) => x.name === 'fv_schulleitung_entscheiden').args;
        ok(e.p_token === 'TOKEN-abcdefghijklmnopqrstuvwxyz' && e.p_entscheidung === 'zustimmung' && e.p_text_version === 'schulleitung-zustimmung-v2-2026-12-02' && e.p_schulkanaele === false && e.p_gremien_antwort === 'nein', 'Entscheidung: Parameter korrekt (F-014: v2, p_gremien_antwort)');
        ok((await s.page.textContent('#status')).includes('zugestimmt'), 'Danach: Bestätigung + Widerruf sichtbar');
        ok(s.extern.length === 0, 'keine externen Requests');
        ok(s.errors.length === 0, 'keine JS-Fehler ' + s.errors.join(' | '));
        await s.ctx.close();
      }

      // 5) einladung.html
      {
        const sc = "window.__STUB = { rpc: { fv_schueler_einladung_info: function (p) { return { data: p.p_code === 'abcdefghjkmn' ? { gueltig: true, school_id: '11111111-2222-3333-4444-555555555555', schulname: 'Goethe-Gymnasium Musterstadt', ort: 'Musterstadt' } : { gueltig: false }, error: null }; } } };";
        const s = await neueSeite(browser, width, sc);
        await s.page.goto(BASE + 'einladung.html#code=abcdefghjkmn');
        await s.page.waitForSelector('#schule-badge:not([hidden])');
        ok((await s.page.getAttribute('#cta-oben', 'href')) === 'registrierung-schueler.html#schule=11111111-2222-3333-4444-555555555555', 'CTA mit #schule=<school_id>');
        await s.page.screenshot({ path: path.join(SHOTS, 'einladung-' + width + '.png'), fullPage: true });
        await axe(s.page, 'Einladung ' + width);
        await keinUeberlauf(s.page, 'Einladung ' + width);
        await s.page.goto(BASE + 'einladung.html#code=zzzzzzzzzzzz');
        await s.page.reload();
        await s.page.waitForSelector('#status:not([hidden])');
        ok((await s.page.getAttribute('#cta-oben', 'href')) === 'registrierung-schueler.html', 'ungültiger Code: CTA ohne Schule');
        ok(s.extern.length === 0, 'keine externen Requests');
        ok(s.errors.length === 0, 'keine JS-Fehler ' + s.errors.join(' | '));
        await s.ctx.close();
      }

      // 6) Bestätigungsseite: Einladung annehmen (ohne Konto → signUp mit Metadaten)
      {
        const sc = "window.__STUB = { session: null, rpc: { fv_einladung_info: { data: { zustand: 'offen', vereinsname: 'FV Goethe', schulname: 'Goethe-Gymnasium', ort: 'Musterstadt', eingeladen_von: 'Maria', email_maskiert: 'k***@verein.de', ablauf_am: '2026-12-16T10:00:00Z' }, error: null } } };";
        const s = await neueSeite(browser, width, sc);
        await s.page.goto(BASE + 'foerderverein-bestaetigung.html#einladung=TOKEN-einladung-abcdefghijklmnop');
        await s.page.waitForSelector('#einladung:not([hidden])');
        ok((await s.page.textContent('#ei-email')) === 'k***@verein.de', 'Einladung: maskierte Adresse');
        await s.page.screenshot({ path: path.join(SHOTS, 'einladung-annehmen-' + width + '.png'), fullPage: true });
        await axe(s.page, 'Einladung annehmen ' + width);
        await keinUeberlauf(s.page, 'Bestätigung ' + width);
        await s.page.fill('#ei-vorname', 'Karl');
        await s.page.fill('#ei-nachname', 'Kasse');
        await s.page.selectOption('#ei-funktion', 'kassenwart');
        await s.page.fill('#ei-mail', 'Kasse@Verein.de');
        await s.page.fill('#ei-passwort', 'geheim123');
        await s.page.click('#btn-einladung');
        ok((await s.page.textContent('#ei-vertretung-err')).length > 0, 'Einladung: Vertretung Pflicht');
        await s.page.check('#ei-vertretung');
        await s.page.click('#btn-einladung');
        await s.page.waitForFunction(() => window.__calls.some((x) => x.name === 'signUp'));
        const su = (await calls(s.page)).find((x) => x.name === 'signUp').args;
        ok(su.email === 'kasse@verein.de' && su.options.data.rolle === 'foerderverein' && su.options.data.einladung.token === 'TOKEN-einladung-abcdefghijklmnop' && su.options.data.einladung.funktion === 'kassenwart', 'signUp mit Einladung in Metadaten');
        await s.page.waitForSelector('#erneut-senden:not([hidden])');
        ok((await s.page.textContent('#status')).includes('bestätigen'), 'danach: E-Mail bestätigen');
        ok(s.extern.length === 0, 'keine externen Requests');
        ok(s.errors.length === 0, 'keine JS-Fehler ' + s.errors.join(' | '));
        await s.ctx.close();
      }

      // 7) Bestätigungsseite: nach E-Mail-Bestätigung (Session + Metadaten) → Annahme
      {
        const sc = "window.__STUB = { session: { user: { id: 'u2', email: 'kasse@verein.de', user_metadata: { rolle: 'foerderverein', vorname: 'Karl', nachname: 'Kasse', einladung: { token: 'TOKEN-x-abcdefghijklmnopqrst', funktion: 'kassenwart', telefon: null, vertretung_bestaetigt: true } } } }, from: { foerderverein_profiles: { data: null, error: null } }, rpc: { fv_einladung_annehmen: { data: { status: 'angenommen', vereinsname: 'FV Goethe' }, error: null } } };";
        const s = await neueSeite(browser, width, sc);
        await s.page.goto(BASE + 'foerderverein-bestaetigung.html');
        await s.page.waitForFunction(() => document.getElementById('title').textContent.includes('Willkommen'));
        const c = await calls(s.page);
        const a = c.find((x) => x.name === 'fv_einladung_annehmen').args;
        ok(a.p_token === 'TOKEN-x-abcdefghijklmnopqrst' && a.p_vorname === 'Karl' && a.p_funktion === 'kassenwart' && a.p_vertretung_bestaetigt === true, 'Annahme mit Metadaten (explizite Felder)');
        const upd = c.find((x) => x.name === 'updateUser');
        ok(upd && upd.args.data.einladung === null, 'Metadaten danach geleert');
        ok(await s.page.isVisible('main a[href="dashboard-foerderverein.html"]'), 'Link zum Dashboard'); // main: Header-Login-Menü enthält denselben Link (G-001)
        ok(s.errors.length === 0, 'keine JS-Fehler ' + s.errors.join(' | '));
        await s.ctx.close();
      }

      // 8) Registrierung: Dublette → um Einladung bitten
      {
        const sc = "window.__STUB = { rpc: { check_school_registered: { data: true, error: null } }, invoke: function () { return { ok: true }; } };";
        const s = await neueSeite(browser, width, sc);
        await s.page.goto(BASE + 'registrierung-foerderverein.html');
        await s.page.fill('#schulname', 'Goethe-Gymnasium');
        await s.page.selectOption('#schulform', 'gymnasium');
        await s.page.fill('#strasse', 'Schulweg 1');
        await s.page.fill('#plz', '12345');
        await s.page.fill('#ort', 'Musterstadt');
        await s.page.selectOption('#bundesland', 'NW');
        await s.page.click('#btn-next');
        await s.page.waitForSelector('#dup-notice:not([hidden])');
        ok(await s.page.isVisible('#join-email'), 'Dublette: Formular „um Einladung bitten“');
        await axe(s.page, 'Registrierung Dublette ' + width);
        await keinUeberlauf(s.page, 'Registrierung ' + width);
        await s.page.fill('#join-vorname', 'Neu');
        await s.page.fill('#join-nachname', 'Person');
        await s.page.fill('#join-email', 'neu@x.de');
        await s.page.press('#join-email', 'Enter');
        await s.page.waitForFunction(() => document.getElementById('join-status').textContent.length > 0);
        const inv = (await calls(s.page)).find((x) => x.kind === 'invoke');
        ok(inv && inv.args.body.aktion === 'beitritt_anfragen' && inv.args.body.plz === '12345' && inv.args.body.email === 'neu@x.de', 'Beitrittsanfrage gesendet');
        ok((await s.page.isVisible('#h-step1')), 'Enter löst nicht den Wizard aus');
        await s.page.screenshot({ path: path.join(SHOTS, 'registrierung-dublette-' + width + '.png'), fullPage: true });
        ok(s.extern.length === 0, 'keine externen Requests');
        ok(s.errors.length === 0, 'keine JS-Fehler ' + s.errors.join(' | '));
        await s.ctx.close();
      }
    }

    // 9) Ohne Supabase-Konfiguration: freundliche Hinweise, keine Fehler
    {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 800 } });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      for (const f of ['dashboard-foerderverein.html', 'schulleitung-zustimmung.html#token=abcabcabcabcabcabcabcabc', 'einladung.html#code=abcdefghjkmn']) {
        await page.goto(BASE + f);
        await page.waitForTimeout(300);
      }
      ok(errors.length === 0, 'ohne Konfiguration keine JS-Fehler ' + errors.join(' | '));
      await ctx.close();
    }
  } finally {
    await browser.close();
    await server.close();
  }
  process.exit(P.ende('Förderverein'));
}
main().catch((e) => { console.error(e); process.exit(1); });
