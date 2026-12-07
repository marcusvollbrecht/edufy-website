// Playwright: U-009 Praktikumsbörse – Dashboard: Angebotsart, Mindestalter, Zeitraum/Termin und Stunden pro Tag Pflicht bei
// Praktikum/Schnuppertag (Runde 2: höchstens 7 Std. unter 15/Informationsbesuch), Kasten mit externen Börsen auf angebote.html,
// Jugendarbeitsschutz-Regeln (unter 15 nur Schulpraktikum/Informationsbesuch, Ferien), Zeitraum/Termine/Plätze/Stunden,
// Ferien/Schulpraktikum, Altbestand ohne Angebotsart, Fallback ohne sql/unternehmen-u009.sql.
// angebote.html: Filter Umkreis (PLZ-Anfang), Alter (nur lokal), Zeitraum, Ferien/Schulpraktikum, Anzeige der neuen Felder,
// nichts gespeichert/gesendet. Supabase-Stub (tests/e2e/stubs/supabase-unternehmen.js), Seiten per Route aus dem Repo.
// Aufruf: node tests/e2e/unternehmen_u009.test.js   (Screenshots: $EDUFY_TEST_SHOTS/unternehmen-u009)
'use strict';
const path = require('path');
const fs = require('fs');
const C = require('./lib/common');
const { chromium } = C.mod('playwright');

C.portBereich();   // Block in lib/ports.json reserviert (Seiten laufen über page.route, kein eigener Server)
const ROOT = C.REPO;
const HERE = C.shotDir('unternehmen-u009');
const AXE = C.axeQuelle();
const STUB = C.stub('supabase-unternehmen.js');
const BASE = 'http://edufy.test/';
const TYPES = { html: 'text/html', js: 'application/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', woff2: 'font/woff2', png: 'image/png' };
const P = C.pruefer();
const ok = P.ok_;

