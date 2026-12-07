// S-019: Prüft data/arbeitsmarkt.json und data/arbeitsmarkt-zuordnung.json gegen die Schemas
// docs/content/arbeitsmarkt.schema.json und docs/content/arbeitsmarkt-zuordnung.schema.json
// (kleiner eingebauter Validator für die genutzte JSON-Schema-Teilmenge, keine Abhängigkeiten)
// und gegen die fachlichen Regeln aus A-001 (Abschnitte 3.2, 4.2, 4.3, 5.3) und den Entscheidungen 2026-12-07:
//   - Ids nur aus data/berufe.json, Zuordnung vollständig und eindeutig, „zu prüfen“-Vermerk solange ungeprüft
//   - status keine_daten ⇔ berufe leer; Regionen nur Bund und Länder (Start Bund + Land, E-6)
//   - Werte: Region bekannt, je Region höchstens ein Eintrag, freigegeben nur geprüft und mit durch/am,
//     Kategorie = eigene Berechnung (Kennzeichnung), BA-Quelle mit Zitierhinweis „© Statistik der Bundesagentur für Arbeit“,
//     Kategorie passt zu Relation/Fallzahl (Schwellen 1,10 / 0,90 / 20 Stellen, E-3), KldB-Codes aus der Zuordnung
//   - Historie nur anhängen (Vergleich mit dem letzten Commit, falls git verfügbar)
// Außerdem Selbsttest: ein vollständiger Testdatensatz (nur hier im Test, keine echten Zahlen) muss bestehen,
// gezielt kaputte Varianten müssen scheitern.
// Aufruf: node tests/daten/arbeitsmarkt_schema.test.js   Ausgabe: „ERGEBNIS <bestanden> <fehlgeschlagen>“
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const REPO = path.resolve(__dirname, '..', '..');
const lies = (p) => JSON.parse(fs.readFileSync(path.join(REPO, p), 'utf8'));
const SCHEMAS = {
  'arbeitsmarkt.schema.json': lies('docs/content/arbeitsmarkt.schema.json'),
  'arbeitsmarkt-zuordnung.schema.json': lies('docs/content/arbeitsmarkt-zuordnung.schema.json')
};

let bestanden = 0, fehlgeschlagen = 0;
function ok(b, msg) {
  if (b) { bestanden++; if (process.env.EDUFY_TEST_VERBOSE) console.log('  ok   ' + msg); }
  else { fehlgeschlagen++; console.log('  FAIL ' + msg); }
}

