// Playwright: D-002 Design-Rollout Förderverein – alle fünf Seiten im neuen Design „Edufy 2.0“.
// Prüft je Seite (390/1280 px, Hell UND Dunkel): body.ed-root ohne ed-legacy, axe WCAG 2.1/2.2 AA, kein horizontales
// Scrollen, Bedienziele im Inhalt ≥ 44 px, keine Konsolenfehler; statisch: keine Hex-Farben/DM-Schriften in den Seiten,
// gemeinsames css/edufy-foerderverein.css eingebunden und ohne Hex-Werte, SL_TEXTE in beiden Seiten gleich;
// Druck aus dem Dunkelmodus: Papier hell (dunkle Schrift auf weiß), Briefkopf-Logo sichtbar.
// Aufruf: node tests/e2e/foerderverein_design.test.js  (Screenshots: $EDUFY_TEST_SHOTS/foerderverein_design)
const fs = require('fs');
const path = require('path');
const C = require('./lib/common');
const { chromium } = C.mod('playwright');
const STUB = C.stub('supabase-fv-f014.js');
const AXE = C.axeQuelle();
const OUT = C.shotDir('foerderverein_design');
const P = C.pruefer();
const ok = P.ok_;

const SEITEN = ['registrierung-foerderverein.html', 'foerderverein-bestaetigung.html', 'dashboard-foerderverein.html', 'schulleitung-zustimmung.html', 'einladung.html'];
const iso = (d) => new Date(Date.now() + d * 864e5).toISOString();
const SL = { zustand: 'zugestimmt', email: 'sl@schule.de', angefragt_am: iso(-5), ablauf_am: iso(25), entschieden_am: iso(-2), name: 'Dr. Krüger', funktion: 'schulleitung', schulkanaele_erlaubt: true, gremien_antwort: 'nein', gremien_details: null, gremien_geklaert_am: null, widerrufen_am: null };
function dash(status, sl, pilot) {
  return {
    verein: { id: 'v1', vereinsname: 'Förderverein Gymnasium Musterstadt e. V.', vereinsregister_nr: null, registergericht: null, gemeinnuetzig: true, status: status, status_grund: null, registriert_am: iso(-20) },
    schule: { id: 's1', name: 'Gymnasium Musterstadt', schulform: 'gymnasium', strasse: 'Schulweg 1', plz: '50667', ort: 'Köln', bundesland: 'NW' },
    ich: { vorname: 'Petra', nachname: 'Schmidt', funktion: 'kassenwart', telefon: null, email: 'petra@example.org' },
    ansprechpersonen: [{ vorname: 'Petra', nachname: 'Schmidt', funktion: 'kassenwart', email: 'petra@example.org', ich: true, seit: iso(-20) }],
    einladungen: [{ id: 'e1', email: 'alt@example.org', erstellt_am: iso(-20), ablauf_am: iso(-6), zustand: 'abgelaufen' }],
    schulleitung: sl, pilot: pilot, pilot_version_aktuell: 'pilotvereinbarung-entwurf-v0-2026-12-02',
    schulleitung_version_aktuell: 'schulleitung-zustimmung-v2-2026-12-02', einladungscode: status === 'aktiv' ? 'ACDEFHJK' : null
  };
}
const PILOT = { version: 'pilotvereinbarung-entwurf-v0-2026-12-02', angenommen_am: iso(-1), angenommen_name: 'Thomas Weber', gekuendigt_am: null, gekuendigt_name: null };
const SL_SEITE = "window.__SL = { zustand: 'offen', schulname: 'Gymnasium Musterstadt', ort: 'Köln', bundesland: 'NW', vereinsname: 'Förderverein Gymnasium Musterstadt e. V.', angefragt_von: 'Thomas Weber', angefragt_von_funktion: 'vorsitz', angefragt_am: new Date(Date.now() - 864e5).toISOString(), ablauf_am: new Date(Date.now() + 29 * 864e5).toISOString(), text_version: 'schulleitung-zustimmung-v2-2026-12-02' };" +
  "window.__STUB = { rpc: { fv_schulleitung_info: function () { return window.__SL; } } };";