function plusDays(n) { const d = new Date(); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function de(iso) { return iso.split('-').reverse().join('.'); }

function offer(o) {
  return Object.assign({ company_id: 'c1', beschreibung: 'Bei uns lernst du den Betrieb kennen und hilfst mit.', beruf_id: null, plz: '44137', ort: 'Dortmund',
    beginn: null, ende: null, termine: [], dauer: null, mindestalter: null, angebotsart: null, plaetze: null, stunden_pro_tag: null,
    ferien_moeglich: false, schulpraktikum_moeglich: false, veroeffentlicht: true, veroeffentlicht_am: new Date().toISOString(), sichtbarkeit: 'alle',
    sichtbar_plz_bereiche: [], sichtbar_fuer_schulen: [], bewerbung_url: null, bewerbung_hinweis: null, verguetung_euro_monat: null, verguetung_text: null,
    updated_at: new Date().toISOString() }, o);
}

function seed(offers, extra) {
  return Object.assign({
    users: [{ id: 'u1', email: 'sandra@firma.de', password: 'geheim123', confirmed: true, user_metadata: { rolle: 'unternehmen' } }],
    session: 'u1', confirm: true, seq: 100, calls: [], clients: [],
    companies: [{ id: 'c1', name: 'Muster GmbH', rechtsform: 'gmbh', branche: 'industrie', groesse: '50-249', strasse: 'Weg 1', plz: '44137', ort: 'Dortmund',
      website: null, kurzbeschreibung: '', status: 'pilot_aktiv', pilot_start: plusDays(-10), pilot_ende: plusDays(170) }],
    members: [{ user_id: 'u1', company_id: 'c1', rolle: 'admin', vorname: 'Sandra', nachname: 'Berger', funktion: 'personal', telefon: '', email: 'sandra@firma.de' }],
    offers: offers, views: {}, verlauf: [], schools: [], stats: {}
  }, extra || {});
}

const BOERSE = [
  offer({ id: 'p1', typ: 'praktikum', titel: 'Schulpraktikum Werkstatt', angebotsart: 'betriebspraktikum_schule', mindestalter: 13, schulpraktikum_moeglich: true,
    beginn: plusDays(10), ende: plusDays(40), plaetze: 2, stunden_pro_tag: 7 }),
  offer({ id: 'p2', typ: 'praktikum', titel: 'Ferienpraktikum Lager', plz: '44139', angebotsart: 'praktikum_freiwillig', mindestalter: 15, ferien_moeglich: true,
    beginn: plusDays(60), ende: plusDays(80) }),
  offer({ id: 'p3', typ: 'schnuppertag', titel: 'Infotag Labor', plz: '45127', ort: 'Essen', angebotsart: 'informationsbesuch', mindestalter: 12, ferien_moeglich: true,
    termine: [plusDays(-3), plusDays(20)], beginn: plusDays(-3) }),
  offer({ id: 'p4', typ: 'ausbildung', titel: 'Ausbildung Industriekaufleute', plz: '50667', ort: 'Köln', beginn: plusDays(200) }),
  offer({ id: 'p5', typ: 'schnuppertag', titel: 'Schnuppertag vorbei', angebotsart: 'informationsbesuch', mindestalter: 12, termine: [plusDays(-20), plusDays(-10)], beginn: plusDays(-20) }),
  offer({ id: 'p6', typ: 'praktikum', titel: 'Praktikum Bochum läuft', plz: '44799', ort: 'Bochum', angebotsart: 'betriebspraktikum_schule', mindestalter: 14,
    schulpraktikum_moeglich: true, beginn: plusDays(-5), ende: plusDays(5) })
];

async function neueSeite(browser, o) {
  const context = await browser.newContext({ viewport: { width: o.width, height: 844 }, deviceScaleFactor: 1, colorScheme: o.schema || 'light', isMobile: o.width < 500, hasTouch: o.width < 500 });
  const fehler = [], extern = [];
  await context.addInitScript((a) => {
    if (location.hostname !== 'edufy.test') return;
    if (!localStorage.getItem('__stub')) localStorage.setItem('__stub', a.seed);
  }, { seed: JSON.stringify(o.seed) });
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.host !== 'edufy.test') { extern.push(url.href); return route.abort(); }
    const p = decodeURIComponent(url.pathname);
    if (p === '/js/vendor/supabase-js-2.45.4.js') return route.fulfill({ status: 200, contentType: TYPES.js, body: STUB });
    if (p === '/js/supabase-config.js') return route.fulfill({ status: 200, contentType: TYPES.js, body: "window.EDUFY_SUPABASE = { url: 'https://stub.supabase.co', anonKey: 'anon-stub' };" });
    const file = path.join(ROOT, p === '/' ? 'index.html' : p);
    if (!file.startsWith(ROOT) || !fs.existsSync(file)) return route.fulfill({ status: 404, body: 'not found' });
    return route.fulfill({ status: 200, contentType: TYPES[path.extname(file).slice(1)] || 'application/octet-stream', body: fs.readFileSync(file) });
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => fehler.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') fehler.push('console: ' + m.text()); });
  page.on('dialog', (d) => d.accept());
  return { context, page, fehler, extern };
}
async function stub(page) { return JSON.parse(await page.evaluate(() => localStorage.getItem('__stub'))); }
async function axe(page, label) {
  if (!AXE) return;
  await page.addScriptTag({ content: AXE });
  const r = await page.evaluate(async () => {
    const res = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
    return res.violations.map((v) => v.id + ' (' + v.nodes.length + '): ' + v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | '));
  });
  ok(r.length === 0, 'axe ' + label + (r.length ? '\n      ' + r.join('\n      ') : ''));
}
async function ueberlauf(page, label) {
  const o = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: window.innerWidth }));
  ok(o.sw <= o.w, 'kein horizontales Scrollen ' + label + ' ' + JSON.stringify(o));
}
async function oeffneDetails(p) { if (!(await p.locator('#o-grp-details').evaluate((d) => d.open))) await p.click('#o-grp-details > summary'); }
async function fehlerText(p, id) { return (await p.locator('#' + id + '-err').innerText()).trim(); }

