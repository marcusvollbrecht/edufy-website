// Playwright: Design „Edufy 2.0“ auf den Schüler-Inhaltsseiten (D-002, Instanz „Seiten“):
// berufe, studium, foerderungen, navigator, vergleich, angebote.
// Prüft statisch: keine Hex-Werte, kein Inline-<style>, keine style-Attribute, body.ed-root statt html.ed-legacy,
// css/edufy-inhalte.css NACH Tokens/Basis-CSS eingebunden, keine DM-Schriften, keine Unicode-Icons (☆★▾▴←) mehr.
// Im Browser (Hell + Dunkel, 1280/390/320 px): axe WCAG 2.1 AA für die ganze Seite (inkl. Detailansichten, Selbstcheck,
// Navigator-Ergebnis), kein Overflow, keine JS-Fehler, keine CSP-Verstöße, keine externen Requests, Schaltflächen im
// Inhalt ≥ 44 px, Inhaltsschrift Inter / Überschriften Montserrat, Sprite-Icons geladen, Fokus auf Karten sichtbar,
// Handy-Filterknopf, Schrittfolge (ed-steps) im Navigator, Merken-Button ohne Unicode-Stern.
// Aufruf: node tests/e2e/schueler_inhalte_design.test.js
'use strict';
const fs = require('fs');
const path = require('path');
const C = require('./lib/common');
const { chromium } = C.mod('playwright');
const AXE = C.axeQuelle();
const SHOT = C.shotDir('schueler-inhalte-design');
const P = C.pruefer();
const ok = P.ok_;
let BASE = '';

const SEITEN = ['berufe.html', 'studium.html', 'foerderungen.html', 'navigator.html', 'vergleich.html', 'angebote.html'];
// Ansichten für axe/Overflow (inkl. Zustände, die erst per JS entstehen)
const ANSICHTEN = [
  { url: 'berufe.html' },
  { url: 'berufe.html#friseur' },
  { url: 'studium.html' },
  { url: 'studium.html#dual-informatik' },
  { url: 'foerderungen.html', vorher: async (p) => { await p.click('#check-start'); await p.check('input[name="vorhaben"][value="studium"]'); await p.click('#check-form button[type="submit"]'); } },
  { url: 'navigator.html' },
  { url: 'navigator.html#schulform=realschule&klasse=9' },
  { url: 'vergleich.html#beruf=friseur,fachinformatiker&studium=dual-informatik' },
  { url: 'vergleich.html' },
  { url: 'angebote.html' },
  { url: 'angebote.html?beispiel=1' },
  { url: 'berufe.html?beispiel=1' }
];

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
    if (m.text().includes('Failed to load resource') || m.text().includes('Supabase nicht konfiguriert')) return;
    fehler.push('console: ' + m.text());
  });
  return { ctx, page, extern, fehler };
}

