// Playwright: U-008 Unternehmensbereich – Kennzahlen seit Pilotstart, Monatsverlauf (Tabelle + Balken),
// Druckansicht, CSV-Export, „Beschreibung geöffnet“ statt „Aufrufe“, „kein Link hinterlegt“ statt „0 Klicks“,
// Tipp ?quelle=edufy (Knopf), Angebotsformular mobil mit eingeklappten freiwilligen Abschnitten,
// neutraler Prüfdauer-Hinweis (Marker PRUEFDAUER, keine erfundene Frist).
// Supabase-Stub (tests/e2e/stubs/supabase-unternehmen.js), Seiten per Route aus dem Repo.
// Aufruf: node tests/e2e/unternehmen_u008.test.js   (Screenshots/PDF: $EDUFY_TEST_SHOTS/unternehmen-u008)
'use strict';
const path = require('path');
const fs = require('fs');
const C = require('./lib/common');
const { chromium } = C.mod('playwright');

const ROOT = C.REPO;
const HERE = C.shotDir('unternehmen-u008');
const AXE = C.axeQuelle();
const STUB = C.stub('supabase-unternehmen.js');
const BASE = 'http://edufy.test/';
const TYPES = { html: 'text/html', js: 'application/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', woff2: 'font/woff2', png: 'image/png' };
const P = C.pruefer();
const ok = P.ok_;

