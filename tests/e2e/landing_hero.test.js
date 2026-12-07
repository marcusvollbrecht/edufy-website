// Playwright: D-006 Startseite – szenisches Hero-Hintergrundbild (assets/hero/hero-szene.svg).
// Statisch: SVG ≤ 120 KB, ohne Rastergrafik, externe Verweise, Schriften, Skripte; Einbindung als <img alt="" aria-hidden>
// mit festen Maßen, nicht lazy; alte Grafik .lp-art entfernt.
// Im Browser (390/768/900/1024/1280/1600/1920 px, hell + dunkel): Bild geladen, keine externen Requests, kein horizontaler
// Overflow, Hero bleibt dunkel, Kontrast jeder Textzeile im Hero gegen den hellsten Bildpunkt dahinter ≥ 4,5 : 1
// (Text ausgeblendet, Screenshot gemessen), Hero am Handy ≤ heute + 20 %, Kachelleiste überlappt den Hero als weiße Karte,
// kein Layout-Shift beim (verzögerten) Laden des Bildes, keine Animation, Druck/forced-colors ohne Bild.
// Screenshots (390/1280, hell/dunkel) landen in $EDUFY_TEST_SHOTS/landing-hero.
// Aufruf: node tests/e2e/landing_hero.test.js
const fs = require('fs');
const path = require('path');
const C = require('./lib/common');
const { chromium } = C.mod('playwright');
const SHOT = C.shotDir('landing-hero');
const P = C.pruefer();
const ok = P.ok_;
const SVG = path.join(C.REPO, 'assets', 'hero', 'hero-szene.svg');
const HERO_390_VORHER = 943; // Höhe #hero bei 390 px vor D-006 (mit kleiner Grafik .lp-art)

