// Playwright: Förderverein-Registrierung und Bestätigungsseite (F-001/F-001b) mit der ECHTEN supabase-js-Bibliothek
// (js/vendor) gegen ein nachgebildetes Supabase-Backend (GoTrue/PostgREST per Route) – Dubletten, Metadaten,
// Erneut senden, Anmelden, Passwort vergessen/neu setzen, abgelaufene Links, ohne Konfiguration.
// Quelle: QA-Scratchpad e2e_f001b.js. Aufruf: node tests/e2e/foerderverein_registrierung.test.js
const fs = require('fs');
const C = require('./lib/common');
const { chromium } = C.mod('playwright');
const OUT = C.shotDir('foerderverein_registrierung');
let BASE = '';
const P = C.pruefer();
const ok = P.ok_;
const REG = { schulname: 'Goethe-Gymnasium Musterstadt', schulform: 'gymnasium', strasse: 'Schulstr. 1', plz: '50667', ort: 'Köln', bundesland: 'NW',
  vereinsname: 'FV Goethe', vereinsregister_nr: '', registergericht: '', gemeinnuetzig: true, vorname: 'Thomas', nachname: 'Muster',
  funktion: 'vorsitz', telefon: '0221 123456', vertretung_bestaetigt: true, datenschutz_akzeptiert: true };
const USER = { id: '22222222-2222-2222-2222-222222222222', aud: 'authenticated', role: 'authenticated', email: 'thomas@example.org',
  user_metadata: { rolle: 'foerderverein', vorname: 'Thomas', nachname: 'Muster', registrierung: REG }, identities: [{ id: 'x' }], app_metadata: {}, created_at: '2026-11-25T00:00:00Z' };
const TOKEN = { access_token: 'a.b.c', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: 'r', user: USER };

async function setup(browser, width, mock) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await ctx.newPage();
  const logs = []; const reqs = [];
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') logs.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', e => logs.push('pageerror: ' + e.message));
  if (mock) {
    await page.route('**/js/supabase-config.js', r => r.fulfill({ contentType: 'application/javascript', body: "window.EDUFY_SUPABASE={url:'https://fake.supabase.test',anonKey:'anon'};" }));
    await page.route('https://fake.supabase.test/**', async r => {
      const req = r.request();
      const u = req.url();
      if (req.method() === 'OPTIONS') return r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
      reqs.push({ m: req.method(), u: u.replace('https://fake.supabase.test', ''), body: req.postData() });
      const body = mock(u, req);
      await r.fulfill({ status: body.status || 200, contentType: 'application/json', body: JSON.stringify(body.json), headers: { 'access-control-allow-origin': '*' } });
    });
  }
  return { ctx, page, logs, reqs };
}

async function fillStep1(page, name) {
  await page.fill('#schulname', name || 'Goethe Gymnasium');
  await page.selectOption('#schulform', 'gymnasium');
  await page.fill('#strasse', 'Schulstraße 1');
  await page.fill('#plz', '50667');
  await page.fill('#ort', 'Köln');
  await page.selectOption('#bundesland', 'NW');
}
async function fillRest(page) {
  await page.fill('#vereinsname', 'Förderverein Goethe e. V.');
  await page.check('#gemeinnuetzig-ja');
  await page.click('#btn-next');
  await page.fill('#vorname', 'Thomas'); await page.fill('#nachname', 'Muster');
  await page.selectOption('#funktion', 'vorsitz');
  await page.fill('#email', 'thomas@example.org');
  await page.fill('#passwort', 'geheim123');
  await page.check('#vertretung'); // Datenschutz: seit F-002 Hinweis statt Einwilligungs-Checkbox
  await page.click('#btn-next');
}
async function noHScroll(page, width, label) {
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  ok(sw <= width, label + ': kein horizontales Scrollen (' + sw + ')');
}
async function smallTargets(page) {
  return page.evaluate(() => [...document.querySelectorAll('button, a, input, select')].filter(e => e.offsetParent && !e.classList.contains('ed-skip') && !(e.tagName === 'A' && e.closest('p, .ed-hint, label') && !e.classList.contains('ed-btn') && !e.closest('.fv-login-hint'))).map(e => { const r = e.getBoundingClientRect(); const t = e.closest('label') ? e.closest('label').getBoundingClientRect() : r; return { n: e.id || e.textContent.trim().slice(0, 25), h: Math.round(Math.max(r.height, t.height)) }; }).filter(x => x.h < 44));
}
const h1 = page => page.textContent('h1');