// ---------------------------------------------------------------------
// A. Dashboard: Formular
// ---------------------------------------------------------------------
async function dashboard(browser, width, schema) {
  const L = schema + '@' + width;
  const alt = offer({ id: 'alt1', typ: 'praktikum', titel: 'Altes Praktikum ohne Angebotsart', veroeffentlicht: false, veroeffentlicht_am: null, mindestalter: null });
  // Stand Runde 1: Angebotsart und Mindestalter vorhanden, aber kein Zeitraum und keine Stunden → ebenfalls „bitte ergänzen“
  const alt2 = offer({ id: 'alt2', typ: 'schnuppertag', titel: 'Infotag Runde 1 ohne Termin', veroeffentlicht: false, veroeffentlicht_am: null,
    angebotsart: 'informationsbesuch', mindestalter: 12 });
  const s = await neueSeite(browser, { width, schema, seed: seed([alt, alt2]) });
  const p = s.page;
  await p.goto(BASE + 'dashboard-unternehmen.html');
  await p.waitForSelector('#app:not([hidden])');

  // Altbestand: Hinweis, kein „Veröffentlichen“
  const altLi = p.locator('#offers-list .offer', { hasText: 'Altes Praktikum ohne Angebotsart' });
  const altTxt = await altLi.innerText();
  ok(altTxt.includes('Bitte ergänzen Sie Angebotsart, Mindestalter, Zeitraum oder Termine und Stunden pro Tag'), 'Altbestand: Hinweis „Angebotsart, Mindestalter, Zeitraum, Stunden ergänzen“ ' + L, altTxt);
  const alt2Li = p.locator('#offers-list .offer', { hasText: 'Infotag Runde 1 ohne Termin' });
  ok((await alt2Li.innerText()).includes('Bitte ergänzen Sie') && (await alt2Li.locator('button:has-text("Veröffentlichen")').count()) === 0, 'Altbestand Runde 1 (ohne Zeitraum/Stunden): „bitte ergänzen“, kein „Veröffentlichen“ ' + L);
  ok((await altLi.locator('button:has-text("Veröffentlichen")').count()) === 0 && (await altLi.locator('button:has-text("Bearbeiten")').count()) === 1, 'Altbestand: kein „Veröffentlichen“, aber „Bearbeiten“ ' + L);

  await p.click('#btn-new-offer');
  ok(await p.locator('#o-art-wrap').isHidden() && (await p.locator('#o-pflicht').innerText()).includes('Pflicht sind nur 4 Angaben'), 'Ohne Art: keine Angebotsart, „4 Angaben“ ' + L);
  await p.selectOption('#o-typ', 'ausbildung');
  ok(await p.locator('#o-art-wrap').isHidden() && await p.locator('#o-alter-opt').isVisible() && await p.locator('#o-jarbsch-info').isHidden(), 'Ausbildung: Angebotsart verborgen, Mindestalter freiwillig ' + L);
  await p.selectOption('#o-typ', 'praktikum');
  const ui = await p.evaluate(() => ({
    art: !document.getElementById('o-art-wrap').hidden, opt: document.getElementById('o-alter-opt').hidden,
    pflicht: document.getElementById('o-pflicht').innerText, info: !document.getElementById('o-jarbsch-info').hidden,
    felder: ['o-ende-wrap', 'o-termine-wrap', 'o-stunden-wrap', 'o-plaetze-wrap', 'o-wann-wrap'].every((id) => !document.getElementById(id).hidden),
    label: document.getElementById('o-beginn-label').textContent, gruppe: document.getElementById('o-grp-details-titel').textContent,
    radios: document.querySelectorAll('#o-art-wrap input[type=radio]').length, legend: document.querySelector('#o-art-wrap legend').textContent,
    offen: document.getElementById('o-grp-details').open, grpOpt: document.getElementById('o-grp-details-opt').textContent,
    beginnOpt: document.getElementById('o-beginn-opt').hidden, stReq: document.getElementById('o-stunden').getAttribute('aria-required'),
    stLabel: document.querySelector('label[for="o-stunden"]').textContent, stHint: document.getElementById('o-stunden-hint').textContent
  }));
  ok(ui.art && ui.opt && ui.pflicht.includes('Pflicht sind 8 Angaben') && ui.pflicht.includes('Angebotsart, Mindestalter') && ui.pflicht.includes('Zeitraum oder Termine und Stunden pro Tag'), 'Praktikum: Angebotsart sichtbar, Mindestalter/Zeitraum/Stunden Pflicht, „8 Angaben“ ' + L + ' ' + JSON.stringify(ui));
  ok(ui.offen && ui.grpOpt.includes('Pflicht') && ui.beginnOpt && ui.stReq === 'true' && !ui.stLabel.includes('freiwillig') && ui.stHint.includes('höchstens 7'), 'Praktikum: Abschnitt Zeitraum offen, nicht mehr „freiwillig“, Stunden aria-required, Hinweis 7 Std. ' + L + ' ' + JSON.stringify(ui));
  ok(ui.felder && ui.label === 'Zeitraum von' && ui.gruppe.includes('Zeitraum') && ui.radios === 3 && ui.legend === 'Angebotsart', 'Praktikum: Zeitraum/Termine/Stunden/Plätze/Ferien-Felder, 3 Angebotsarten ' + L);
  const info = await p.locator('#o-jarbsch-info').innerText();
  ok(info.includes('Jugendarbeitsschutz') && info.includes('keine Rechtsberatung') && info.includes('4 Wochen') && !/geprüft|konform/i.test(info.replace('prüft Angebote nicht', '')), 'JArbSchG-Hinweis neutral, ohne „geprüft/konform“ ' + L);

  await p.fill('#o-titel', 'Praktikum Elektrowerkstatt (m/w/d)');
  await p.fill('#o-beschreibung', 'Zwei Wochen in der Werkstatt mitarbeiten, Leitungen verlegen.');
  await p.click('#btn-offer-publish');
  ok((await fehlerText(p, 'o-angebotsart')).includes('Angebotsart') && (await fehlerText(p, 'o-alter')).includes('Mindestalter'), 'Pflicht: Fehler bei fehlender Angebotsart und fehlendem Mindestalter ' + L);
  ok((await fehlerText(p, 'o-beginn')).includes('Zeitraum (von und bis) oder einzelne Termine') && (await fehlerText(p, 'o-stunden')).includes('Stunden pro Tag an'), 'Pflicht: Fehler bei fehlendem Zeitraum/Termin und fehlenden Stunden ' + L);
  ok((await p.locator('#offer-errors li').count()) === 4, 'Pflicht: Fehlerliste mit 4 Einträgen ' + L);
  ok((await p.locator('#o-angebotsart').getAttribute('aria-invalid')) === 'true', 'Pflicht: Angebotsart als ungültig markiert (aria-invalid) ' + L);

  await p.check('#o-angebotsart-freiwillig');
  await p.selectOption('#o-alter', '14');
  ok(await p.locator('#o-jarbsch').isVisible(), 'Unter 15: Warnhinweis Jugendarbeitsschutz sichtbar ' + L);
  await p.click('#btn-offer-publish');
  ok((await fehlerText(p, 'o-alter')).includes('erst ab 15'), 'JArbSchG: freiwilliges Praktikum mit 14 abgelehnt ' + L);
  await p.check('#o-angebotsart');
  ok(await p.locator('#o-schulpraktikum').isChecked() && await p.locator('#o-schulpraktikum').isDisabled(), 'Schulisches Betriebspraktikum: „als Schulpraktikum möglich“ gesetzt und fest ' + L);
  await oeffneDetails(p);
  await p.check('#o-ferien');
  await p.click('#btn-offer-publish');
  ok((await fehlerText(p, 'o-ferien')).includes('nur ein Informationsbesuch'), 'JArbSchG: Ferien mit 14 ohne Informationsbesuch abgelehnt ' + L);
  await p.uncheck('#o-ferien');
  await p.fill('#o-beginn', plusDays(40));
  await p.fill('#o-ende', plusDays(10));
  await p.fill('#o-termine', '12.13.2027');
  await p.fill('#o-plaetze', '0');
  await p.fill('#o-stunden', '11');
  await p.click('#btn-offer-publish');
  ok((await fehlerText(p, 'o-ende')).includes('nicht vor dem Beginn'), 'Zeitraum: Ende vor Beginn erkannt ' + L);
  ok((await fehlerText(p, 'o-termine')).includes('Tag.Monat.Jahr'), 'Termine: ungültiges Datum erkannt ' + L);
  ok((await fehlerText(p, 'o-plaetze')).includes('1 bis 99') && (await fehlerText(p, 'o-stunden')).includes('1 bis 10'), 'Plätze/Stunden: Bereich geprüft ' + L);
  await p.fill('#o-termine', '01.05.2027');
  await p.fill('#o-ende', plusDays(70));
  await p.click('#btn-offer-publish');
  ok((await fehlerText(p, 'o-termine')).includes('nicht beides'), 'Termine und Zeitraum zugleich abgelehnt ' + L);
  await p.fill('#o-termine', '');
  await p.fill('#o-ende', '');
  await p.fill('#o-plaetze', '2');
  await p.fill('#o-stunden', '8');
  await p.click('#btn-offer-publish');
  ok((await fehlerText(p, 'o-ende')).includes('Ende des Zeitraums'), 'Pflicht: nur Beginn ohne Ende abgelehnt ' + L);
  ok((await fehlerText(p, 'o-stunden')).includes('höchstens 7'), 'Stunden: 8 Std. mit 14 Jahren abgelehnt (Obergrenze 7) ' + L);
  await p.fill('#o-ende', plusDays(70));
  await p.fill('#o-stunden', '7');
  ok((await p.locator('#o-grp-details-status').innerText()).includes(de(plusDays(40)) + ' bis ' + de(plusDays(70))) && (await p.locator('#o-grp-details-status').innerText()).includes('2 Plätze'), 'Kurzstatus: Zeitraum und Plätze ' + L + ' ' + await p.locator('#o-grp-details-status').innerText());
  await axe(p, 'Formular Praktikum ' + L);
  await ueberlauf(p, 'Formular Praktikum ' + L);
  await p.screenshot({ path: path.join(HERE, 'formular-' + schema + '-' + width + '.png'), fullPage: true });
  await p.click('#btn-offer-publish');
  await p.waitForFunction(() => document.querySelectorAll('#offers-list .offer').length === 3);
  let st = await stub(p);
  const ins = st.calls.filter((c) => c.t === 'from' && c.table === 'offers' && c.op === 'insert').pop();
  const pl = ins && ins.payload;
  ok(pl && !('company_id' in pl) && pl.angebotsart === 'betriebspraktikum_schule' && pl.mindestalter === 14 && pl.beginn === plusDays(40) && pl.ende === plusDays(70)
     && Array.isArray(pl.termine) && pl.termine.length === 0 && pl.plaetze === 2 && pl.stunden_pro_tag === 7 && pl.ferien_moeglich === false && pl.schulpraktikum_moeglich === true && pl.veroeffentlicht === true,
     'Insert: U-009-Felder explizit, ohne company_id ' + L, JSON.stringify(pl));
  const liste = await p.locator('#offers-list').innerText();
  ok(liste.includes('Zeitraum ' + de(plusDays(40)) + ' bis ' + de(plusDays(70))) && liste.includes('Schulisches Betriebspraktikum') && liste.includes('2 Plätze') && liste.includes('7 Std. pro Tag') && liste.includes('als Schulpraktikum möglich'), 'Liste: Zeitraum, Angebotsart, Plätze, Stunden, Schulpraktikum ' + L, liste);

  // Schnuppertag mit Terminen: Informationsbesuch ab 12 in den Ferien
  await p.click('#btn-new-offer');
  await p.selectOption('#o-typ', 'schnuppertag');
  await p.check('#o-angebotsart-info');
  await p.selectOption('#o-alter', '12');
  ok(!(await p.locator('#o-schulpraktikum').isDisabled()), 'Informationsbesuch: Schulpraktikum-Haken frei wählbar ' + L);
  await p.fill('#o-titel', 'Infotag Werkstatt');
  await p.fill('#o-beschreibung', 'Zuschauen und Fragen stellen, ohne Mitarbeit.');
  await oeffneDetails(p);
  await p.fill('#o-termine', '19.03.2027; 12.3.27, 19.03.2027');
  await p.check('#o-ferien');
  await p.click('#btn-offer-publish');
  ok((await fehlerText(p, 'o-stunden')).includes('Pflicht'), 'Schnuppertag: Stunden pro Tag Pflicht ' + L);
  await p.selectOption('#o-alter', '16');
  await p.fill('#o-stunden', '8');
  await p.click('#btn-offer-publish');
  ok((await fehlerText(p, 'o-stunden')).includes('höchstens 7'), 'Informationsbesuch: 8 Std. auch ab 16 abgelehnt ' + L);
  await p.selectOption('#o-alter', '12');
  await p.fill('#o-stunden', '3');
  ok((await p.locator('#o-grp-details-status').innerText()).includes('2 Termine') && (await p.locator('#o-grp-details-status').innerText()).includes('Ferien'), 'Kurzstatus: Termine und Ferien ' + L);
  await p.click('#btn-offer-publish');
  await p.waitForFunction(() => document.querySelectorAll('#offers-list .offer').length === 4);
  st = await stub(p);
  const pl2 = st.calls.filter((c) => c.t === 'from' && c.table === 'offers' && c.op === 'insert').pop().payload;
  ok(JSON.stringify(pl2.termine) === '["2027-03-12","2027-03-19"]' && pl2.beginn === '2027-03-12' && pl2.ende === null && pl2.ferien_moeglich === true && pl2.angebotsart === 'informationsbesuch' && pl2.schulpraktikum_moeglich === false && pl2.stunden_pro_tag === 3,
     'Insert: Termine sortiert/ohne Doppelte, Beginn = erster Termin, Ferien ' + L, JSON.stringify(pl2));
  ok((await p.locator('#offers-list').innerText()).includes('Termine 12.03.2027, 19.03.2027'), 'Liste: Termine ' + L);

  // Ausbildung: U-009-Felder leer
  await p.click('#btn-new-offer');
  await p.selectOption('#o-typ', 'ausbildung');
  await p.fill('#o-titel', 'Ausbildung Elektroniker (m/w/d)');
  await p.fill('#o-beschreibung', 'Drei Jahre Ausbildung im Handwerksbetrieb.');
  await p.click('#btn-offer-draft');
  await p.waitForFunction(() => document.querySelectorAll('#offers-list .offer').length === 5);
  st = await stub(p);
  const pl3 = st.calls.filter((c) => c.t === 'from' && c.table === 'offers' && c.op === 'insert').pop().payload;
  ok(pl3.angebotsart === null && pl3.ende === null && pl3.termine.length === 0 && pl3.plaetze === null && pl3.stunden_pro_tag === null && pl3.ferien_moeglich === false && pl3.schulpraktikum_moeglich === false && pl3.mindestalter === null,
     'Ausbildung: ohne Mindestalter, U-009-Felder leer ' + L, JSON.stringify(pl3));

  // Altbestand bearbeiten → Pflichtangaben ergänzen → veröffentlichen
  await p.locator('#offers-list .offer', { hasText: 'Altes Praktikum ohne Angebotsart' }).locator('button:has-text("Bearbeiten")').click();
  ok(!(await p.locator('input[name="o-angebotsart"]:checked').count()) && (await p.inputValue('#o-alter')) === '', 'Altbestand: Formular ohne Angebotsart/Mindestalter ' + L);
  await p.check('#o-angebotsart');
  await p.selectOption('#o-alter', '14');
  await p.click('#btn-offer-publish');
  ok((await fehlerText(p, 'o-beginn')).includes('Zeitraum') && (await fehlerText(p, 'o-stunden')).includes('Pflicht'), 'Altbestand: ohne Zeitraum/Stunden nicht veröffentlichbar ' + L);
  await p.fill('#o-beginn', plusDays(20));
  await p.fill('#o-ende', plusDays(30));
  await p.fill('#o-stunden', '6');
  await p.click('#btn-offer-publish');
  await p.waitForFunction(() => Array.from(document.querySelectorAll('#offers-list .offer')).some((li) => li.innerText.includes('Altes Praktikum ohne Angebotsart') && !li.innerText.includes('Bitte ergänzen')));
  st = await stub(p);
  const altNeu = st.offers.filter((o) => o.id === 'alt1')[0];
  ok(altNeu.veroeffentlicht === true && altNeu.angebotsart === 'betriebspraktikum_schule' && altNeu.stunden_pro_tag === 6 && altNeu.ende === plusDays(30), 'Altbestand: ergänzt und veröffentlicht ' + L);
  await axe(p, 'Dashboard Liste ' + L);
  ok(s.fehler.length === 0 && s.extern.length === 0, 'Dashboard: keine JS-Fehler/externen Requests ' + L + ' ' + s.fehler.concat(s.extern).join(' | '));
  await s.context.close();
}

