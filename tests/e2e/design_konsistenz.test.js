// Edufy D-004 – Design-Konsistenz über alle Seiten (nach dem Rollout „Edufy 2.0“).
// Statisch: keine Hex-Farben in *.html (außer ERLAUBT), kein <style>/style="…", CSP ohne style-src 'unsafe-inline',
//   Bereichs-CSS nach ED-SHELL:HEAD:END (README 6a), theme-color nur aus der Shell-Vorlage, keine DM-Schriften,
//   keine Hex-Werte in Bereichs-/Basis-CSS (nur edufy-tokens.css).
// Browser (Chromium): alle 21 Seiten × 390/1280 × hell/dunkel ohne horizontales Scrollen, ohne JS-/CSP-Fehler,
//   Druckansicht aus dem Dunkelmodus hell (Papier weiß, Text dunkel, Hero/Header/Footer angepasst), Komponenten-Proben
//   (Ghost-/Danger-Hover, Hinweis ohne Symbol = Block, Fehlertext per JS mit Symbol, Felder auf .ed-on-dark,
//   Fokus auf programmatisch fokussierten Überschriften). Screenshots/PDFs: $EDUFY_TEST_SHOTS/design_konsistenz.
'use strict';
const fs = require('fs');
const path = require('path');
const C = require('./lib/common');

const { chromium } = C.mod('playwright');
const st = C.pruefer();
const ok = st.ok_;
const OUT = C.shotDir('design_konsistenz');
const SEITEN = fs.readdirSync(C.REPO).filter((f) => f.endsWith('.html')).sort();

