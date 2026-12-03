// Playwright: Förderverein F-014 – Dashboard (alle Status), Schulleitungsseite, Einladung, Einladungs-Annahme; 390/1280 px, Stub statt Supabase, axe, keine externen Requests.
// Playwright-Tests F-014 (Chromium, 390 und 1280 px, Stub statt Supabase, axe, keine externen Requests)
// Quelle: QA-Scratchpad pw/test.js. Aufruf: node tests/e2e/foerderverein_f014.test.js (startet den Server selbst)
const fs = require('fs');
const path = require('path');
const C = require('./lib/common');
const { chromium } = C.mod('playwright');
let BASE = '';
const STUB = C.stub('supabase-fv-f014.js');
const AXE = C.axeQuelle();
const OUT = C.shotDir('foerderverein_f014');
const P = C.pruefer();
const ok = P.ok_;

const TAG = 24 * 3600 * 1000;
const jetzt = Date.now();
const iso = (d) => new Date(jetzt + d * TAG).toISOString();

function dash(status, opt) {
  opt = opt || {};
  const sl = opt.sl === undefined ? null : opt.sl;
  return {
    verein: { id: 'v1', vereinsname: 'Förderverein Gymnasium Musterstadt e. V.', vereinsregister_nr: null, registergericht: null, gemeinnuetzig: true, status: status, status_grund: opt.grund || null, registriert_am: iso(-20) },
    schule: { id: 's1', name: 'Gymnasium Musterstadt', schulform: 'gymnasium', strasse: 'Schulweg 1', plz: '50667', ort: 'Köln', bundesland: opt.land || 'NW' },
    ich: { vorname: 'Petra', nachname: 'Schmidt', funktion: 'kassenwart', telefon: null, email: 'petra@example.org' },
    ansprechpersonen: opt.personen || [{ vorname: 'Petra', nachname: 'Schmidt', funktion: 'kassenwart', email: 'petra@example.org', ich: true, seit: iso(-20) }],
    einladungen: opt.einladungen || [],
    schulleitung: sl,
    pilot: opt.pilot || null,
    pilot_version_aktuell: 'pilotvereinbarung-entwurf-v0-2026-12-02',
    schulleitung_version_aktuell: 'schulleitung-zustimmung-v2-2026-12-02',
    einladungscode: status === 'aktiv' ? 'ACDEFHJK' : null
  };
}
const SL_ZU = (gremien, geklaert, kanaele) => ({ zustand: 'zugestimmt', email: 'sl@schule.de', angefragt_am: iso(-5), ablauf_am: iso(25), entschieden_am: iso(-2), name: 'Dr. Krüger', funktion: 'schulleitung', schulkanaele_erlaubt: !!kanaele, gremien_antwort: gremien, gremien_details: null, gremien_geklaert_am: geklaert ? iso(-1) : null, widerrufen_am: null });
const PILOT = { version: 'pilotvereinbarung-entwurf-v0-2026-12-02', angenommen_am: iso(-1), angenommen_name: 'Thomas Weber', gekuendigt_am: null, gekuendigt_name: null };
const ZWEI = [{ vorname: 'Petra', nachname: 'Schmidt', funktion: 'kassenwart', email: 'petra@example.org', ich: true, seit: iso(-20) }, { vorname: 'Thomas', nachname: 'Weber', funktion: 'vorsitz', email: 'thomas@example.org', ich: false, seit: iso(-20) }];

const DASH_ZUSTAENDE = {
  registriert: dash('registriert'),
  wartet: dash('wartet_auf_schulleitung', { sl: { zustand: 'offen', email: 'sl@schule.de', angefragt_am: iso(-1), ablauf_am: iso(29) }, einladungen: [{ id: 'e1', email: 'alt@example.org', erstellt_am: iso(-20), ablauf_am: iso(-6), zustand: 'abgelaufen' }] }),
  zustimmung_liegt_vor: dash('zustimmung_liegt_vor', { sl: SL_ZU('nein', false, false) }),
  gremien: dash('gremien_in_klaerung', { sl: SL_ZU('weiss_nicht', false, false), pilot: PILOT, personen: ZWEI }),
  aktiv_ohne: dash('aktiv', { sl: SL_ZU('nein', false, false), pilot: PILOT, personen: ZWEI }),
  aktiv_mit: dash('aktiv', { sl: SL_ZU('ja', true, true), pilot: PILOT, personen: ZWEI }),
  pausiert: dash('pausiert', { grund: 'schulleitung_widerruf', sl: Object.assign(SL_ZU('nein', false, false), { zustand: 'widerrufen', widerrufen_am: iso(-1) }), pilot: PILOT })
};

