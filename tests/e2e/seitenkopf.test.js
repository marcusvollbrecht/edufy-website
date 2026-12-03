// Edufy D-005 – einheitlicher Seitenkopf (.ed-pagehead, schmales Navy-Band) auf allen Seiten außer der Startseite.
// Statisch: alte Kopf-Varianten (.page-hero, .konto-kopf, .eu-title) entfernt, Band = erstes Kind von <main>,
//   einladung.html: Hero in <main>, Schülerkonto-Hinweise per JS mit Symbol, Apple-Touch-Icon/og-image im neuen CI.
// Browser (Chromium): alle Seiten × 390/1280 × hell/dunkel: genau eine h1, in <main> und im Band; Band Navy, bis an
//   beide Fensterränder (Pixelprobe), direkt unter dem Header, Text-Kontraste ≥ 4,5 : 1, mobil kompakt;
//   Druck aus dem Dunkelmodus ohne Fläche mit dunkler Schrift; forced-colors mit Trennlinie.
// Screenshots (Viewport): $EDUFY_TEST_SHOTS/seitenkopf
'use strict';
const fs = require('fs');
const path = require('path');
const C = require('./lib/common');

const { chromium } = C.mod('playwright');
const { PNG } = C.mod('pngjs');
const st = C.pruefer();
const ok = st.ok_;
const OUT = C.shotDir('seitenkopf');
const SEITEN = fs.readdirSync(C.REPO).filter((f) => f.endsWith('.html') && f !== 'index.html').sort();
const NAVY = [11, 45, 92];