function statisch() {
  ok(fs.existsSync(SVG), 'assets/hero/hero-szene.svg vorhanden');
  const svg = fs.readFileSync(SVG, 'utf8');
  const groesse = fs.statSync(SVG).size;
  ok(groesse <= 120 * 1024, 'SVG ≤ 120 KB (' + Math.round(groesse / 1024) + ' KB)');
  ok(/^<svg[^>]+viewBox="0 0 1920 900"/.test(svg), 'SVG mit viewBox 1920×900');
  ok(!/<image\b/i.test(svg) && !/data:/i.test(svg), 'SVG ohne Rastergrafik / data:-URL');
  ok(!/\bhref\s*=/i.test(svg) && !/url\(\s*['"]?(https?:|\/\/)/i.test(svg) && !/https?:\/\/(?!www\.w3\.org\/2000\/svg)/i.test(svg), 'SVG ohne externe Verweise');
  ok(!/<text\b|font-family|@font-face|@import/i.test(svg), 'SVG ohne Schriften/Text');
  ok(!/<script\b|<foreignObject\b|\bon[a-z]+\s*=/i.test(svg), 'SVG ohne Skripte/foreignObject');
  ok(!/<animate|<set\b|@keyframes|animation/i.test(svg), 'SVG ohne Animation');
  ok(/aria-hidden="true"/.test(svg), 'SVG selbst als dekorativ markiert');
  const html = fs.readFileSync(path.join(C.REPO, 'index.html'), 'utf8');
  const img = (html.match(/<img[^>]*hero-szene\.svg[^>]*>/) || [''])[0];
  ok(img.includes('alt=""') && img.includes('aria-hidden="true"'), 'Einbindung als <img alt="" aria-hidden="true">');
  ok(img.includes('width="1920"') && img.includes('height="900"'), '<img> mit festen Maßen (Seitenverhältnis)');
  ok(!img.includes('loading="lazy"'), 'Hero-Bild nicht lazy (sichtbar beim Laden)');
  ok(!html.includes('lp-art') && !html.includes('ed-hero__art'), 'alte kleine Grafik .lp-art entfernt');
  const hero = html.slice(html.indexOf('<section class="ed-hero lp-hero"'), html.indexOf('</section>', html.indexOf('id="hero"')));
  ok(hero.includes('Dein Kompass für <span class="ed-hl">Bildung</span> und <span class="ed-hl">Beruf.</span>'), 'Hero-Titel unverändert');
  const css = fs.readFileSync(path.join(C.REPO, 'css', 'edufy-landing.css'), 'utf8');
  ok(!/\.lp-art\b/.test(css), 'CSS: Regeln der alten Grafik entfernt');
  ok(/@media print\s*\{\s*\.lp-hero__bg/.test(css), 'CSS: Druck ohne Hintergrundbild');
}

// Alle Textzeilen im Hero (ohne Orange-Button mit eigener deckender Fläche) mit Textfarbe und Zeilenrechtecken
async function textZeilen(p) {
  return p.evaluate(() => {
    const out = [];
    const grid = document.querySelector('#hero .ed-hero__grid');
    const w = document.createTreeWalker(grid, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      if (!n.textContent.trim()) continue;
      const el = n.parentElement;
      if (el.closest('.ed-btn--accent')) continue;
      const r = document.createRange(); r.selectNodeContents(n);
      const rects = Array.from(r.getClientRects()).filter((x) => x.width > 2 && x.height > 2)
        .map((x) => ({ x: x.left, y: x.top, w: x.width, h: x.height }));
      const rolle = el.closest('.ed-hl') ? 'Titel orange' : el.closest('h1') ? 'Titel' : el.closest('.ed-hero__lead') ? 'Lead'
        : el.closest('.lp-badge') ? 'Badge' : el.closest('.ed-btn') ? 'Knopf sekundär' : 'Text';
      out.push({ rolle, text: n.textContent.trim().slice(0, 24), farbe: getComputedStyle(el).color, rects });
    }
    return out;
  });
}

// Kontrast: Text ausblenden, Screenshot, je Zeile hellster Bildpunkt (Raster 2 px) gegen die Textfarbe
async function kontrast(p) {
  const zeilen = await textZeilen(p);
  await p.addStyleTag({ content: '#hero, #hero * { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; }' });
  await p.waitForTimeout(50);
  const png = (await p.screenshot()).toString('base64');
  await p.evaluate(() => document.querySelectorAll('style').forEach((s) => { if (s.textContent.includes('-webkit-text-fill-color: transparent')) s.remove(); }));
  return p.evaluate(async ({ png, zeilen }) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + png; await img.decode();
    const cv = document.createElement('canvas'); cv.width = img.naturalWidth; cv.height = img.naturalHeight;
    const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0);
    const d = cx.getImageData(0, 0, cv.width, cv.height).data;
    const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    const k = window.devicePixelRatio || 1;
    return zeilen.map((z) => {
      const m = z.farbe.match(/[\d.]+/g).map(Number);
      const lt = lum(m[0], m[1], m[2]);
      let max = 0; let min = 1; let punkte = 0;
      for (const r of z.rects) {
        for (let y = Math.ceil(r.y); y < r.y + r.h; y += 2) {
          for (let x = Math.ceil(r.x); x < r.x + r.w; x += 2) {
            const px = Math.round(x * k); const py = Math.round(y * k);
            if (px < 0 || py < 0 || px >= cv.width || py >= cv.height) continue;
            const i = (py * cv.width + px) * 4;
            const l = lum(d[i], d[i + 1], d[i + 2]);
            if (l > max) max = l; if (l < min) min = l; punkte++;
          }
        }
      }
      // helle Schrift: ungünstigster Punkt ist der hellste Hintergrund
      const kv = lt >= max ? (lt + 0.05) / (max + 0.05) : (Math.max(lt, min) + 0.05) / (Math.min(lt, min) + 0.05);
      return { rolle: z.rolle, text: z.text, kontrast: Math.round(kv * 100) / 100, punkte };
    });
  }, { png, zeilen });
}

(async () => {
  statisch();
  const server = await C.startServer();
  const BASE = server.base;
  const b = await chromium.launch();
  const minima = {};
  for (const scheme of ['light', 'dark']) {
    for (const w of [390, 768, 900, 1024, 1280, 1600, 1920]) {
      const label = w + ' ' + scheme;
      const ctx = await b.newContext({ viewport: { width: w, height: 1000 }, colorScheme: scheme });
      const extern = [];
      await ctx.route('**/*', (route) => {
        const u = route.request().url();
        if (u.startsWith(BASE) || u.startsWith('data:')) return route.continue();
        extern.push(u); return route.abort();
      });
      const p = await ctx.newPage();
      const errs = [];
      p.on('pageerror', (e) => errs.push(String(e)));
      let bildAntwort = null;
      p.on('response', (r) => { if (r.url().endsWith('/assets/hero/hero-szene.svg')) bildAntwort = r.status() + ' ' + (r.headers()['content-type'] || ''); });
      await p.goto(BASE + 'index.html', { waitUntil: 'networkidle' });
      await p.evaluate(async () => { const i = document.querySelector('.lp-hero__bg'); if (i) { try { await i.decode(); } catch (e) { /* unten geprüft */ } } await document.fonts.ready; });
      ok(errs.length === 0, label + ': keine JS-Fehler ' + errs.join(' | '));
      ok(extern.length === 0, label + ': keine externen Requests ' + extern.slice(0, 3).join(' '));
      ok(bildAntwort && bildAntwort.startsWith('200') && bildAntwort.includes('image/svg+xml'), label + ': hero-szene.svg geladen (' + bildAntwort + ')');
      const info = await p.evaluate(() => {
        const i = document.querySelector('#hero .lp-hero__bg');
        const hero = document.getElementById('hero');
        const st = getComputedStyle(i);
        const hr = hero.getBoundingClientRect(); const ir = i.getBoundingClientRect();
        const f = document.querySelector('.ed-features').getBoundingClientRect();
        return {
          geladen: i.complete && i.naturalWidth > 0, alt: i.getAttribute('alt'), aria: i.getAttribute('aria-hidden'),
          position: st.position, z: st.zIndex, sichtbar: st.display !== 'none' && ir.width > 0 && ir.height > 0,
          imHero: ir.left >= hr.left - 1 && ir.right <= hr.right + 1 && ir.top >= hr.top - 1 && ir.bottom <= hr.bottom + 1,
          heroH: hr.height, heroBg: getComputedStyle(hero).backgroundColor,
          ov: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          karteUeberlappt: f.top < hr.bottom - 20, karteBg: getComputedStyle(document.querySelector('.ed-features')).backgroundColor,
          animationen: document.getAnimations().filter((a) => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('#hero')).length,
        };
      });
      ok(info.geladen, label + ': Bild dekodiert (naturalWidth > 0)');
      ok(info.alt === '' && info.aria === 'true', label + ': Bild dekorativ (alt="", aria-hidden)');
      ok(info.position === 'absolute' && Number(info.z) < 0 && info.sichtbar && info.imHero, label + ': Bild absolut hinter dem Inhalt im Hero ' + JSON.stringify([info.position, info.z, info.sichtbar, info.imHero]));
      ok(info.ov <= 0, label + ': keine horizontale Scrollleiste (' + info.ov + ')');
      ok(info.heroBg === 'rgb(11, 45, 92)', label + ': Hero bleibt Navy (' + info.heroBg + ')');
      ok(info.karteUeberlappt, label + ': Kachelleiste überlappt den Hero');
      if (scheme === 'light') ok(info.karteBg === 'rgb(255, 255, 255)', label + ': Kachelleiste als weiße Karte (' + info.karteBg + ')');
      ok(info.animationen === 0, label + ': keine Animation im Hero');
      if (w === 390) ok(info.heroH <= HERO_390_VORHER * 1.2, label + ': Hero am Handy ' + Math.round(info.heroH) + ' px ≤ ' + Math.round(HERO_390_VORHER * 1.2) + ' (heute + 20 %)');
      // Kontrast Text über Bild
      const k = await kontrast(p);
      const zuWenig = k.filter((z) => z.kontrast < 4.5 || z.punkte < 20);
      ok(k.length >= 6 && zuWenig.length === 0, label + ': Kontrast aller Hero-Textzeilen ≥ 4,5 : 1 ' + JSON.stringify(zuWenig));
      for (const z of k) minima[z.rolle] = Math.min(minima[z.rolle] || 99, z.kontrast);
      if (w === 390 || w === 1280) {
        await p.screenshot({ path: path.join(SHOT, 'hero-' + w + '-' + scheme + '.png'), clip: { x: 0, y: 0, width: w, height: Math.min(1000, info.heroH + 72 + 140) } });
      }
      await p.close(); await ctx.close();
    }
  }
  console.log('  Kontrast-Minimum je Rolle über alle Breiten/Modi: ' + Object.entries(minima).map(([r, v]) => r + ' ' + v.toFixed(2)).join(', '));
  ok((minima['Titel'] || 0) >= 4.5 && (minima['Titel orange'] || 0) >= 4.5 && (minima['Lead'] || 0) >= 4.5, 'Titel/orange Wörter/Lead ≥ 4,5 : 1 über alle Messungen');

  // Kein Layout-Shift: Bild künstlich verzögert – Lage von Titel und Kachelleiste vor/nach dem Laden gleich
  for (const w of [390, 1280]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 900 } });
    await ctx.route('**/*', async (route) => {
      const u = route.request().url();
      if (!u.startsWith(BASE)) return route.abort();
      if (u.endsWith('/assets/hero/hero-szene.svg')) await new Promise((r) => setTimeout(r, 900));
      return route.continue();
    });
    await ctx.addInitScript(() => {
      window.__cls = 0;
      try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); } catch (e) { /* alt */ }
    });
    const p = await ctx.newPage();
    await p.goto(BASE + 'index.html', { waitUntil: 'domcontentloaded' });
    await p.evaluate(() => document.fonts.ready);
    const lage = () => p.evaluate(() => ['#hero h1', '.ed-features', '#hero .ed-hero__actions'].map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return Math.round(r.top) + '/' + Math.round(r.height); }).join(' '));
    const vor = await lage();
    const nochNicht = await p.evaluate(() => !document.querySelector('.lp-hero__bg').complete);
    await p.waitForLoadState('load');
    await p.evaluate(() => document.querySelector('.lp-hero__bg').decode());
    const nach = await lage();
    ok(nochNicht && vor === nach, w + ' px: kein Layout-Shift durch das Hero-Bild (' + vor + ' → ' + nach + ')');
    const cls = await p.evaluate(() => window.__cls);
    ok(cls < 0.01, w + ' px: CLS beim Laden ' + cls.toFixed(4) + ' < 0,01');
    await ctx.close();
  }

  // reduced motion, Druck, forced-colors
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  await ctx.route('**/*', (route) => (route.request().url().startsWith(BASE) ? route.continue() : route.abort()));
  const p = await ctx.newPage();
  await p.goto(BASE + 'index.html', { waitUntil: 'networkidle' });
  ok((await p.evaluate(() => document.getAnimations().filter((a) => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('#hero')).length)) === 0, 'reduced motion: keine Animation im Hero');
  await p.emulateMedia({ media: 'print' });
  const druck = await p.evaluate(() => [getComputedStyle(document.querySelector('.lp-hero__bg')).display, getComputedStyle(document.getElementById('hero'), '::before').display]);
  ok(druck[0] === 'none' && druck[1] === 'none', 'Druck: Hintergrundbild und Verlauf aus ' + druck.join());
  await p.emulateMedia({ media: 'screen', forcedColors: 'active' });
  const fc = await p.evaluate(() => getComputedStyle(document.querySelector('.lp-hero__bg')).display);
  ok(fc === 'none', 'forced-colors: Hintergrundbild aus (' + fc + ')');
  await ctx.close();

  await b.close();
  await server.close();
  process.exit(P.ende('Landing Hero-Bild (D-006)'));
})().catch((e) => { console.error(e); process.exit(2); });
