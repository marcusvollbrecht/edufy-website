// Playwright: D-002 „Edufy 2.0“ im Unternehmensbereich – Registrierung, Bestätigung, Dashboard
// in Hell und Dunkel (axe WCAG 2.1 AA), 320/390/1280 px ohne Überlauf, Tippziele ≥ 44 px, Fokus sichtbar,
// Pilot-Restlaufzeit (ed-progress), Kennzahlen-Karten, Status-Pills, Schulstatistik (ed-table, unterdrückte Zellen),
// statische Prüfung (keine Hex-Werte/DM-Schriften/Emojis in den Seiten, body.ed-root).
// Aufruf: node tests/e2e/unternehmen_design.test.js   (Screenshots: $EDUFY_TEST_SHOTS/unternehmen-design)
'use strict';
const path = require('path');
const fs = require('fs');
const C = require('./lib/common');
const { chromium } = C.mod('playwright');

const ROOT = C.REPO;
const HERE = C.shotDir('unternehmen-design');
const AXE = C.axeQuelle();
const STUB = C.stub('supabase-unternehmen.js');
const BASE = 'http://edufy.test/';
const SEITEN = ['registrierung-unternehmen.html', 'unternehmen-bestaetigung.html', 'dashboard-unternehmen.html'];
const TYPES = { html: 'text/html', js: 'application/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', woff2: 'font/woff2', png: 'image/png' };
const P = C.pruefer();
const ok = P.ok_;

function plusDays(n) { const d = new Date(); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }

// Pilot läuft seit 60 Tagen (Ende in 120 Tagen), ein veröffentlichtes Angebot mit Zählern, ein Entwurf
function seed(status) {
  return {
    users: [{ id: 'u1', email: 'sandra@firma.de', password: 'geheim123', confirmed: true, user_metadata: { rolle: 'unternehmen' } }],
    session: 'u1', confirm: true, seq: 100, calls: [], clients: [],
    companies: [{ id: 'c1', name: 'Elektro Yilmaz', rechtsform: 'einzelunternehmen', branche: 'handwerk', groesse: '1-9', strasse: 'Werkstattweg 5', plz: '44137', ort: 'Dortmund',
      website: 'https://www.elektro-yilmaz.de', kurzbeschreibung: 'Familienbetrieb.', status: status, pilot_start: status === 'pilot_aktiv' ? plusDays(-60) : null, pilot_ende: status === 'pilot_aktiv' ? plusDays(120) : null }],
    members: [{ user_id: 'u1', company_id: 'c1', rolle: 'admin', vorname: 'Mehmet', nachname: 'Yilmaz', funktion: 'inhaber', telefon: '', email: 'sandra@firma.de' }],
    offers: [
      { id: 'o1', company_id: 'c1', typ: 'ausbildung', titel: 'Ausbildung Elektroniker/-in (m/w/d)', beschreibung: 'Drei Jahre Ausbildung im Familienbetrieb mit Meisterschule.', beruf_id: null,
        plz: '44137', ort: 'Dortmund', beginn: null, dauer: '3,5 Jahre', mindestalter: 16, veroeffentlicht: true, veroeffentlicht_am: new Date().toISOString(), sichtbarkeit: 'alle',
        sichtbar_plz_bereiche: [], sichtbar_fuer_schulen: [], bewerbung_url: 'https://www.elektro-yilmaz.de/karriere', bewerbung_hinweis: null, verguetung_euro_monat: 1000, verguetung_text: null, updated_at: new Date().toISOString() },
      { id: 'o2', company_id: 'c1', typ: 'praktikum', titel: 'Schülerpraktikum Elektrowerkstatt (m/w/d)', beschreibung: 'Zwei Wochen mitarbeiten und Messgeräte kennenlernen.', beruf_id: null,
        plz: '44137', ort: 'Dortmund', beginn: null, dauer: '2 Wochen', mindestalter: 14, veroeffentlicht: false, veroeffentlicht_am: null, sichtbarkeit: 'region',
        sichtbar_plz_bereiche: ['44', '45'], sichtbar_fuer_schulen: [], bewerbung_url: null, bewerbung_hinweis: null, verguetung_euro_monat: null, verguetung_text: null, updated_at: new Date().toISOString() }
    ],
    views: { 'o1:detail': 1234, 'o1:bewerbung': 56 },
    schools: [{ id: 'sch-1', name: 'Goethe-Gymnasium', ort: 'Dortmund' }],
    stats: { 'sch-1': { status: 'ok', k: 10, schule: { name: 'Goethe-Gymnasium', ort: 'Dortmund' }, schueler_aktiv: 25,
      klassenstufen: [{ gruppe: '8', anzahl: 12, unterdrueckt: false }, { gruppe: '9', anzahl: null, unterdrueckt: true }, { gruppe: '10', anzahl: 13, unterdrueckt: false }],
      interessen: null, interessen_freigegeben: false, stand: new Date().toISOString() } }
  };
}