function lum(rgb) {
  return 0.2126 * kanal(rgb[0]) + 0.7152 * kanal(rgb[1]) + 0.0722 * kanal(rgb[2]);
}
function kanal(c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
function kontrast(a, b) { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
function rgb(s) { return (s.match(/[\d.]+/g) || []).slice(0, 3).map(Number); }
function nah(a, b) { return a.every((v, i) => Math.abs(v - b[i]) <= 3); }

function statisch() {
  console.log('== statisch');
  for (const s of SEITEN) {
    const html = fs.readFileSync(path.join(C.REPO, s), 'utf8');
    ok(!/page-hero|konto-kopf|eu-title/.test(html), s + ': keine alten Kopf-Klassen (page-hero, konto-kopf, eu-title)');
    ok(html.includes('<link rel="apple-touch-icon" href="assets/logo/apple-touch-icon.png">'), s + ': Apple-Touch-Icon eingebunden');
  }
  for (const f of fs.readdirSync(path.join(C.REPO, 'css'))) {
    const css = fs.readFileSync(path.join(C.REPO, 'css', f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    ok(!/\.page-hero|\.konto-kopf|\.eu-title/.test(css), 'css/' + f + ': keine Regeln für alte Kopf-Varianten');
  }
  const bild = (p) => PNG.sync.read(fs.readFileSync(path.join(C.REPO, p)));
  const og = bild('og-image.png');
  ok(og.width === 1200 && og.height === 630, 'og-image.png 1200 × 630 (' + og.width + ' × ' + og.height + ')');
  ok(nah([og.data[0], og.data[1], og.data[2]], NAVY), 'og-image.png: Navy-Fläche');
  const ic = bild('assets/logo/apple-touch-icon.png');
  ok(ic.width === 180 && ic.height === 180, 'apple-touch-icon.png 180 × 180');
  ok(nah([ic.data[0], ic.data[1], ic.data[2]], NAVY) && ic.data[3] === 255, 'apple-touch-icon.png: Ecke deckend Navy (iOS rundet selbst)');
  // Schülerkonto: per JS gefüllte Hinweise mit Symbol (D-005 Punkt 3)
  const ds = fs.readFileSync(path.join(C.REPO, 'dashboard-schueler.html'), 'utf8');
  ok(ds.includes("function noteKlasse(type) { return 'ed-note ed-note--symbol ed-note--'"), 'dashboard-schueler: noteKlasse mit ed-note--symbol');
  ok(fs.readFileSync(path.join(C.REPO, 'eltern-freigabe.html'), 'utf8').includes("statusEl.className = 'ed-note ed-note--symbol ed-note--'"), 'eltern-freigabe: Status mit ed-note--symbol');
  ok(fs.readFileSync(path.join(C.REPO, 'registrierung-schueler.html'), 'utf8').includes("box.className = 'ed-note ed-note--symbol ed-note--'"), 'registrierung-schueler: Einladungshinweis mit ed-note--symbol');
  for (const s of ['dashboard-schueler.html', 'eltern-freigabe.html', 'registrierung-schueler.html']) {
    const html = fs.readFileSync(path.join(C.REPO, s), 'utf8');
    const leer = (html.match(/<(div|p) [^>]*class="ed-note[^"]*"[^>]*hidden><\/(div|p)>/g) || []).filter((t) => !t.includes('ed-note--symbol'));
    ok(leer.length === 0, s + ': leere (per JS gefüllte) Hinweise tragen ed-note--symbol ' + leer.join(' '));
  }
}

async function neueSeite(browser, width, schema) {
  const context = await browser.newContext({ viewport: { width, height: 800 }, colorScheme: schema, reducedMotion: 'reduce' });
  await context.route('**/*', (route) => (route.request().url().startsWith('http://127.0.0.1') ? route.continue() : route.abort()));
  const page = await context.newPage();
  const fehler = [];
  page.on('pageerror', (e) => fehler.push(e.message));
  return { context, page, fehler };
}

async function pixel(page, x, y) {
  const png = PNG.sync.read(await page.screenshot({ clip: { x, y, width: 1, height: 1 } }));
  return [png.data[0], png.data[1], png.data[2]];
}

async function seiten(browser, base) {
  console.log('== alle Seiten (außer Startseite) 390/1280 hell/dunkel');
  for (const seite of SEITEN) {
    for (const schema of ['light', 'dark']) {
      for (const width of [390, 1280]) {
        const s = await neueSeite(browser, width, schema);
        const p = s.page;
        const L = seite + ' ' + width + ' ' + schema;
        await p.goto(base + seite, { waitUntil: 'load' });
        await p.evaluate(() => document.fonts.ready);
        await p.waitForTimeout(250);
        const r = await p.evaluate(() => {
          const sichtbar = (e) => e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
          const h1s = Array.from(document.querySelectorAll('h1')).filter(sichtbar);
          const h = h1s[0];
          const main = document.querySelector('main');
          const kopf = h && h.closest('.ed-pagehead, .ed-hero');
          const lead = kopf && kopf.querySelector('.ed-lead, .ed-pagehead__lead, .ed-hero__lead');
          const eyebrow = kopf && kopf.querySelector('.ed-eyebrow');
          const hdr = document.querySelector('.ed-header').getBoundingClientRect();
          const k = kopf && kopf.getBoundingClientRect();
          const cs = kopf && getComputedStyle(kopf);
          return {
            h1: h1s.length, imMain: !!(h && h.closest('main')), band: !!(h && h.closest('.ed-pagehead')), hero: !!(h && h.closest('.ed-hero')),
            erstes: !!(kopf && main && main.firstElementChild === kopf),
            bg: cs && cs.backgroundColor, h1Farbe: h && getComputedStyle(h).color, h1Gr: h && parseFloat(getComputedStyle(h).fontSize),
            lead: lead && sichtbar(lead) && lead.textContent.trim() ? getComputedStyle(lead).color : null,
            eyebrow: eyebrow ? getComputedStyle(eyebrow).color : null,
            oben: k && k.top, hoehe: k && k.height, hdrUnten: hdr.bottom, padTop: cs && parseFloat(cs.paddingTop),
            mainPad: main && parseFloat(getComputedStyle(main).paddingTop),
          };
        });
        ok(r.h1 === 1 && r.imMain, L + ': genau eine sichtbare h1, in <main> (' + r.h1 + ')');
        if (seite === 'einladung.html') {
          ok(r.hero && r.erstes, L + ': Hero ist erstes Kind von <main>');
          if (width === 1280) ok(Math.abs(r.h1Gr - 52) < 0.6, L + ': Hero-Titel unverändert 52 px (' + r.h1Gr + ')');
        } else {
          ok(r.band && r.erstes, L + ': h1 im Seitenkopf-Band, Band = erstes Kind von <main>');
          ok(nah(rgb(r.bg), NAVY), L + ': Band Navy (' + r.bg + ')');
          ok(r.mainPad === 0 && Math.abs(r.oben - r.hdrUnten) <= 1, L + ': Band direkt unter dem Header (Abstand ' + (r.oben - r.hdrUnten) + ', main padding-top ' + r.mainPad + ')');
          ok(r.h1Gr <= (width === 390 ? 28 : 40.5), L + ': h1 im Band schmal (' + r.h1Gr + ' px)');
          if (width === 390) ok(r.padTop <= 22, L + ': mobil kompakt (Innenabstand ' + r.padTop + ' px)');
          const y = Math.round(r.oben + Math.min(r.padTop, r.hoehe) / 2);
          const links = await pixel(p, 1, y), rechts = await pixel(p, width - 2, y);
          ok(nah(links, NAVY) && nah(rechts, NAVY), L + ': Band reicht an beide Fensterränder ' + JSON.stringify([links, rechts]));
        }
        const bandFarbe = r.bg && rgb(r.bg)[0] !== undefined && !/rgba\(0, 0, 0, 0\)/.test(r.bg) ? rgb(r.bg) : NAVY;
        ok(kontrast(rgb(r.h1Farbe), bandFarbe) >= 4.5, L + ': h1-Kontrast ' + kontrast(rgb(r.h1Farbe), bandFarbe).toFixed(2));
        if (r.lead) ok(kontrast(rgb(r.lead), bandFarbe) >= 4.5, L + ': Lead-Kontrast ' + kontrast(rgb(r.lead), bandFarbe).toFixed(2));
        if (r.eyebrow) ok(kontrast(rgb(r.eyebrow), bandFarbe) >= 4.5, L + ': Eyebrow-Kontrast ' + kontrast(rgb(r.eyebrow), bandFarbe).toFixed(2));
        ok(s.fehler.length === 0, L + ': ohne JS-Fehler ' + s.fehler.join(' | '));
        await p.screenshot({ path: path.join(OUT, seite.replace('.html', '') + '-' + width + '-' + schema + '.png') });
        if (width === 1280 && schema === 'dark' && seite !== 'einladung.html') {
          await p.emulateMedia({ media: 'print', colorScheme: 'dark' });
          const d = await p.evaluate(() => { const k = document.querySelector('main > .ed-pagehead'); return { bg: getComputedStyle(k).backgroundColor, sh: getComputedStyle(k).boxShadow, h1: getComputedStyle(k.querySelector('h1')).color }; });
          ok(d.bg === 'rgba(0, 0, 0, 0)' && d.sh === 'none' && lum(rgb(d.h1)) < 0.2, seite + ': Druck – Band ohne Fläche, Überschrift dunkel ' + JSON.stringify(d));
          await p.emulateMedia({ media: 'screen', colorScheme: 'dark', forcedColors: 'active' });
          const fc = await p.evaluate(() => getComputedStyle(document.querySelector('main > .ed-pagehead')).borderBottomStyle);
          ok(fc === 'solid', seite + ': forced-colors – Trennlinie unter dem Band (' + fc + ')');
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
    await seiten(browser, server.base);
  } catch (e) {
    ok(false, 'Abbruch: ' + (e && e.stack || e));
  } finally {
    await browser.close();
    await server.close();
  }
  console.log('Screenshots: ' + OUT);
  process.exit(st.ende('Seitenkopf (D-005)'));
})();
