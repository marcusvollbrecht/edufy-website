// Playwright: D-002 „Landing & Recht“ im Design „Edufy 2.0“ – index.html, warteliste-bestaetigt.html,
// impressum.html, datenschutz.html: keine Hex-Farben/Emojis/DM-Schriften in den Seiten, ed-root statt ed-legacy,
// axe (WCAG 2.1 AA) ganze Seite in Hell und Dunkel, kein Overflow bei 320/390/1280 px, Klickziele ≥ 44 px im Inhalt,
// Hero/Feature-Leiste/Links, Inhaltsverzeichnis + Platzhalter auf Rechtsseiten, edufy-theme in der Datenschutzerklärung.
// Screenshots (390/1280, hell/dunkel) landen in $EDUFY_TEST_SHOTS/landing-design.
// Aufruf: node tests/e2e/landing_design.test.js
const fs = require('fs');
const path = require('path');
const C = require('./lib/common');
const { chromium } = C.mod('playwright');
const AXE = C.axeQuelle();
const SHOT = C.shotDir('landing-design');
const P = C.pruefer();
const ok = P.ok_;
const SEITEN = ['index.html', 'warteliste-bestaetigt.html', 'impressum.html', 'datenschutz.html'];

// ---------- statische Prüfungen ----------
function statisch() {
  const hex = new RegExp('#[0-9A-Fa-f]{3,8}\\b', 'g');
  const emoji = new RegExp('[\\u{1F300}-\\u{1FAFF}\\u{2600}-\\u{27BF}\\u{2B50}\\u{2705}]', 'u');
  for (const s of SEITEN) {
    const html = fs.readFileSync(path.join(C.REPO, s), 'utf8');
    // href="#…"-Anker und Zeichenreferenzen (&#…;) sind keine Farben
    const treffer = (html.match(hex) || []).filter((t) => !html.includes('href="' + t) && !html.includes('&' + t));
    ok(treffer.length === 0, s + ': keine Hex-Farben in der Seite ' + JSON.stringify(treffer.slice(0, 5)));
    ok(!emoji.test(html), s + ': keine Emojis/Symbol-Icons');
    // Schriftnamen im Fließtext (Datenschutz Nr. 4) sind Inhalt – geprüft werden Dateien und CSS-Angaben
    ok(!html.includes('dm-sans') && !html.includes('dm-serif') && !html.includes("'DM Sans'") && !html.includes("'DM Serif"), s + ': keine DM-Schriften');
    ok(!html.includes('ed-legacy'), s + ': ohne html.ed-legacy');
    ok(html.includes('<body class="ed-root">'), s + ': body.ed-root');
    ok(html.includes('href="css/edufy-landing.css"'), s + ': css/edufy-landing.css eingebunden');
  }
  const css = fs.readFileSync(path.join(C.REPO, 'css', 'edufy-landing.css'), 'utf8');
  ok(!hex.test(css), 'css/edufy-landing.css ohne Hex-Werte');
}

async function axe(page, label) {
  if (!AXE) { ok(true, label + ': axe nicht installiert – übersprungen'); return; }
  await page.addScriptTag({ content: AXE });
  const r = await page.evaluate(async () => {
    const res = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
    return res.violations.map((v) => v.id + ' (' + v.nodes.length + '): ' + v.nodes.slice(0, 4).map((n) => n.target.join(' ')).join(' | '));
  });
  ok(r.length === 0, label + ': axe ohne Verstöße ' + r.join('; '));
}

async function zeigeAlles(page) {
  // Einblend-Animation (.reveal) sofort abschließen, damit axe/Screenshot den Endzustand sehen
  await page.evaluate(() => document.querySelectorAll('.reveal').forEach((e) => e.classList.add('visible')));
  await page.waitForTimeout(700);
}