async function neueSeite(browser, o) {
  const context = await browser.newContext({ viewport: { width: o.width, height: 900 }, deviceScaleFactor: 1, colorScheme: o.schema, reducedMotion: o.reduced ? 'reduce' : 'no-preference' });
  const fehler = [], extern = [];
  await context.addInitScript((a) => {
    if (location.hostname !== 'edufy.test') return;
    if (!localStorage.getItem('__stub')) localStorage.setItem('__stub', a.seed);
    if (a.theme) localStorage.setItem('edufy-theme', a.theme);
  }, { seed: JSON.stringify(o.seed), theme: o.theme || null });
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
    return res.violations.map((v) => v.id + ' (' + v.nodes.length + '): ' + v.nodes.slice(0, 3).map((n) => n.target.join(' ') + ' ' + (n.failureSummary || '').split('\n').slice(1, 2).join('')).join(' | '));
  });
  ok(r.length === 0, 'axe ' + label + (r.length ? '\n      ' + r.join('\n      ') : ''));
}
async function layout(page, label) {
  const o = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: window.innerWidth }));
  ok(o.sw <= o.w, 'kein horizontales Scrollen ' + label + ' ' + JSON.stringify(o));
  // sichtbare Bedienelemente im Inhalt mindestens 44 px hoch (Checkboxen/Radios über ihr Label)
  const klein = await page.evaluate(() => Array.from(document.querySelectorAll('main button, main .ed-btn, main input:not([type=checkbox]):not([type=radio]), main select, main label.eu-check, main summary, main .eu-page-nav a'))
    .filter((e) => e.offsetParent !== null && e.getClientRects().length)
    .map((e) => ({ t: (e.id || e.textContent || '').trim().slice(0, 30), h: Math.round(e.getBoundingClientRect().height) }))
    .filter((x) => x.h < 44));
  ok(klein.length === 0, 'Tippziele ≥ 44 px ' + label + ' ' + JSON.stringify(klein));
}
async function shot(page, name) { await page.screenshot({ path: path.join(HERE, name + '.png'), fullPage: true }); }