// ---------- Mini-Validator (type, enum, required, properties, additionalProperties, items, minItems,
// pattern, minLength, maxLength, minimum, format date/uri, $ref lokal und dateiübergreifend) ----------
const DATUM = /^\d{4}-\d{2}-\d{2}$/;
function typOk(v, t) {
  switch (t) {
    case 'null': return v === null;
    case 'string': return typeof v === 'string';
    case 'boolean': return typeof v === 'boolean';
    case 'number': return typeof v === 'number' && isFinite(v);
    case 'integer': return Number.isInteger(v);
    case 'array': return Array.isArray(v);
    case 'object': return v !== null && typeof v === 'object' && !Array.isArray(v);
    default: throw new Error('Typ nicht unterstützt: ' + t);
  }
}
function aufloesen(ref, datei) {
  const [f, frag] = ref.split('#');
  const name = f || datei;
  let s = SCHEMAS[name];
  if (!s) throw new Error('Schema nicht gefunden: ' + ref);
  for (const teil of (frag || '').split('/').filter(Boolean)) s = s[teil];
  if (!s) throw new Error('Ref nicht gefunden: ' + ref);
  return { s, datei: name };
}
function validiere(v, schema, datei, pfad, fehler) {
  if (schema.$ref) { const r = aufloesen(schema.$ref, datei); return validiere(v, r.s, r.datei, pfad, fehler); }
  if (schema.type) {
    const typen = [].concat(schema.type);
    if (!typen.some((t) => typOk(v, t))) { fehler.push(pfad + ': Typ ' + typen.join('|') + ' erwartet'); return; }
  }
  if (schema.enum && !schema.enum.some((e) => e === v)) { fehler.push(pfad + ': Wert ' + JSON.stringify(v) + ' nicht erlaubt'); return; }
  if (typeof v === 'string') {
    if (schema.pattern && !new RegExp(schema.pattern).test(v)) fehler.push(pfad + ': passt nicht zu ' + schema.pattern);
    if (schema.minLength !== undefined && v.length < schema.minLength) fehler.push(pfad + ': zu kurz');
    if (schema.maxLength !== undefined && v.length > schema.maxLength) fehler.push(pfad + ': länger als ' + schema.maxLength);
    if (schema.format === 'date' && !(DATUM.test(v) && !isNaN(Date.parse(v + 'T00:00:00Z')))) fehler.push(pfad + ': kein Datum JJJJ-MM-TT');
    if (schema.format === 'uri') { try { const u = new URL(v); if (u.protocol !== 'https:') fehler.push(pfad + ': nur https'); } catch (e) { fehler.push(pfad + ': keine URL'); } }
  }
  if (typeof v === 'number' && schema.minimum !== undefined && v < schema.minimum) fehler.push(pfad + ': kleiner als ' + schema.minimum);
  if (Array.isArray(v)) {
    if (schema.minItems !== undefined && v.length < schema.minItems) fehler.push(pfad + ': mindestens ' + schema.minItems + ' Einträge');
    if (schema.items) v.forEach((x, i) => validiere(x, schema.items, datei, pfad + '[' + i + ']', fehler));
  }
  if (typOk(v, 'object')) {
    (schema.required || []).forEach((k) => { if (!(k in v)) fehler.push(pfad + ': Pflichtfeld ' + k + ' fehlt'); });
    const props = schema.properties || {};
    Object.keys(v).forEach((k) => {
      if (props[k]) validiere(v[k], props[k], datei, pfad + '.' + k, fehler);
      else if (schema.additionalProperties === false) fehler.push(pfad + ': unbekanntes Feld ' + k);
    });
  }
}

// ---------- Fachliche Regeln ----------
const BERUFE_IDS = lies('data/berufe.json').berufe.map((b) => b.id);
const BA = 'Bundesagentur für Arbeit';
const BA_ZITAT = '© Statistik der Bundesagentur für Arbeit';
const KATEGORIEN_RECHNUNG = ['viele_plaetze', 'ausgeglichen', 'viele_bewerber'];
const MERKMAL_WERTE = {
  'engpass.status': ['engpass', 'beobachtung', 'kein_engpass', 'nicht_bewertet'],
  'ausbildungsmarkt.kategorie': ['viele_plaetze', 'ausgeglichen', 'viele_bewerber', 'zu_wenig_daten']
};
// Schwellen E-3 (Marcus 2026-12-07 „wie empfohlen“): ≥ 1,10 viele Plätze, 0,90 bis < 1,10 ausgeglichen, < 0,90 viele Bewerber,
// unter 20 gemeldeten Stellen zu wenige Daten
function erwarteteKategorie(am) {
  if (Number.isInteger(am.gemeldete_stellen) && am.gemeldete_stellen < 20) return 'zu_wenig_daten';
  const r = am.stellen_je_bewerber;
  if (typeof r !== 'number') return null;
  return r >= 1.10 ? 'viele_plaetze' : (r >= 0.90 ? 'ausgeglichen' : 'viele_bewerber');
}