(async () => {
  statisch();
  const server = await C.startServer(18);
  const BASE = server.base;
  const b = await chromium.launch();
  for (const scheme of ['light', 'dark']) {
    for (const w of [320, 390, 1280]) {
      const ctx = await b.newContext({ viewport: { width: w, height: 900 }, colorScheme: scheme });
      await ctx.route('**/*', (route) => (route.request().url().startsWith(BASE) ? route.continue() : route.abort()));
      for (const s of SEITEN) {
        const p = await ctx.newPage();
        const errs = [];
        p.on('pageerror', (e) => errs.push(String(e)));
        await p.goto(BASE + s, { waitUntil: 'networkidle' });
        await zeigeAlles(p);
        const label = s + ' ' + w + ' ' + scheme;
        ok(errs.length === 0, label + ': keine JS-Fehler ' + errs.join(' | '));
        const ov = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        ok(ov <= 0, label + ': kein horizontaler Overflow (' + ov + ')');
        const klein = await p.evaluate(() => Array.from(document.querySelectorAll('main a, main button, main summary'))
          .filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && !e.closest('p, li:not(.ed-feature), address, td, label'))
          .filter((e) => e.getBoundingClientRect().height < 44)
          .map((e) => e.textContent.trim().slice(0, 30)));
        ok(klein.length === 0, label + ': Bedienelemente im Inhalt ≥ 44 px ' + JSON.stringify(klein));
        const fokus = await p.evaluate(() => {
          const a = document.querySelector('main a[href]');
          if (!a) return 'kein Link';
          a.focus();
          const st = getComputedStyle(a);
          return st.outlineStyle !== 'none' && parseFloat(st.outlineWidth) >= 2 ? 'ok' : st.outlineStyle + ' ' + st.outlineWidth;
        });
        ok(fokus === 'ok' || fokus === 'kein Link', label + ': Fokus sichtbar (' + fokus + ')');
        if (w !== 320) await axe(p, label);
        if (w !== 320) await p.screenshot({ path: path.join(SHOT, s.replace('.html', '') + '-' + w + '-' + scheme + '.png'), fullPage: true });
        if (s === 'index.html' && w === 1280 && scheme === 'light') {
          ok((await p.textContent('h1')).replace(/\s+/g, ' ').trim() === 'Dein Kompass für Bildung und Beruf.', 'Hero-Titel');
          ok((await p.locator('.ed-hero .ed-hl').count()) === 2, 'Hero: zwei orange Schlüsselwörter');
          const cta = p.locator('.ed-hero .ed-btn--accent');
          ok((await cta.getAttribute('href')) === 'navigator.html' && (await cta.textContent()).includes('Jetzt Orientierung starten'), 'Primär-CTA → navigator.html');
          const sek = await p.locator('.ed-hero .ed-btn--secondary').getAttribute('href');
          ok(sek.startsWith('#') && (await p.locator(sek).count()) === 1, 'Sekundär-CTA → Anker auf der Seite (' + sek + ')');
          const ziele = await p.$$eval('.ed-features a', (as) => as.map((a) => a.getAttribute('href')).join());
          ok(ziele === 'berufe.html,navigator.html,vergleich.html,angebote.html', 'Feature-Leiste verlinkt ' + ziele);
          ok((await p.locator('.ed-hero__art').count()) === 1, 'Hero-Illustration (SVG)');
          const quellen = await p.textContent('#ueberblick');
          ok(quellen.includes('über 11 Mio.') && quellen.includes('Destatis') && quellen.includes('BIBB, Ausbildungsmarkt zum 30.09.2025'), 'bisherige Hero-Zahlen mit Fußnoten erhalten');
          for (const id of ['problem', 'ziele', 'funktionen', 'wege', 'netzwerk', 'foerderung', 'unternehmen', 'waitlist']) {
            ok((await p.locator('#' + id).count()) === 1, 'Abschnitt #' + id + ' vorhanden');
          }
          const btnBg = await p.evaluate(() => getComputedStyle(document.querySelector('.ed-hero .ed-btn--accent')).backgroundColor);
          ok(btnBg === 'rgb(255, 122, 0)', 'Primär-CTA orange (' + btnBg + ')');
          const fonts = await p.evaluate(async () => { await document.fonts.ready; return [document.fonts.check('16px Inter'), document.fonts.check('700 16px Montserrat'), getComputedStyle(document.querySelector('h1')).fontFamily]; });
          ok(fonts[0] && fonts[1] && fonts[2].includes('Montserrat'), 'Schriften Montserrat/Inter ' + JSON.stringify(fonts));
        }
        if (s === 'index.html' && w === 1280 && scheme === 'dark') {
          const bg = await p.evaluate(() => getComputedStyle(document.body).backgroundColor);
          ok(bg !== 'rgb(243, 245, 248)', 'Dark Mode wirkt auf den Seiteninhalt (' + bg + ')');
        }
        if ((s === 'impressum.html' || s === 'datenschutz.html') && w === 1280 && scheme === 'light') {
          const toc = await p.$$eval('nav.lp-toc a[href^="#"]', (as) => as.map((a) => a.getAttribute('href')));
          const fehlend = [];
          for (const h of toc) { if ((await p.locator(h).count()) !== 1) fehlend.push(h); }
          ok(toc.length >= 5 && fehlend.length === 0, s + ': Inhaltsverzeichnis (' + toc.length + ' Einträge), alle Ziele vorhanden ' + fehlend.join());
          ok((await p.locator('.ed-draft').count()) === 1 && (await p.locator('.ed-ph').count()) > 3, s + ': Entwurfsbanner + Platzhalter markiert');
          const ph = await p.evaluate(() => { const e = document.querySelector('.ed-ph'); const st = getComputedStyle(e); return [st.backgroundColor, st.fontWeight]; });
          ok(ph[0] !== 'rgba(0, 0, 0, 0)' && Number(ph[1]) >= 700, s + ': Platzhalter mit Fläche und fett ' + JSON.stringify(ph));
          const zeile = await p.evaluate(() => {
            const el = Array.from(document.querySelectorAll('main p')).find((x) => x.textContent.length > 400);
            const cs = getComputedStyle(el);
            const c = document.createElement('canvas').getContext('2d');
            c.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
            const proZeichen = c.measureText(el.textContent).width / el.textContent.length;
            return Math.round(el.getBoundingClientRect().width / proZeichen);
          });
          ok(zeile >= 50 && zeile <= 80, s + ': Zeilenlänge ca. ' + zeile + ' Zeichen (Ziel ~70)');
        }
        if (s === 'datenschutz.html' && w === 1280 && scheme === 'light') {
          const t = await p.textContent('#cookies ~ p');
          const abschnitt = await p.evaluate(() => { let n = document.getElementById('cookies').nextElementSibling; let t = ''; while (n && n.tagName !== 'H2') { t += n.textContent + ' '; n = n.nextElementSibling; } return t; });
          ok(t.length > 0 && abschnitt.includes('edufy-theme') && abschnitt.includes('§ 25 Abs. 2 Nr. 2 TDDDG'), 'Datenschutz #cookies nennt edufy-theme (Darstellung) mit § 25 Abs. 2 Nr. 2 TDDDG');
        }
        await p.close();
      }
      await ctx.close();
    }
  }
  // reduced motion: Inhalte sofort sichtbar
  const rctx = await b.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  const rp = await rctx.newPage();
  await rp.goto(BASE + 'index.html');
  const op = await rp.evaluate(() => Array.from(document.querySelectorAll('.reveal')).every((e) => getComputedStyle(e).opacity === '1'));
  ok(op, 'reduced motion: alle .reveal sofort sichtbar');
  await rctx.close();
  await b.close();
  await server.close();
  process.exit(P.ende('Landing/Recht Design (D-002)'));
})().catch((e) => { console.error(e); process.exit(2); });