async function lauf(browser, schema, width) {
  const L = schema + '@' + width;
  // ---------- Registrierung ----------
  let s = await neueSeite(browser, { width, schema, seed: seed('registriert') });
  let p = s.page;
  await p.goto(BASE + 'registrierung-unternehmen.html');
  await p.waitForLoadState('networkidle');
  ok(await p.evaluate(() => document.body.classList.contains('ed-root') && !document.documentElement.classList.contains('ed-legacy')), 'Reg: body.ed-root, kein ed-legacy ' + L);
  const dunkel = await p.evaluate(() => getComputedStyle(document.body).backgroundColor);
  ok(schema === 'dark' ? dunkel === 'rgb(8, 21, 37)' : dunkel === 'rgb(243, 245, 248)', 'Reg: Seitenfläche folgt Token --ed-bg ' + L + ' ' + dunkel);
  ok(await p.evaluate(() => getComputedStyle(document.querySelector('h1')).fontFamily.indexOf('Montserrat') === 0), 'Reg: h1 in Montserrat ' + L);
  ok((await p.locator('.ed-steps li').count()) === 4 && (await p.locator('.ed-steps li[aria-current="step"]').count()) === 1, 'Reg: Wizard als ed-steps ' + L);
  ok((await p.locator('#pilot-info.ed-note .eu-entwurf').textContent()) === '[ENTWURF]', 'Reg: „Das gilt im Pilot [ENTWURF]“ als ed-note ' + L);
  await axe(p, 'Registrierung Schritt 1 ' + L);
  await layout(p, 'Registrierung ' + L);
  if (width === 1280) {
    await p.focus('#name');
    await p.keyboard.press('Tab');
    const fokus = await p.evaluate(() => { const cs = getComputedStyle(document.activeElement); return cs.outlineStyle + ' ' + cs.outlineWidth; });
    ok(fokus === 'solid 3px', 'Reg: Fokusrahmen 3 px sichtbar ' + L + ' ' + fokus);
  }
  await p.click('#btn-next');
  ok(await p.locator('#name-err').isVisible() && (await p.locator('#name').getAttribute('aria-invalid')) === 'true', 'Reg: Feldfehler sichtbar ' + L);
  await axe(p, 'Registrierung Fehler ' + L);
  await shot(p, 'reg-fehler-' + schema + '-' + width);
  await p.fill('#name', 'Elektro Test'); await p.selectOption('#rechtsform', 'gmbh'); await p.selectOption('#groesse', '10-49'); await p.selectOption('#branche', 'handwerk');
  await p.fill('#strasse', 'Weg 1'); await p.fill('#plz', '44137'); await p.fill('#ort', 'Dortmund');
  await p.click('#btn-next');
  ok(await p.evaluate(() => document.querySelector('.ed-steps li[data-step="1"]').classList.contains('is-done')), 'Reg: erledigter Schritt markiert ' + L);
  await p.fill('#vorname', 'Sandra'); await p.fill('#nachname', 'Berger'); await p.selectOption('#funktion', 'personal');
  await p.click('#btn-next');
  await p.fill('#email', 'sandra@test.de'); await p.fill('#passwort', 'langes passwort'); await p.check('#vertretung');
  await p.click('#btn-next');
  await p.locator('#pilot-kurz summary').click();
  await axe(p, 'Registrierung Zusammenfassung ' + L);
  await layout(p, 'Registrierung Zusammenfassung ' + L);
  await shot(p, 'reg-summary-' + schema + '-' + width);
  await p.goto(BASE + 'registrierung-unternehmen.html');
  await shot(p, 'reg-start-' + schema + '-' + width);
  ok(s.fehler.length === 0 && s.extern.length === 0, 'Reg: keine JS-Fehler/externen Requests ' + L + ' ' + s.fehler.concat(s.extern).join(' | '));
  await s.context.close();

  // ---------- Bestätigung ----------
  s = await neueSeite(browser, { width, schema, seed: seed('registriert') });
  p = s.page;
  await p.goto(BASE + 'unternehmen-bestaetigung.html');
  await p.waitForFunction(() => document.getElementById('badge-pruefung').textContent.includes('wartet'));
  ok(await p.evaluate(() => document.getElementById('badge-pruefung').className === 'ed-pill ed-pill--warn' && document.getElementById('badge-email').className === 'ed-pill ed-pill--ok'), 'Best.: Status als ed-pill ' + L);
  ok(await p.evaluate(() => document.getElementById('step-email').classList.contains('is-done') && document.getElementById('step-pruefung').classList.contains('is-current')), 'Best.: Schritte erledigt/aktuell ' + L);
  await axe(p, 'Bestätigung registriert ' + L);
  await layout(p, 'Bestätigung ' + L);
  await shot(p, 'best-' + schema + '-' + width);
  await p.evaluate(() => { const st = JSON.parse(localStorage.getItem('__stub')); st.session = null; localStorage.setItem('__stub', JSON.stringify(st)); });
  await p.goto(BASE + 'unternehmen-bestaetigung.html?weiter=dashboard#anmelden');
  await p.waitForSelector('#anmelden:not([hidden])');
  await p.fill('#login-email', 'sandra@firma.de'); await p.fill('#login-passwort', 'falsch');
  await p.click('#btn-login');
  await p.waitForSelector('#login-error:not([hidden])');
  await p.click('#btn-forgot-toggle');
  await axe(p, 'Bestätigung Anmelden + Fehler ' + L);
  await layout(p, 'Bestätigung Anmelden ' + L);
  await shot(p, 'best-login-' + schema + '-' + width);
  ok(s.fehler.length === 0 && s.extern.length === 0, 'Best.: keine JS-Fehler/externen Requests ' + L + ' ' + s.fehler.concat(s.extern).join(' | '));
  await s.context.close();

  // ---------- Dashboard (Pilot läuft) ----------
  s = await neueSeite(browser, { width, schema, seed: seed('pilot_aktiv') });
  p = s.page;
  await p.goto(BASE + 'dashboard-unternehmen.html');
  await p.waitForSelector('#app:not([hidden])');
  const prog = await p.evaluate(() => { const b = document.getElementById('pilot-progress-bar'); return { sichtbar: !document.getElementById('pilot-progress').hidden, now: Number(b.getAttribute('aria-valuenow')), text: b.getAttribute('aria-valuetext'), label: document.getElementById('pilot-progress-label').textContent, w: b.firstElementChild.style.width }; });
  ok(prog.sichtbar && prog.now >= 32 && prog.now <= 34 && prog.text === 'noch 121 Tage von 181' && prog.label.includes('noch 121 Tage') && prog.w === prog.now + '%', 'Dash: Restlaufzeit als ed-progress ' + L + ' ' + JSON.stringify(prog));
  const kpi = await p.locator('#offer-kpis').innerText();
  ok(kpi.includes('1.234') && kpi.includes('56') && kpi.includes('Veröffentlichte Angebote'), 'Dash: Kennzahlen-Karten Aufrufe/Klicks ' + L + ' ' + kpi.split('\n').join(' / '));
  const pills = await p.evaluate(() => Array.from(document.querySelectorAll('#offers-list .offer .ed-pill')).map((e) => e.className + ':' + e.textContent));
  ok(pills.join() === 'ed-pill ed-pill--ok:Veröffentlicht,ed-pill ed-pill--neutral:Entwurf', 'Dash: Status-Pills ' + L + ' ' + pills.join());
  ok((await p.locator('#status-badge').getAttribute('class')) === 'ed-pill ed-pill--ok', 'Dash: Pilot-Status-Pill ' + L);
  await axe(p, 'Dashboard Pilot ' + L);
  await layout(p, 'Dashboard Pilot ' + L);
  await p.locator('#pilot-info summary').click();
  await p.click('#btn-new-offer');
  if (!(await p.locator('#o-grp-details').evaluate((d) => d.open))) await p.click('#o-grp-details > summary');
  await p.selectOption('#o-alter', '14');
  ok(await p.locator('#btn-offer-draft.ed-btn--secondary').isVisible() && await p.locator('#btn-offer-publish.ed-btn--accent').isVisible(), 'Dash: zwei Knöpfe Entwurf/Veröffentlichen ' + L);
  await p.click('#btn-offer-publish');
  await axe(p, 'Dashboard Formular mit Fehlern ' + L);
  await layout(p, 'Dashboard Formular ' + L);
  await p.click('#btn-offer-cancel');
  await p.selectOption('#stats-school', 'sch-1');
  await p.click('#btn-stats');
  await p.waitForSelector('#stats-result table.ed-table');
  const zelle = await p.evaluate(() => { const td = document.querySelector('#stats-result td.eu-suppressed'); return td ? td.innerText : ''; });
  ok(zelle.includes('ausgeblendet') && zelle.includes('weniger als 10') && (await p.locator('#stats-result td.ed-num').count()) === 2, 'Dash: Schulstatistik ed-table, unterdrückte Zelle gekennzeichnet ' + L + ' ' + zelle);
  await axe(p, 'Dashboard Statistik ' + L);
  await layout(p, 'Dashboard Statistik ' + L);
  await shot(p, 'dash-' + schema + '-' + width);
  ok(s.fehler.length === 0 && s.extern.length === 0, 'Dash: keine JS-Fehler/externen Requests ' + L + ' ' + s.fehler.concat(s.extern).join(' | '));
  await s.context.close();
}