async function laden(page, url) {
  await page.goto(BASE + url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(150);
}

async function axe(page, label) {
  if (!AXE) return;
  await page.addScriptTag({ content: AXE });
  const r = await page.evaluate(async () => {
    const res = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
    return res.violations.map((v) => v.id + ' (' + v.nodes.length + '): ' + v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | '));
  });
  ok(r.length === 0, label + ': axe ganze Seite ohne Verstöße ' + r.join('; '));
}

(async () => {
  // ---------- statisch ----------
  for (const s of SEITEN) {
    const html = fs.readFileSync(path.join(C.REPO, s), 'utf8');
    ok(!/#[0-9A-Fa-f]{3,8}\b/.test(html.replace(/href="[^"]*"/g, '').replace(/'#'/g, '')), s + ': keine Hex-Farben in der Seite');
    ok(!/<style[\s>]/.test(html), s + ': kein Inline-<style>');
    ok(!/\sstyle=/.test(html) && !/style:\s*'[a-z-]+\s*:/.test(html), s + ': keine style-Attribute (auch nicht per JS)');
    ok(!/class="[^"]*ed-legacy/.test(html) && /<body class="ed-root">/.test(html), s + ': body.ed-root, kein ed-legacy');
    const kopf = html.split('</head>')[0];
    ok(kopf.indexOf('href="css/edufy-inhalte.css"') > kopf.indexOf('<!-- ED-SHELL:HEAD:END -->') && kopf.indexOf('<!-- ED-SHELL:HEAD:END -->') > 0, s + ': css/edufy-inhalte.css nach Tokens/Basis-CSS eingebunden');
    ok(!/DM Sans|DM Serif|dm-sans/.test(html), s + ': keine DM-Schriften');
    ok(!/[☆★▾▴]/.test(html) && !/'← |→'/.test(html), s + ': keine Unicode-Icons (Stern, Pfeile) im Markup/JS');
    ok(!/class: '(btn|chip|notice|card)[ ']/.test(html) && !/class="(btn|notice|chip) /.test(html), s + ': keine alten Komponentenklassen (btn/chip/notice/card)');
    ok(/style-src 'self'/.test(html), s + ': CSP erlaubt style-src self');
  }
  const css = fs.readFileSync(path.join(C.REPO, 'css', 'edufy-inhalte.css'), 'utf8');
  ok(!/#[0-9A-Fa-f]{3,8}\b/.test(css.replace(/#compare-slot|#main/g, '')), 'edufy-inhalte.css: keine Hex-Werte');
  ok(!/(^|\})\s*(h[1-6]|ul|ol|li|a|p|footer|header|nav)\s*[{,]/m.test(css), 'edufy-inhalte.css: keine ungescopten Element-Selektoren (Header/Footer bleiben unberührt)');

  const server = await C.startServer(16);
  BASE = server.base;
  const browser = await chromium.launch();
  try {
    // ---------- axe, Overflow, Fehler: Hell/Dunkel × 1280/390 ----------
    for (const schema of ['light', 'dark']) {
      for (const breite of [1280, 390]) {
        const s = await neueSeite(browser, { viewport: { width: breite, height: breite < 600 ? 844 : 900 }, colorScheme: schema, isMobile: breite < 600, hasTouch: breite < 600 });
        for (const a of ANSICHTEN) {
          const L = '[' + schema + ' ' + breite + '] ' + a.url;
          await laden(s.page, a.url);
          if (a.vorher) { await a.vorher(s.page); await s.page.waitForTimeout(150); }
          const ov = await s.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
          ok(ov <= 0, L + ': kein horizontaler Overflow (' + ov + ')');
          await axe(s.page, L);
          const klein = await s.page.evaluate(() => Array.from(document.querySelectorAll('main button, main .ed-btn, main select, main input[type="search"], main .ed-choice, main .cmp, main .link-list a'))
            .filter((e) => e.offsetParent !== null)
            .map((e) => { const r = e.getBoundingClientRect(); return { n: (e.getAttribute('aria-label') || e.textContent || e.id).trim().slice(0, 30), h: Math.round(r.height) }; })
            .filter((x) => x.h < 44));
          ok(klein.length === 0, L + ': Bedienelemente im Inhalt ≥ 44 px ' + JSON.stringify(klein.slice(0, 4)));
          const csp = await s.page.evaluate(() => window.__csp);
          ok(csp.length === 0, L + ': keine CSP-Verstöße ' + csp.join(', '));
          if (breite === 390 && (a.url === 'berufe.html#friseur' || a.url === 'navigator.html#schulform=realschule&klasse=9' || a.url === 'foerderungen.html')) {
            await s.page.screenshot({ path: path.join(SHOT, a.url.replace(/[^a-z0-9]+/gi, '_') + '-' + schema + '.png'), fullPage: true });
          }
        }
        ok(s.fehler.length === 0, '[' + schema + ' ' + breite + '] keine JS-/Konsolenfehler ' + s.fehler.slice(0, 3).join(' | '));
        ok(s.extern.length === 0, '[' + schema + ' ' + breite + '] keine externen Requests ' + s.extern.slice(0, 3).join(' | '));
        await s.ctx.close();
      }
    }

    // ---------- 320 px: kein Overflow ----------
    {
      const s = await neueSeite(browser, { viewport: { width: 320, height: 700 }, isMobile: true, hasTouch: true });
      for (const a of ANSICHTEN) {
        await laden(s.page, a.url);
        if (a.vorher) { await a.vorher(s.page); await s.page.waitForTimeout(150); }
        const ov = await s.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        ok(ov <= 0, '[320] ' + a.url + ': kein horizontaler Overflow (' + ov + ')');
      }
      await s.ctx.close();
    }

    // ---------- Einzelheiten ----------
    const s = await neueSeite(browser, { viewport: { width: 1280, height: 900 } });
    const p = s.page;
    await laden(p, 'berufe.html');
    const stil = await p.evaluate(() => ({
      body: getComputedStyle(document.body).fontFamily, h1: getComputedStyle(document.querySelector('#hero h1')).fontFamily,
      karte: getComputedStyle(document.querySelector('#list .ed-card')).borderRadius,
      bubble: getComputedStyle(document.querySelector('#list .ed-bubble--ausbildung')).backgroundColor
    }));
    ok(stil.body.startsWith('"Inter"') || stil.body.startsWith('Inter'), 'Text in Inter (' + stil.body + ')');
    ok(stil.h1.startsWith('"Montserrat"') || stil.h1.startsWith('Montserrat'), 'Überschrift in Montserrat (' + stil.h1 + ')');
    ok(stil.karte === '16px' && stil.bubble === 'rgb(255, 241, 229)', 'Berufe-Karte: Radius 16 px, Bereichsfarbe Ausbildung (' + JSON.stringify(stil) + ')');
    const icons = await p.evaluate(async () => {
      const use = document.querySelector('#list .ed-card use');
      const r = await fetch(use.getAttribute('href').split('#')[0]);
      return { ok: r.ok, id: use.getAttribute('href').split('#')[1], vorhanden: (await r.text()).includes('id="' + use.getAttribute('href').split('#')[1] + '"') };
    });
    ok(icons.ok && icons.vorhanden, 'Sprite-Icon auf der Karte vorhanden (' + icons.id + ')');
    // Tastatur: Fokus auf Kartenlink → Rahmen um die Karte
    await p.focus('#list .ed-card .ed-card__stretch');
    await p.keyboard.press('Tab'); await p.keyboard.press('Shift+Tab');
    const outline = await p.evaluate(() => { const c = document.activeElement.closest('.ed-card'); const st = getComputedStyle(c); return st.outlineStyle + ' ' + st.outlineWidth; });
    ok(outline === 'solid 3px', 'Fokus auf Kartenlink: Karte mit 3-px-Rahmen (' + outline + ')');
    // Vergleichsleiste: Navy-Fläche, Orange-Knopf
    await p.locator('#list .cmp input').nth(0).check();
    ok(await p.locator('.compare-bar.ed-on-dark a.ed-btn--accent').isVisible(), 'Vergleichsleiste mit Orange-Knopf');
    // Detail: Vergütungstabelle wie Vorschau
    await laden(p, 'berufe.html#friseur');
    ok(await p.locator('#detail-view table.ed-table caption .ed-pill--warn').count() === 1 && await p.locator('#detail-view td.ed-num').count() >= 3, 'Vergütungstabelle: ed-table, ed-num, „vorläufig“-Pill');
    ok(await p.locator('#detail-view .hinweis-box.ed-note .ed-note__title').innerText() === 'Gut zu wissen:', 'Hinweisbox „Gut zu wissen“ im ed-note-Stil');
    ok(await p.locator('#detail-view .mindest-box.ed-note:not(.ed-note--warn) details.ed-details:not([open])').count() === 1, 'S-017: Mindestvergütung als dezenter Hinweis (ed-note, Erklärung eingeklappt)');
    const merk = await p.locator('.btn-merken').innerText();
    ok(!/[☆★]/.test(merk) && await p.locator('.btn-merken svg use[href$="#ed-i-merken"]').count() === 1, 'Merken-Button mit Sprite-Icon statt Stern');
    // Filterknopf auf dem Handy
    const m = await neueSeite(browser, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await laden(m.page, 'berufe.html');
    ok(await m.page.isVisible('#filter-toggle') && !(await m.page.isVisible('#f-bereich')), 'Handy: Filterknopf sichtbar, Filter eingeklappt');
    await m.page.selectOption('#f-bereich', { index: 1 }).catch(() => {});
    await m.page.click('#filter-toggle');
    ok(await m.page.isVisible('#f-bereich') && (await m.page.getAttribute('#filter-toggle', 'aria-expanded')) === 'true', 'Handy: Filter aufgeklappt');
    await m.page.selectOption('#f-bereich', { index: 1 });
    ok((await m.page.innerText('#filter-toggle')).includes('(1 aktiv)') && await m.page.locator('#filter-toggle svg').count() === 1, 'Handy: Filterknopf zählt aktive Filter, Icon bleibt');
    await m.ctx.close();
    // Navigator: Schrittfolge
    await laden(p, 'navigator.html');
    const schritte = async () => p.evaluate(() => Array.from(document.querySelectorAll('#nav-steps li')).map((li) => (li.hidden ? 'h' : '') + (li.classList.contains('is-done') ? 'd' : '') + (li.getAttribute('aria-current') === 'step' ? 'c' : '-')).join(','));
    ok((await schritte()) === 'c,-,-', 'Navigator Schritt 1: ed-steps aktuell = 1 (' + (await schritte()) + ')');
    await p.check('input[name="schulform"]'); await p.click('#next');
    ok((await schritte()) === 'd-,c,-' && (await p.textContent('#stepper')) === 'Schritt 2 von 3', 'Navigator Schritt 2: erster erledigt, zweiter aktuell (' + (await schritte()) + ')');
    await p.click('#prev');
    ok((await schritte()) === 'c,-,-', 'Navigator zurück: Schritt 1 aktuell');
    // Angebote: Optik, Hooks unverändert
    await laden(p, 'angebote.html?beispiel=1');
    ok(await p.locator('#list article.ed-card').count() === 3 && await p.locator('#list a.btn-apply.ed-btn--accent').count() === 1 && await p.locator('#demo.ed-note').isVisible(), 'Angebote: Karten ed-card, Bewerbungsknopf orange, Beispiel-Hinweis');
    await s.ctx.close();
  } finally {
    await browser.close();
    await server.close();
  }
  process.exit(P.ende('Schüler-Inhaltsseiten Design (D-002)'));
})().catch((e) => { console.error(e); console.log('ERGEBNIS 0 1'); process.exit(1); });
