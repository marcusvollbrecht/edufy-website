// Playwright: gemeinsamer Header/Footer „Edufy 2.0“ (G-001) auf ALLEN Seiten im Repo-Root.
// Prüft: Header/Footer genau einmal und aktuell zur Vorlage (tools/shell.py --check), keine alte Navigation mehr,
// gleiche Darstellung auf allen Seiten (keine Kollision mit alten Seitenstilen), aria-current, Menüs per Tastatur
// (Disclosure, Escape, Fokus-Rückgabe, nur ein Panel offen), Mobilmenü 390 px, kein Overflow, Klickflächen ≥ 44 px,
// keine externen Requests, keine JS-Fehler, CSP-Verstöße = Fehler, Darstellung Hell/Dunkel/System (localStorage,
// auch gesperrt), Suche → Fokus im Suchfeld, Abmelden-Knopf, ?beispiel=1 bleibt erhalten, „Lernen“ ausgeblendet,
// G-010: kein Menü „Jobs & Ausbildung“, „Angebote“ nur einmal, „Darstellung“/„Abmelden“/Suche mit Text bzw. Namen + Tooltip,
// ohne JavaScript bedienbar über den Footer, axe (WCAG 2.1 AA) für Header/Footer hell + dunkel.
// Aufruf: node tests/e2e/shell.test.js
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const C = require('./lib/common');
const { chromium } = C.mod('playwright');
const AXE = C.axeQuelle();
const SHOT = C.shotDir('shell');
const P = C.pruefer();
const ok = P.ok_;
let BASE = '';

const SEITEN = fs.readdirSync(C.REPO).filter((f) => f.endsWith('.html')).sort();
// Menüknöpfe mit data-ed-current je Seite (Panel enthält die aktuelle Seite)
const BEREICH = {
  'berufe.html': 'ed-nav-entdecken', 'studium.html': 'ed-nav-entdecken', 'foerderungen.html': 'ed-nav-entdecken',
  'angebote.html': 'ed-nav-entdecken', 'navigator.html': 'ed-nav-orientieren', 'vergleich.html': 'ed-nav-orientieren',
  'registrierung-unternehmen.html': 'ed-registrieren', 'registrierung-schueler.html': 'ed-registrieren',
  'registrierung-foerderverein.html': 'ed-registrieren', 'dashboard-schueler.html': 'ed-login', 'dashboard-foerderverein.html': 'ed-login'
};
// bekannte, nicht durch den Header verursachte Konsolenmeldungen ohne Supabase-Konfiguration
const ERLAUBT = ['Supabase nicht konfiguriert'];

async function neueSeite(browser, opts) {
  const ctx = await browser.newContext(Object.assign({ viewport: { width: 1280, height: 900 } }, opts || {}));
  const extern = [], fehler = [];
  await ctx.route('**/*', (r) => {
    const u = r.request().url();
    if (u.startsWith(BASE) || u.startsWith('data:') || u.startsWith('blob:')) return r.continue();
    extern.push(u);
    return r.abort();
  });
  await ctx.addInitScript(() => {
    window.__csp = [];
    document.addEventListener('securitypolicyviolation', (e) => { window.__csp.push(e.violatedDirective + ' ' + e.blockedURI); });
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => fehler.push('pageerror: ' + e.message));
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    if (ERLAUBT.some((t) => m.text().includes(t))) return;
    fehler.push('console: ' + m.text());
  });
  return { ctx, page, extern, fehler };
}

async function laden(page, seite) {
  await page.goto(BASE + seite, { waitUntil: 'networkidle' });
}