// Fälle: Seite, Name, Init-Skript, Warten auf, optional Aktion danach
const FAELLE = [
  { url: 'registrierung-foerderverein.html', name: 'registrierung', init: '', warte: '#h-step1' },
  { url: 'registrierung-foerderverein.html', name: 'registrierung-fehler', init: '', warte: '#h-step1', aktion: (p) => p.click('#btn-next') },
  { url: 'foerderverein-bestaetigung.html#passwort-vergessen', name: 'bestaetigung', init: '', warte: '#anmelden:not([hidden])' },
  { url: 'foerderverein-bestaetigung.html#einladung=TOKEN_abcdefghijklmnopqrstuvwxyz', name: 'bestaetigung-einladung', init: "window.__STUB = { rpc: { fv_einladung_info: { zustand: 'offen', vereinsname: 'FV Musterstadt', schulname: 'Gymnasium Musterstadt', ort: 'Köln', eingeladen_von: 'Thomas', email_maskiert: 'p***@example.org', email: 'petra@example.org', ablauf_am: '" + iso(10) + "' } } };", warte: '#einladung:not([hidden])' },
  { url: 'dashboard-foerderverein.html', name: 'dashboard-registriert', init: 'window.__STUB = ' + JSON.stringify({ user: { id: 'u1', user_metadata: {} }, rpc: { get_my_foerderverein: dash('wartet_auf_schulleitung', { zustand: 'offen', email: 'sl@schule.de', angefragt_am: iso(-1), ablauf_am: iso(29) }, null) } }) + ';', warte: '#dashboard:not([hidden])', aktion: (p) => p.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; })) },
  { url: 'dashboard-foerderverein.html', name: 'dashboard-gremien', init: 'window.__STUB = ' + JSON.stringify({ user: { id: 'u1', user_metadata: {} }, rpc: { get_my_foerderverein: dash('gremien_in_klaerung', Object.assign({}, SL, { gremien_antwort: 'weiss_nicht' }), PILOT) } }) + ';', warte: '#dashboard:not([hidden])' },
  { url: 'dashboard-foerderverein.html', name: 'dashboard-aktiv', init: 'window.__STUB = ' + JSON.stringify({ user: { id: 'u1', user_metadata: {} }, rpc: { get_my_foerderverein: dash('aktiv', SL, PILOT) } }) + ';', warte: '#dashboard:not([hidden])', aktion: (p) => p.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; })) },
  { url: 'schulleitung-zustimmung.html#token=TOKEN_abcdefghijklmnopqrstuvwxyz', name: 'schulleitung', init: SL_SEITE, warte: '#anfrage:not([hidden])' },
  { url: 'einladung.html#code=ACDE-FHJK', name: 'einladung', init: "window.__STUB = { rpc: { fv_schueler_einladung_info: { gueltig: true, school_id: 's1', schulname: 'Gymnasium Musterstadt', ort: 'Köln' } } };", warte: '#schule-badge:not([hidden])' },
  { url: 'einladung.html', name: 'einladung-ohne-code', init: '', warte: '#code-karte:not([hidden])' }
];