// B. SQL von U-009 noch nicht eingespielt: Dashboard und Angebotsseite laufen ohne die neuen Felder
async function ohneU009(browser) {
  const s = await neueSeite(browser, { width: 1280, seed: seed([offer({ id: 'x1', typ: 'praktikum', titel: 'Praktikum alt', mindestalter: 14 })], { ohneU009: true }) });
  const p = s.page;
  await p.goto(BASE + 'dashboard-unternehmen.html');
  await p.waitForSelector('#app:not([hidden])');
  ok((await p.locator('#offers-list .offer').count()) === 1 && !(await p.locator('#offers-list').innerText()).includes('Bitte ergänzen'), 'ohne U-009-SQL: Liste lädt, kein Ergänzen-Hinweis');
  await p.click('#btn-new-offer');
  await p.selectOption('#o-typ', 'praktikum');
  ok(await p.locator('#o-art-wrap').isHidden() && await p.locator('#o-ende-wrap').isHidden(), 'ohne U-009-SQL: keine Praktikumsbörse-Felder');
  await p.fill('#o-titel', 'Praktikum ohne neue Felder');
  await p.fill('#o-beschreibung', 'Speichern muss auch ohne die neuen Spalten gehen.');
  await p.click('#btn-offer-draft');
  await p.waitForFunction(() => document.querySelectorAll('#offers-list .offer').length === 2);
  const st = await stub(p);
  const pl = st.calls.filter((c) => c.t === 'from' && c.table === 'offers' && c.op === 'insert').pop().payload;
  ok(!('angebotsart' in pl) && !('termine' in pl), 'ohne U-009-SQL: Insert ohne neue Spalten');
  await p.goto(BASE + 'angebote.html');
  await p.waitForSelector('#list article');
  ok((await p.locator('#list article').count()) === 1, 'ohne U-009-SQL: Angebotsseite zeigt Angebote');
  ok(s.fehler.length === 0, 'ohne U-009-SQL: keine JS-Fehler ' + s.fehler.join(' | '));
  await s.context.close();
}

