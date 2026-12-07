// Playwright: S-019 Arbeitsmarkt-Anzeige auf der Detailseite der Berufsbibliothek (berufe.html#<id>).
// Prüft mit den echten Dateien (data/arbeitsmarkt.json status keine_daten, data/arbeitsmarkt-zuordnung.json):
//   „Noch keine Arbeitsmarktdaten für diesen Beruf“, Link zur BA-Jobsuche, zuständige Stelle mit Prüfvermerk,
//   Lehrstellenradar nur bei Handwerksberufen, „Keine Kammer zuständig“ bei Berufen ohne zuständige Stelle,
//   nichts auf der Liste/den Karten (nur Detailseite, keine Rangliste, kein Filter).
// Mit einem Testdatensatz (nur per page.route im Test, keine echten Zahlen): Kategorie-Texte aus A-001 5.3 für Bund
//   und Land, Engpass-Text, keine Zahlen, Quellenzeile „© Statistik der Bundesagentur für Arbeit … Stand … eigene
//   Berechnung Edufy“ mit Link auf die BA-Statistik, nur freigegebene Werte, zurückgezogene Werte mit Hinweis,
//   Historie, Bundesland-Auswahl nur im Arbeitsspeicher (kein localStorage/sessionStorage, nach Neuladen wieder Bund).
// Robustheit: fehlende Dateien → Hinweis ohne Fehler. Barrierefreiheit: axe hell/dunkel, 1280/390 px, kein Overflow,
// Label am Auswahlfeld, sichtbarer Fokus. Keine externen Requests, keine JS-Fehler.
// Aufruf: node tests/e2e/schueler_arbeitsmarkt.test.js
'use strict';
const fs = require('fs');
const path = require('path');
const C = require('./lib/common');
const { chromium } = C.mod('playwright');
const AXE = C.axeQuelle();
const P = C.pruefer();
const ok = P.ok_;
let BASE = '';

const JOBSUCHE = 'https://www.arbeitsagentur.de/jobsuche/';
const RADAR = 'https://www.lehrstellen-radar.de/';
const BA_STATISTIK = 'https://statistik.arbeitsagentur.de/';

const ECHT = JSON.parse(fs.readFileSync(path.join(C.REPO, 'data', 'arbeitsmarkt.json'), 'utf8'));
const BA_QUELLE = { titel: 'Testprodukt Ausbildungsmarkt', herausgeber: 'Statistik der Bundesagentur für Arbeit', url: 'https://statistik.arbeitsagentur.de/', stand: '2099-09-30', zitierhinweis: '© Statistik der Bundesagentur für Arbeit' };
function wert(region, kategorie, status, extra) {
  return Object.assign({ region, ausbildungsmarkt: { berichtsjahr: '2098/99', gemeldete_stellen: 4321, gemeldete_bewerber: 1234, kategorie }, engpass: null,
    quelle: BA_QUELLE, eigene_berechnung: true, geprueft: status === 'freigegeben', geprueft_am: '2099-11-02',
    freigabe: { status, durch: status === 'freigegeben' ? 'PM' : null, am: status === 'freigegeben' ? '2099-11-03' : null } }, extra || {});
}
// Testdatensatz: Regionen wie in der echten Datei, Werte nur hier im Test
function fixture(variante) {
  const d = { stand: '2099-11-03', status: 'daten', quellen: [BA_QUELLE], regionen: ECHT.regionen, berufe: [] };
  if (variante === 'voll') {
    d.berufe.push({ id: 'friseur', kldb2010: ['82312'], gilt_fuer_berufsgruppe: null, werte: [
      wert('DE', 'viele_plaetze', 'freigegeben', { engpass: { analysejahr: 2099, anforderungsniveau: 'fachkraft', status: 'engpass', mittelwert: 2.5 } }),
      wert('09', 'viele_bewerber', 'freigegeben'),
      wert('03', 'ausgeglichen', 'entwurf'),
      wert('16', 'zu_wenig_daten', 'freigegeben', { ausbildungsmarkt: { kategorie: 'zu_wenig_daten' } })
    ], historie: [{ datum: '2099-11-03', region: 'DE', merkmal: 'ausbildungsmarkt.kategorie', alt: 'ausgeglichen', neu: 'viele_plaetze', quelle_neu: BA_QUELLE, freigabe_durch: 'Marcus' }] });
    d.berufe.push({ id: 'verkaeufer', kldb2010: ['62102'], gilt_fuer_berufsgruppe: 'Verkauf ohne Produktspezialisierung', werte: [wert('DE', 'ausgeglichen', 'freigegeben')] });
    d.berufe.push({ id: 'koch', kldb2010: ['29302'], werte: [wert('DE', 'viele_plaetze', 'zurueckgezogen')] });
    d.berufe.push({ id: 'tischler', kldb2010: ['22342'], werte: [wert('DE', 'viele_plaetze', 'entwurf')] });
  }
  if (variante === 'inkonsistent') { d.status = 'keine_daten'; d.berufe.push({ id: 'friseur', kldb2010: ['82312'], werte: [wert('DE', 'viele_plaetze', 'freigegeben')] }); }
  return JSON.stringify(d);
}

