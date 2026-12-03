// Playwright: Landingpage + Warteliste (G-002/G-005/G-008) – SEO, Formular über Edge Function warteliste-doi (Stub),
// Du/Sie-Anrede, Rate-Limit-Meldung, Bestätigungsseite warteliste-bestaetigt.html; dazu Grundlagen (Navigation, lokale
// Schriften, Tabs per Tastatur, Klickflächen, Rechtsseiten, reduced motion).
// Quelle: QA-Scratchpad e2e.mjs (Warteliste) + landing-test.js (Grundlagen; Teile zum alten Direkt-Insert entfernt).
// Aufruf: node tests/e2e/landing.test.js
const C = require('./lib/common');
const { chromium } = C.mod('playwright');
let BASE = '';
const SHOT = C.shotDir('landing');
const ext = [];
const P = C.pruefer();
const ok = P.ok_;
let fnMode = 'ok', lastBody = null, statusData = { zustand: 'offen', typ: 'schule', rolle: null }, rpcCalls = [];
async function setup(ctx) {
  await ctx.route('**/*', async (route) => {
    const u = route.request().url();
    if (u.startsWith(BASE + '/js/supabase-config.js')) {
      return route.fulfill({ contentType: 'application/javascript', body: "window.EDUFY_SUPABASE={url:'https://stub.supabase.co',anonKey:'stub-anon'};" });
    }
    if (u.startsWith(BASE)) return route.continue();
    if (u.startsWith('https://stub.supabase.co/')) {
      const h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST, OPTIONS' };
      if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: h });
      if (u.includes('/functions/v1/warteliste-doi')) {
        lastBody = JSON.parse(route.request().postData());
        lastBody._region = route.request().headers()['x-region'];
        if (fnMode === 'ok') return route.fulfill({ status: 200, headers: h, contentType: 'application/json', body: '{"ok":true}' });
        return route.fulfill({ status: 429, headers: h, contentType: 'application/json', body: '{"error":"EDUFY:LIMIT_ERREICHT"}' });
      }
      const m = u.match(/rpc\/(\w+)/);
      if (m) {
        rpcCalls.push({ fn: m[1], body: JSON.parse(route.request().postData()) });
        if (m[1] === 'warteliste_status') return route.fulfill({ status: 200, headers: h, contentType: 'application/json', body: JSON.stringify(statusData) });
        if (m[1] === 'warteliste_bestaetigen') return route.fulfill({ status: 200, headers: h, contentType: 'application/json', body: JSON.stringify({ zustand: 'bestaetigt', typ: statusData.typ, rolle: statusData.rolle }) });
        if (m[1] === 'warteliste_abmelden') {
          if (statusData.failAbmelden) return route.fulfill({ status: 400, headers: h, contentType: 'application/json', body: '{"message":"EDUFY:TOKEN_UNGUELTIG","code":"P0001"}' });
          return route.fulfill({ status: 200, headers: h, contentType: 'application/json', body: JSON.stringify({ zustand: 'geloescht' }) });
        }
      }
      return route.fulfill({ status: 404, headers: h, body: '{}' });
    }
    ext.push(u); return route.abort();
  });
}
(async () => {
const server = await C.startServer(3);
BASE = server.base.replace(/\/$/, '');
const b = await chromium.launch();
for (const w of [390, 1280]) {
  const ctx = await b.newContext({ viewport: { width: w, height: 900 } });
  await setup(ctx);
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !(fnMode === 'limit' && m.text().includes('status of 429'))) errs.push(m.text()); }); // 429 ist im Limit-Test gewollt (Browser meldet ihn als Konsolenfehler)
  await p.goto(BASE + '/index.html');
  // SEO
  if (w === 1280) {
    const t = await p.title(); ok(t.includes('Berufsorientierung') && t.includes('Ausbildung') && t.includes('Edufy'), 'title: ' + t);
    const d = await p.getAttribute('meta[name=description]', 'content'); ok(d.includes('Berufsorientierung') && d.includes('Ausbildung'), 'description ' + d.length + ' Zeichen');
    ok((await p.getAttribute('meta[property="og:image"]', 'content')) === 'https://edufy.world/og-image.png', 'og:image');
    ok((await p.getAttribute('meta[name="twitter:image"]', 'content')) === 'https://edufy.world/og-image.png', 'twitter:image');
    const ld = JSON.parse(await p.textContent('script[type="application/ld+json"]'));
    ok(ld['@graph'].map(x => x['@type']).join() === 'Organization,WebSite', 'JSON-LD Organization+WebSite');
    const r = await p.request.get(BASE + '/og-image.png'); ok(r.ok(), 'og-image erreichbar');
  }
  // Schule-Form
  await p.click('#waitlist');
  await p.fill('#s-organisation', 'GS Test'); await p.fill('#s-name', 'Frau Test'); await p.fill('#s-email', 'test@example.de');
  await p.selectOption('#s-bundesland', 'Bayern');
  await p.check('#panel-schule input[name=consent_privacy]');
  await p.click('#panel-schule .btn-submit');
  await p.waitForSelector('#wl-success:not([hidden])');
  const st = await p.textContent('#wl-success-title');
  ok(st === 'Fast geschafft – bitte bestätigen Sie die E-Mail', w + ' Schule: ' + st);
  ok((await p.textContent('#wl-success-text')).includes('test@example.de'), w + ' Adresse angezeigt');
  ok(lastBody.typ === 'schule' && lastBody.bundesland === 'Bayern' && lastBody.consent_privacy === true && lastBody.aktion === 'eintragen' && lastBody._region === 'eu-central-1', w + ' Body ok');
  ok(await p.evaluate(() => document.activeElement.id) === 'wl-success', w + ' Fokus auf Erfolgsmeldung');
  if (w === 390) await p.locator('#waitlist').screenshot({ path: SHOT + '/idx-success-390.png' });
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), w + ' kein horizontales Scrollen');
  // Korrigieren
  await p.click('#wl-again');
  ok(await p.isVisible('#panel-schule') && (await p.evaluate(() => document.activeElement.id)) === 's-email', w + ' Korrigieren → E-Mail-Feld');
  // G-010: Tab „Eltern / Lehrkräfte“ – keine Schüler-Rolle mehr (Schüler: ohne Anmeldung bzw. Schülerkonto ab 12)
  await p.click('#tab-eltern');
  ok((await p.textContent('#tab-eltern')).trim() === 'Eltern / Lehrkräfte', w + ' Tab Eltern / Lehrkräfte');
  const rollen = await p.$$eval('#e-rolle option', (os) => os.map((o) => o.value).join());
  ok(rollen === ',elternteil,lehrkraft', w + ' Rollen nur Elternteil/Lehrkraft (' + rollen + ')');
  const hinweis = await p.textContent('#wl-schueler');
  ok(hinweis.includes('ab 12 Jahren') && hinweis.includes('unter 16 mit Freigabe der Eltern') && !hinweis.includes('ab 16'), w + ' Hinweis Schülerkonto ab 12 / U16 Eltern-Freigabe');
  ok(!(await p.textContent('#waitlist')).includes('ab 16'), w + ' Warteliste ohne „ab 16“');
  await p.fill('#e-name', 'Frau E'); await p.fill('#e-email', 'eltern@example.de'); await p.selectOption('#e-rolle', 'elternteil');
  await p.check('#panel-eltern input[name=consent_age]'); await p.check('#panel-eltern input[name=consent_privacy]');
  await p.click('#panel-eltern .btn-submit');
  await p.waitForSelector('#wl-success:not([hidden])');
  ok((await p.textContent('#wl-success-title')).includes('bestätigen Sie'), w + ' Elternteil Sie');
  ok(lastBody.rolle === 'elternteil' && lastBody.consent_age === true && lastBody.organisation === null, w + ' Eltern-Body');
  // Lehrkraft → Sie
  await p.click('#wl-again'); await p.selectOption('#e-rolle', 'lehrkraft'); await p.click('#panel-eltern .btn-submit');
  await p.waitForSelector('#wl-success:not([hidden])');
  ok((await p.textContent('#wl-success-title')).includes('bestätigen Sie') && lastBody.rolle === 'lehrkraft', w + ' Lehrkraft Sie');
  // Unternehmen + Limit
  fnMode = 'limit';
  await p.click('#wl-again'); await p.click('#tab-unternehmen');
  await p.fill('#u-organisation', 'U GmbH'); await p.fill('#u-name', 'Herr U'); await p.fill('#u-email', 'u@example.de'); await p.fill('#u-plaetze', '7');
  await p.check('#panel-unternehmen input[name=consent_privacy]'); await p.click('#panel-unternehmen .btn-submit');
  await p.waitForSelector('#panel-unternehmen .wl-error:not([hidden])');
  ok((await p.textContent('#panel-unternehmen .wl-error')).includes('24 Stunden'), w + ' Limit-Meldung');
  ok(lastBody.ausbildungsplaetze === 7, w + ' Plätze als Zahl');
  fnMode = 'ok';
  ok(errs.length === 0, w + ' keine JS-Fehler ' + errs.join(' | '));
  await ctx.close();

  // Bestätigungsseite
  const TOKEN = 'AbCdEfGhIjKlMnOpQrStUvWxYz0123456789_-abcd';
  for (const sc of ['offen', 'abmelden', 'du', 'ungueltig', 'notoken']) {
    const c2 = await b.newContext({ viewport: { width: w, height: 900 } });
    await setup(c2); rpcCalls = [];
    statusData = { zustand: sc === 'ungueltig' ? 'ungueltig' : 'offen', typ: sc === 'du' ? 'eltern' : 'schule', rolle: sc === 'du' ? 'schueler' : null };
    const q = await c2.newPage(); const e2 = []; q.on('pageerror', e => e2.push(String(e)));
    const url = BASE + '/warteliste-bestaetigt.html' + (sc === 'notoken' ? '' : '#token=' + TOKEN + (sc === 'abmelden' ? '&aktion=abmelden' : ''));
    await q.goto(url);
    await q.waitForFunction(() => !document.getElementById('lead').textContent.includes('Einen Moment'));
    ok(!q.url().includes('token='), w + ' ' + sc + ' Token aus Adresszeile entfernt');
    if (sc === 'offen') {
      ok((await q.textContent('h1')).includes('bestätigen Sie'), w + ' offen h1 Sie');
      ok(rpcCalls.length === 1 && rpcCalls[0].fn === 'warteliste_status' && rpcCalls[0].body.p_token === TOKEN, w + ' nur Status beim Laden (kein Auto-Bestätigen)');
      if (w === 390) await q.screenshot({ path: SHOT + '/bst-offen-390.png', fullPage: true });
      await q.click('#btn-bestaetigen');
      await q.waitForSelector('#status.ed-note--ok');
      ok((await q.textContent('h1')) === 'Sie sind vorgemerkt', w + ' bestätigt');
      ok(await q.isVisible('#card-abmelden') && !(await q.isVisible('#card-bestaetigen')), w + ' danach nur Abmelden');
      if (w === 1280) await q.screenshot({ path: SHOT + '/bst-ok-1280.png', fullPage: true });
    }
    if (sc === 'abmelden') {
      ok(await q.evaluate(() => document.activeElement.id) === 'h-abmelden', w + ' Fokus Abmelden');
      await q.click('#btn-abmelden'); await q.waitForSelector('#status.ed-note--ok');
      ok((await q.textContent('h1')) === 'Sie sind abgemeldet' && rpcCalls.some(r => r.fn === 'warteliste_abmelden'), w + ' abgemeldet');
      ok(await q.evaluate(() => sessionStorage.getItem('edufy_warteliste_token')) === null, w + ' Token vergessen');
      if (w === 390) await q.screenshot({ path: SHOT + '/bst-ab-390.png', fullPage: true });
    }
    if (sc === 'du') {
      ok((await q.textContent('h1')).includes('bestätige deine'), w + ' du-Anrede');
      statusData.failAbmelden = true;
      await q.click('#btn-abmelden'); await q.waitForSelector('#err-abmelden:not([hidden])');
      ok((await q.textContent('#err-abmelden')).includes('nimm den Link'), w + ' Fehlertext du');
    }
    if (sc === 'ungueltig') ok((await q.textContent('h1')) === 'Link ungültig', w + ' ungültig');
    if (sc === 'notoken') ok((await q.textContent('#status')).includes('Kein Link'), w + ' ohne Token');
    ok(await q.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), w + ' ' + sc + ' kein horizontales Scrollen');
    ok(e2.length === 0, w + ' ' + sc + ' keine JS-Fehler ' + e2.join('|'));
    await c2.close();
  }
}
ok(ext.length === 0, 'keine externen Requests ' + JSON.stringify(ext));
await grundlagen(b);
await b.close();
await server.close();
process.exit(P.ende('Landing/Warteliste'));
})().catch((e) => { console.error(e); process.exit(2); });