// Hex-Farbwert: #RGB, #RGBA, #RRGGBB, #RRGGBBAA – nicht Teil eines Bezeichners (#ed-i-…, #main, &#123;).
const HEX = /(^|[^&\w/.#-])#([0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})(?![\w-])/g;
// Erlaubte Fundstellen (Datei → Liste), z. B. Sprungmarken, die zufällig nur aus Hex-Buchstaben bestehen. Begründung je Eintrag.
const ERLAUBT = {};

function hexFunde(text, erlaubt) {
  const funde = [];
  let m;
  HEX.lastIndex = 0;
  while ((m = HEX.exec(text))) { if (!(erlaubt || []).includes('#' + m[2])) funde.push('#' + m[2]); }
  return funde;
}

function statisch() {
  console.log('== statisch');
  ok(SEITEN.length === 21, '21 Seiten im Repo-Root (' + SEITEN.length + ')');
  for (const s of SEITEN) {
    const html = fs.readFileSync(path.join(C.REPO, s), 'utf8');
    const hex = hexFunde(html, ERLAUBT[s]);
    ok(hex.length === 0, s + ': keine Hex-Farben ' + hex.join(' '));
    ok(!/<style[\s>]/i.test(html) && !/\sstyle="/i.test(html), s + ': kein <style>, keine style-Attribute');
    const csp = (html.match(/http-equiv="Content-Security-Policy" content="([^"]*)"/) || [])[1];
    if (csp) ok(/style-src 'self'(;|$)/.test(csp) && !/style-src[^;]*unsafe-inline/.test(csp), s + ": CSP style-src ohne 'unsafe-inline'");
    const headEnde = html.indexOf('<!-- ED-SHELL:HEAD:END -->');
    const bereich = html.search(/href="css\/edufy-(landing|inhalte|konto|foerderverein|unternehmen)\.css"/);
    ok(bereich > headEnde && headEnde > 0, s + ': Bereichs-CSS nach ED-SHELL:HEAD:END');
    const tc = (html.match(/name="theme-color"/g) || []).length;
    const kopf = html.split('<!-- ED-SHELL:HEAD:START -->')[1].split('<!-- ED-SHELL:HEAD:END -->')[0];
    ok(tc === 2 && (kopf.match(/name="theme-color"/g) || []).length === 2, s + ': theme-color nur aus der Shell-Vorlage');
    ok(!/DM Sans|DM Serif|dm-sans|dm-serif/.test(html.replace('Die verwendeten Schriftarten (Montserrat und Inter)', '')), s + ': keine DM-Schriften');
  }
  for (const f of fs.readdirSync(path.join(C.REPO, 'css'))) {
    if (f === 'edufy-tokens.css') continue;
    const css = fs.readFileSync(path.join(C.REPO, 'css', f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const hex = hexFunde(css);
    ok(hex.length === 0, 'css/' + f + ': keine Hex-Werte ' + hex.join(' '));
  }
  const fonts = fs.readdirSync(path.join(C.REPO, 'fonts'));
  ok(!fonts.some((f) => /dm-|DM-/.test(f)) && !/DM Sans|DM Serif/.test(fs.readFileSync(path.join(C.REPO, 'fonts', 'fonts.css'), 'utf8')), 'fonts/: DM-Dateien und @font-face entfernt');
  const ds = fs.readFileSync(path.join(C.REPO, 'datenschutz.html'), 'utf8');
  ok(ds.includes('Die verwendeten Schriftarten (Montserrat und Inter) sind lokal auf unserem Server gespeichert.'), 'datenschutz.html Nr. 4: Montserrat und Inter');
  const sprite = fs.readFileSync(path.join(C.REPO, 'assets', 'icons', 'sprite.svg'), 'utf8');
  ok(sprite.includes('id="ed-i-lernen"') && fs.existsSync(path.join(C.REPO, 'assets', 'icons', 'lernen.svg')), 'Icon „lernen“ im Sprite und als Datei');
  const index = fs.readFileSync(path.join(C.REPO, 'index.html'), 'utf8');
  ok((index.match(/#ed-i-lernen"/g) || []).length === 2, 'index.html: Nachhilfe/Lernplattformen mit Icon „lernen“');
}

function luminanz(rgb) {
  const m = rgb.match(/[\d.]+/g).slice(0, 3).map(Number).map((c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });
  return 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2];
}

async function neueSeite(browser, width, schema) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: schema, reducedMotion: 'reduce' });
  const page = await context.newPage();
  const fehler = [];
  page.on('pageerror', (e) => fehler.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && /Content Security Policy|Refused to/i.test(m.text())) fehler.push('CSP: ' + m.text()); });
  await page.addInitScript(() => {
    window.__csp = [];
    document.addEventListener('securitypolicyviolation', (e) => window.__csp.push(e.violatedDirective + ' ' + (e.blockedURI || '') + ' ' + (e.sample || '')));
  });
  await context.route('**/*', (route) => (route.request().url().startsWith('http://127.0.0.1') ? route.continue() : route.abort()));
  return { context, page, fehler };
}

async function laden(page, url) {
  await page.goto(url, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts && document.fonts.ready);
  await page.waitForTimeout(150);
}

async function proben(browser, base) {
  console.log('== Komponenten-Proben');
  for (const schema of ['light', 'dark']) {
    const s = await neueSeite(browser, 1280, schema);
    const p = s.page;
    await laden(p, base + 'index.html');
    await p.evaluate(() => {
      const box = document.createElement('section');
      box.id = 'probe';
      box.innerHTML = '<p><button class="ed-btn ed-btn--ghost" id="pg">Ghost</button> <button class="ed-btn ed-btn--danger" id="pd">Löschen</button> <button class="ed-btn" id="pp">Primär</button></p>' +
        '<div class="ed-note" id="pn">Text mit <a href="#x">Link</a> ohne Symbol</div>' +
        '<p class="ed-error" id="pe"></p><p class="ed-error" id="pe2"></p>' +
        '<div class="ed-note ed-note--symbol ed-note--ok" id="ps"><strong>Gespeichert</strong>Alles gut.</div>' +
        '<ol class="ed-steps ed-steps--vertical" id="pv"><li class="is-done"><span class="ed-steps__title">Registriert</span><span class="ed-steps__text">Erledigt.</span></li><li aria-current="step"><h3>Schulleitung</h3><p>Offen</p></li></ol>' +
        '<div class="ed-on-dark" id="pdark"><input class="ed-input" id="pi" value="Text"><input class="ed-input" id="pi2" aria-invalid="true" value="Fehler"></div>';
      document.querySelector('main').prepend(box);
      document.getElementById('pe2').textContent = 'Bitte ausfüllen';
    });
    const css = (sel, prop, pseudo) => p.evaluate(([a, b, c]) => getComputedStyle(document.querySelector(a), c || null).getPropertyValue(b), [sel, prop, pseudo]);
    const tok = (name) => p.evaluate((n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim(), name);
    const farbe = (v) => p.evaluate((x) => { const d = document.createElement('i'); d.style.color = x; document.body.append(d); const c = getComputedStyle(d).color; d.remove(); return c; }, v);
    await p.hover('#pg');
    const ghost = [await css('#pg', 'background-color'), await css('#pg', 'color')];
    ok(ghost[0] === await farbe(await tok('--ed-soft')) && ghost[1] !== ghost[0] && ghost[0] !== await farbe(await tok('--ed-action-hover')), schema + ': Ghost-Hover = Soft-Fläche, nicht Aktionsblau ' + ghost.join(' / '));
    await p.hover('#pd');
    ok((await css('#pd', 'background-color')) === await farbe(await tok('--ed-bad-bg')) && (await css('#pd', 'color')) === await farbe(await tok('--ed-bad')), schema + ': Danger-Hover Fehlerfläche + Fehlertext');
    await p.hover('#pp');
    ok((await css('#pp', 'background-color')) === await farbe(await tok('--ed-action-hover')), schema + ': Primär-Hover unverändert');
    ok((await css('#pn', 'display')) === 'block', schema + ': Hinweis ohne Symbol ist Block (Text + Link fließen)');
    ok((await css('#pe', 'display')) === 'none', schema + ': leerer Fehlertext ausgeblendet');
    ok((await css('#pe2', 'display')) === 'flex' && (await css('#pe2', 'content', '::before')) === '""' && /url/.test(await css('#pe2', 'mask-image', '::before')), schema + ': Fehlertext per JS mit Masken-Symbol');
    ok(/url/.test(await css('#ps', 'mask-image', '::before')) && (await css('#ps strong', 'display')) === 'block', schema + ': ed-note--symbol mit Symbol und Titel');
    const sv = await p.evaluate(() => { const li = document.querySelector('#pv li'); const t = li.querySelector('.ed-steps__title').getBoundingClientRect(); const h = document.querySelector('#pv h3').getBoundingClientRect(); return [Math.round(t.left - li.getBoundingClientRect().left), Math.round(h.left - li.getBoundingClientRect().left), getComputedStyle(li, '::before').backgroundColor]; });
    ok(sv[0] >= 45 && sv[0] <= 55 && sv[1] === sv[0], schema + ': senkrechte Schritte linksbündig neben der Nummer ' + sv.join(' / '));
    const feld = [await css('#pi', 'background-color'), await css('#pi', 'color'), await css('#pi2', 'background-color')];
    ok(feld[0] === await farbe(await tok('--ed-dark-field')) && luminanz(feld[1]) > 0.8 && luminanz(feld[2]) < 0.1, schema + ': Felder auf .ed-on-dark dunkel mit heller Schrift, Fehlerfeld dunkel ' + feld.join(' / '));
    // Fokus auf programmatisch fokussierter Überschrift: nach Maus kein Rahmen, nach Tastatur dezent gestrichelt
    await p.goto(base + 'navigator.html');
    await p.evaluate(() => { const h = document.getElementById('res-h'); h.closest('[hidden]') && h.closest('[hidden]').removeAttribute('hidden'); });
    await p.mouse.click(5, 300);
    await p.evaluate(() => document.getElementById('res-h').focus());
    ok((await css('#res-h', 'outline-style')) === 'none', schema + ': Überschrift-Fokus nach Mausklick ohne Rahmen');
    await p.keyboard.press('Shift');
    await p.evaluate(() => document.getElementById('res-h').focus());
    const fo = [await css('#res-h', 'outline-style'), await css('#res-h', 'text-decoration-style'), await css('#res-h', 'text-decoration-thickness'), await css('#res-h', 'text-decoration-line')];
    ok(fo[0] === 'none' && fo[1] === 'dashed' && fo[2] === '2px' && fo[3] === 'underline', schema + ': Überschrift-Fokus nach Tastatur 2 px gestrichelt unterstrichen ' + fo.join(' '));
    ok(s.fehler.length === 0, schema + ': Proben ohne Fehler ' + s.fehler.join(' | '));
    await s.context.close();
  }
}

async function alleSeiten(browser, base) {
  console.log('== alle Seiten 390/1280 hell/dunkel + Druck');
  for (const seite of SEITEN) {
    for (const schema of ['light', 'dark']) {
      for (const width of [390, 1280]) {
        const s = await neueSeite(browser, width, schema);
        const p = s.page;
        const L = seite + ' ' + width + ' ' + schema;
        await laden(p, base + seite);
        const r = await p.evaluate(() => ({
          scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          bg: getComputedStyle(document.body).backgroundColor,
          csp: window.__csp,
          h1: Array.from(document.querySelectorAll('h1')).filter((h) => h.getClientRects().length > 0).length,
          tc: Array.from(document.querySelectorAll('meta[name="theme-color"]')).map((m) => m.content),
          tok: getComputedStyle(document.documentElement).getPropertyValue('--ed-theme-color').trim(),
        }));
        ok(r.scroll <= 0, L + ': kein horizontales Scrollen (' + r.scroll + ')');
        ok(schema === 'dark' ? luminanz(r.bg) < 0.05 : luminanz(r.bg) > 0.85, L + ': Seitenfläche folgt dem Modus (' + r.bg + ')');
        ok(r.csp.length === 0 && s.fehler.length === 0, L + ': keine CSP-/JS-Fehler ' + r.csp.concat(s.fehler).join(' | '));
        ok(r.h1 === 1, L + ': genau eine sichtbare h1 (' + r.h1 + ')');
        await p.screenshot({ path: path.join(OUT, seite.replace('.html', '') + '-' + width + '-' + schema + '.png'), fullPage: true });
        if (width === 1280 && schema === 'dark') {
          await p.emulateMedia({ media: 'print', colorScheme: 'dark' });
          const d = await p.evaluate(() => {
            const h = document.querySelector('h1');
            const sichtbar = (sel) => { const e = document.querySelector(sel); return !!e && getComputedStyle(e).display !== 'none'; };
            return { bg: getComputedStyle(document.body).backgroundColor, h1: h ? getComputedStyle(h).color : 'rgb(0, 0, 0)', header: sichtbar('.ed-header'), footer: sichtbar('.ed-footer') };
          });
          ok(luminanz(d.bg) > 0.95 && luminanz(d.h1) < 0.2 && !d.header && !d.footer, seite + ': Druck aus Dunkelmodus hell, Überschrift dunkel, ohne Header/Footer ' + JSON.stringify(d));
          await p.pdf({ path: path.join(OUT, seite.replace('.html', '') + '-druck-aus-dunkel.pdf'), format: 'A4' });
        }
        await s.context.close();
      }
    }
  }
}

(async () => {
  statisch();
  const server = await C.startServer();
  const browser = await chromium.launch();
  try {
    await proben(browser, server.base);
    await alleSeiten(browser, server.base);
  } catch (e) {
    ok(false, 'Abbruch: ' + (e && e.stack || e));
  } finally {
    await browser.close();
    await server.close();
  }
  console.log('Screenshots/PDFs: ' + OUT);
  process.exit(st.ende('Design-Konsistenz (D-004)'));
})();