async function neueSeite(browser, opts, daten) {
  const ctx = await browser.newContext(Object.assign({ viewport: { width: 1280, height: 900 } }, opts || {}));
  const extern = [], fehler = [];
  await ctx.route('**/*', (r) => {
    const u = r.request().url();
    if (u.startsWith(BASE) || u.startsWith('data:') || u.startsWith('blob:')) return r.continue();
    extern.push(u);
    return r.abort();
  });
  if (daten === 'fehlt') {
    await ctx.route('**/data/arbeitsmarkt*.json', (r) => r.fulfill({ status: 404, body: '404' }));
  } else if (daten) {
    await ctx.route('**/data/arbeitsmarkt.json', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: fixture(daten) }));
  }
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
  await page.waitForSelector(url.includes('#') ? '#detail-view:not([hidden]) section.am' : '#list li', { timeout: 10000 });
  await page.waitForTimeout(100);
}
async function zuBeruf(page, id) {
  await page.evaluate((i) => { window.location.hash = i; }, id);
  await page.waitForFunction((i) => document.getElementById('detail-title') && document.getElementById('detail-title').textContent && window.location.hash === '#' + i, id);
  await page.waitForTimeout(80);
}
const amText = (page) => page.evaluate(() => { const s = document.querySelector('section.am'); return s ? s.innerText.replace(/\s+/g, ' ') : ''; });
const links = (page) => page.evaluate(() => Array.from(document.querySelectorAll('section.am a')).map((a) => ({ href: a.getAttribute('href'), text: a.textContent.trim(), target: a.target, rel: a.rel })));
async function axe(page, label) {
  if (!AXE) return;
  await page.addScriptTag({ content: AXE });
  const r = await page.evaluate(async () => {
    const res = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
    return res.violations.map((v) => v.id + ' (' + v.nodes.length + '): ' + v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | '));
  });
  ok(r.length === 0, label + ': axe ohne Verstöße ' + r.join('; '));
}
function sauber(s, label) {
  ok(s.fehler.length === 0, label + ': keine JS-Fehler ' + s.fehler.join(' | '));
  ok(s.extern.length === 0, label + ': keine externen Requests ' + s.extern.join(' '));
}

(async () => {
  // ---------- statisch ----------
  const html = fs.readFileSync(path.join(C.REPO, 'berufe.html'), 'utf8');
  ok(!/localStorage|sessionStorage/.test(html), 'berufe.html: kein localStorage/sessionStorage (Bundesland wird nicht gespeichert)');
  const urls = (html.match(/https:\/\/[a-z0-9.-]*(arbeitsagentur|lehrstellen-radar)[^'"\s]*/g) || []).sort();
  ok(JSON.stringify(Array.from(new Set(urls)).sort()) === JSON.stringify([JOBSUCHE, BA_STATISTIK, RADAR].sort()), 'berufe.html: nur die drei geprüften URLs (' + Array.from(new Set(urls)).join(' ') + ')');
  ok(!/`/.test(html.split('S-019 Arbeitsmarkt')[1] || '`'), 'Arbeitsmarkt-Code ohne Template-Literals');

  const server = await C.startServer();
  BASE = server.base;
  const browser = await chromium.launch();
  try {
    // ---------- echte Dateien: keine Daten ----------
    let s = await neueSeite(browser);
    await laden(s.page, 'berufe.html');
    const liste = await s.page.evaluate(() => document.getElementById('main').innerText);
    ok(!/Ausbildungsplätze und Chancen|Noch keine Arbeitsmarktdaten|Engpass|Viele freie Ausbildungsplätze/.test(liste), 'Liste/Karten ohne Arbeitsmarkt-Anzeige (nur Detailseite)');
    ok(await s.page.locator('#filters select').count() === 3, 'keine zusätzlichen Filter (weiterhin 3 Auswahlfelder)');
    ok(await s.page.locator('#am-region').count() === 0, 'kein Bundesland-Feld in der Liste');

    await zuBeruf(s.page, 'friseur');
    let t = await amText(s.page);
    ok(t.includes('Ausbildungsplätze und Chancen'), 'Friseur: Abschnitt „Ausbildungsplätze und Chancen“');
    ok(t.includes('Noch keine Arbeitsmarktdaten für diesen Beruf.'), 'Friseur: „Noch keine Arbeitsmarktdaten für diesen Beruf.“');
    let l = await links(s.page);
    const job = l.filter((x) => x.href === JOBSUCHE)[0];
    ok(!!job && job.text.startsWith('Ausbildungsplätze bei der Bundesagentur suchen'), 'Link „Ausbildungsplätze bei der Bundesagentur suchen“ → ' + JOBSUCHE);
    ok(!!job && job.target === '_blank' && /noopener/.test(job.rel), 'Jobsuche-Link: neues Fenster, noopener');
    ok(l.some((x) => x.href === RADAR && x.text.startsWith('Lehrstellenradar des Handwerks')), 'Friseur (HWK): Link „Lehrstellenradar des Handwerks“');
    ok(t.includes('Wer ist zuständig?') && t.includes('Handwerkskammer (HWK)'), 'Friseur: zuständige Stelle Handwerkskammer');
    ok(t.includes('prüfen wir gerade noch'), 'Friseur: Zuordnung als ungeprüft gekennzeichnet');
    ok(!t.includes('© Statistik der Bundesagentur'), 'ohne Daten keine BA-Quellenzeile');
    ok(await s.page.locator('#am-region').count() === 0, 'ohne Daten kein Bundesland-Feld');
    const reihenfolge = await s.page.evaluate(() => Array.from(document.querySelectorAll('.detail section > h2')).map((h) => h.textContent));
    const iAm = reihenfolge.indexOf('Ausbildungsplätze und Chancen');
    ok(iAm > reihenfolge.indexOf('Das machst du') && iAm < reihenfolge.indexOf('Ausbildungsvergütung'), 'Abschnitt steht unter den Tätigkeiten, vor der Vergütung (' + reihenfolge.join(' | ') + ')');

    await zuBeruf(s.page, 'fachinformatiker');
    t = await amText(s.page); l = await links(s.page);
    ok(t.includes('Industrie- und Handelskammer (IHK)') && !t.includes('Handwerkskammer'), 'Fachinformatiker: IHK');
    ok(!l.some((x) => x.href === RADAR), 'Fachinformatiker: kein Lehrstellenradar');
    ok(l.some((x) => x.href === JOBSUCHE), 'Fachinformatiker: Jobsuche-Link');

    await zuBeruf(s.page, 'kfz-mechatroniker');
    t = await amText(s.page); l = await links(s.page);
    ok(t.includes('Handwerkskammer (HWK) oder Industrie- und Handelskammer (IHK)') && t.includes('in Industriebetrieben die IHK'), 'Kfz: HWK oder IHK mit Hinweis');
    ok(l.some((x) => x.href === RADAR), 'Kfz: Lehrstellenradar');

    await zuBeruf(s.page, 'pflegefachmann');
    t = await amText(s.page); l = await links(s.page);
    ok(t.includes('Keine Kammer zuständig.') && t.includes('Pflegeberufegesetz'), 'Pflege: keine Kammer, Hinweis Pflegeberufegesetz');
    ok(!t.includes('Ausbildungsvertrag eingetragen'), 'Pflege: kein Kammer-Text zum Vertrag');
    ok(!l.some((x) => x.href === RADAR), 'Pflege: kein Lehrstellenradar');

    await zuBeruf(s.page, 'medizinische-fachangestellte');
    t = await amText(s.page);
    ok(t.includes('Ärztekammer'), 'MFA: Ärztekammer');
    sauber(s, 'echte Daten');
    await s.ctx.close();

    // ---------- Testdatensatz ----------
    s = await neueSeite(browser, null, 'voll');
    await laden(s.page, 'berufe.html#friseur');
    t = await amText(s.page);
    ok(t.includes('Viele freie Ausbildungsplätze'), 'Testdaten Bund: Kategorie „Viele freie Ausbildungsplätze“');
    ok(t.includes('In Deutschland gab es zuletzt mehr gemeldete Ausbildungsplätze als Bewerberinnen und Bewerber. Deine Chancen auf einen Platz sind hier gut.'), 'Testdaten Bund: Text aus A-001 5.3');
    ok(t.includes('Fertig ausgebildete Fachkräfte in diesem Beruf werden in Deutschland gesucht. Die Bundesagentur für Arbeit zählt ihn zu den Engpassberufen (Analyse 2099).'), 'Testdaten: Engpass-Text');
    ok(!/4321|4\.321|1234|1\.234|2,5|2\.5/.test(t), 'keine Zahlen/Quellwerte sichtbar');
    ok(t.includes('Quelle: © Statistik der Bundesagentur für Arbeit, Testprodukt Ausbildungsmarkt, Stand 30.09.2099; Einordnung: eigene Berechnung Edufy'), 'Quellenzeile mit Zitat, Produkt, Stand und Kennzeichnung eigene Berechnung');
    l = await links(s.page);
    ok(l.some((x) => x.href === BA_STATISTIK && x.text.startsWith('Statistik der Bundesagentur für Arbeit')), 'Quellenzeile verlinkt ' + BA_STATISTIK);
    ok(t.includes('Aktualisiert am 03.11.2099 – früher eingeordnet als: Ungefähr so viele Plätze wie Bewerbungen.'), 'Historie sichtbar');
    ok(l.some((x) => x.href === JOBSUCHE), 'mit Daten weiterhin Jobsuche-Link');
    ok(!t.includes('Noch keine Arbeitsmarktdaten'), 'mit Daten kein Leer-Hinweis');
    const opts = await s.page.$$eval('#am-region option', (o) => o.map((x) => x.value + ':' + x.textContent));
    ok(JSON.stringify(opts) === JSON.stringify(['DE:Ganz Deutschland', '09:Bayern', '16:Thüringen']), 'Bundesland-Auswahl nur mit freigegebenen Ländern (' + opts.join(', ') + ')');
    ok(await s.page.evaluate(() => { const sel = document.getElementById('am-region'); return !!sel.labels.length && sel.labels[0].textContent === 'Bundesland' && sel.getAttribute('autocomplete') === 'off'; }), 'Auswahlfeld mit <label> und autocomplete');
    await s.page.focus('#am-region');
    await s.page.selectOption('#am-region', '09');
    await s.page.waitForTimeout(80);
    t = await amText(s.page);
    ok(t.includes('Mehr Bewerbungen als Plätze') && t.includes('In Bayern haben sich zuletzt mehr Menschen beworben, als Plätze gemeldet waren. Bewirb dich früh und bei mehreren Betrieben. Auch ein Praktikum hilft.'), 'Bayern: Kategorie und Text aus 5.3');
    ok(!t.includes('In Deutschland gab es') && !t.includes('Engpassberufen'), 'Bayern: Bundeswerte ausgeblendet');
    ok(await s.page.evaluate(() => document.activeElement && document.activeElement.id === 'am-region'), 'Fokus bleibt nach der Auswahl auf dem Feld');
    ok(await s.page.evaluate(() => localStorage.length === 0 && sessionStorage.length === 0 && document.cookie === ''), 'Auswahl nicht gespeichert (kein Storage, kein Cookie)');
    await s.page.selectOption('#am-region', '16');
    await s.page.waitForTimeout(80);
    ok((await amText(s.page)).includes('Für Thüringen gibt es zu wenige Daten für eine Aussage.'), 'Thüringen: „zu wenige Daten“');
    await s.page.selectOption('#am-region', '09');
    await zuBeruf(s.page, 'koch');
    t = await amText(s.page);
    ok(t.includes('Diese Angabe wird gerade überprüft.') && !t.includes('Viele freie'), 'zurückgezogener Wert: „wird gerade überprüft“');
    await zuBeruf(s.page, 'tischler');
    ok((await amText(s.page)).includes('Noch keine Arbeitsmarktdaten für diesen Beruf.'), 'Entwurf wird nicht angezeigt');
    await zuBeruf(s.page, 'verkaeufer');
    t = await amText(s.page);
    ok(t.includes('Berufsgruppe „Verkauf ohne Produktspezialisierung“') && t.includes('In Deutschland gab es zuletzt ungefähr so viele Ausbildungsplätze'), 'Berufsgruppe (L1) gekennzeichnet; Land ohne Werte → Bund');
    ok(await s.page.locator('#am-region').count() === 0, 'ohne Landeswerte kein Bundesland-Feld');
    await zuBeruf(s.page, 'friseur');
    ok(await s.page.inputValue('#am-region') === '09' && (await amText(s.page)).includes('In Bayern'), 'Auswahl bleibt beim Wechsel zwischen Berufen erhalten (Arbeitsspeicher)');
    await s.page.reload({ waitUntil: 'networkidle' });
    await s.page.waitForSelector('#am-region');
    ok(await s.page.inputValue('#am-region') === 'DE', 'nach Neuladen wieder ganz Deutschland (nichts gespeichert)');
    // Fokus sichtbar
    await s.page.focus('#am-ergebnis').catch(() => {});
    await s.page.keyboard.press('Shift+Tab');
    let fokus = null;
    for (let i = 0; i < 40 && !fokus; i++) {
      await s.page.keyboard.press('Tab');
      fokus = await s.page.evaluate(() => {
        const a = document.activeElement;
        if (!a || a.id !== 'am-region') return null;
        const cs = getComputedStyle(a);
        return { o: cs.outlineStyle, w: parseFloat(cs.outlineWidth) };
      });
    }
    ok(!!fokus && fokus.o !== 'none' && fokus.w >= 2, 'Auswahlfeld per Tastatur erreichbar, Fokus sichtbar ' + JSON.stringify(fokus));
    sauber(s, 'Testdaten');
    await s.ctx.close();

    // ---------- Robustheit ----------
    s = await neueSeite(browser, null, 'inkonsistent');
    await laden(s.page, 'berufe.html#friseur');
    ok((await amText(s.page)).includes('Noch keine Arbeitsmarktdaten'), 'status keine_daten: Werte werden ignoriert');
    sauber(s, 'inkonsistent');
    await s.ctx.close();
    s = await neueSeite(browser, null, 'fehlt');
    await laden(s.page, 'berufe.html#friseur');
    t = await amText(s.page);
    ok(t.includes('Noch keine Arbeitsmarktdaten') && !t.includes('Wer ist zuständig?'), 'Dateien fehlen: Hinweis, keine Stelle, Seite funktioniert');
    ok(await s.page.locator('#detail-title').textContent() !== '', 'Dateien fehlen: Detailseite wird angezeigt');
    sauber(s, 'Dateien fehlen');
    await s.ctx.close();

    // ---------- axe, Overflow: hell/dunkel × 1280/390 ----------
    for (const schema of ['light', 'dark']) {
      for (const breite of [1280, 390]) {
        for (const daten of [null, 'voll']) {
          const L = '[' + schema + ' ' + breite + (daten ? ' Testdaten' : ' echt') + ']';
          s = await neueSeite(browser, { viewport: { width: breite, height: breite < 600 ? 844 : 900 }, colorScheme: schema, isMobile: breite < 600, hasTouch: breite < 600 }, daten);
          for (const id of ['friseur', 'pflegefachmann']) {
            await laden(s.page, 'berufe.html#' + id);
            const ov = await s.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
            ok(ov <= 0, L + ' ' + id + ': kein horizontaler Overflow (' + ov + ')');
            await axe(s.page, L + ' ' + id);
          }
          if (daten) {
            const h = await s.page.evaluate(() => { const e = document.getElementById('am-region'); return e ? Math.round(e.getBoundingClientRect().height) : 0; });
            await laden(s.page, 'berufe.html#friseur');
            const h2 = await s.page.evaluate(() => Math.round(document.getElementById('am-region').getBoundingClientRect().height));
            ok(h === 0 && h2 >= 44, L + ': Auswahlfeld ≥ 44 px (' + h2 + ')');
          }
          sauber(s, L);
          await s.ctx.close();
        }
      }
    }
  } finally {
    await browser.close();
    await server.close();
  }
  process.exit(P.ende('S-019 Arbeitsmarkt'));
})().catch((e) => { console.error(e); console.log('ERGEBNIS 0 1'); process.exit(1); });