function pruefeZuordnung(z) {
  const f = [];
  validiere(z, SCHEMAS['arbeitsmarkt-zuordnung.schema.json'], 'arbeitsmarkt-zuordnung.schema.json', 'zuordnung', f);
  if (f.length) return f;
  const ids = z.zuordnung.map((e) => e.id);
  ids.forEach((id, i) => {
    if (BERUFE_IDS.indexOf(id) === -1) f.push('zuordnung[' + i + ']: id ' + id + ' fehlt in data/berufe.json');
    if (ids.indexOf(id) !== i) f.push('zuordnung[' + i + ']: id ' + id + ' doppelt');
  });
  BERUFE_IDS.forEach((id) => { if (ids.indexOf(id) === -1) f.push('Beruf ' + id + ' fehlt in der Zuordnung'); });
  z.zuordnung.forEach((e, i) => {
    const p = 'zuordnung[' + i + '] (' + e.id + ')';
    if (e.geprueft === true && !e.geprueft_am) f.push(p + ': geprueft ohne geprueft_am');
    if (e.geprueft !== true && e.hinweis.indexOf('zu prüfen') === -1) f.push(p + ': ungeprüft ohne Vermerk „zu prüfen“');
    if (e.zustaendige_stelle.indexOf('keine') !== -1 && e.zustaendige_stelle.length > 1) f.push(p + ': „keine“ zusammen mit einer Stelle');
    if (new Set(e.zustaendige_stelle).size !== e.zustaendige_stelle.length) f.push(p + ': zuständige Stelle doppelt');
    e.kldb2010.forEach((k) => { if (e.kldb2010_berufsgruppe.indexOf(k.slice(0, 3)) === -1) f.push(p + ': KldB ' + k + ' passt nicht zur Berufsgruppe'); });
  });
  return f;
}