function plusDays(n) { const d = new Date(); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function monatKey(iso) { return iso.slice(0, 7); }
// Anzahl Monate von a bis b (beide eingeschlossen)
function monate(a, b) { return (Number(b.slice(0, 4)) - Number(a.slice(0, 4))) * 12 + Number(b.slice(5, 7)) - Number(a.slice(5, 7)) + 1; }

const START = plusDays(-70);
const HEUTE = plusDays(0);

function seed(status) {
  const pilot = status === 'pilot_aktiv';
  return {
    users: [{ id: 'u1', email: 'sandra@firma.de', password: 'geheim123', confirmed: true, user_metadata: { rolle: 'unternehmen' } }],
    session: 'u1', confirm: true, seq: 100, calls: [], clients: [],
    companies: [{ id: 'c1', name: 'Muster GmbH', rechtsform: 'gmbh', branche: 'industrie', groesse: '250+', strasse: 'Weg 1', plz: '44137', ort: 'Dortmund',
      website: 'https://www.muster.de', kurzbeschreibung: '', status: status, pilot_start: pilot ? START : null, pilot_ende: pilot ? plusDays(110) : null }],
    members: [{ user_id: 'u1', company_id: 'c1', rolle: 'admin', vorname: 'Sandra', nachname: 'Berger', funktion: 'personal', telefon: '', email: 'sandra@firma.de' }],
    offers: [
      { id: 'o1', company_id: 'c1', typ: 'ausbildung', titel: '=Ausbildung Industriekaufmann/-frau; Start 2027', beschreibung: 'Drei Jahre Ausbildung mit Stationen in allen Abteilungen.', beruf_id: null,
        plz: '44137', ort: 'Dortmund', beginn: null, dauer: '3 Jahre', mindestalter: 16, veroeffentlicht: true, veroeffentlicht_am: new Date().toISOString(), sichtbarkeit: 'alle',
        sichtbar_plz_bereiche: [], sichtbar_fuer_schulen: [], bewerbung_url: 'https://www.muster.de/karriere', bewerbung_hinweis: null, verguetung_euro_monat: 1100, verguetung_text: null, updated_at: new Date().toISOString() },
      { id: 'o2', company_id: 'c1', typ: 'praktikum', titel: 'Schülerpraktikum Werkstatt (m/w/d)', beschreibung: 'Zwei Wochen mitarbeiten, einfach anrufen.', beruf_id: null,
        plz: '44137', ort: 'Dortmund', beginn: null, dauer: '2 Wochen', mindestalter: null, veroeffentlicht: true, veroeffentlicht_am: new Date().toISOString(), sichtbarkeit: 'alle',
        sichtbar_plz_bereiche: [], sichtbar_fuer_schulen: [], bewerbung_url: null, bewerbung_hinweis: 'Einfach anrufen: 0231 000000', verguetung_euro_monat: null, verguetung_text: null, updated_at: new Date().toISOString() }
    ],
    // letzte 30 Tage (offer_stats) – im Stub zugleich der laufende Monat
    views: { 'o1:detail': 5, 'o1:bewerbung': 2, 'o2:detail': 3 },
    // frühere Monate (offer_stats_monate)
    verlauf: [
      { offer_id: 'o1', monat: monatKey(START) + '-01', aufrufe: 10, bewerbung_klicks: 4 },
      { offer_id: 'o2', monat: monatKey(START) + '-01', aufrufe: 7, bewerbung_klicks: 0 }
    ],
    schools: [], stats: {}
  };
}

async function neueSeite(browser, o) {
  const context = await browser.newContext({ viewport: { width: o.width, height: 844 }, deviceScaleFactor: 1, colorScheme: o.schema || 'light', isMobile: o.width < 500, hasTouch: o.width < 500, acceptDownloads: true });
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

async function kennzahlen(browser, width, schema) {
  const L = schema + '@' + width;
  const s = await neueSeite(browser, { width, schema, seed: seed('pilot_aktiv') });
  const p = s.page;
  await p.goto(BASE + 'dashboard-unternehmen.html');
  await p.waitForSelector('#app:not([hidden])');

  // KPI-Karten: seit Pilotstart (Verlauf + laufender Monat), Zusatz 30 Tage
  const kpi = await p.locator('#offer-kpis').innerText();
  ok(kpi.includes('Beschreibung geöffnet (seit Pilotstart)') && kpi.includes('25') && kpi.includes('letzte 30 Tage: 8'), 'KPI: Beschreibung geöffnet seit Pilotstart 25, 30 Tage 8 ' + L + ' ' + kpi.split('\n').join(' / '));
  ok(kpi.includes('Klicks auf „Zur Bewerbung“ (seit Pilotstart)') && kpi.includes('\n6\n') && kpi.includes('1 von 2 Angeboten mit Link'), 'KPI: Klicks seit Pilotstart 6, Hinweis Angebote mit Link ' + L + ' ' + kpi.split('\n').join(' / '));
  const sichtbar = await p.evaluate(() => document.body.innerText);
  ok(!sichtbar.includes('Aufrufe'), 'Dashboard: Begriff „Aufrufe“ nicht mehr sichtbar ' + L);

  // Angebotsliste: ohne Link kein „0 Klicks“
  const liste = await p.locator('#offers-list').innerText();
  ok(liste.includes('Beschreibung geöffnet: 15 seit Pilotstart · 5 in den letzten 30 Tagen') && liste.includes('Klicks auf „Zur Bewerbung“: 6 seit Pilotstart · 2 in den letzten 30 Tagen'), 'Liste: Angebot mit Link – seit Pilotstart und 30 Tage ' + L, liste);
  ok(liste.includes('Klicks auf „Zur Bewerbung“: kein Link hinterlegt') && !liste.includes('Klicks auf „Zur Bewerbung“: 0'), 'Liste: Angebot ohne Link → „kein Link hinterlegt“ statt 0 ' + L);

  // Kennzahlen-Abschnitt
  ok(await p.locator('#kennzahlen').isVisible() && await p.locator('#nav-kennzahlen').isVisible(), 'Kennzahlen: Abschnitt + Sprunglink sichtbar ' + L);
  const zeitraum = await p.locator('#kz-zeitraum').innerText();
  const startDe = START.split('-').reverse().join('.');
  ok(zeitraum.includes('seit Pilotstart am ' + startDe) && zeitraum.includes('Stand: ' + HEUTE.split('-').reverse().join('.')), 'Kennzahlen: Zeitraum klar beschriftet ' + L + ' ' + zeitraum);
  const def = await p.locator('.eu-kz-def').innerText();
  ok(def.includes('Beschreibung lesen') && def.includes('nur in der Liste') && def.includes('Ohne hinterlegten Link zählen wir keine Klicks'), 'Kennzahlen: Definitionen (Beschreibung geöffnet, ohne Link keine Klicks) ' + L);
  const nMon = monate(START, HEUTE);
  const mon = await p.evaluate(() => ({
    rows: Array.from(document.querySelectorAll('#kz-monate tbody tr')).map((tr) => Array.from(tr.children).map((c) => c.innerText.trim())),
    foot: Array.from(document.querySelectorAll('#kz-monate tfoot tr > *')).map((c) => c.innerText.trim()),
    thScope: Array.from(document.querySelectorAll('#kz-monate tbody th')).every((t) => t.getAttribute('scope') === 'row'),
    bars: Array.from(document.querySelectorAll('#kz-monate .eu-kz-bar')).every((b) => b.getAttribute('aria-hidden') === 'true'),
    cap: document.querySelector('#kz-monate caption').innerText,
    region: document.querySelector('#kz-monate').closest('.ed-table-wrap').getAttribute('tabindex') === '0'
  }));
  ok(mon.rows.length === nMon, 'Monatsverlauf: ein Eintrag je Monat seit Pilotstart (' + nMon + ') ' + L + ' ' + mon.rows.length);
  ok(mon.rows[0] && (START.slice(8) === '01' || mon.rows[0][0].includes('(ab ')) && mon.rows[0][1] === '17' && mon.rows[0][2] === '4', 'Monatsverlauf: erster (angebrochener) Monat mit Werten ' + L + ' ' + JSON.stringify(mon.rows[0]));
  const letzte = mon.rows[mon.rows.length - 1] || [];
  ok(letzte[0] && letzte[0].includes('(bis heute)') && letzte[1] === '8' && letzte[2] === '2', 'Monatsverlauf: laufender Monat „bis heute“ ' + L + ' ' + JSON.stringify(letzte));
  ok(mon.rows.slice(1, -1).every((r) => r[1] === '0' && r[2] === '0'), 'Monatsverlauf: Monate ohne Zählung mit 0 ' + L);
  ok(mon.foot.join('|') === 'Summe seit Pilotstart|25|6', 'Monatsverlauf: Summe seit Pilotstart ' + L + ' ' + mon.foot.join('|'));
  ok(mon.thScope && mon.bars && mon.cap.includes('Monatsverlauf') && mon.region, 'Monatsverlauf: Tabelle barrierefrei (caption, th scope, Balken aria-hidden, scrollbarer Bereich fokussierbar) ' + L);
  const je = await p.evaluate(() => Array.from(document.querySelectorAll('#kz-angebote tbody tr')).map((tr) => Array.from(tr.children).map((c) => c.innerText.trim().split('\n').join(' '))));
  ok(je.length === 2 && je[0].slice(1).join('|') === '15|5|6|2', 'Je Angebot: seit Pilotstart/30 Tage ' + L + ' ' + JSON.stringify(je));
  ok(je[1] && je[1].slice(1).join('|') === '10|3|kein Link hinterlegt', 'Je Angebot: ohne Link „kein Link hinterlegt“ ' + L + ' ' + JSON.stringify(je[1]));
  const balken = await p.evaluate(() => Array.from(document.querySelectorAll('#kz-monate tbody tr:first-child .eu-kz-bar > span')).map((b) => b.style.width));
  ok(balken.join() === '100%,100%', 'Monatsverlauf: Balken relativ zum Höchstwert ' + L + ' ' + balken.join());
  await axe(p, 'Dashboard Kennzahlen ' + L);
  await ueberlauf(p, 'Dashboard Kennzahlen ' + L);

  if (width === 1280 && schema === 'light') {
    // CSV-Export
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#btn-kz-csv')]);
    const datei = path.join(HERE, 'kennzahlen.csv');
    await dl.saveAs(datei);
    const csv = fs.readFileSync(datei, 'utf8');
    const zeilen = csv.replace(/^﻿/, '').trim().split('\r\n');
    ok(csv.charCodeAt(0) === 0xfeff && dl.suggestedFilename() === 'edufy-kennzahlen-' + HEUTE + '.csv', 'CSV: UTF-8 mit BOM, Dateiname mit Datum ' + dl.suggestedFilename());
    ok(zeilen[0] === 'Monat;Angebot;Art;Status;Beschreibung geöffnet;Klicks auf „Zur Bewerbung“;Bewerbungslink hinterlegt', 'CSV: Kopfzeile ' + zeilen[0]);
    ok(zeilen.length === 1 + 2 * nMon + 2, 'CSV: je Angebot und Monat + 2 Summenzeilen ' + zeilen.length);
    ok(zeilen.some((z) => z === monatKey(START) + ';"\'=Ausbildung Industriekaufmann/-frau; Start 2027";Ausbildung;veröffentlicht;10;4;ja'), 'CSV: Formel-Injektion entschärft, Semikolon im Titel gequotet', zeilen.slice(0, 3).join(' / '));
    ok(zeilen.some((z) => z.startsWith('Summe seit Pilotstart (' + startDe + ');Schülerpraktikum Werkstatt (m/w/d);Praktikum;veröffentlicht;10;0;nein')), 'CSV: Summenzeile je Angebot');
    ok(!/sandra|berger|@/i.test(csv), 'CSV: keine Personen- oder Kontaktdaten');
    ok((await p.locator('#kz-status').innerText()).includes('CSV-Datei wurde erstellt'), 'CSV: Rückmeldung per Statuszeile');
    // Druckansicht: nur Kennzahlen
    await p.evaluate(() => { window.__gedruckt = 0; window.print = function () { window.__gedruckt++; window.__klasse = document.body.classList.contains('eu-print-kz'); }; });
    await p.click('#btn-kz-print');
    ok(await p.evaluate(() => window.__gedruckt === 1 && window.__klasse === true), 'Druck: window.print mit Druckklasse aufgerufen');
    await p.evaluate(() => document.body.classList.add('eu-print-kz'));
    await p.emulateMedia({ media: 'print' });
    const druck = await p.evaluate(() => ({
      kz: getComputedStyle(document.getElementById('kennzahlen')).display !== 'none',
      andere: ['angebote', 'statistik', 'profil', 'meine-daten', 'status-card'].map((id) => getComputedStyle(document.getElementById(id)).display),
      knoepfe: getComputedStyle(document.getElementById('btn-kz-csv').closest('.eu-no-print')).display,
      kopf: getComputedStyle(document.getElementById('kz-print-kopf')).display, kopfText: document.getElementById('kz-print-kopf').innerText
    }));
    ok(druck.kz && druck.andere.every((d) => d === 'none') && druck.knoepfe === 'none' && druck.kopf === 'block' && druck.kopfText.includes('Muster GmbH'), 'Druck: nur Kennzahlen mit Kopfzeile (Firma, Stand), ohne Knöpfe ' + JSON.stringify(druck));
    await p.pdf({ path: path.join(HERE, 'kennzahlen.pdf'), format: 'A4' });
    await p.emulateMedia({ media: 'screen' });
    await p.evaluate(() => document.body.classList.remove('eu-print-kz'));
  }
  await p.screenshot({ path: path.join(HERE, 'dash-kennzahlen-' + schema + '-' + width + '.png'), fullPage: true });
  ok(s.fehler.length === 0 && s.extern.length === 0, 'Kennzahlen: keine JS-Fehler/externen Requests ' + L + ' ' + s.fehler.concat(s.extern).join(' | '));
  await s.context.close();
}

async function formular(browser, width) {
  const L = '@' + width;
  const s = await neueSeite(browser, { width, schema: 'dark', seed: seed('pilot_aktiv') });
  const p = s.page;
  await p.goto(BASE + 'dashboard-unternehmen.html');
  await p.waitForSelector('#app:not([hidden])');
  await p.click('#btn-new-offer');
  const offen = await p.evaluate(() => Array.from(document.querySelectorAll('#offer-form details.eu-opt-group')).map((d) => d.open));
  ok(offen.length === 4 && offen.every((o) => o === (width >= 960)), 'Formular: freiwillige Abschnitte ' + (width >= 960 ? 'offen' : 'eingeklappt') + ' ' + L + ' ' + JSON.stringify(offen));
  ok((await p.locator('#o-pflicht').innerText()).includes('Pflicht sind nur 4 Angaben'), 'Formular: Hinweis „Pflicht sind nur 4 Angaben“ ' + L);
  const status = await p.evaluate(() => ['details', 'verguetung', 'bewerbung', 'sicht'].map((k) => document.getElementById('o-grp-' + k + '-status').textContent));
  ok(status.join('|') === 'keine Angaben|nicht angegeben|nicht angegeben|Für alle', 'Formular: Kurzstatus in den Abschnittstiteln ' + L + ' ' + status.join('|'));
  if (width < 960) {
    const m = await p.evaluate(() => {
      const f = document.getElementById('offer-form').getBoundingClientRect();
      const b = document.getElementById('btn-offer-publish').getBoundingClientRect();
      return { formHoehe: Math.round(f.height), pubAbstand: Math.round(b.top - f.top), vh: window.innerHeight };
    });
    ok(m.pubAbstand < 2.5 * m.vh, 'Formular mobil: „Veröffentlichen“ nach höchstens 2,5 Bildschirmhöhen (vorher ~6) ' + JSON.stringify(m));
    // Pflichtfelder + Veröffentlichen ohne freiwillige Abschnitte
    await p.selectOption('#o-typ', 'praktikum');
    await p.fill('#o-titel', 'Schnupperpraktikum Elektro (m/w/d)');
    await p.fill('#o-beschreibung', 'Zwei Wochen in der Werkstatt mitarbeiten und Messgeräte kennenlernen.');
    await p.check('#o-angebotsart');   // U-009: Angebotsart + Mindestalter Pflicht
    await p.selectOption('#o-alter', '14');
    await p.fill('#o-termine', '12.03.2030');   // U-009 Runde 2: Termin + Stunden pro Tag Pflicht
    await p.fill('#o-stunden', '6');
    ok(await p.locator('#o-jarbsch').isVisible(), 'Formular: JArbSchG-Hinweis bei Praktikum sichtbar, obwohl Abschnitt eingeklappt ' + L);
    // Fehler in eingeklapptem Abschnitt → Abschnitt öffnet sich
    await p.evaluate(() => { document.getElementById('o-bewerbung-url').value = 'http://www.muster.de'; });
    await p.click('#btn-offer-publish');
    ok(await p.locator('#o-grp-bewerbung').evaluate((d) => d.open) && await p.locator('#o-bewerbung-url-err').isVisible(), 'Formular: Fehler im eingeklappten Abschnitt öffnet ihn ' + L);
  } else {
    await p.selectOption('#o-typ', 'praktikum');
    await p.fill('#o-titel', 'Schnupperpraktikum Elektro (m/w/d)');
    await p.fill('#o-beschreibung', 'Zwei Wochen in der Werkstatt mitarbeiten und Messgeräte kennenlernen.');
    await p.check('#o-angebotsart');   // U-009: Angebotsart + Mindestalter Pflicht
    await p.selectOption('#o-alter', '14');
    await p.fill('#o-termine', '12.03.2030');   // U-009 Runde 2: Termin + Stunden pro Tag Pflicht
    await p.fill('#o-stunden', '6');
  }
  if (!(await p.locator('#o-grp-bewerbung').evaluate((d) => d.open))) await p.click('#o-grp-bewerbung > summary');
  // Tipp ?quelle=edufy + Knopf
  ok((await p.locator('#o-quelle-tipp').innerText()).includes('?quelle=edufy') && (await p.locator('#o-quelle-tipp').innerText()).includes('keine Daten über Schülerinnen und Schüler'), 'Tipp: Kennzeichen ?quelle=edufy erklärt ' + L);
  await p.fill('#o-bewerbung-url', '');
  await p.click('#btn-quelle');
  ok((await p.locator('#o-quelle-status').innerText()).includes('zuerst Ihren Link'), 'Tipp: leerer Link → Hinweis ' + L);
  const faelle = [
    ['https://www.muster.de/karriere', 'https://www.muster.de/karriere?quelle=edufy'],
    ['https://www.muster.de/jobs?id=7#form', 'https://www.muster.de/jobs?id=7&quelle=edufy#form'],
    ['https://www.muster.de/jobs?', 'https://www.muster.de/jobs?quelle=edufy']
  ];
  for (const [ein, aus] of faelle) {
    await p.fill('#o-bewerbung-url', ein);
    await p.click('#btn-quelle');
    ok((await p.inputValue('#o-bewerbung-url')) === aus, 'Tipp: Kennzeichen angehängt ' + ein + ' → ' + aus + ' ' + L + ' ' + (await p.inputValue('#o-bewerbung-url')));
  }
  await p.click('#btn-quelle');
  ok((await p.inputValue('#o-bewerbung-url')) === 'https://www.muster.de/jobs?quelle=edufy' && (await p.locator('#o-quelle-status').innerText()).includes('schon ein Kennzeichen'), 'Tipp: kein doppeltes Kennzeichen ' + L);
  ok((await p.locator('#o-grp-bewerbung-status').innerText()) === 'Link mit Kennzeichen', 'Formular: Kurzstatus „Link mit Kennzeichen“ ' + L);
  await axe(p, 'Angebotsformular ' + L);
  await ueberlauf(p, 'Angebotsformular ' + L);
  const klein = await p.evaluate(() => Array.from(document.querySelectorAll('#offer-form button, #offer-form summary, #kennzahlen button'))
    .filter((e) => e.offsetParent !== null).map((e) => ({ t: (e.id || e.textContent).trim().slice(0, 30), h: Math.round(e.getBoundingClientRect().height) })).filter((x) => x.h < 44));
  ok(klein.length === 0, 'Tippziele ≥ 44 px (Abschnitte, Knöpfe) ' + L + ' ' + JSON.stringify(klein));
  await p.click('#btn-offer-publish');
  await p.waitForFunction(() => document.querySelectorAll('#offers-list .offer').length === 3);
  const st = JSON.parse(await p.evaluate(() => localStorage.getItem('__stub')));
  const neu = st.offers.filter((o) => o.titel === 'Schnupperpraktikum Elektro (m/w/d)')[0];
  ok(neu && neu.veroeffentlicht === true && neu.bewerbung_url === 'https://www.muster.de/jobs?quelle=edufy', 'Formular: veröffentlicht mit Kennzeichen am Link ' + L);
  await p.screenshot({ path: path.join(HERE, 'formular-' + width + '.png'), fullPage: true });
  ok(s.fehler.length === 0 && s.extern.length === 0, 'Formular: keine JS-Fehler/externen Requests ' + L + ' ' + s.fehler.concat(s.extern).join(' | '));
  await s.context.close();
}

async function pruefdauer(browser) {
  // statisch: Marker PRUEFDAUER, neutraler Text, keine erfundene Frist
  const dateien = ['registrierung-unternehmen.html', 'unternehmen-bestaetigung.html', 'dashboard-unternehmen.html'];
  for (const f of dateien) {
    const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
    ok(src.includes('PRUEFDAUER'), f + ': Stelle für die Prüfdauer-Zusage markiert (PRUEFDAUER)');
    ok(src.includes('melden uns per E-Mail, sobald Ihr Zugang freigeschaltet ist'), f + ': neutraler Text „sobald Ihr Zugang freigeschaltet ist“');
    const ohneKommentare = src.replace(/<!--[\s\S]*?-->/g, '').split('\n').filter((z) => !z.trim().startsWith('//')).join('\n');
    ok(!/\d+\s*(Werktag|Arbeitstag|Wochen? nach der Registrierung)/.test(ohneKommentare) && !/in Kürze/.test(ohneKommentare), f + ': keine Frist zugesagt');
  }
  // Bestätigung und Dashboard im Status „registriert“
  const s = await neueSeite(browser, { width: 390, seed: seed('registriert') });
  const p = s.page;
  await p.goto(BASE + 'unternehmen-bestaetigung.html');
  await p.waitForFunction(() => document.getElementById('badge-pruefung').textContent.includes('wartet'));
  const t = await p.locator('main').innerText();
  ok(t.includes('sobald Ihr Zugang freigeschaltet ist'), 'Bestätigung: Prüfhinweis neutral');
  await p.goto(BASE + 'dashboard-unternehmen.html');
  await p.waitForSelector('#app:not([hidden])');
  ok((await p.locator('#status-text').innerText()).includes('sobald Ihr Zugang freigeschaltet ist'), 'Dashboard (registriert): Prüfhinweis neutral');
  ok(await p.locator('#kennzahlen').isHidden() && await p.locator('#nav-kennzahlen').isHidden(), 'Dashboard (registriert): ohne Pilotstart keine Kennzahlen');
  ok(s.fehler.length === 0, 'Prüfdauer: keine JS-Fehler ' + s.fehler.join(' | '));
  await s.context.close();
}

async function ohneMonatsRpc(browser) {
  // SQL von U-008 noch nicht eingespielt → 30-Tage-Zahlen wie bisher, kein Kennzahlen-Abschnitt, kein Fehler
  const s = await neueSeite(browser, { width: 1280, seed: seed('pilot_aktiv') });
  const p = s.page;
  await p.addInitScript(() => {
    let wert;
    Object.defineProperty(window, 'supabase', { configurable: true, get() { return wert; }, set(v) {
      const cc = v.createClient;
      wert = { createClient() { const c = cc.apply(null, arguments); const rpc = c.rpc; c.rpc = (n, a) => n === 'offer_stats_monate' ? Promise.resolve({ data: null, error: { message: 'Could not find the function public.offer_stats_monate' } }) : rpc(n, a); return c; } };
    } });
  });
  await p.goto(BASE + 'dashboard-unternehmen.html');
  await p.waitForSelector('#app:not([hidden])');
  const kpi = await p.locator('#offer-kpis').innerText();
  ok(kpi.includes('(letzte 30 Tage)') && kpi.includes('8') && await p.locator('#kennzahlen').isHidden(), 'ohne offer_stats_monate: 30-Tage-Zahlen, kein Kennzahlen-Abschnitt ' + kpi.split('\n').join(' / '));
  ok((await p.locator('#offers-list').innerText()).includes('Beschreibung geöffnet: 5 in den letzten 30 Tagen'), 'ohne offer_stats_monate: Liste mit 30 Tagen');
  ok(s.fehler.length === 0, 'ohne offer_stats_monate: keine JS-Fehler ' + s.fehler.join(' | '));
  await s.context.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const laeufe = [
    () => kennzahlen(browser, 1280, 'light'), () => kennzahlen(browser, 390, 'dark'), () => kennzahlen(browser, 390, 'light'),
    () => formular(browser, 390), () => formular(browser, 1280), () => pruefdauer(browser), () => ohneMonatsRpc(browser)
  ];
  for (const l of laeufe) {
    try { await l(); } catch (e) { ok(false, 'Lauf ohne Abbruch: ' + (e && e.stack || e)); }
  }
  await browser.close();
  process.exit(P.ende('Unternehmen U-008'));
})();