const data_pilot = (d) => !!(d.pilot && !d.pilot.gekuendigt_am);

async function neueSeite(browser, breite, stub, ctxOpt) {
  const ctx = await browser.newContext(ctxOpt || { viewport: { width: breite, height: 900 } });
  const page = await ctx.newPage();
  const extern = [];
  const konsole = [];
  page.on('request', (r) => { const u = r.url(); if (!u.startsWith(BASE) && !u.startsWith('data:') && !u.startsWith('blob:')) extern.push(u); });
  page.on('pageerror', (e) => konsole.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') konsole.push(m.text()); });
  await page.route('**/js/vendor/supabase-js-2.45.4.js', (r) => r.fulfill({ contentType: 'application/javascript', body: STUB }));
  await page.route('**/js/supabase-config.js', (r) => r.fulfill({ contentType: 'application/javascript', body: "window.EDUFY_SUPABASE = { url: 'https://stub.supabase.co', anonKey: 'anon' };" }));
  await page.addInitScript((s) => { window.__STUB = s; }, stub);
  return { ctx, page, extern, konsole };
}
// Stub-Funktionen lassen sich nicht serialisieren → Handler als Quelltext im Init-Script
async function neueSeiteFn(browser, breite, stubQuelle) {
  const r = await neueSeite(browser, breite, {});
  await r.page.addInitScript(stubQuelle);
  return r;
}
async function axe(page, name) {
  if (!AXE) return; // axe-core nicht installiert → Barrierefreiheitsprüfung übersprungen
  await page.addScriptTag({ content: AXE });
  const res = await page.evaluate(async () => {
    const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } });
    return r.violations.map((v) => v.id + ' (' + v.nodes.length + '): ' + v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | '));
  });
  ok(res.length === 0, 'axe ' + name + (res.length ? ' → ' + res.join('; ') : ''));
}
async function grundchecks(r, name) {
  const p = r.page;
  const sw = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  ok(sw <= 0, name + ': kein horizontales Scrollen (' + sw + ')');
  ok(r.extern.length === 0, name + ': keine externen Requests ' + r.extern.join(','));
  ok(r.konsole.length === 0, name + ': keine JS-Fehler ' + r.konsole.join(' | '));
}