async function neueSeite(browser, breite, schema, init) {
  const ctx = await browser.newContext({ viewport: { width: breite, height: 900 }, colorScheme: schema });
  ctx.setDefaultTimeout(8000);
  const page = await ctx.newPage();
  const fehler = [];
  page.on('pageerror', (e) => fehler.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
  await page.route('**/js/vendor/supabase-js-2.45.4.js', (r) => r.fulfill({ contentType: 'application/javascript', body: STUB }));
  await page.route('**/js/supabase-config.js', (r) => r.fulfill({ contentType: 'application/javascript', body: "window.EDUFY_SUPABASE = { url: 'https://stub.supabase.co', anonKey: 'anon' };" }));
  if (init) await page.addInitScript({ content: init });
  return { ctx, page, fehler };
}
async function axe(page, name) {
  if (!AXE) return;
  await page.addScriptTag({ content: AXE });
  const res = await page.evaluate(async () => {
    const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } });
    return r.violations.map((v) => v.id + ' (' + v.nodes.length + '): ' + v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | '));
  });
  ok(res.length === 0, 'axe ' + name + (res.length ? ' → ' + res.join('; ') : ''));
}
// Hex-Farben (#abc, #aabbcc …), aber keine Sprungziele wie #ed-i-haken im Sprite
function hexFarben(text) { return text.replace(/#ed-[\w-]+/g, '').match(/#[0-9A-Fa-f]{3,8}\b/g) || []; }

(async () => {
  // ---------- statisch ----------
  const css = fs.readFileSync(path.join(C.REPO, 'css', 'edufy-foerderverein.css'), 'utf8');
  ok(hexFarben(css.replace(/\/\*[\s\S]*?\*\//g, '')).length === 0, 'css/edufy-foerderverein.css ohne Hex-Werte');
  for (const s of SEITEN) {
    const html = fs.readFileSync(path.join(C.REPO, s), 'utf8');
    ok(!/<html[^>]*ed-legacy/.test(html) && /<body[^>]*class="[^"]*\bed-root\b/.test(html), s + ': body.ed-root, kein ed-legacy');
    const farben = hexFarben(html);
    ok(farben.length === 0, s + ': keine Hex-Farben ' + farben.slice(0, 5).join(' '));
    ok(!/DM (Sans|Serif)/.test(html), s + ': keine DM-Schriften');
    ok(html.includes('href="css/edufy-foerderverein.css"'), s + ': gemeinsames Bereichs-CSS eingebunden');
    ok(!/class="(?:[^"]*\s)?(notice|btn|card|badge|err|hint|field|choice|klein|lead)(?:\s[^"]*)?"/.test(html.split('<!-- ED-SHELL:HEADER:END -->')[1] || ''), s + ': keine alten Komponentenklassen im Inhalt');
  }
  const sl = (f) => { const t = fs.readFileSync(path.join(C.REPO, f), 'utf8'); return t.slice(t.indexOf('SL-TEXTE-BEGINN'), t.indexOf('SL-TEXTE-ENDE')); };
  ok(sl('schulleitung-zustimmung.html') === sl('dashboard-foerderverein.html') && sl('dashboard-foerderverein.html').length > 1000, 'SL_TEXTE in beiden Seiten gleich');

  const server = await C.startServer(14);
  const BASE = server.base;
  const browser = await chromium.launch();
  try {
    for (const schema of ['light', 'dark']) {
      for (const breite of [390, 1280]) {
        console.log('\n== ' + schema + ' ' + breite + ' px');
        for (const f of FAELLE) {
          const L = f.name + ' ' + schema + ' ' + breite;
          const r = await neueSeite(browser, breite, schema, f.init);
          try {
            await r.page.goto(BASE + f.url);
            await r.page.waitForSelector(f.warte);
            if (f.aktion) { await f.aktion(r.page); await r.page.waitForTimeout(150); }
            const info = await r.page.evaluate(() => ({
              root: document.body.classList.contains('ed-root') && !document.documentElement.classList.contains('ed-legacy'),
              dunkel: getComputedStyle(document.body).backgroundColor,
              ueber: document.documentElement.scrollWidth - document.documentElement.clientWidth,
              klein: [...document.querySelectorAll('main button, main a.ed-btn, main input, main select, main summary')].filter((e) => e.offsetParent && e.type !== 'hidden').map((e) => {
                const b = e.getBoundingClientRect(); const l = e.closest('label'); const h = Math.max(b.height, l ? l.getBoundingClientRect().height : 0);
                return { n: e.id || e.textContent.trim().slice(0, 25), h: Math.round(h) };
              }).filter((x) => x.h < 44)
            }));
            ok(info.root, L + ': ed-root aktiv');
            const hell = info.dunkel.match(/\d+/g).slice(0, 3).reduce((a, b) => a + Number(b), 0) > 384;
            ok(schema === 'light' ? hell : !hell, L + ': Seitenhintergrund folgt dem Modus (' + info.dunkel + ')');
            ok(info.ueber <= 0, L + ': kein horizontales Scrollen (' + info.ueber + ')');
            ok(info.klein.length === 0, L + ': Ziele ≥ 44 px ' + JSON.stringify(info.klein));
            await axe(r.page, L);
            ok(r.fehler.length === 0, L + ': keine JS-Fehler ' + r.fehler.join(' | '));
            await r.page.screenshot({ path: path.join(OUT, f.name + '-' + breite + '-' + schema + '.png'), fullPage: true });
          } catch (e) { ok(false, L + ': abgebrochen ' + String(e.message).split('\n')[0]); }
          await r.ctx.close();
        }
      }
    }

    // ---------- Druck aus dem Dunkelmodus: Papier hell ----------
    console.log('\n== Druck (Dunkelmodus)');
    const sl1 = await neueSeite(browser, 1280, 'dark', SL_SEITE);
    await sl1.page.goto(BASE + 'schulleitung-zustimmung.html#token=TOKEN_abcdefghijklmnopqrstuvwxyz');
    await sl1.page.waitForSelector('#anfrage:not([hidden])');
    await sl1.page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    await sl1.page.emulateMedia({ media: 'print' });
    const d = await sl1.page.evaluate(() => {
      const h = document.querySelector('#druck h2'); const kopf = document.querySelector('.fv-druck-kopf img');
      return { farbe: getComputedStyle(h).color, grund: getComputedStyle(document.body).backgroundColor, logo: !!kopf && kopf.getBoundingClientRect().width > 100 && kopf.complete && kopf.naturalWidth > 0 };
    });
    const summe = (c) => c.match(/\d+/g).slice(0, 3).reduce((a, b) => a + Number(b), 0);
    ok(summe(d.farbe) < 200 && summe(d.grund) > 700, 'Schulleitung-Druck im Dunkelmodus: dunkle Schrift auf hell (' + d.farbe + ' / ' + d.grund + ')');
    ok(d.logo, 'Schulleitung-Druck: Briefkopf mit Logo');
    await sl1.page.pdf({ path: path.join(OUT, 'schulleitung-druck-dunkelmodus.pdf'), format: 'A4' });
    await sl1.ctx.close();

    const da = await neueSeite(browser, 1280, 'dark', FAELLE.find((f) => f.name === 'dashboard-aktiv').init);
    await da.page.goto(BASE + 'dashboard-foerderverein.html');
    await da.page.waitForSelector('#dashboard:not([hidden])');
    await da.page.evaluate(() => { document.body.classList.add('druckmodus'); document.getElementById('druckvorlage').classList.add('druck-ziel'); });
    await da.page.emulateMedia({ media: 'print' });
    const v = await da.page.evaluate(() => {
      const h = document.querySelector('#druckvorlage h1'); const kopf = document.querySelector('#druckvorlage .fv-druck-kopf img');
      return { farbe: getComputedStyle(h).color, logo: !!kopf && kopf.getBoundingClientRect().width > 100 && kopf.naturalWidth > 0, code: getComputedStyle(document.getElementById('dv-code')).display !== 'none' };
    });
    ok(summe(v.farbe) < 200 && v.logo && v.code, 'Druckvorlage A4 im Dunkelmodus: Navy-Überschrift, Logo, Code (' + v.farbe + ')');
    await da.page.pdf({ path: path.join(OUT, 'druckvorlage-dunkelmodus.pdf'), format: 'A4' });
    const seiten = (fs.readFileSync(path.join(OUT, 'druckvorlage-dunkelmodus.pdf'), 'latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
    ok(seiten === 1, 'Druckvorlage passt auf eine A4-Seite (' + seiten + ')');
    await da.ctx.close();
  } catch (e) { ok(false, 'abgebrochen: ' + String(e.message).split('\n')[0]); }
  await browser.close();
  await server.close();
  process.exit(P.ende('Förderverein Design (D-002)'));
})().catch((e) => { console.error(e); process.exit(2); });