(async () => {
  const server = await C.startServer(7);
  BASE = server.base;
  const browser = await chromium.launch();
  const _neu = browser.newContext.bind(browser);
  browser.newContext = async (o) => { const c = await _neu(o); c.setDefaultTimeout(8000); return c; };

  try {
    for (const width of [390, 1280]) {
      console.log('=== ' + width + ' px: nicht konfiguriert ===');
      const { ctx, page, logs } = await setup(browser, width, null);
      await page.goto(BASE + 'registrierung-foerderverein.html');
      const body = await page.textContent('body');
      ok(!body.includes('kein Vertrag') && !body.includes('unterschreiben nichts') && !body.includes('Vertrag ein'), 'keine „kein Vertrag“-Aussage mehr');
      ok((await page.content()).includes('Die Registrierung ist kostenlos und unverbindlich'), 'neutrale Formulierung vorhanden (Meta-Beschreibung)');
      ok(await page.isVisible('.fv-login-hint a'), 'Link „Schon registriert? Anmelden“ im Inhalt');
      await fillStep1(page); await page.click('#btn-next');
      ok(await page.isVisible('#h-step2'), 'ohne Supabase: Prüfung übersprungen, Schritt 2');
      await noHScroll(page, width, 'Registrierung');
      await page.goto(BASE + 'foerderverein-bestaetigung.html?status=email');
      await page.waitForTimeout(200);
      ok(!(await h1(page)).includes('Vielen Dank'), 'unkonfiguriert: kein „Vielen Dank“ (' + await h1(page) + ')');
      ok(!(await page.isVisible('#schritte')), 'unkonfiguriert: keine Vorstandsvorlage');
      await page.goto(BASE + 'foerderverein-bestaetigung.html#passwort-vergessen');
      await page.waitForTimeout(200);
      ok(await page.isVisible('#reset-email') && await page.isVisible('#login-email'), '#passwort-vergessen zeigt Login + Reset');
      await page.click('#btn-reset');
      ok((await page.textContent('#reset-status')).includes('gültige E-Mail'), 'Reset: E-Mail-Pflicht');
      const st = await smallTargets(page);
      ok(st.length === 0, 'Klickflächen >= 44 px Bestätigungsseite ' + JSON.stringify(st));
      await noHScroll(page, width, 'Bestätigung');
      ok(logs.filter(l => !l.includes('Supabase nicht konfiguriert')).length === 0, 'keine Konsolenfehler ' + JSON.stringify(logs));
      await ctx.close();
    }
  } catch (e) { ok(false, 'Abschnitt abgebrochen: ' + String(e.message).split('\n')[0]); }

  try {
    for (const width of [390, 1280]) {
      console.log('=== ' + width + ' px: Dublette in Schritt 1 ===');
      let checkBody = null;
      const { ctx, page, logs, reqs } = await setup(browser, width, (u, req) => {
        if (u.includes('/rpc/check_school_registered')) { checkBody = JSON.parse(req.postData()); return { json: true }; }
        return { status: 404, json: {} };
      });
      await page.goto(BASE + 'registrierung-foerderverein.html');
      await fillStep1(page);
      await page.click('#btn-next');
      await page.waitForSelector('#dup-notice:not([hidden])');
      ok(await page.isVisible('#h-step1') && !(await page.isVisible('#h-step2')), 'bleibt in Schritt 1');
      ok((await page.textContent('#dup-notice')).includes('Für diese Schule ist bereits ein Förderverein registriert') && (await page.textContent('#dup-notice')).includes('aus Ihrem Vorstand'), 'freundliche Erklärung');
      ok(await page.evaluate(() => document.activeElement.id) === 'dup-notice', 'Fokus auf Hinweis');
      ok(checkBody && checkBody.p_name === 'Goethe Gymnasium' && checkBody.p_plz === '50667' && Object.keys(checkBody).length === 2, 'RPC nur mit Name + PLZ ' + JSON.stringify(checkBody));
      const href = await page.getAttribute('#dup-notice a[href^="mailto:"]', 'href');
      ok(href && decodeURIComponent(href).includes('Goethe Gymnasium, 50667'), 'mailto mit Schulname + PLZ');
      ok(reqs.every(r => !r.u.includes('/signup')), 'kein Konto angelegt');
      await page.screenshot({ path: OUT + '/f001b-reg-dup-' + width + '.png', fullPage: true });
      await noHScroll(page, width, 'Dublettenhinweis');
      await page.fill('#schulname', 'Schiller-Gymnasium');
      ok(!(await page.isVisible('#dup-notice')), 'Hinweis verschwindet bei Änderung');
      ok(logs.length === 0, 'keine Konsolenfehler ' + JSON.stringify(logs));
      await ctx.close();
    }
  } catch (e) { ok(false, 'Abschnitt abgebrochen: ' + String(e.message).split('\n')[0]); }

  console.log('=== Prüfung false / RPC fehlt → weiter; Signup + Session + RPC ===');
  try {
    {
      let checks = 0, signupBody = null;
      const { ctx, page, logs, reqs } = await setup(browser, 1280, (u, req) => {
        if (u.includes('/rpc/check_school_registered')) { checks++; return checks === 1 ? { status: 404, json: { code: 'PGRST202', message: 'Could not find the function' } } : { json: false }; }
        if (u.includes('/auth/v1/signup')) { signupBody = JSON.parse(req.postData()); return { json: TOKEN }; }
        if (u.includes('/rpc/register_foerderverein')) return { json: { status: 'angelegt', foerderverein_id: 'v1', school_id: 's1' } };
        if (u.includes('/auth/v1/user')) return { json: USER };
        if (u.includes('/rest/v1/foerderverein_profiles')) return { json: { id: USER.id, foerderverein_id: 'v1' } };
        if (u.includes('/rest/v1/foerdervereine')) return { json: { vereinsname: 'Förderverein Goethe e. V.' } };
        return { status: 404, json: {} };
      });
      await page.goto(BASE + 'registrierung-foerderverein.html');
      await fillStep1(page); await page.click('#btn-next');
      await page.waitForSelector('#h-step2:visible');
      ok(true, 'RPC nicht vorhanden → Registrierung läuft weiter');
      await fillRest(page);
      await page.click('#btn-submit');
      await page.waitForURL('**/foerderverein-bestaetigung.html?status=fertig');
      ok(checks === 2, 'Dublettenprüfung vor signUp erneut (' + checks + ')');
      const order = reqs.map(r => r.u.split('?')[0]);
      ok(order.indexOf('/rest/v1/rpc/check_school_registered') < order.indexOf('/auth/v1/signup'), 'Prüfung vor signUp');
      ok(signupBody && signupBody.data.registrierung.plz === '50667', 'signUp mit Metadaten');
      await page.waitForFunction(() => document.getElementById('status').textContent.includes('abgeschlossen'));
      ok((await h1(page)).includes('registriert'), 'H1 erfolgreich: ' + await h1(page));
      ok(await page.isVisible('#schritte') && await page.isVisible('#vorlage'), 'Erfolg: nächste Schritte + Vorlage sichtbar');
      ok(!(await page.isVisible('#anmelden')) && !(await page.isVisible('#erneut-senden')), 'Erfolg: Login/Resend ausgeblendet');
      ok(!(await page.textContent('#vorlage')).includes('nichts unterschrieben'), 'Vorlage ohne „nichts unterschrieben“');
      ok(logs.filter(l => !l.includes('404')).length === 0, 'keine Konsolenfehler ' + JSON.stringify(logs));
      await ctx.close();
    }
  } catch (e) { ok(false, 'Abschnitt abgebrochen: ' + String(e.message).split('\n')[0]); }

  try {
    for (const width of [390, 1280]) {
      console.log('=== ' + width + ' px: Bestätigung – Dublette nach Login (Fehlerseite + Metadaten löschen) ===');
      let updateBody = null;
      const { ctx, page, logs } = await setup(browser, width, (u, req) => {
        if (u.includes('/auth/v1/token')) return { json: TOKEN };
        if (u.includes('/auth/v1/user') && req.method() === 'PUT') { updateBody = JSON.parse(req.postData()); return { json: USER }; }
        if (u.includes('/rest/v1/foerderverein_profiles')) return { status: 406, json: { code: 'PGRST116', message: 'JSON object requested, multiple (or no) rows returned', details: 'The result contains 0 rows' } };
        if (u.includes('/rpc/register_foerderverein')) return { status: 400, json: { code: 'P0001', message: 'EDUFY:SCHULE_BEREITS_REGISTRIERT' } };
        return { status: 404, json: {} };
      });
      await page.goto(BASE + 'foerderverein-bestaetigung.html#anmelden');
      await page.waitForSelector('#anmelden:not([hidden])');
      ok((await h1(page)) === 'Anmelden', '#anmelden: H1 „Anmelden“');
      await page.fill('#login-email', 'thomas@example.org'); await page.fill('#login-passwort', 'geheim123');
      await page.click('#btn-login');
      await page.waitForFunction(() => document.querySelector('h1').textContent.includes('schon ein Förderverein'));
      await page.waitForTimeout(200);
      ok(!(await page.textContent('main')).includes('Vielen Dank'), 'kein „Vielen Dank“');
      ok(!(await page.isVisible('#schritte')) && !(await page.isVisible('#vorlage')), 'keine Vorstandsvorlage / Schritte');
      ok((await page.textContent('#status')).includes('Vorstandskolleg'), 'nächster Schritt: Vorstand/Kontakt');
      const href = await page.getAttribute('#status a[href^="mailto:"]', 'href'); // seit F-007: Mail-Link, Knopf = Beitrittsanfrage
      ok(href && decodeURIComponent(href).includes('Goethe-Gymnasium Musterstadt, 50667') && decodeURIComponent(href).includes('thomas@example.org'), 'mailto mit Schule, PLZ, Konto');
      ok(updateBody && updateBody.data && updateBody.data.registrierung === null && updateBody.data.vorname === null && updateBody.data.nachname === null, 'Metadaten gelöscht ' + JSON.stringify(updateBody));
      ok((await page.textContent('#status')).includes('wieder gelöscht'), 'Hinweis auf Löschung');
      // G-010: mobil steht „Abmelden“ im Menü (mit Text), Desktop rechts im Kopf
      const menue = page.locator('[data-ed-menu]');
      if (await menue.isVisible()) await menue.click();
      ok(await page.isVisible('#btn-logout'), 'Abmelden sichtbar');
      if (await menue.isVisible()) await menue.click();
      await noHScroll(page, width, 'Fehlerseite');
      const st = await smallTargets(page);
      ok(st.length === 0, 'Klickflächen ' + JSON.stringify(st));
      await page.screenshot({ path: OUT + '/f001b-best-dup-' + width + '.png', fullPage: true });
      ok(logs.filter(l => !l.includes('406') && !l.includes('400')).length === 0, 'keine unerwarteten Konsolenfehler ' + JSON.stringify(logs));
      await ctx.close();
    }
  } catch (e) { ok(false, 'Abschnitt abgebrochen: ' + String(e.message).split('\n')[0]); }

  console.log('=== Bestätigung: vorübergehender Fehler → Metadaten bleiben ===');
  try {
    {
      let updates = 0;
      const { ctx, page } = await setup(browser, 390, (u, req) => {
        if (u.includes('/auth/v1/token')) return { json: TOKEN };
        if (u.includes('/auth/v1/user') && req.method() === 'PUT') { updates++; return { json: USER }; }
        if (u.includes('/rest/v1/foerderverein_profiles')) return { json: null };
        if (u.includes('/rpc/register_foerderverein')) return { status: 404, json: { code: 'PGRST202', message: 'Could not find the function public.register_foerderverein' } };
        return { status: 404, json: {} };
      });
      await page.goto(BASE + 'foerderverein-bestaetigung.html#anmelden');
      await page.waitForSelector('#anmelden:not([hidden])');
      await page.fill('#login-email', 'thomas@example.org'); await page.fill('#login-passwort', 'geheim123');
      await page.click('#btn-login');
      await page.waitForFunction(() => document.querySelector('h1').textContent.includes('noch nicht abgeschlossen'));
      ok(updates === 0, 'Metadaten NICHT gelöscht bei vorübergehendem Fehler');
      ok((await page.textContent('#lead')).includes('noch gespeichert'), 'Hinweis: Angaben gespeichert');
      ok(!(await page.isVisible('#schritte')), 'keine Vorlage im Fehlerfall');
      await ctx.close();
    }
  } catch (e) { ok(false, 'Abschnitt abgebrochen: ' + String(e.message).split('\n')[0]); }

  console.log('=== Bestätigung: status=email gleicher Tab vs. anderes Gerät; Resend ohne Session ===');
  try {
    {
      let resendBody = null;
      const { ctx, page, logs } = await setup(browser, 390, (u, req) => {
        if (u.includes('/auth/v1/resend')) { resendBody = JSON.parse(req.postData()); return { json: {} }; }
        return { status: 404, json: {} };
      });
      await page.goto(BASE + 'index.html');
      await page.evaluate(() => sessionStorage.setItem('edufy_fv_email', 'petra@example.org'));
      await page.goto(BASE + 'foerderverein-bestaetigung.html?status=email');
      await page.waitForFunction(() => document.getElementById('status').textContent.includes('Fast geschafft'));
      ok((await h1(page)).includes('Vielen Dank'), 'gleicher Tab: „Vielen Dank“ (E-Mail ausstehend)');
      ok(await page.isVisible('#schritte') && (await page.textContent('#email-target')).includes('petra@example.org'), 'Schritte + Ziel-Adresse');
      ok(await page.inputValue('#resend-email') === 'petra@example.org', 'Resend vorausgefüllt');
      await page.screenshot({ path: OUT + '/f001b-best-email-390.png', fullPage: true });
      // anderes Gerät: neuer Kontext ohne sessionStorage
      const ctx2 = await setup(browser, 390, (u, req) => {
        if (u.includes('/auth/v1/resend')) { resendBody = JSON.parse(req.postData()); return { json: {} }; }
        return { status: 404, json: {} };
      });
      const p2 = ctx2.page;
      await p2.goto(BASE + 'foerderverein-bestaetigung.html?status=email');
      await p2.waitForSelector('#erneut-senden:not([hidden])');
      ok(!(await h1(p2)).includes('Vielen Dank'), 'anderes Gerät: neutrale H1 (' + await h1(p2) + ')');
      ok(!(await p2.isVisible('#schritte')), 'anderes Gerät: keine Vorlage');
      ok(await p2.isVisible('#login-email') && await p2.isVisible('#resend-email'), 'Login + Resend-Feld sichtbar');
      await p2.click('#btn-resend');
      ok((await p2.textContent('#resend-status')).includes('gültige E-Mail'), 'Resend: Validierung');
      await p2.fill('#resend-email', 'Petra@Example.org');
      await p2.click('#btn-resend');
      await p2.waitForFunction(() => document.getElementById('resend-status').textContent.includes('erneut'));
      ok(resendBody && resendBody.type === 'signup' && resendBody.email === 'petra@example.org', 'auth.resend ohne Session ' + JSON.stringify(resendBody));
      await p2.screenshot({ path: OUT + '/f001b-best-neutral-390.png', fullPage: true });
      ok(ctx2.logs.length === 0 && logs.length === 0, 'keine Konsolenfehler ' + JSON.stringify(ctx2.logs.concat(logs)));
      await ctx2.ctx.close();
      await ctx.close();
    }
  } catch (e) { ok(false, 'Abschnitt abgebrochen: ' + String(e.message).split('\n')[0]); }

  console.log('=== Login „Email not confirmed“ → direkt erneut senden ===');
  try {
    {
      let resendBody = null;
      const { ctx, page } = await setup(browser, 1280, (u, req) => {
        if (u.includes('/auth/v1/token')) return { status: 400, json: { code: 'email_not_confirmed', error_code: 'email_not_confirmed', msg: 'Email not confirmed' } };
        if (u.includes('/auth/v1/resend')) { resendBody = JSON.parse(req.postData()); return { json: {} }; }
        return { status: 404, json: {} };
      });
      await page.goto(BASE + 'foerderverein-bestaetigung.html');
      await page.waitForSelector('#anmelden:not([hidden])');
      ok(!(await h1(page)).includes('Vielen Dank'), 'Direktaufruf: neutrale H1');
      await page.fill('#login-email', 'thomas@example.org'); await page.fill('#login-passwort', 'geheim123');
      await page.click('#btn-login');
      await page.waitForSelector('#login-error button');
      await page.click('#login-error button');
      await page.waitForFunction(() => document.getElementById('resend-status').textContent.includes('erneut'));
      ok(resendBody && resendBody.email === 'thomas@example.org', 'Resend aus Login-Fehler');
      await ctx.close();
    }
  } catch (e) { ok(false, 'Abschnitt abgebrochen: ' + String(e.message).split('\n')[0]); }

  console.log('=== Passwort vergessen + Recovery-Link ===');
  try {
    {
      let recoverUrl = null, recoverBody = null, pwBody = null;
      const { ctx, page, logs } = await setup(browser, 390, (u, req) => {
        if (u.includes('/auth/v1/recover')) { recoverUrl = u; recoverBody = JSON.parse(req.postData()); return { json: {} }; }
        if (u.includes('/auth/v1/token')) return { status: 400, json: { code: 'invalid_credentials', error_code: 'invalid_credentials', msg: 'Invalid login credentials' } };
        return { status: 404, json: {} };
      });
      await page.goto(BASE + 'foerderverein-bestaetigung.html#anmelden');
      await page.waitForSelector('#anmelden:not([hidden])');
      await page.fill('#login-email', 'thomas@example.org'); await page.fill('#login-passwort', 'falsch123');
      await page.click('#btn-login');
      await page.waitForSelector('#login-error button');
      await page.click('#login-error button');
      ok(await page.isVisible('#reset-email') && await page.inputValue('#reset-email') === 'thomas@example.org', 'Passwort vergessen aus Login-Fehler, E-Mail übernommen');
      ok(await page.getAttribute('#btn-forgot-toggle', 'aria-expanded') === 'true', 'aria-expanded');
      await page.click('#btn-reset');
      await page.waitForFunction(() => document.getElementById('reset-status').textContent.includes('Link'));
      ok(recoverBody && recoverBody.email === 'thomas@example.org', 'resetPasswordForEmail aufgerufen');
      ok(recoverUrl && decodeURIComponent(recoverUrl).includes('foerderverein-bestaetigung.html?modus=passwort'), 'Redirect auf Bestätigungsseite ?modus=passwort');
      await page.screenshot({ path: OUT + '/f001b-best-reset-390.png', fullPage: true });
      ok(logs.filter(l => !l.includes('400')).length === 0, 'keine Konsolenfehler ' + JSON.stringify(logs));
      await ctx.close();

      const r2 = await setup(browser, 390, (u, req) => {
        if (u.includes('/auth/v1/user') && req.method() === 'PUT') { pwBody = JSON.parse(req.postData()); return { json: USER }; }
        if (u.includes('/auth/v1/user')) return { json: USER };
        if (u.includes('/rest/v1/foerderverein_profiles')) return { json: { id: USER.id, foerderverein_id: 'v1' } };
        if (u.includes('/rest/v1/foerdervereine')) return { json: { vereinsname: 'FV Goethe' } };
        return { status: 404, json: {} };
      });
      const exp = Math.floor(Date.now() / 1000) + 3600;
      await r2.page.goto(BASE + 'foerderverein-bestaetigung.html?modus=passwort#access_token=a.b.c&expires_at=' + exp + '&expires_in=3600&refresh_token=r&token_type=bearer&type=recovery');
      await r2.page.waitForSelector('#neues-passwort:not([hidden])');
      ok((await h1(r2.page)) === 'Neues Passwort festlegen', 'Recovery: Formular für neues Passwort');
      ok(!(await r2.page.isVisible('#schritte')), 'Recovery: keine Schritte');
      await r2.page.fill('#neues-passwort-feld', 'kurz');
      await r2.page.click('#btn-recovery');
      ok((await r2.page.textContent('#recovery-error')).includes('zu kurz'), 'Recovery: Längenprüfung');
      await r2.page.fill('#neues-passwort-feld', 'neuesPasswort1');
      await r2.page.click('#btn-recovery');
      await r2.page.waitForFunction(() => document.getElementById('status').textContent.includes('neues Passwort ist gespeichert'));
      ok(pwBody && pwBody.password === 'neuesPasswort1', 'updateUser({password})');
      ok((await h1(r2.page)).includes('registriert'), 'danach Registrierungsstand: ' + await h1(r2.page));
      ok(r2.logs.length === 0, 'keine Konsolenfehler ' + JSON.stringify(r2.logs));
      await r2.ctx.close();
    }
  } catch (e) { ok(false, 'Abschnitt abgebrochen: ' + String(e.message).split('\n')[0]); }

  console.log('=== Abgelaufener Bestätigungslink ===');
  try {
    {
      const { ctx, page } = await setup(browser, 390, () => ({ status: 404, json: {} }));
      await page.goto(BASE + 'foerderverein-bestaetigung.html#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired');
      await page.waitForSelector('#erneut-senden:not([hidden])');
      ok((await h1(page)).includes('abgelaufen'), 'H1 abgelaufen');
      ok(await page.isVisible('#resend-email') && await page.isVisible('#login-email'), 'Resend-Feld + Login ohne sessionStorage');
      await ctx.close();
    }
  } catch (e) { ok(false, 'Abschnitt abgebrochen: ' + String(e.message).split('\n')[0]); }

  console.log('=== Registrierung: E-Mail schon vergeben → Links ===');
  try {
    {
      const { ctx, page } = await setup(browser, 390, (u) => {
        if (u.includes('/rpc/check_school_registered')) return { json: false };
        if (u.includes('/auth/v1/signup')) return { status: 422, json: { code: 'user_already_exists', msg: 'User already registered' } };
        return { status: 404, json: {} };
      });
      await page.goto(BASE + 'registrierung-foerderverein.html');
      await fillStep1(page); await page.click('#btn-next');
      await page.waitForSelector('#h-step2:visible');
      await fillRest(page);
      await page.click('#btn-submit');
      await page.waitForFunction(() => !document.getElementById('submit-error').hidden);
      const links = await page.$$eval('#submit-error a', as => as.map(a => a.getAttribute('href')));
      ok(links.includes('dashboard-foerderverein.html') && links.includes('foerderverein-bestaetigung.html#passwort-vergessen'), 'Links Anmeldung (Dashboard) + Passwort vergessen ' + JSON.stringify(links));
      await ctx.close();
    }
  } catch (e) { ok(false, 'Abschnitt abgebrochen: ' + String(e.message).split('\n')[0]); }

  console.log('=== Datenschutz Abschnitt 6 ===');
  try {
    {
      const { ctx, page } = await setup(browser, 390, null);
      await page.goto(BASE + 'datenschutz.html#registrierung');
      const t = await page.textContent('#registrierung-foerderverein ~ ul');
      ok(t.includes('Postleitzahl') && t.includes('Telefonnummer'), 'Felder aufgelistet');
      await noHScroll(page, 390, 'Datenschutz');
      await ctx.close();
    }
  } catch (e) { ok(false, 'Abschnitt abgebrochen: ' + String(e.message).split('\n')[0]); }

  await browser.close();
  await server.close();
  process.exit(P.ende('Förderverein-Registrierung'));
})().catch((e) => { console.error(e); process.exit(2); });