function pruefeWerte(a, zuordnung, vorher) {
  const f = [];
  validiere(a, SCHEMAS['arbeitsmarkt.schema.json'], 'arbeitsmarkt.schema.json', 'arbeitsmarkt', f);
  if (f.length) return f;
  if (a.status === 'keine_daten' && a.berufe.length) f.push('status keine_daten, aber berufe nicht leer');
  if (a.status === 'daten' && !a.berufe.length) f.push('status daten, aber berufe leer');
  const regionen = {};
  a.regionen.forEach((r, i) => {
    if (regionen[r.schluessel]) f.push('regionen[' + i + ']: Schlüssel ' + r.schluessel + ' doppelt');
    regionen[r.schluessel] = r;
    if (r.typ === 'agenturbezirk') f.push('regionen[' + i + ']: Agenturbezirke erst in Stufe 2 (Entscheidung E-6: Start Bund + Land)');
    if (r.typ === 'bund' && r.schluessel !== 'DE') f.push('regionen[' + i + ']: Bund hat den Schlüssel DE');
    if (r.typ === 'land' && !/^(0[1-9]|1[0-6])$/.test(r.schluessel)) f.push('regionen[' + i + ']: Länderschlüssel 01–16');
    if (r.typ === 'land' && r.uebergeordnet !== 'DE') f.push('regionen[' + i + ']: Land braucht uebergeordnet DE');
  });
  if (!regionen.DE) f.push('Region DE (Bund) fehlt');
  const zu = {};
  (zuordnung && zuordnung.zuordnung || []).forEach((e) => { zu[e.id] = e; });
  const ids = a.berufe.map((b) => b.id);
  a.berufe.forEach((b, i) => {
    const p = 'berufe[' + i + '] (' + b.id + ')';
    if (BERUFE_IDS.indexOf(b.id) === -1) f.push(p + ': id fehlt in data/berufe.json');
    if (ids.indexOf(b.id) !== i) f.push(p + ': id doppelt');
    const z = zu[b.id];
    if (!z) f.push(p + ': keine Zuordnung');
    else b.kldb2010.forEach((k) => { if (z.kldb2010.indexOf(k) === -1) f.push(p + ': KldB ' + k + ' nicht in der Zuordnung – erst Zuordnung aktualisieren'); });
    const gesehen = {};
    b.werte.forEach((w, j) => {
      const q = p + '.werte[' + j + ']';
      if (!regionen[w.region]) f.push(q + ': Region ' + w.region + ' nicht in regionen');
      if (gesehen[w.region]) f.push(q + ': Region ' + w.region + ' doppelt');
      gesehen[w.region] = true;
      if (!w.ausbildungsmarkt && !w.engpass) f.push(q + ': weder ausbildungsmarkt noch engpass');
      if (w.freigabe.status === 'freigegeben') {
        if (w.geprueft !== true) f.push(q + ': freigegeben, aber nicht geprüft');
        if (!w.geprueft_am) f.push(q + ': freigegeben ohne geprueft_am');
        if (!w.freigabe.durch || !w.freigabe.am) f.push(q + ': freigegeben ohne durch/am');
      }
      if (w.quelle.herausgeber.indexOf(BA) !== -1 && (w.quelle.zitierhinweis || '').indexOf(BA_ZITAT) === -1) {
        f.push(q + ': BA-Quelle ohne Zitierhinweis „' + BA_ZITAT + '“');
      }
      const am = w.ausbildungsmarkt;
      if (am) {
        if (KATEGORIEN_RECHNUNG.indexOf(am.kategorie) !== -1 && w.eigene_berechnung !== true) f.push(q + ': Kategorie ist eine eigene Berechnung → eigene_berechnung true');
        if (typeof am.stellen_je_bewerber === 'number' && w.eigene_berechnung !== true) f.push(q + ': Relation ist eine eigene Berechnung → eigene_berechnung true');
        if (Number.isInteger(am.gemeldete_stellen) && Number.isInteger(am.gemeldete_bewerber) && am.gemeldete_bewerber > 0 && typeof am.stellen_je_bewerber === 'number') {
          const r = am.gemeldete_stellen / am.gemeldete_bewerber;
          if (Math.abs(r - am.stellen_je_bewerber) > 0.01) f.push(q + ': stellen_je_bewerber passt nicht zu Stellen/Bewerber (' + r.toFixed(2) + ')');
        }
        if (Number.isInteger(am.unbesetzte_stellen) && Number.isInteger(am.gemeldete_stellen) && am.unbesetzte_stellen > am.gemeldete_stellen) f.push(q + ': mehr unbesetzte als gemeldete Stellen');
        if (Number.isInteger(am.unversorgte_bewerber) && Number.isInteger(am.gemeldete_bewerber) && am.unversorgte_bewerber > am.gemeldete_bewerber) f.push(q + ': mehr unversorgte als gemeldete Bewerber');
        const erw = erwarteteKategorie(am);
        if (erw && erw !== am.kategorie) f.push(q + ': Kategorie ' + am.kategorie + ', nach den Schwellen (E-3) erwartet ' + erw);
      }
    });
    (b.historie || []).forEach((h, j) => {
      const q = p + '.historie[' + j + ']';
      if (!regionen[h.region]) f.push(q + ': Region ' + h.region + ' unbekannt');
      const erlaubt = MERKMAL_WERTE[h.merkmal];
      if (erlaubt.indexOf(h.alt) === -1 || erlaubt.indexOf(h.neu) === -1) f.push(q + ': alt/neu passen nicht zu ' + h.merkmal);
      if (h.alt === h.neu) f.push(q + ': alt = neu (Historie nur bei Wechsel)');
    });
  });
  // Historie nur anhängen: jeder frühere Eintrag muss unverändert erhalten bleiben
  if (vorher && Array.isArray(vorher.berufe)) {
    vorher.berufe.forEach((alt) => {
      const neu = a.berufe.filter((b) => b.id === alt.id)[0];
      (alt.historie || []).forEach((h) => {
        const s = JSON.stringify(h);
        if (!neu || !(neu.historie || []).some((x) => JSON.stringify(x) === s)) f.push('Historie von ' + alt.id + ' wurde verändert oder gelöscht (nur anhängen): ' + s);
      });
    });
  }
  return f;
}

function ausGit(datei) {
  try { return JSON.parse(execFileSync('git', ['-C', REPO, 'show', 'HEAD:' + datei], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })); }
  catch (e) { return null; }
}