// Fingerabdruck der berechneten Stile von Header/Footer – muss auf allen Seiten gleich sein
async function fingerabdruck(page) {
  return page.evaluate(() => {
    const props = ['display', 'position', 'font-family', 'font-size', 'font-weight', 'line-height', 'color', 'background-color',
      'margin-top', 'margin-bottom', 'margin-left', 'padding-top', 'padding-bottom', 'padding-left', 'border-top-width',
      'border-bottom-width', 'text-decoration-line', 'text-transform', 'letter-spacing', 'min-height', 'list-style-type', 'gap'];
    const sel = ['.ed-header', '.ed-header__inner', '.ed-logo', '.ed-header__menu', '.ed-nav', '.ed-nav__list', '.ed-nav__item',
      '[aria-controls="ed-nav-orientieren"]', '.ed-header__search', '.ed-theme__toggle', '[aria-controls="ed-login"]',
      '[aria-controls="ed-registrieren"]', '#ed-nav-orientieren', '#ed-nav-orientieren li', '#ed-nav-orientieren a:not([aria-current])',
      '#ed-nav-orientieren small', '.ed-footer', '.ed-footer__grid', '.ed-footer__brand p', '.ed-footer__cols', '.ed-footer__col',
      '.ed-footer__title', '.ed-footer__col ul', '.ed-footer__col li', '.ed-footer__col a[href^="mailto:"]', '.ed-footer__bottom',
      '.ed-footer__pilot'];
    const out = {};
    for (const s of sel) {
      const el = document.querySelector(s);
      if (!el) { out[s] = 'FEHLT'; continue; }
      const cs = getComputedStyle(el);
      // min-height von Header/Footer selbst hängt nur davon ab, ob <body> Flex-Container ist (auto/0) – unsichtbar
      out[s] = props.filter((p) => !(p === 'min-height' && (s === '.ed-header' || s === '.ed-footer'))).map((p) => p + ':' + cs.getPropertyValue(p)).join(';');
    }
    const h = document.querySelector('.ed-header').getBoundingClientRect();
    out['header-hoehe'] = Math.round(h.height);
    return out;
  });
}

function unterschiede(a, b) {
  const d = [];
  for (const k of Object.keys(a)) {
    if (a[k] === b[k]) continue;
    const x = String(a[k]).split(';'), y = String(b[k]).split(';');
    d.push(k + ' → ' + x.filter((v, i) => v !== y[i]).slice(0, 3).join(' | ') + ' ≠ ' + y.filter((v, i) => v !== x[i]).slice(0, 3).join(' | '));
  }
  return d;
}

async function kleineZiele(page) {
  return page.evaluate(() => Array.from(document.querySelectorAll('.ed-shell a, .ed-shell button, .ed-shell input'))
    .filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden')
    .map((e) => {
      const r = (e.tagName === 'INPUT' ? e.closest('label') : e).getBoundingClientRect();
      return { n: (e.getAttribute('aria-label') || e.textContent || e.value).trim().slice(0, 30), h: Math.round(r.height), w: Math.round(r.width) };
    })
    .filter((x) => x.h < 44 || x.w < 44));
}