(async () => {
  // ---------- statisch ----------
  const hex = /#[0-9A-Fa-f]{3,8}\b/g;
  for (const f of SEITEN.concat(['css/edufy-unternehmen.css'])) {
    const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
    // Sprite-Verweise (#ed-i-…, #ed-logo) und Seitenanker sind keine Farben
    const treffer = (src.match(hex) || []).filter((h) => !/^#ed$/i.test(h));
    ok(treffer.length === 0, f + ': keine Hex-Farben ' + treffer.join(' '));
    ok(!/DM (Sans|Serif)/.test(src), f + ': keine DM-Schriften');
    ok(!/[☀-➿\u{1F300}-\u{1FAFF}▸▾]/u.test(src), f + ': keine Emojis/Unicode-Symbole als Icons');
    if (f.endsWith('.html')) {
      ok(/<body class="ed-root">/.test(src) && !/ed-legacy/.test(src), f + ': body.ed-root, ohne ed-legacy');
      ok(/<style>/.test(src) === false, f + ': kein seiteneigenes <style> (Bereichs-CSS css/edufy-unternehmen.css)');
      ok(src.indexOf('href="css/edufy-unternehmen.css"') !== -1, f + ': bindet css/edufy-unternehmen.css ein');
    }
  }

  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  for (const schema of ['light', 'dark']) {
    for (const width of [390, 1280]) {
      try { await lauf(browser, schema, width); } catch (e) { ok(false, 'Lauf ' + schema + '@' + width + ' ohne Abbruch: ' + (e && e.stack || e)); }
    }
  }
  // 320 px (kleinstes Handy) nur Überlauf, dunkel per Umschalter (data-theme)
  for (const seite of SEITEN) {
    const s = await neueSeite(browser, { width: 320, schema: 'light', theme: 'dark', seed: seed('pilot_aktiv') });
    await s.page.goto(BASE + seite);
    await s.page.waitForLoadState('networkidle');
    ok(await s.page.evaluate(() => document.documentElement.getAttribute('data-theme') === 'dark'), seite + ': Umschalter „Dunkel“ wirkt');
    await layout(s.page, seite + ' @320 dunkel (Umschalter)');
    await s.context.close();
  }
  // reduzierte Bewegung: keine Übergänge
  {
    const s = await neueSeite(browser, { width: 1280, schema: 'light', reduced: true, seed: seed('pilot_aktiv') });
    await s.page.goto(BASE + 'dashboard-unternehmen.html');
    await s.page.waitForSelector('#app:not([hidden])');
    const t = await s.page.evaluate(() => getComputedStyle(document.getElementById('btn-new-offer')).transitionDuration);
    ok(t.split(',').every((x) => parseFloat(x) === 0), 'reduced-motion: Knöpfe ohne Übergang ' + t);
    await s.context.close();
  }
  await browser.close();
  process.exit(P.ende('Unternehmen Design'));
})();