// ---------- Grundlagen (aus landing-test.js, G-002) ----------
async function grundlagen(browser) {
  for (const width of [390, 1280]) {
    const ctx = await browser.newContext({ viewport: { width, height: 844 } });
    const page = await ctx.newPage();
    const errors = [], extern = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('request', (r) => { if (!r.url().startsWith(BASE) && !r.url().startsWith('data:')) extern.push(r.url()); });
    await page.goto(BASE + '/index.html', { waitUntil: 'networkidle' });
    ok(errors.length === 0, width + ' Grundlagen: keine JS-Fehler ohne Supabase-Konfiguration ' + JSON.stringify(errors));
    ok(extern.length === 0, width + ' Grundlagen: keine externen Requests (keine Google Fonts/CDN) ' + JSON.stringify(extern));
    const fontsOk = await page.evaluate(async () => { await document.fonts.ready; return [document.fonts.check('16px Inter'), document.fonts.check('700 16px Montserrat'), getComputedStyle(document.body).fontFamily.includes('Inter')]; });
    ok(fontsOk.every(Boolean), width + ' lokale Schriften Inter/Montserrat geladen (D-002) ' + JSON.stringify(fontsOk));
    const ov = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    ok(ov <= 0, width + ' kein horizontaler Overflow (' + ov + ')');
    ok((await page.locator('a[href="#"]').count()) === 0, width + ' keine leeren href="#"');
    // Navigation: seit G-001 gemeinsamer Header (Details in tests/e2e/shell.test.js)
    const toggle = page.locator('[data-ed-menu]');
    if (width === 390) {
      ok(await toggle.isVisible(), '390 Menüknopf sichtbar');
      ok(!(await page.locator('#ed-nav').isVisible()), '390 Menü initial zu');
      await toggle.click();
      ok((await toggle.getAttribute('aria-expanded')) === 'true' && await page.locator('#ed-nav [aria-controls="ed-nav-entdecken"]').isVisible() && await page.locator('[aria-controls="ed-login"]').isVisible(), '390 Menüknopf öffnet Menü (mit Login)');
      await page.keyboard.press('Escape');
      ok((await toggle.getAttribute('aria-expanded')) === 'false', '390 Esc schließt Menü');
      ok(await page.evaluate(() => document.activeElement.hasAttribute('data-ed-menu')), '390 Fokus zurück auf Menüknopf');
    } else {
      ok(!(await toggle.isVisible()), '1280 Menüknopf versteckt');
      ok(await page.locator('[aria-controls="ed-nav-entdecken"]').isVisible() && await page.locator('[aria-controls="ed-login"]').isVisible(), '1280 Navigation und Login sichtbar');
    }
    // Anmelden (G-008): Rollen-Login im Header-Menü und im Footer
    const anmelden = await page.$$eval('#ed-login a, .ed-footer a', (as) => as.map((a) => a.getAttribute('href')));
    ok(['dashboard-schueler.html', 'dashboard-foerderverein.html', 'unternehmen-bestaetigung.html?weiter=dashboard#anmelden'].every((h) => anmelden.filter((x) => x === h).length === 2), width + ' Anmelden für alle drei Rollen (Header + Footer)');
    const small = await page.evaluate(() => Array.from(document.querySelectorAll('.ed-footer a, .wl-tab, .ed-header a, .ed-header button'))
      .filter((e) => e.offsetParent && e.getBoundingClientRect().height < 44).map((e) => e.textContent.trim()));
    ok(small.length === 0, width + ' Klickflächen >= 44 px ' + JSON.stringify(small));
    // Tabs per Tastatur
    await page.locator('#tab-schule').focus();
    await page.keyboard.press('ArrowRight');
    ok(await page.evaluate(() => document.activeElement.id === 'tab-unternehmen' && !document.getElementById('panel-unternehmen').hidden && document.getElementById('panel-schule').hidden), width + ' Pfeil rechts → Tab Unternehmen');
    await page.keyboard.press('End');
    ok(await page.evaluate(() => document.activeElement.id === 'tab-eltern' && document.activeElement.getAttribute('aria-selected') === 'true'), width + ' End → Tab Eltern');
    await page.keyboard.press('ArrowRight');
    ok(await page.evaluate(() => document.activeElement.id === 'tab-schule'), width + ' Wrap → Tab Schule');
    // leeres Formular → kein Erfolg
    await page.locator('#panel-schule .btn-submit').click();
    await page.waitForTimeout(200);
    ok(await page.locator('#wl-success').isHidden(), width + ' leeres Formular → kein Erfolg');
    // Eltern-Tab: ohne Alters-Bestätigung kein Absenden
    await page.click('#tab-eltern');
    await page.fill('#e-name', 'A'); await page.fill('#e-email', 'a@b.de'); await page.selectOption('#e-rolle', 'lehrkraft');
    await page.check('#panel-eltern input[name="consent_privacy"]');
    await page.locator('#panel-eltern .btn-submit').click();
    await page.waitForTimeout(200);
    ok(await page.locator('#wl-success').isHidden(), width + ' ohne Alters-Checkbox kein Absenden');
    for (const p of ['impressum.html', 'datenschutz.html']) {
      const lp = await ctx.newPage();
      const le = [];
      lp.on('pageerror', (e) => le.push(e.message));
      await lp.goto(BASE + '/' + p, { waitUntil: 'networkidle' });
      const lov = await lp.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      ok(le.length === 0 && lov <= 0, width + ' ' + p + ' ohne Fehler/Overflow (Fehler ' + le.length + ', Overflow ' + lov + ')');
      await lp.close();
    }
    await ctx.close();
  }
  const rctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  const rp = await rctx.newPage();
  await rp.goto(BASE + '/index.html');
  const op = await rp.evaluate(() => { const e = document.querySelector('.reveal'); return e ? getComputedStyle(e).opacity : 'kein .reveal'; });
  ok(op === '1', 'reduced motion: .reveal sofort sichtbar (' + op + ')');
  await rctx.close();
}