// ---------------------------------------------------------------------
// C. angebote.html: Filter und Anzeige
// ---------------------------------------------------------------------
async function titel(p) { return (await p.locator('#list article h2').allInnerTexts()).sort().join(' | '); }
async function angebote(browser, width, schema) {
  const L = schema + '@' + width;
  const s = await neueSeite(browser, { width, schema, seed: seed(BOERSE) });
  const p = s.page;
  await p.goto(BASE + 'angebote.html');
  await p.waitForSelector('#list article');
  ok((await p.locator('#list article').count()) === 5, 'Liste: 5 aktuelle Angebote (vergangene Termine ausgeblendet) ' + L + ' ' + await titel(p));
  ok((await titel(p)).includes('Praktikum Bochum läuft'), 'Liste: begonnener Zeitraum mit Ende in der Zukunft sichtbar ' + L);
  const k1 = await p.locator('#list article', { hasText: 'Schulpraktikum Werkstatt' }).innerText();
  ok(k1.includes('Schulisches Betriebspraktikum') && k1.includes('Zeitraum: ' + de(plusDays(10)) + ' bis ' + de(plusDays(40))) && k1.includes('Plätze: 2') && k1.includes('Stunden pro Tag: 7') && k1.includes('ab 13 Jahren') && k1.includes('Als Schulpraktikum möglich'),
     'Karte: Angebotsart, Zeitraum, Plätze, Stunden, Alter, Schulpraktikum ' + L, k1);
  const k3 = await p.locator('#list article', { hasText: 'Infotag Labor' }).innerText();
  ok(k3.includes('Termin: ' + de(plusDays(20))) && !k3.includes(de(plusDays(-3))) && k3.includes('In den Ferien möglich') && k3.includes('Informationsbesuch ohne Mitarbeit'), 'Karte: nur künftige Termine, Ferien, Informationsbesuch ' + L, k3);

  // Runde 2: Kasten „Mehr Praktika und Ausbildungsplätze“ – nur die drei geprüften URLs, ohne Parameter, neues Tab, noopener
  const ext = await p.evaluate(() => {
    const box = document.getElementById('extern-boersen');
    if (!box) return null;
    return { titel: box.innerText, label: box.getAttribute('aria-labelledby'),
      links: Array.from(box.querySelectorAll('a')).map((a) => ({ href: a.getAttribute('href'), target: a.getAttribute('target'), rel: a.getAttribute('rel') || '' })),
      alleExtern: Array.from(document.querySelectorAll('main a[href^="http"]')).map((a) => a.getAttribute('href')) };
  });
  const SOLL = ['https://www.lehrstellen-radar.de/', 'https://www.arbeitsagentur.de/jobsuche/', 'https://www.arbeitsagentur.de/bildung/ausbildung'];
  ok(ext && ext.titel.includes('Mehr Praktika und Ausbildungsplätze') && ext.label === 'extern-titel', 'Externe Börsen: Kasten mit Titel ' + L);
  ok(ext && JSON.stringify(ext.links.map((x) => x.href)) === JSON.stringify(SOLL), 'Externe Börsen: genau die drei geprüften URLs ' + L, ext && JSON.stringify(ext.links));
  ok(ext && ext.links.every((x) => x.target === '_blank' && x.rel.split(' ').includes('noopener') && x.href.indexOf('?') === -1 && x.href.indexOf('#') === -1), 'Externe Börsen: target=_blank, rel=noopener, ohne Parameter ' + L);
  ok(ext && ext.titel.includes('externe Angebote') && ext.titel.includes('nicht verantwortlich für deren Inhalte'), 'Externe Börsen: Hinweis „externe Angebote, nicht verantwortlich“ ' + L);
  ok(ext && !/ihk|meine-?ausbildung/i.test(ext.alleExtern.join(' ')), 'Externe Börsen: kein IHK-Link bis zur Bestätigung ' + L);

  // Mobil: weitere Filter eingeklappt
  if (width < 760) {
    ok(await p.locator('#f-alter').isHidden() && await p.locator('#filter-toggle').isVisible(), 'mobil: weitere Filter eingeklappt ' + L);
    await p.click('#filter-toggle');
    ok(await p.locator('#f-alter').isVisible() && (await p.getAttribute('#filter-toggle', 'aria-expanded')) === 'true', 'mobil: weitere Filter aufklappbar ' + L);
  } else {
    ok(await p.locator('#filter-toggle').isHidden() && await p.locator('#f-alter').isVisible(), 'breit: alle Filter sichtbar ' + L);
  }
  await axe(p, 'Angebote Filter offen ' + L);
  await ueberlauf(p, 'Angebote ' + L);

  // Ferien / Schulpraktikum
  await p.check('#f-ferien');
  ok((await titel(p)) === 'Ferienpraktikum Lager | Infotag Labor', 'Filter Ferien ' + L + ' ' + await titel(p));
  await p.uncheck('#f-ferien');
  await p.check('#f-schul');
  ok((await titel(p)) === 'Praktikum Bochum läuft | Schulpraktikum Werkstatt', 'Filter Schulpraktikum ' + L + ' ' + await titel(p));
  ok((await p.locator('#filter-toggle-label').innerText()).includes('(1 aktiv)') && await p.locator('#reset').isVisible(), 'Filter aktiv: Zähler im Knopf, Zurücksetzen sichtbar ' + L);
  await p.uncheck('#f-schul');

  // Alter (nur lokal)
  await p.selectOption('#f-alter', '13');
  ok((await titel(p)) === 'Ausbildung Industriekaufleute | Infotag Labor | Schulpraktikum Werkstatt', 'Alter 13: nur Schulpraktikum/Informationsbesuch (+ Ausbildung) ' + L + ' ' + await titel(p));
  ok(await p.locator('#alter-hinweis').isVisible() && (await p.locator('#alter-hinweis').innerText()).includes('nur als Praktikum über deine Schule'), 'Alter 13: Hinweis unter 15 ' + L);
  await p.selectOption('#f-alter', '16');
  ok((await p.locator('#list article').count()) === 5 && await p.locator('#alter-hinweis').isHidden(), 'Alter 16: alle 5, kein Hinweis ' + L);
  await p.selectOption('#f-alter', '');

  // Umkreis (PLZ-Anfang)
  await p.fill('#f-ort', '44135');
  ok((await p.locator('#list article').count()) === 0, 'Umkreis aus: 44135 genau → keine Treffer ' + L);
  await p.selectOption('#f-umkreis', '3');
  ok((await titel(p)) === 'Ferienpraktikum Lager | Schulpraktikum Werkstatt', 'Umkreis 3 Ziffern (441…) ' + L + ' ' + await titel(p));
  await p.selectOption('#f-umkreis', '2');
  ok((await titel(p)) === 'Ferienpraktikum Lager | Praktikum Bochum läuft | Schulpraktikum Werkstatt', 'Umkreis 2 Ziffern (44…) ' + L + ' ' + await titel(p));
  await p.fill('#f-ort', 'Dortmund');
  ok((await p.locator('#f-umkreis-hint').innerText()).includes('vollständige Postleitzahl'), 'Umkreis ohne PLZ: Hinweis ' + L);
  await p.fill('#f-ort', '');
  await p.selectOption('#f-umkreis', '');

  // Zeitraum
  await p.fill('#f-von', plusDays(15));
  await p.fill('#f-bis', plusDays(25));
  ok((await titel(p)) === 'Infotag Labor | Schulpraktikum Werkstatt', 'Zeitraum: Überschneidung und Termin im Bereich ' + L + ' ' + await titel(p));
  await p.fill('#f-bis', plusDays(5));
  ok((await p.locator('#f-zeit-hint').innerText()).includes('liegt vor') && (await p.locator('#list article').count()) === 5, 'Zeitraum verdreht: Hinweis, nicht gefiltert ' + L);
  await p.selectOption('#f-alter', '14');
  await p.click('#reset');
  ok((await p.locator('#list article').count()) === 5 && (await p.inputValue('#f-alter')) === '' && (await p.inputValue('#f-von')) === '' && await p.locator('#reset').isHidden(), 'Zurücksetzen: alle Filter leer ' + L);

  // Datensparsamkeit: nichts gespeichert, nichts gesendet
  await p.selectOption('#f-alter', '14');
  await p.fill('#f-ort', '44137');
  const st = await stub(p);
  const rpcs = st.calls.filter((c) => c.t === 'rpc');
  ok(rpcs.every((c) => c.anon === true && (c.name === 'list_public_offers' ? !c.params || !Object.keys(c.params).length : c.name.startsWith('offer_'))), 'Datensparsamkeit: nur anonyme RPCs, Alter/PLZ nicht gesendet ' + L, JSON.stringify(rpcs));
  const speicher = await p.evaluate(() => ({ ls: Object.keys(localStorage).filter((k) => k !== '__stub'), ss: Object.keys(sessionStorage), cookie: document.cookie, hash: location.hash, search: location.search }));
  ok(!speicher.ls.length && !speicher.ss.length && !speicher.cookie && !speicher.hash && !speicher.search, 'Datensparsamkeit: kein Speicher, keine Cookies, nichts in der Adresse ' + L, JSON.stringify(speicher));
  ok((await p.locator('#f-alter').getAttribute('autocomplete')) === 'off' && (await p.locator('label[for="f-alter"]').count()) === 1, 'Alter: Label vorhanden, autocomplete=off ' + L);
  await axe(p, 'Angebote gefiltert ' + L);
  await p.screenshot({ path: path.join(HERE, 'angebote-' + schema + '-' + width + '.png'), fullPage: true });
  ok(s.fehler.length === 0 && s.extern.length === 0, 'Angebote: keine JS-Fehler/externen Requests ' + L + ' ' + s.fehler.concat(s.extern).join(' | '));
  await s.context.close();
}

async function beispiel(browser) {
  const s = await neueSeite(browser, { width: 390, seed: seed([]) });
  const p = s.page;
  await p.goto(BASE + 'angebote.html?beispiel=1');
  await p.waitForSelector('#list article');
  const t = await p.locator('#list').innerText();
  ok((await p.locator('#list article').count()) === 3 && t.includes('Schulisches Betriebspraktikum') && t.includes('In den Ferien möglich'), 'Beispieldaten: mit U-009-Feldern');
  ok(s.fehler.length === 0, 'Beispieldaten: keine JS-Fehler ' + s.fehler.join(' | '));
  await s.context.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const laeufe = [
    () => dashboard(browser, 390, 'light'), () => dashboard(browser, 1280, 'dark'),
    () => angebote(browser, 390, 'light'), () => angebote(browser, 390, 'dark'), () => angebote(browser, 1280, 'light'),
    () => ohneU009(browser), () => beispiel(browser)
  ];
  for (const l of laeufe) {
    try { await l(); } catch (e) { ok(false, 'Lauf ohne Abbruch: ' + (e && e.stack || e)); }
  }
  await browser.close();
  process.exit(P.ende('Unternehmen U-009'));
})();