(async () => {
  const server = await C.startServer(1);
  BASE = server.base;
  if (!AXE) console.log('  Hinweis: axe-core fehlt – Barrierefreiheitsprüfungen übersprungen (cd tests/e2e && npm install)');
  const browser = await chromium.launch();
  // ================= Dashboard =================
  for (const breite of [390, 1280]) {
    console.log('\n== Dashboard ' + breite + ' px');
    for (const [name, daten] of Object.entries(DASH_ZUSTAENDE)) {
      const r = await neueSeite(browser, breite, { user: { id: 'u1', user_metadata: {} }, rpc: { get_my_foerderverein: daten } });
      await r.page.goto(BASE + 'dashboard-foerderverein.html');
      await r.page.waitForSelector('#dashboard:not([hidden])');
      const info = await r.page.evaluate(() => ({
        badge: document.getElementById('status-badge').textContent,
        hoehe: document.documentElement.scrollHeight,
        reihenfolge: Array.from(document.querySelectorAll('#dashboard > section')).map((s) => s.id).join(','),
        slOffen: document.getElementById('sl-details').open,
        pilotOffen: document.getElementById('pilot-details').open,
        fsOffen: document.getElementById('fs-details').open,
        hinweis: document.getElementById('stand-hinweis').hidden ? '' : document.getElementById('stand-hinweis').textContent,
        naechste: document.getElementById('naechste-liste').textContent,
        vorschau: document.getElementById('vorschau-inhalt').textContent
      }));
      console.log('  [' + name + '] Badge „' + info.badge + '“, Höhe ' + info.hoehe + ' px');
      if (breite === 390) fs.writeFileSync(path.join(OUT, 'hoehe-' + name + '.txt'), String(info.hoehe));
      await grundchecks(r, name);
      ok(info.vorschau.indexOf('Müssen nach Ihrer Kenntnis weitere Gremien') !== -1 && info.vorschau.indexOf('„Förderverein Gymnasium Musterstadt e. V.“') !== -1, name + ': Vorschau mit SL_TEXTE und Vereinsname');
      ok(info.vorschau.indexOf('Nordrhein-Westfalen: Nach unserem vorläufigen') !== -1, name + ': Vorschau mit Ländertext NW');
      if (name === 'zustimmung_liegt_vor') {
        ok(info.badge === 'Zustimmung liegt vor – Pilotvereinbarung fehlt', 'Badge zustimmung_liegt_vor');
        ok(info.hinweis.indexOf('Jetzt fehlt nur noch die Pilotvereinbarung') !== -1, 'Hinweis Pilot fehlt');
        ok(!info.slOffen && info.pilotOffen, 'Schulleitung eingeklappt, Pilot offen');
      }
      if (name === 'registriert') {
        ok(info.slOffen && !info.pilotOffen, 'registriert: Schulleitung offen, Pilot eingeklappt');
        await r.page.click('#naechste-liste a[href="#pilot"]');
        ok(await r.page.evaluate(() => document.getElementById('pilot-details').open), 'Sprunglink öffnet Pilot');
        ok(info.naechste.indexOf('vertretungsberechtigtes Vorstandsmitglied') !== -1, 'Nächster Schritt mit Vertretungshinweis');
      }
      if (name === 'gremien') {
        ok(info.badge === 'Zustimmung liegt vor – Gremien in Klärung', 'Badge gremien');
        ok(info.hinweis.indexOf('Edufy klärt das mit ihr') !== -1, 'Hinweis Gremien');
        ok(info.naechste.indexOf('Sie müssen dafür nichts tun') !== -1, 'Nächste Schritte Gremien');
        const akt = await r.page.evaluate(() => document.querySelector('#fortschritt li.aktuell').id);
        ok(akt === 'fs-schulleitung', 'Fortschritt: Schulleitung noch aktuell bei offenen Gremien');
        // F-015 (1): nicht gleichzeitig „Offen“ und „Zugestimmt am …“
        const fs15 = await r.page.evaluate(() => ({ t: document.getElementById('fs-schulleitung-text').textContent, pill: document.getElementById('fs-schulleitung-pill').textContent, kl: document.getElementById('fs-schulleitung').classList.contains('fv-schritt--klaerung') }));
        ok(fs15.t.indexOf('In Klärung. Zugestimmt am') === 0 && fs15.t.indexOf('Offen') === -1, 'F-015: Schritt 2 „In Klärung“ statt „Offen“ (' + fs15.t.slice(0, 40) + ')');
        ok(fs15.pill === 'Zugestimmt – Gremien in Klärung' && fs15.kl, 'F-015: Zwischenschritt mit eigener Markierung');
        ok(info.hinweis.indexOf('wann die zuständigen Gremien tagen') !== -1 && info.hinweis.indexOf('Werktag') === -1, 'F-015: Gremien-Hinweis neutral, ohne Frist');
      }
      if (name !== 'gremien') {
        const fs15 = await r.page.evaluate(() => ({ t: document.getElementById('fs-schulleitung-text').textContent, pill: document.getElementById('fs-schulleitung-pill').textContent }));
        ok(fs15.t.indexOf('In Klärung') === -1 && fs15.pill === '' && !(fs15.t.indexOf('Offen.') === 0 && fs15.t.indexOf('Zugestimmt am') !== -1), name + ': F-015 Schritt 2 widerspruchsfrei');
      }
      // F-015 (2): kein technischer Versionsname der Pilotvereinbarung sichtbar
      const sichtText = await r.page.evaluate(() => document.getElementById('dashboard').innerText + ' ' + document.querySelector('.ed-pagehead').innerText);
      ok(sichtText.indexOf('pilotvereinbarung-entwurf') === -1, name + ': F-015 kein technischer Pilot-Versionsname');
      ok((await r.page.textContent('#pilot-version')) === 'Entwurf, Stand 2. Dezember 2026', name + ': F-015 Fassung lesbar');
      if (data_pilot(daten)) ok((await r.page.textContent('#pilot-stand')).indexOf('(Entwurf, Stand 2. Dezember 2026)') !== -1, name + ': F-015 angenommene Fassung lesbar');
      // F-015 (4): keine Prozentangabe, Pilotdauer neutral
      ok(sichtText.indexOf('%') === -1 && sichtText.indexOf('Prozent') === -1, name + ': F-015 keine Prozentangabe');
      ok(sichtText.indexOf('6 Monate') === -1 && (await r.page.textContent('#pilot')).indexOf('Wie lange die Pilotphase dauert, steht noch nicht fest') !== -1, name + ': F-015 Pilotdauer neutral');
      ok((await r.page.textContent('#status-badge')) === info.badge && info.badge.length > 0, name + ': F-015 Status im Seitenkopf');
      if (name === 'aktiv_ohne' || name === 'aktiv_mit') {
        ok(info.reihenfolge.indexOf('naechste,einladen') !== -1, name + ': Einladen direkt nach nächsten Schritten');
        ok(!info.slOffen && !info.pilotOffen && !info.fsOffen, name + ': erledigte Abschnitte eingeklappt');
        const e = await r.page.evaluate(() => ({
          qr: document.getElementById('qr-text').textContent, k: document.getElementById('kanaele-hinweis').textContent,
          code: document.getElementById('kurzcode').textContent, text: document.getElementById('einladung-text').textContent,
          vorlage: document.getElementById('btn-vorlage').textContent, png: document.getElementById('qr-png').getAttribute('href').slice(0, 22)
        }));
        ok(e.code === 'ACDE-FHJK', name + ': Kurzcode lesbar');
        ok(e.png === 'data:image/png;base64,', name + ': PNG-Download');
        ok(e.text.indexOf('Persönliche Angaben einzelner Schülerinnen und Schüler erhalten sie nur, wenn diese selbst Kontakt') !== -1 && e.text.indexOf('keine persönlichen Daten') === -1, name + ': Weitergabetext nach K-2');
        if (name === 'aktiv_ohne') {
          ok(e.qr.indexOf('Aushang') === -1 && e.qr.indexOf('Elternbrief') === -1, 'ohne Erlaubnis: QR-Text ohne Aushang/Elternbrief');
          ok(e.k.indexOf('nicht freigegeben') !== -1 && e.k.indexOf('Elternabend der Schule') !== -1, 'ohne Erlaubnis: Hinweis Elternabend der Schule');
          ok(e.vorlage.indexOf('Vereinsveranstaltungen') !== -1, 'ohne Erlaubnis: Handzettel statt Aushang');
        } else {
          ok(e.qr.indexOf('Aushang in der Schule') !== -1, 'mit Erlaubnis: Aushang empfohlen');
          ok(e.vorlage.indexOf('Aushang/Elternbrief') !== -1, 'mit Erlaubnis: Aushang/Elternbrief-Vorlage');
        }
        // Druckvorlage
        await r.page.evaluate(() => { document.body.classList.add('druckmodus'); document.getElementById('druckvorlage').classList.add('druck-ziel'); });
        await r.page.emulateMedia({ media: 'print' });
        const sichtbar = await r.page.evaluate(() => {
          const v = (id) => { const e = document.getElementById(id); return !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().height > 0; };
          return { vorlage: v('druckvorlage'), stand: v('stand'), einladen: v('einladen'), qr: document.querySelector('#dv-qr svg') ? document.querySelector('#dv-qr svg').getBoundingClientRect().width : 0 };
        });
        ok(sichtbar.vorlage && !sichtbar.stand && !sichtbar.einladen && sichtbar.qr > 250, name + ': Druckvorlage allein im Druck, QR groß (' + Math.round(sichtbar.qr) + ' px)');
        if (breite === 1280) await r.page.pdf({ path: path.join(OUT, 'druckvorlage-' + name + '.pdf'), format: 'A4' });
        await r.page.emulateMedia({ media: 'screen' });
        await r.page.evaluate(() => { document.body.classList.remove('druckmodus'); document.getElementById('druckvorlage').classList.remove('druck-ziel'); });
      }
      if (name === 'wartet') {
        const t = await r.page.evaluate(() => document.getElementById('einladungen-liste').textContent);
        ok(t.indexOf('Erneut einladen') !== -1, 'abgelaufene Einladung: Erneut einladen');
        await r.page.click('#einladungen-liste button:has-text("Erneut einladen")');
        await r.page.waitForTimeout(150);
        const c = await r.page.evaluate(() => window.__CALLS.filter((x) => x.invoke).map((x) => x.body));
        ok(c.length === 1 && c[0].email === 'alt@example.org', 'Erneut einladen ruft Function mit Adresse');
        // Vorschau drucken
        await r.page.evaluate(() => { document.body.classList.add('druckmodus'); document.getElementById('schulleitung').classList.add('druck-ziel'); document.getElementById('sl-vorschau').open = true; });
        await r.page.emulateMedia({ media: 'print' });
        const vs = await r.page.evaluate(() => ({ vorschau: getComputedStyle(document.getElementById('vorschau-inhalt')).display !== 'none' && document.getElementById('vorschau-inhalt').getBoundingClientRect().height > 100, form: document.getElementById('sl-form').getBoundingClientRect().height }));
        ok(vs.vorschau && vs.form === 0, 'Vorschau drucken: nur Vorschau');
        if (breite === 1280) await r.page.pdf({ path: path.join(OUT, 'vorschau-schulleitung.pdf'), format: 'A4' });
        await r.page.emulateMedia({ media: 'screen' });
        await r.page.evaluate(() => { document.body.classList.remove('druckmodus'); document.getElementById('schulleitung').classList.remove('druck-ziel'); });
      }
      if (breite === 390 && (name === 'aktiv_ohne' || name === 'gremien')) await r.page.screenshot({ path: path.join(OUT, 'dash-' + name + '-390.png'), fullPage: true });
      // axe mit aufgeklappter Vorschau
      await r.page.evaluate(() => { document.getElementById('sl-vorschau').open = true; });
      await axe(r.page, 'dashboard ' + name + ' ' + breite);
      await r.ctx.close();
    }
  }

  // ================= F-015 (3): 150 % Zoom – nächste Schritte im ersten Bildschirm =================
  console.log('\n== Dashboard 150 % Zoom (853 × 480, Faktor 1,5)');
  for (const name of Object.keys(DASH_ZUSTAENDE)) {
    for (const theme of ['light', 'dark']) {
      const r = await neueSeite(browser, 853, { user: { id: 'u1', user_metadata: {} }, rpc: { get_my_foerderverein: DASH_ZUSTAENDE[name] } }, { viewport: { width: 853, height: 480 }, deviceScaleFactor: 1.5 });
      await r.page.addInitScript((t) => { try { localStorage.setItem('edufy-theme', t); } catch (e) {} }, theme);
      await r.page.goto(BASE + 'dashboard-foerderverein.html');
      await r.page.waitForSelector('#dashboard:not([hidden])');
      const m = await r.page.evaluate(() => {
        const h = document.getElementById('h-naechste').getBoundingClientRect();
        const li = document.querySelector('#naechste-liste li').getBoundingClientRect();
        const badge = document.getElementById('status-badge').getBoundingClientRect();
        return { h: h.top >= 0 && h.bottom <= innerHeight, li: Math.round(li.bottom), vh: innerHeight, badge: badge.height > 0 && badge.bottom <= innerHeight };
      });
      ok(m.h && m.li <= m.vh && m.badge, name + ' ' + theme + ': nächste Schritte + Status im ersten Bildschirm (1. Punkt endet bei ' + m.li + ' von ' + m.vh + ' px)');
      await grundchecks(r, '150 % ' + name + ' ' + theme);
      if (theme === 'light' && name === 'gremien') await r.page.screenshot({ path: path.join(OUT, 'dash-gremien-zoom150.png') });
      if (name === 'gremien' || name === 'registriert') await axe(r.page, 'dashboard 150 % ' + name + ' ' + theme);
      await r.ctx.close();
    }
  }

  // ================= Schulleitung =================
  const SL_INFO = `
    window.__SL = { zustand: 'offen', schulname: 'Gymnasium Musterstadt', ort: 'Köln', bundesland: 'NW', vereinsname: 'Förderverein Gymnasium Musterstadt e. V.',
      angefragt_von: 'Thomas Weber', angefragt_von_funktion: 'vorsitz', angefragt_am: new Date(Date.now() - 864e5).toISOString(), ablauf_am: new Date(Date.now() + 29 * 864e5).toISOString(),
      text_version: 'schulleitung-zustimmung-v2-2026-12-02' };
    window.__STUB = { invoke: window.__INVOKE || 'ok', rpc: {
      fv_schulleitung_info: function (p) { if (p.p_token !== 'TOKEN_abcdefghijklmnopqrstuvwxyz') return { zustand: 'ungueltig' }; return window.__SL; },
      fv_schulleitung_entscheiden: function (p) {
        if (p.p_text_version !== 'schulleitung-zustimmung-v2-2026-12-02') throw new Error('EDUFY:TEXT_VERALTET');
        if (p.p_entscheidung === 'zustimmung' && ['ja','nein','weiss_nicht'].indexOf(p.p_gremien_antwort) === -1) throw new Error('EDUFY:GREMIEN_FEHLT');
        Object.assign(window.__SL, { zustand: p.p_entscheidung === 'zustimmung' ? 'zugestimmt' : 'abgelehnt', entschieden_am: new Date().toISOString(), name: p.p_name, funktion: p.p_funktion,
          gremien_antwort: p.p_gremien_antwort, gremien_details: p.p_gremien_details, schulkanaele_erlaubt: p.p_schulkanaele, entschieden_text_version: p.p_text_version, kenntnis_beteiligung: p.p_kenntnis_beteiligung });
        try { sessionStorage.setItem('__sl', JSON.stringify(window.__SL)); } catch (e) {}
        return { zustand: window.__SL.zustand, verein_status: 'gremien_in_klaerung' };
      },
      fv_schulleitung_widerrufen: function (p) { Object.assign(window.__SL, { zustand: 'widerrufen', widerrufen_am: new Date().toISOString(), widerruf_name: p.p_name }); return { zustand: 'widerrufen' }; }
    } };
    try { var g = sessionStorage.getItem('__sl'); if (g) window.__SL = JSON.parse(g); } catch (e) {}`;
  for (const breite of [390, 1280]) {
    console.log('\n== Schulleitung ' + breite + ' px');
    const r = await neueSeiteFn(browser, breite, SL_INFO);
    const p = r.page;
    await p.goto(BASE + 'schulleitung-zustimmung.html#token=TOKEN_abcdefghijklmnopqrstuvwxyz');
    await p.waitForSelector('#anfrage:not([hidden])');
    ok((await p.evaluate(() => location.hash)) === '', 'Token aus Adresszeile entfernt');
    const t = await p.evaluate(() => document.getElementById('anfrage').textContent);
    ok(t.indexOf('Thomas Weber (Vorsitz)') !== -1, 'Funktion der anfragenden Person');
    ok(t.indexOf('Ihre Pflichten nach dem Schulrecht Ihres Landes bleiben unberührt') !== -1, 'ehrlicher Pflichten-Satz');
    ok(t.indexOf('liegt deren Zustimmung vor oder ich hole sie ein') === -1, 'alte Gremien-Checkbox entfernt');
    ok(t.indexOf('Sie müssen nicht sofort entscheiden. Der Link gilt bis') !== -1, 'Hinweis nicht sofort entscheiden');
    const href = await p.getAttribute('#frage-link', 'href');
    ok(href.indexOf('mailto:hallo@edufy.world?subject=') === 0 && decodeURIComponent(href).indexOf('Förderverein „Förderverein Gymnasium Musterstadt e. V.“') !== -1, 'Rückfrage-mailto mit Betreff/Verein');
    await axe(p, 'schulleitung offen ' + breite);
    // Druckansicht der Anfrage
    await p.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    await p.emulateMedia({ media: 'print' });
    const d1 = await p.evaluate(() => ({ druck: getComputedStyle(document.getElementById('druck')).display, form: document.getElementById('form').getBoundingClientRect().height, text: document.getElementById('druck').textContent }));
    ok(d1.druck === 'block' && d1.form === 0 && d1.text.indexOf('Anfrage zur Zustimmung der Schulleitung') !== -1, 'Druck (beforeprint): nur Erklärung');
    if (breite === 1280) await p.pdf({ path: path.join(OUT, 'schulleitung-anfrage.pdf'), format: 'A4' });
    await p.emulateMedia({ media: 'screen' });
    // Validierung: Zustimmen ohne Gremien-Antwort
    await p.fill('#name', 'Dr. Krüger');
    await p.selectOption('#funktion', 'schulleitung');
    await p.check('#befugnis');
    await p.check('#kenntnis');
    await p.click('#btn-zustimmen');
    ok((await p.textContent('#gremien-err')).indexOf('Weiß ich nicht') !== -1, 'Fehler Gremien-Antwort fehlt');
    ok((await p.evaluate(() => document.activeElement.id)) === 'gremien-nein', 'Fokus auf erster Gremien-Option');
    await p.check('#gremien-ja');
    ok(!(await p.isHidden('#gremien-details')), 'Detailfeld bei Ja sichtbar');
    await p.fill('#gremien-details', 'Schulkonferenz');
    await p.click('#btn-zustimmen');
    await p.waitForSelector('#nachweis:not([hidden])');
    await p.waitForTimeout(100);
    const st = await p.evaluate(() => ({ s: document.getElementById('status').textContent, m: document.getElementById('mail-info').textContent, calls: window.__CALLS }));
    ok(st.s.indexOf('Edufy meldet sich dazu bei Ihnen') !== -1, 'Status zugestimmt mit Gremien-Hinweis');
    const ent = st.calls.find((c) => c.rpc === 'fv_schulleitung_entscheiden');
    ok(ent && ent.params.p_gremien_antwort === 'ja' && ent.params.p_gremien_details === 'Schulkonferenz' && !('p_gremien' in ent.params), 'RPC mit p_gremien_antwort/-details');
    const inv = st.calls.find((c) => c.invoke);
    ok(inv && inv.body.aktion === 'schulleitung_bestaetigung' && inv.body.art === 'entscheidung' && inv.body.token === 'TOKEN_abcdefghijklmnopqrstuvwxyz', 'Bestätigungsmail angestoßen');
    ok(st.m.indexOf('Bestätigung mit dem Inhalt Ihrer Erklärung') !== -1, 'Info Bestätigungsmail');
    await p.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    await p.emulateMedia({ media: 'print' });
    const d2 = await p.evaluate(() => document.getElementById('druck').textContent);
    ok(d2.indexOf('Zustimmungserklärung der Schulleitung') !== -1 && d2.indexOf('Antwort: Ja – Schulkonferenz') !== -1 && d2.indexOf('schulleitung-zustimmung-v2-2026-12-02') !== -1, 'Druck Erklärung mit Antwort und Version');
    if (breite === 1280) await p.pdf({ path: path.join(OUT, 'schulleitung-erklaerung.pdf'), format: 'A4' });
    await p.emulateMedia({ media: 'screen' });
    await axe(p, 'schulleitung zugestimmt ' + breite);
    // Neuladen: Token aus Sitzungsspeicher
    await p.reload();
    await p.waitForSelector('#nachweis:not([hidden])');
    ok((await p.textContent('#status')).indexOf('Sie haben zugestimmt') !== -1, 'Neuladen funktioniert (Sitzungsspeicher)');
    // Widerruf
    await p.fill('#widerruf-name', 'Dr. Krüger');
    await p.click('#btn-widerruf');
    await p.waitForFunction(() => document.getElementById('status').textContent.indexOf('widerrufen') !== -1);
    await p.waitForTimeout(100);
    const w = await p.evaluate(() => window.__CALLS.filter((c) => c.invoke).map((c) => c.body.art));
    ok(w[w.length - 1] === 'widerruf', 'Widerrufsbestätigung angestoßen');
    ok((await p.textContent('#status')).indexOf('Konten der Schülerinnen und Schüler bleiben bestehen') !== -1, 'Widerruf: Konten bleiben');
    if (breite === 390) await p.screenshot({ path: path.join(OUT, 'schulleitung-widerrufen-390.png'), fullPage: true });
    await grundchecks(r, 'schulleitung ' + breite);
    await r.ctx.close();

    // Ablehnen ohne Zusatzangaben + Mail-Fehler
    const r2 = await neueSeiteFn(browser, breite, "window.__INVOKE = 'fehler';" + SL_INFO.replace("bundesland: 'NW'", "bundesland: 'BY'"));
    await r2.page.goto(BASE + 'schulleitung-zustimmung.html#token=TOKEN_abcdefghijklmnopqrstuvwxyz');
    await r2.page.waitForSelector('#anfrage:not([hidden])');
    ok((await r2.page.textContent('#t-land')).indexOf('„Weiß ich nicht“') !== -1, 'Ländertext BY verweist auf „Weiß ich nicht“');
    await r2.page.fill('#name', 'Fr. Huber');
    await r2.page.selectOption('#funktion', 'stellv_schulleitung');
    await r2.page.check('#befugnis');
    await r2.page.click('#btn-ablehnen');
    await r2.page.waitForSelector('#nachweis:not([hidden])');
    await r2.page.waitForFunction(() => !document.getElementById('btn-mail').hidden);
    ok((await r2.page.textContent('#mail-info')).indexOf('noch nicht eingerichtet') !== -1, 'Mailfehler verständlich + Knopf erneut senden');
    ok((await r2.page.textContent('#btn-druck-nachweis')).indexOf('Ablehnung drucken') !== -1, 'Ablehnung drucken');
    await axe(r2.page, 'schulleitung abgelehnt ' + breite);
    await grundchecks(r2, 'schulleitung ablehnen ' + breite);
    await r2.ctx.close();
  }

  // ================= einladung.html =================
  const EINL = `window.__STUB = { rpc: { fv_schueler_einladung_info: function (p) {
      var c = String(p.p_code); return c === 'ACDEFHJK' ? { gueltig: true, school_id: 's1', schulname: 'Gymnasium Musterstadt', ort: 'Köln' } : { gueltig: false }; } } };`;
  for (const breite of [390, 1280]) {
    console.log('\n== Einladung ' + breite + ' px');
    const r = await neueSeiteFn(browser, breite, EINL);
    const p = r.page;
    await p.goto(BASE + 'einladung.html');
    ok(!(await p.isHidden('#code-karte')), 'ohne Code: Eingabe sichtbar');
    const txt = await p.textContent('main');
    ok(txt.indexOf('keine persönlichen Daten') === -1 && txt.indexOf('Persönliche Angaben von dir erhalten sie nur, wenn du selbst Kontakt') !== -1, 'Schülerdaten-Satz nach K-2');
    ok(txt.indexOf('Für Eltern') !== -1 && (await p.getAttribute('#eltern a[href^="datenschutz.html"]', 'href')) === 'datenschutz.html#eltern-freigabe', 'Abschnitt Für Eltern mit Datenschutz-Link');
    // F-015 (4): Eltern-Hinweis zur Beteiligung nur vorbereitet (Kommentar), bis Marcus entschieden hat; nie mit Prozentsatz
    ok(txt.indexOf('Was hat der Förderverein davon') === -1 && txt.indexOf('%') === -1, 'F-015: Eltern-Hinweis zur Beteiligung nicht live, keine Prozentangabe');
    await p.fill('#code-eingabe', 'acde fhj');
    await p.click('#code-form button');
    ok((await p.textContent('#code-eingabe-err')).indexOf('8 Zeichen') !== -1, 'falscher Code: Feldfehler');
    await axe(p, 'einladung ohne Code ' + breite);
    await p.fill('#code-eingabe', 'acde-fhjk');
    await p.click('#code-form button');
    await p.waitForSelector('#schule-badge:not([hidden])');
    ok((await p.getAttribute('#cta-oben', 'href')) === 'registrierung-schueler.html#schule=s1', 'Kurzcode abgetippt → Schule');
    ok(await p.isHidden('#code-karte'), 'gültiger Code: Eingabe ausgeblendet');
    await grundchecks(r, 'einladung ' + breite);
    await r.ctx.close();
    const r2 = await neueSeiteFn(browser, breite, EINL);
    await r2.page.goto(BASE + 'einladung.html#code=ACDE-FHJK');
    await r2.page.waitForSelector('#schule-badge:not([hidden])');
    ok(true, '#code=ACDE-FHJK (mit Bindestrich) akzeptiert');
    await axe(r2.page, 'einladung mit Code ' + breite);
    await r2.page.goto(BASE + 'einladung.html#code=ZZZZZZZZ');
    await r2.page.waitForTimeout(150);
    ok(!(await r2.page.isHidden('#status')) && !(await r2.page.isHidden('#code-karte')), 'ungültiger Code: Hinweis + Eingabe');
    await r2.ctx.close();
  }

  // ================= Einladungs-Annahme =================
  for (const breite of [390, 1280]) {
    console.log('\n== Einladung annehmen ' + breite + ' px');
    const r = await neueSeiteFn(browser, breite, `window.__STUB = { rpc: { fv_einladung_info: { zustand: 'offen', vereinsname: 'FV Musterstadt', schulname: 'Gymnasium Musterstadt', ort: 'Köln', eingeladen_von: 'Thomas', email_maskiert: 'p***@example.org', email: 'petra@example.org', ablauf_am: new Date(Date.now() + 10 * 864e5).toISOString() } } };`);
    const p = r.page;
    await p.goto(BASE + 'foerderverein-bestaetigung.html#einladung=TOKEN_abcdefghijklmnopqrstuvwxyz');
    await p.waitForSelector('#einladung:not([hidden])');
    const m = await p.evaluate(() => ({ v: document.getElementById('ei-mail').value, ro: document.getElementById('ei-mail').readOnly, hint: !document.getElementById('ei-mail-hint').hidden, zw: document.getElementById('ei-zweite-mail').textContent }));
    ok(m.v === 'petra@example.org' && m.ro && m.hint, 'Adresse vorausgefüllt, schreibgeschützt');
    ok(m.zw.indexOf('noch eine kurze E-Mail') !== -1, 'Hinweis zweite Mail vor dem Absenden');
    await p.fill('#ei-vorname', 'Petra'); await p.fill('#ei-nachname', 'Schmidt');
    await p.selectOption('#ei-funktion', 'kassenwart'); await p.fill('#ei-passwort', 'geheim123'); await p.check('#ei-vertretung');
    await p.click('#btn-einladung');
    await p.waitForTimeout(200);
    const su = await p.evaluate(() => window.__CALLS.find((c) => c.signUp));
    ok(su && su.signUp.email === 'petra@example.org', 'signUp mit eingeladener Adresse');
    ok((await p.textContent('#status')).indexOf('zweite, kurze E-Mail') !== -1, 'Status erklärt zweite Mail');
    await axe(p, 'einladung annehmen ' + breite);
    await grundchecks(r, 'einladung annehmen ' + breite);
    await r.ctx.close();
  }

  await browser.close();
  await server.close();
  process.exit(P.ende('Förderverein F-014'));
})().catch((e) => { console.error(e); process.exit(2); });