// ---------- 1) echte Dateien ----------
const zuordnung = lies('data/arbeitsmarkt-zuordnung.json');
const werte = lies('data/arbeitsmarkt.json');
let f = pruefeZuordnung(zuordnung);
ok(f.length === 0, 'data/arbeitsmarkt-zuordnung.json gültig ' + f.slice(0, 10).join('; '));
ok(zuordnung.zuordnung.length === BERUFE_IDS.length, 'Zuordnung deckt alle ' + BERUFE_IDS.length + ' Berufe ab');
f = pruefeWerte(werte, zuordnung, ausGit('data/arbeitsmarkt.json'));
ok(f.length === 0, 'data/arbeitsmarkt.json gültig ' + f.slice(0, 10).join('; '));
ok(werte.regionen.filter((r) => r.typ === 'land').length === 16, 'Regionen: alle 16 Länder vorhanden');
// Solange keine Werte vorliegen: keine Zahlen in der Datei (keine erfundenen Zahlen)
if (werte.status === 'keine_daten') ok(werte.berufe.length === 0, 'keine_daten: keine Werte in der Datei');

// ---------- 2) Selbsttest mit Testdatensatz (nur hier, keine echten Daten) ----------
const BA_QUELLE = { titel: 'Testprodukt', herausgeber: 'Statistik der Bundesagentur für Arbeit', url: 'https://statistik.arbeitsagentur.de/', stand: '2099-09-30', abgerufen_am: '2099-11-02', lizenz: 'Impressum BA-Statistik', zitierhinweis: BA_ZITAT };
function testdaten() {
  return {
    stand: '2099-11-02', status: 'daten', quellen: [BA_QUELLE],
    regionen: [{ schluessel: 'DE', typ: 'bund', name: 'Deutschland', uebergeordnet: null }, { schluessel: '09', typ: 'land', name: 'Bayern', uebergeordnet: 'DE' }],
    berufe: [{
      id: 'friseur', kldb2010: ['82312'], gilt_fuer_berufsgruppe: null,
      werte: [
        { region: 'DE', ausbildungsmarkt: { berichtsjahr: '2098/99', stichtag: '2099-09-30', gemeldete_stellen: 200, unbesetzte_stellen: 50, gemeldete_bewerber: 100, unversorgte_bewerber: 10, stellen_je_bewerber: 2, kategorie: 'viele_plaetze' },
          engpass: { analysejahr: 2099, anforderungsniveau: 'fachkraft', status: 'engpass', mittelwert: null },
          quelle: BA_QUELLE, eigene_berechnung: true, geprueft: true, geprueft_am: '2099-11-02', freigabe: { status: 'freigegeben', durch: 'PM', am: '2099-11-03' } },
        { region: '09', ausbildungsmarkt: { gemeldete_stellen: 10, kategorie: 'zu_wenig_daten' }, engpass: null,
          quelle: BA_QUELLE, eigene_berechnung: true, geprueft: false, freigabe: { status: 'entwurf', durch: null, am: null } }
      ],
      historie: [{ datum: '2099-11-03', region: 'DE', merkmal: 'ausbildungsmarkt.kategorie', alt: 'ausgeglichen', neu: 'viele_plaetze', quelle_neu: BA_QUELLE, grund: 'neue_daten', freigabe_durch: 'Marcus' }]
    }]
  };
}
f = pruefeWerte(testdaten(), zuordnung, null);
ok(f.length === 0, 'Selbsttest: vollständiger Testdatensatz besteht ' + f.join('; '));
const KAPUTT = [
  ['unbekanntes Feld', (d) => { d.berufe[0].werte[0].prozent = 5; }],
  ['falsche Kategorie', (d) => { d.berufe[0].werte[0].ausbildungsmarkt.kategorie = 'super'; }],
  ['Kategorie passt nicht zu den Schwellen', (d) => { d.berufe[0].werte[0].ausbildungsmarkt.kategorie = 'viele_bewerber'; }],
  ['Relation falsch berechnet', (d) => { d.berufe[0].werte[0].ausbildungsmarkt.stellen_je_bewerber = 1.5; }],
  ['unter 20 Stellen ohne zu_wenig_daten', (d) => { d.berufe[0].werte[1].ausbildungsmarkt.kategorie = 'ausgeglichen'; }],
  ['eigene Berechnung nicht gekennzeichnet', (d) => { d.berufe[0].werte[0].eigene_berechnung = false; }],
  ['BA-Quelle ohne Zitierhinweis', (d) => { d.berufe[0].werte[0].quelle = Object.assign({}, BA_QUELLE, { zitierhinweis: 'BA' }); }],
  ['freigegeben ohne Prüfung', (d) => { d.berufe[0].werte[0].geprueft = false; }],
  ['freigegeben ohne durch', (d) => { d.berufe[0].werte[0].freigabe.durch = null; }],
  ['unbekannte Region', (d) => { d.berufe[0].werte[1].region = '17'; }],
  ['Region doppelt', (d) => { d.berufe[0].werte[1].region = 'DE'; }],
  ['Agenturbezirk (erst Stufe 2)', (d) => { d.regionen.push({ schluessel: '123', typ: 'agenturbezirk', name: 'Test', uebergeordnet: '09' }); }],
  ['unbekannte Beruf-id', (d) => { d.berufe[0].id = 'gibt-es-nicht'; }],
  ['KldB nicht in der Zuordnung', (d) => { d.berufe[0].kldb2010 = ['99999']; }],
  ['KldB kein 5-Steller', (d) => { d.berufe[0].kldb2010 = ['823']; }],
  ['status keine_daten mit Werten', (d) => { d.status = 'keine_daten'; }],
  ['Datum ungültig', (d) => { d.stand = '07.12.2026'; }],
  ['Quelle ohne https', (d) => { d.berufe[0].werte[0].quelle = Object.assign({}, BA_QUELLE, { url: 'http://statistik.arbeitsagentur.de/' }); }],
  ['Historie alt = neu', (d) => { d.berufe[0].historie[0].alt = 'viele_plaetze'; }],
  ['Historie mit falschem Merkmalswert', (d) => { d.berufe[0].historie[0].neu = 'engpass'; }]
];
KAPUTT.forEach(([name, kaputt]) => {
  const d = testdaten(); kaputt(d);
  ok(pruefeWerte(d, zuordnung, null).length > 0, 'Selbsttest: „' + name + '“ wird erkannt');
});
const geloescht = testdaten(); const vorher = testdaten(); geloescht.berufe[0].historie = [];
ok(pruefeWerte(geloescht, zuordnung, vorher).some((x) => x.indexOf('nur anhängen') !== -1), 'Selbsttest: gelöschter Historieneintrag wird erkannt');
const angehaengt = testdaten(); angehaengt.berufe[0].historie.push({ datum: '2100-11-03', region: 'DE', merkmal: 'engpass.status', alt: 'engpass', neu: 'beobachtung', quelle_neu: BA_QUELLE, grund: 'neue_daten', freigabe_durch: 'Marcus' });
ok(pruefeWerte(angehaengt, zuordnung, vorher).length === 0, 'Selbsttest: angehängter Historieneintrag ist erlaubt');
const ZU_KAPUTT = [
  ['Beruf fehlt', (z) => { z.zuordnung.pop(); }],
  ['ungeprüft ohne Vermerk', (z) => { z.zuordnung[0].hinweis = 'ok'; }],
  ['unbekannte Stelle', (z) => { z.zuordnung[0].zustaendige_stelle = ['kammer']; }],
  ['keine + IHK', (z) => { z.zuordnung[0].zustaendige_stelle = ['keine', 'ihk']; }],
  ['KldB passt nicht zur Gruppe', (z) => { z.zuordnung[0].kldb2010 = ['11102']; }],
  ['geprüft ohne Datum', (z) => { z.zuordnung[0].geprueft = true; z.zuordnung[0].geprueft_am = null; }]
];
ZU_KAPUTT.forEach(([name, kaputt]) => {
  const z = JSON.parse(JSON.stringify(zuordnung)); kaputt(z);
  ok(pruefeZuordnung(z).length > 0, 'Selbsttest Zuordnung: „' + name + '“ wird erkannt');
});

console.log('Arbeitsmarkt-Daten (S-019): ' + bestanden + ' bestanden, ' + fehlgeschlagen + ' fehlgeschlagen');
console.log('ERGEBNIS ' + bestanden + ' ' + fehlgeschlagen);
process.exit(fehlgeschlagen ? 1 : 0);
