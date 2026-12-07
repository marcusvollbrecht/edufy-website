// Playwright: D-002 „Landing & Recht“ im Design „Edufy 2.0“ – index.html, warteliste-bestaetigt.html,
// impressum.html, datenschutz.html: keine Hex-Farben/Emojis/DM-Schriften in den Seiten, ed-root statt ed-legacy,
// axe (WCAG 2.1 AA) ganze Seite in Hell und Dunkel, kein Overflow bei 320/390/1280 px, Klickziele ≥ 44 px im Inhalt,
// Hero/Feature-Leiste/Links, einklappbare Abschnitte (G-010), Inhaltsverzeichnis + Platzhalter auf Rechtsseiten, edufy-theme in der Datenschutzerklärung.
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
  // G-010: einklappbare Abschnitte öffnen, damit axe/Screenshots/Klickflächen auch deren Inhalt prüfen
  await page.evaluate(() => document.querySelectorAll('.lp-fold__btn[aria-expanded="false"]').forEach((b) => b.click()));
  await page.evaluate(() => document.querySelectorAll('.reveal').forEach((e) => e.classList.add('visible')));
  await page.waitForTimeout(700);
}

// G-010: Startseite mobil kürzer – einklappbare Abschnitte (Accordion), Inhalte vollständig, Sprungziele, ohne JS offen
async function einklappen(b, BASE) {
  const FOLDS = ['ziele', 'wege', 'foerderung', 'funktionen', 'netzwerk', 'problem'];
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.route('**/*', (route) => (route.request().url().startsWith(BASE) ? route.continue() : route.abort()));
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto(BASE + 'index.html', { waitUntil: 'networkidle' });
  const zu = await p.evaluate(() => document.documentElement.scrollHeight);
  ok(zu < 9000, '390 px: Startseite eingeklappt ' + zu + ' px (vorher ca. 17.500)');
  const knoepfe = await p.$$eval('h2 > .lp-fold__btn', (bs) => bs.map((x) => x.closest('section').id + ':' + x.getAttribute('aria-expanded') + ':' + !!(document.getElementById(x.getAttribute('aria-controls')) || {}).hidden));
  ok(knoepfe.join() === FOLDS.map((f) => f + ':false:true').join(), 'Abschnitte als h2-Knopf, zu, Inhalt versteckt ' + knoepfe.join());
  ok((await p.locator('#unternehmen .lp-price').isVisible()) && (await p.locator('#waitlist form').first().isVisible()), 'Unternehmen und Warteliste bleiben offen');
  // Inhalte bleiben vollständig im Dokument (rechtlich geprüfte Texte)
  const text = await p.evaluate(() => document.querySelector('main').textContent.replace(/\s+/g, ' '));
  for (const t of ['über 11 Mio.', 'BIBB, Ausbildungsmarkt zum 30.09.2025', 'Pressemitteilung vom 25.03.2026', '259 € / Monat', 'Wir verkaufen keine Daten.', 'Start nur mit Zustimmung der Schulleitung', '15 spielerische Fragen', '53 % der Jugendlichen']) {
    ok(text.includes(t), 'Inhalt erhalten: ' + t);
  }
  ok((await p.locator('#ziele h2').textContent()).trim() === 'Eine Plattform. Vier Zielgruppen.', 'h2-Text unverändert im Knopf');
  // Maus/Tastatur
  await p.click('#foerderung .lp-fold__btn');
  ok((await p.getAttribute('#foerderung .lp-fold__btn', 'aria-expanded')) === 'true' && await p.locator('#foerderung-mehr').isVisible(), 'Klick öffnet „Förderungen“');
  await p.focus('#foerderung .lp-fold__btn'); await p.keyboard.press('Enter');
  ok((await p.getAttribute('#foerderung .lp-fold__btn', 'aria-expanded')) === 'false' && !(await p.locator('#foerderung-mehr').isVisible()), 'Enter schließt wieder');
  await p.keyboard.press(' ');
  ok((await p.getAttribute('#foerderung .lp-fold__btn', 'aria-expanded')) === 'true', 'Leertaste öffnet');
  const fokus = await p.evaluate(() => { const st = getComputedStyle(document.activeElement); return st.outlineStyle !== 'none' && parseFloat(st.outlineWidth) >= 2; });
  ok(fokus, 'Fokus am Abschnittsknopf sichtbar');
  const h = await p.locator('#problem .lp-fold__btn').boundingBox();
  ok(h && h.height >= 44, 'Abschnittsknopf ≥ 44 px hoch');
  // Hero-Link „So funktioniert Edufy“ öffnet #ziele
  await p.click('.ed-hero .ed-btn--secondary');
  ok((await p.getAttribute('#ziele .lp-fold__btn', 'aria-expanded')) === 'true', 'Hero „So funktioniert Edufy“ klappt #ziele auf');
  await p.evaluate(() => document.querySelectorAll('.reveal').forEach((e) => e.classList.add('visible')));
  await p.waitForTimeout(700); // Einblend-Animation abwarten (sonst Mischfarben im Kontrasttest)
  if (AXE) { await axe(p, 'index.html 390 eingeklappt'); }
  // Sprungziel beim Laden (z. B. Footer-Link index.html#ziele, #ueberblick in #problem)
  await p.goto(BASE + 'index.html#ueberblick', { waitUntil: 'networkidle' });
  ok((await p.getAttribute('#problem .lp-fold__btn', 'aria-expanded')) === 'true' && await p.locator('#ueberblick').isVisible(), '#ueberblick beim Laden: Abschnitt offen');
  ok(errs.length === 0, 'eingeklappt: keine JS-Fehler ' + errs.join(' | '));
  await ctx.close();
  // ohne JS: alles offen, keine Knöpfe
  const nctx = await b.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const np = await nctx.newPage();
  await np.goto(BASE + 'index.html');
  ok((await np.locator('.lp-fold__btn').count()) === 0 && await np.locator('#funktionen-mehr').isVisible(), 'ohne JS: alle Abschnitte offen');
  await nctx.close();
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
          ok(ziele === 'berufe.html,navigator.html,vergleich.html,foerderungen.html', 'Feature-Leiste verlinkt echte Funktionen (G-010) ' + ziele);
          const titel = await p.$$eval('.ed-features .ed-feature__title', (es) => es.map((e) => e.textContent).join());
          ok(titel === 'Berufe entdecken,Weg finden,Vergleichen,Förderungen', 'Kacheltitel ohne „Stärken erkennen“/„Durchstarten“ ' + titel);
          ok((await p.locator('#hero img.lp-hero__bg[src="assets/hero/hero-szene.svg"][alt=""]').count()) === 1 && (await p.locator('.lp-art').count()) === 0, 'Hero-Hintergrundbild (SVG, D-006) statt .lp-art');
          const quellen = await p.textContent('#problem');
          ok(quellen.includes('über 11 Mio.') && quellen.includes('Destatis') && quellen.includes('BIBB, Ausbildungsmarkt zum 30.09.2025'), 'bisherige Hero-Zahlen mit Fußnoten erhalten');
          for (const id of ['problem', 'ziele', 'funktionen', 'wege', 'netzwerk', 'foerderung', 'unternehmen', 'waitlist', 'ueberblick']) {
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
  await einklappen(b, BASE);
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