async function axe(page, label) {
  if (!AXE) return;
  await page.addScriptTag({ content: AXE });
  const r = await page.evaluate(async () => {
    const res = await window.axe.run({ include: [['.ed-header'], ['.ed-footer']] }, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
    return res.violations.map((v) => v.id + ' (' + v.nodes.length + '): ' + v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | '));
  });
  ok(r.length === 0, label + ': axe Header/Footer ohne Verstöße ' + r.join('; '));
}

(async () => {
  // ---------- Vorlage = Seiten (statisch, ohne Browser) ----------
  let check = '', rc = 0;
  try { check = execFileSync('python3', [path.join(C.REPO, 'tools', 'shell.py'), '--check'], { encoding: 'utf8' }); } catch (e) { rc = e.status; check = String(e.stdout); }
  ok(rc === 0, 'tools/shell.py --check: alle Seiten entsprechen der Vorlage ' + (rc ? check.split('\n').filter((z) => !z.startsWith('ok')).join(' / ') : ''));
  for (const s of SEITEN) {
    const html = fs.readFileSync(path.join(C.REPO, s), 'utf8');
    ok(!/class="(nav-toggle|nav-links|site-header|site-nav|btn-nav)[" ]/.test(html) && !html.includes('id="nav-menu"'), s + ': keine alte Navigation mehr im Markup');
    ok(!/<html[^>]*class="[^"]*ed-legacy/.test(html) && /<body[^>]*class="[^"]*ed-root/.test(html), s + ': body.ed-root, keine ed-legacy-Seite mehr (D-002 abgeschlossen)');
    ok(html.includes('href="fonts/fonts.css"') && html.includes('href="css/edufy-tokens.css"') && html.includes('href="css/edufy-base.css"') && html.includes('src="js/edufy-shell.js"'), s + ': Schriften, Tokens, Basis-CSS und Shell-Skript eingebunden');
    ok(!/\son[a-z]+="/i.test(html.split('<!-- ED-SHELL:HEADER:START')[1].split('<!-- ED-SHELL:HEADER:END')[0] + html.split('<!-- ED-SHELL:FOOTER:START')[1].split('<!-- ED-SHELL:FOOTER:END')[0]), s + ': keine Inline-Event-Handler im Header/Footer');
  }
  const favicon = fs.readFileSync(path.join(C.REPO, 'favicon.svg'), 'utf8');
  ok(favicon === fs.readFileSync(path.join(C.REPO, 'assets', 'logo', 'favicon.svg'), 'utf8'), 'favicon.svg im Root = assets/logo/favicon.svg');
  ok(/^tools\/$/m.test(fs.readFileSync(path.join(C.REPO, '.vercelignore'), 'utf8')), '.vercelignore schließt tools/ aus');

  const server = await C.startServer(8);
  BASE = server.base;
  const browser = await chromium.launch();
  try {
    // ---------- Alle Seiten, 1280 und 390 px ----------
    for (const breite of [1280, 390]) {
      console.log('\n== Alle Seiten ' + breite + ' px');
      let referenz = null;
      for (const seite of SEITEN) {
        const s = await neueSeite(browser, { viewport: { width: breite, height: breite < 600 ? 844 : 900 } });
        const p = s.page;
        await laden(p, seite);
        const L = breite + ' ' + seite;
        const anzahl = await p.evaluate(() => [document.querySelectorAll('[data-ed-header]').length, document.querySelectorAll('[data-ed-footer]').length, document.querySelectorAll('body > header').length, document.querySelectorAll('body > footer').length]);
        ok(anzahl.join() === '1,1,1,1', L + ': genau ein Header und ein Footer (Landmarken) ' + anzahl);
        ok(await p.evaluate(() => document.documentElement.classList.contains('ed-js')), L + ': Shell-Skript aktiv');
        ok(await p.evaluate(() => !document.querySelector('.ed-header').textContent.includes('Lernen')), L + ': „Lernen“ ausgeblendet');
        // aria-current
        const cur = await p.evaluate(() => Array.from(document.querySelectorAll('.ed-shell [aria-current]')).map((a) => [a.getAttribute('aria-current'), a.getAttribute('href')]));
        const curOk = await p.evaluate(() => Array.from(document.querySelectorAll('.ed-shell [aria-current]')).every((a) => a.getAttribute('aria-current') === 'page' && a.getAttribute('href') === location.pathname.split('/').pop()));
        ok(curOk, L + ': aria-current="page" passt zur URL');
        const erwartet = ['impressum.html', 'datenschutz.html', 'index.html', 'berufe.html', 'studium.html', 'foerderungen.html', 'angebote.html', 'navigator.html', 'vergleich.html', 'registrierung-schueler.html', 'registrierung-foerderverein.html', 'registrierung-unternehmen.html', 'dashboard-schueler.html', 'dashboard-foerderverein.html'];
        if (erwartet.includes(seite)) ok(cur.length >= 1, L + ': mindestens ein aria-current (' + cur.length + ')');
        const markiert = await p.evaluate(() => Array.from(document.querySelectorAll('[data-ed-current]')).map((b) => b.getAttribute('aria-controls')));
        ok(markiert.join() === (BEREICH[seite] || ''), L + ': aktueller Bereich am Menüknopf (' + markiert + ')');
        // Overflow, Klickflächen
        const ov = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        ok(ov <= 0, L + ': kein horizontaler Overflow (' + ov + ')');
        const klein = await kleineZiele(p);
        ok(klein.length === 0, L + ': Klickflächen im Header/Footer ≥ 44 px ' + JSON.stringify(klein.slice(0, 4)));
        // gleiche Darstellung wie auf der ersten Seite
        const fp = await fingerabdruck(p);
        if (!referenz) referenz = { seite, fp };
        else {
          const d = unterschiede(referenz.fp, fp);
          ok(d.length === 0, L + ': Header/Footer sehen aus wie auf ' + referenz.seite + (d.length ? ' – ' + d.slice(0, 3).join(' || ') : ''));
        }
        // Mobil: Menü auf/zu per Knopf und Escape
        if (breite === 390) {
          const btn = p.locator('[data-ed-menu]');
          ok(await btn.isVisible() && !(await p.locator('#ed-nav').isVisible()) && !(await p.locator('#ed-auth').isVisible()), L + ': Menüknopf sichtbar, Navigation zu');
          await btn.click();
          ok((await btn.getAttribute('aria-expanded')) === 'true' && await p.locator('#ed-nav').isVisible() && await p.locator('[aria-controls="ed-login"]').isVisible(), L + ': Menü öffnet (Navigation + Login/Registrieren)');
          ok((await btn.innerText()).trim() === 'Schließen', L + ': Knopf heißt „Schließen“');
          const ov2 = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
          ok(ov2 <= 0, L + ': offenes Menü ohne Overflow (' + ov2 + ')');
          await p.keyboard.press('Escape');
          ok((await btn.getAttribute('aria-expanded')) === 'false' && !(await p.locator('#ed-nav').isVisible()), L + ': Escape schließt Menü');
          ok(await p.evaluate(() => document.activeElement && document.activeElement.hasAttribute('data-ed-menu')), L + ': Fokus zurück auf Menüknopf');
        } else {
          ok(!(await p.locator('[data-ed-menu]').isVisible()) && await p.locator('[aria-controls="ed-nav-entdecken"]').isVisible() && await p.locator('[aria-controls="ed-registrieren"]').isVisible(), L + ': Desktop-Navigation sichtbar, kein Menüknopf');
        }
        const csp = await p.evaluate(() => window.__csp);
        ok(csp.length === 0, L + ': keine CSP-Verstöße ' + csp.join(', '));
        ok(s.fehler.length === 0, L + ': keine JS-/Konsolenfehler ' + s.fehler.join(' | '));
        ok(s.extern.length === 0, L + ': keine externen Requests ' + s.extern.join(', '));
        if (['index.html', 'berufe.html', 'dashboard-foerderverein.html', 'datenschutz.html', 'registrierung-schueler.html'].includes(seite)) {
          await p.screenshot({ path: path.join(SHOT, seite.replace('.html', '') + '-' + breite + '.png'), fullPage: false });
        }
        await s.ctx.close();
      }
    }

    // ---------- Desktop: Menüs per Tastatur ----------
    console.log('\n== Tastatur (1280 px)');
    {
      const s = await neueSeite(browser);
      const p = s.page;
      await laden(p, 'studium.html');
      // Tab-Reihenfolge ab Seitenanfang: Skip-Link, Logo, Entdecken …
      await p.keyboard.press('Tab'); await p.keyboard.press('Tab'); await p.keyboard.press('Tab');
      ok(await p.evaluate(() => document.activeElement.getAttribute('aria-controls') === 'ed-nav-entdecken'), 'Tab: Skip-Link → Logo → „Entdecken“');
      await p.keyboard.press('Enter');
      ok(await p.locator('#ed-nav-entdecken').isVisible() && (await p.getAttribute('[aria-controls="ed-nav-entdecken"]', 'aria-expanded')) === 'true', 'Enter öffnet „Entdecken“');
      await p.keyboard.press('Tab');
      ok(await p.evaluate(() => document.activeElement.getAttribute('href') === 'berufe.html'), 'Tab geht in das Panel (Berufe)');
      await p.keyboard.press('Tab');
      ok(await p.evaluate(() => document.activeElement.getAttribute('aria-current') === 'page' && document.activeElement.getAttribute('href') === 'studium.html'), 'aktuelle Seite im Panel mit aria-current');
      await p.keyboard.press('Escape');
      ok(!(await p.locator('#ed-nav-entdecken').isVisible()) && await p.evaluate(() => document.activeElement.getAttribute('aria-controls') === 'ed-nav-entdecken'), 'Escape schließt und gibt den Fokus an den Knopf');
      await p.keyboard.press(' ');
      ok(await p.locator('#ed-nav-entdecken').isVisible(), 'Leertaste öffnet');
      // Fokus verlässt das Menü → zu
      for (let i = 0; i < 5; i++) await p.keyboard.press('Tab');
      ok(await p.evaluate(() => document.activeElement.getAttribute('aria-controls') === 'ed-nav-orientieren') && !(await p.locator('#ed-nav-entdecken').isVisible()), 'Fokus verlässt Panel → Panel schließt');
      await p.keyboard.press('Enter');
      ok(await p.locator('#ed-nav-orientieren').isVisible(), 'Enter öffnet „Orientieren“');
      await p.click('[aria-controls="ed-nav-entdecken"]');
      ok(!(await p.locator('#ed-nav-orientieren').isVisible()) && await p.locator('#ed-nav-entdecken').isVisible(), 'immer nur ein Panel offen');
      await p.mouse.click(8, 700); // neutrale Stelle am Rand (Klick auf eine Karte würde die Detailansicht öffnen)
      ok(!(await p.locator('#ed-nav-entdecken').isVisible()), 'Klick außerhalb schließt');
      // Login-/Registrieren-Menü
      await p.focus('[aria-controls="ed-login"]');
      await p.keyboard.press('Enter');
      const login = await p.$$eval('#ed-login a', (as) => as.map((a) => a.textContent.trim().split('\n')[0] + '=' + a.getAttribute('href')));
      ok(login.length === 3 && login[0].startsWith('Schüler/-in') && login[0].endsWith('=dashboard-schueler.html') && login[1].endsWith('=dashboard-foerderverein.html') && login[2].endsWith('=unternehmen-bestaetigung.html?weiter=dashboard#anmelden'), 'Login-Menü: Schüler/Förderverein/Unternehmen ' + login.join(' '));
      const box = await p.locator('#ed-login').boundingBox();
      ok(box && box.x + box.width <= 1280, 'Login-Panel offen und im Fenster ' + JSON.stringify(box));
      await p.keyboard.press('Escape');
      await p.focus('[aria-controls="ed-registrieren"]');
      await p.keyboard.press('Enter');
      const reg = await p.$$eval('#ed-registrieren a', (as) => as.map((a) => a.getAttribute('href')));
      ok(reg.join() === 'registrierung-schueler.html,registrierung-foerderverein.html,registrierung-unternehmen.html', 'Registrieren-Menü: Schülerkonto, Förderverein, Unternehmen (Pilot)');
      const farben = await p.evaluate(() => { const a = getComputedStyle(document.querySelector('[aria-controls="ed-registrieren"]')); const b = getComputedStyle(document.querySelector('[aria-controls="ed-login"]')); return [a.backgroundColor, b.borderTopWidth, b.backgroundColor]; });
      ok(farben[0] === 'rgb(255, 122, 0)' && farben[1] === '2px', 'Registrieren orange, Login mit Rahmen ' + farben.join(' '));
      await p.keyboard.press('Escape');
      // Fokus sichtbar (Outline ≥ 3 px)
      await p.focus('[aria-controls="ed-nav-entdecken"]');
      await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab');
      const outline = await p.evaluate(() => { const cs = getComputedStyle(document.activeElement); return [cs.outlineStyle, parseFloat(cs.outlineWidth)]; });
      ok(outline[0] !== 'none' && outline[1] >= 3, 'Fokusring sichtbar (' + outline.join(' ') + ')');
      ok(s.fehler.length === 0 && s.extern.length === 0, 'Tastatur: keine Fehler/externen Requests ' + s.fehler.join(' | '));
      await s.ctx.close();
    }

    // ---------- Mobil: Akkordeon im Menü, Tastatur ----------
    console.log('\n== Mobilmenü (390 px)');
    {
      const s = await neueSeite(browser, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
      const p = s.page;
      await laden(p, 'navigator.html');
      await p.click('[data-ed-menu]');
      await p.click('[aria-controls="ed-nav-orientieren"]');
      ok(await p.locator('#ed-nav-orientieren a[aria-current="page"]').isVisible(), 'Orientieren klappt auf, Navigator als aktuelle Seite');
      await p.click('[aria-controls="ed-registrieren"]');
      ok(await p.locator('#ed-registrieren').isVisible() && !(await p.locator('#ed-nav-orientieren').isVisible()), 'Registrieren klappt auf, Orientieren zu');
      const box = await p.locator('#ed-registrieren a').last().boundingBox();
      ok(box && box.x >= 0 && box.x + box.width <= 390, 'Registrieren-Einträge im Fenster');
      await p.focus('#ed-registrieren a');
      await p.keyboard.press('Escape');
      ok(!(await p.locator('#ed-registrieren').isVisible()) && await p.evaluate(() => document.activeElement.getAttribute('aria-controls') === 'ed-registrieren'), 'Escape im Panel: Panel zu, Fokus auf „Registrieren“');
      await p.keyboard.press('Escape');
      ok(!(await p.locator('#ed-nav').isVisible()) && await p.evaluate(() => document.activeElement.hasAttribute('data-ed-menu')), 'zweites Escape: Menü zu, Fokus auf Menüknopf');
      await p.keyboard.press('Enter');
      await p.keyboard.press('Tab');
      ok(await p.evaluate(() => document.activeElement.getAttribute('aria-controls') === 'ed-nav-entdecken'), 'nach Öffnen per Tastatur führt Tab in die Navigation');
      await p.setViewportSize({ width: 1280, height: 900 });
      await p.waitForTimeout(100);
      ok((await p.getAttribute('[data-ed-menu]', 'aria-expanded')) === 'false', 'Wechsel auf Desktop schließt das Mobilmenü');
      await p.screenshot({ path: path.join(SHOT, 'navigator-1280-nach-mobil.png') });
      ok(s.fehler.length === 0 && s.extern.length === 0, 'Mobil: keine Fehler/externen Requests ' + s.fehler.join(' | '));
      await s.ctx.close();
    }

    // ---------- Darstellung Hell/Dunkel/System ----------
    console.log('\n== Darstellung');
    for (const schema of ['light', 'dark']) {
      const s = await neueSeite(browser, { colorScheme: schema });
      const p = s.page;
      await laden(p, 'berufe.html');
      const bg = () => p.evaluate(() => getComputedStyle(document.querySelector('.ed-header')).backgroundColor);
      const sys = await bg();
      ok(sys === (schema === 'dark' ? 'rgb(16, 36, 61)' : 'rgb(255, 255, 255)'), schema + ': Standard „wie System“ (' + sys + ')');
      ok(await p.evaluate(() => !document.documentElement.hasAttribute('data-theme') && document.querySelector('input[name="ed-theme"][value="system"]').checked), schema + ': „Wie System“ ausgewählt');
      ok(await p.evaluate((sc) => getComputedStyle(document.documentElement).colorScheme === sc, schema), schema + ': Seite folgt color-scheme ' + schema);
      const tc = () => p.evaluate(() => Array.from(document.querySelectorAll('meta[name="theme-color"]')).map((m) => (m.getAttribute('media') || '') + '=' + m.getAttribute('content')).join(' | '));
      const tcSystem = await tc();
      ok(tcSystem === '(prefers-color-scheme: light)=rgb(255 255 255) | (prefers-color-scheme: dark)=rgb(16 36 61)', schema + ': theme-color „wie System“ (' + tcSystem + ')');
      await p.click('.ed-theme__toggle');
      await p.click('label:has(input[value="dark"])');
      ok(await p.evaluate(() => document.documentElement.getAttribute('data-theme') === 'dark' && localStorage.getItem('edufy-theme') === 'dark'), schema + ': „Dunkel“ setzt data-theme + localStorage');
      ok((await bg()) === 'rgb(16, 36, 61)', schema + ': Header dunkel');
      ok((await tc()) === '(prefers-color-scheme: light)=#10243D | (prefers-color-scheme: dark)=#10243D', schema + ': theme-color folgt „Dunkel“ (' + (await tc()) + ')');
      await p.keyboard.press('Escape');
      ok(await p.evaluate(() => document.activeElement.classList.contains('ed-theme__toggle')), schema + ': Escape → Fokus auf Darstellungs-Knopf');
      await axe(p, schema + ' / Dunkel');
      await p.goto(BASE + 'impressum.html');
      ok(await p.evaluate(() => document.documentElement.getAttribute('data-theme') === 'dark' && document.querySelector('input[name="ed-theme"][value="dark"]').checked), schema + ': Auswahl gilt auf der nächsten Seite');
      await p.click('.ed-theme__toggle');
      await p.keyboard.press('Tab'); // Fokus auf die gewählte Option (Radiogruppe)
      await p.keyboard.press('ArrowUp');
      ok(await p.evaluate(() => document.documentElement.getAttribute('data-theme') === 'light' && localStorage.getItem('edufy-theme') === 'light'), schema + ': Pfeiltaste → „Hell“');
      ok((await bg()) === 'rgb(255, 255, 255)', schema + ': Header hell');
      ok((await tc()) === '(prefers-color-scheme: light)=#FFFFFF | (prefers-color-scheme: dark)=#FFFFFF', schema + ': theme-color folgt „Hell“ (' + (await tc()) + ')');
      await axe(p, schema + ' / Hell');
      await p.click('label:has(input[value="system"])');
      ok(await p.evaluate(() => !document.documentElement.hasAttribute('data-theme') && localStorage.getItem('edufy-theme') === null), schema + ': „Wie System“ löscht den Eintrag');
      ok((await tc()) === tcSystem, schema + ': theme-color wieder „wie System“');
      await axe(p, schema + ' / System');
      ok(s.fehler.length === 0 && s.extern.length === 0, schema + ': keine Fehler ' + s.fehler.join(' | '));
      await s.ctx.close();
    }
    {
      // gesperrter Speicher (z. B. Safari privat / Cookies blockiert)
      const s = await neueSeite(browser, { colorScheme: 'dark' });
      await s.ctx.addInitScript(() => {
        const wirf = () => { throw new DOMException('gesperrt', 'SecurityError'); };
        Storage.prototype.getItem = wirf; Storage.prototype.setItem = wirf; Storage.prototype.removeItem = wirf;
      });
      const p = s.page;
      await laden(p, 'index.html');
      await p.click('.ed-theme__toggle');
      await p.click('label:has(input[value="light"])');
      ok(await p.evaluate(() => document.documentElement.getAttribute('data-theme') === 'light'), 'gesperrter localStorage: Umschalten wirkt trotzdem');
      ok(s.fehler.length === 0, 'gesperrter localStorage: keine Fehler ' + s.fehler.join(' | '));
      await s.ctx.close();
    }

    // ---------- Suche, Abmelden, ?beispiel=1, Datenschutz-Anker ----------
    console.log('\n== Seitenbezogenes');
    {
      const s = await neueSeite(browser);
      const p = s.page;
      await laden(p, 'index.html');
      await p.click('.ed-header__search');
      await p.waitForURL('**/berufe.html#q');
      await p.waitForLoadState('networkidle');
      ok(await p.evaluate(() => document.activeElement && document.activeElement.id === 'q'), 'Suche: berufe.html#q fokussiert das Suchfeld');
      ok(!(await p.locator('#notfound').isVisible()), 'Suche: kein „Diesen Beruf haben wir nicht“');
      await p.evaluate(() => document.activeElement.blur());
      await p.click('.ed-header__search');
      ok(await p.evaluate(() => document.activeElement.id === 'q'), 'Suche auf berufe.html: Fokus ins Suchfeld ohne Neuladen');
      await laden(p, 'berufe.html?beispiel=1');
      const hrefs = await p.$$eval('.ed-shell a[data-keep-qs]', (as) => as.map((a) => a.getAttribute('href')));
      ok(hrefs.length >= 10 && hrefs.every((h) => h.endsWith('.html?beispiel=1')), '?beispiel=1 bleibt in Header/Footer-Links erhalten');
      await laden(p, 'angebote.html');
      ok((await p.getAttribute('.ed-footer a:text("Datenschutz")', 'href')) === 'datenschutz.html#angebote', 'Datenschutz-Link mit Seitenanker (angebote)');
      ok((await p.innerText('.ed-footer__bottom')).includes('ohne Tracking, ohne Cookies'), 'Inhaltsseiten: Hinweis „ohne Tracking, ohne Cookies“ bleibt');
      await laden(p, 'registrierung-unternehmen.html');
      ok((await p.getAttribute('.ed-footer a:text("Datenschutz")', 'href')) === 'datenschutz.html#registrierung-unternehmen', 'Datenschutz-Link mit Seitenanker (Unternehmen)');
      await laden(p, 'dashboard-schueler.html');
      ok(await p.evaluate(() => { const b = document.getElementById('btn-logout'); return !!b && b.hidden && !!b.closest('.ed-header'); }), 'Abmelden-Knopf im Header, versteckt');
      ok(!(await p.locator('#btn-logout').isVisible()), 'Abmelden unsichtbar, solange abgemeldet');
      await p.evaluate(() => { document.getElementById('btn-logout').hidden = false; });
      ok(await p.locator('#btn-logout').isVisible() && !(await p.locator('[aria-controls="ed-login"]').isVisible()), 'angemeldet: Abmelden sichtbar, Login/Registrieren ausgeblendet');
      ok((await p.locator('#btn-logout').innerText()).trim() === 'Abmelden', 'Desktop: Abmelden mit sichtbarem Text (G-010)');
      for (const w of [390, 320]) {
        await p.setViewportSize({ width: w, height: 800 });
        ok(!(await p.locator('#btn-logout').isVisible()), w + ' px angemeldet: Abmelden im Menü (nicht als Nur-Symbol im Kopf)');
        await p.click('[data-ed-menu]');
        const ov = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        const r = await p.locator('#btn-logout').boundingBox();
        const txt = (await p.locator('#btn-logout').innerText()).trim();
        ok(ov <= 0 && r && r.height >= 44 && r.x + r.width <= w && txt === 'Abmelden', w + ' px angemeldet: Abmelden im Menü sichtbar mit Text, ≥ 44 px, kein Overflow');
        await p.click('[data-ed-menu]');
      }
      ok(s.fehler.length === 0 && s.extern.length === 0, 'Seitenbezogenes: keine Fehler/externen Requests ' + s.fehler.join(' | '));
      await s.ctx.close();
    }

    // ---------- G-010: Menü ohne Doppelungen, Kopf-Knöpfe mit sichtbarem Text ----------
    console.log('\n== G-010 Menü/Kopf');
    {
      const s = await neueSeite(browser);
      const p = s.page;
      await laden(p, 'berufe.html');
      ok((await p.locator('#ed-nav-jobs').count()) === 0, 'kein Menü „Jobs & Ausbildung“ mehr');
      const navAngebote = await p.$$eval('#ed-nav a[href="angebote.html"]', (as) => as.length);
      ok(navAngebote === 1, 'Hauptnavigation: „Angebote“ genau einmal (' + navAngebote + ')');
      ok((await p.$$eval('#ed-nav a[href="registrierung-unternehmen.html"]', (as) => as.length)) === 0, 'Hauptnavigation ohne „Für Unternehmen“');
      ok((await p.$$eval('#ed-registrieren a[href="registrierung-unternehmen.html"], .ed-footer a[href="registrierung-unternehmen.html"]', (as) => as.length)) === 2, '„Unternehmen“ im Registrieren-Menü und im Footer');
      for (const w of [1152, 1280, 1440]) {
        await p.setViewportSize({ width: w, height: 800 });
        const t = await p.locator('.ed-theme__toggle').innerText();
        ok(t.trim() === 'Darstellung' && (await p.locator('.ed-theme__label').boundingBox()).width > 40, w + ' px: „Darstellung“ als sichtbarer Text');
        const name = await p.evaluate(() => { const a = document.querySelector('.ed-header__search'); return [a.textContent.trim(), a.getAttribute('title'), a.getAttribute('aria-label')]; });
        ok(name[0] === 'Berufe suchen' && name[1] === 'Berufe durchsuchen' && name[2] === null, w + ' px: Suche mit Namen aus Text + Tooltip ' + JSON.stringify(name));
        ok(((await p.locator('.ed-header__search-text').boundingBox()).width > 20) === (w >= 1280), w + ' px: Suchtext ' + (w >= 1280 ? 'sichtbar' : 'nur Symbol + Tooltip'));
        const zeile = await p.evaluate(() => {
          const kinder = Array.from(document.querySelectorAll('.ed-header__inner > *')).filter((e) => e.getClientRects().length);
          const tops = kinder.map((e) => Math.round(e.getBoundingClientRect().top));
          return { eins: Math.max(...tops) - Math.min(...tops) < 20, ov: document.documentElement.scrollWidth - document.documentElement.clientWidth };
        });
        ok(zeile.eins && zeile.ov <= 0, w + ' px: Kopf einzeilig, kein Overflow ' + JSON.stringify(zeile));
      }
      await p.setViewportSize({ width: 390, height: 800 });
      await p.click('[data-ed-menu]');
      ok(await p.locator('.ed-theme__label').isVisible(), '390 px: „Darstellung“ im Menü mit Text');
      ok(s.fehler.length === 0, 'G-010: keine Fehler ' + s.fehler.join(' | '));
      await s.ctx.close();
    }

    // ---------- 320 px (Reflow) ----------
    {
      const s = await neueSeite(browser, { viewport: { width: 320, height: 640 } });
      for (const seite of ['index.html', 'berufe.html', 'dashboard-foerderverein.html']) {
        await laden(s.page, seite);
        await s.page.click('[data-ed-menu]');
        const ov = await s.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        const hoehe = await s.page.evaluate(() => document.querySelector('.ed-header__inner > .ed-logo').getBoundingClientRect().top);
        ok(ov <= 0 && hoehe < 20, '320 px ' + seite + ': kein Overflow, Kopf einzeilig');
      }
      await s.ctx.close();
    }

    // ---------- ohne JavaScript ----------
    console.log('\n== ohne JavaScript');
    {
      const s = await neueSeite(browser, { javaScriptEnabled: false });
      const p = s.page;
      await laden(p, 'foerderungen.html');
      const ziele = await p.$$eval('.ed-footer a', (as) => as.map((a) => a.getAttribute('href')));
      for (const z of ['berufe.html', 'studium.html', 'foerderungen.html', 'angebote.html', 'navigator.html', 'vergleich.html', 'registrierung-schueler.html', 'dashboard-schueler.html', 'registrierung-foerderverein.html', 'dashboard-foerderverein.html', 'registrierung-unternehmen.html', 'unternehmen-bestaetigung.html?weiter=dashboard#anmelden', 'impressum.html', 'mailto:hallo@edufy.world']) {
        ok(ziele.includes(z), 'ohne JS: Footer verlinkt ' + z);
      }
      ok(ziele.some((z) => z.startsWith('datenschutz.html')), 'ohne JS: Footer verlinkt Datenschutz');
      ok(!(await p.locator('.ed-theme').isVisible()), 'ohne JS: Darstellungs-Knopf ausgeblendet');
      ok(await p.locator('.ed-logo').isVisible() && await p.locator('.ed-footer').isVisible(), 'ohne JS: Header und Footer sichtbar');
      await s.ctx.close();
    }
  } finally {
    await browser.close();
    await server.close();
  }
  process.exit(P.ende('Header/Footer (G-001)'));
})().catch((e) => { console.error(e); process.exit(2); });
