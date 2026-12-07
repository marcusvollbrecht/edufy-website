// Gemeinsame Hilfen für die Playwright-Tests (Node, CommonJS).
// - mod(name): Modul aus tests/e2e/node_modules, sonst aus dem globalen npm-Verzeichnis (z. B. playwright)
// - startServer(): statischer Server für das Repo (kein Build) im festen Port-Bereich der Testdatei
//   (lib/ports.json, Basis EDUFY_TEST_PORT = 18900), bei belegtem Port der nächste freie im Bereich
// - Pruefer: ok()/ende() mit einheitlicher Ausgabe "ERGEBNIS <bestanden> <fehlgeschlagen>"
// - axeQuelle(): axe-core (optional; fehlt es, werden Barrierefreiheitsprüfungen übersprungen)
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const os = require('os');
const { execSync } = require('child_process');

const REPO = path.resolve(__dirname, '..', '..', '..');
const E2E = path.resolve(__dirname, '..');

let globalRoot = null;
function npmGlobalRoot() {
  if (globalRoot !== null) return globalRoot;
  try { globalRoot = execSync('npm root -g', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch (e) { globalRoot = ''; }
  return globalRoot;
}
function mod(name, optional) {
  const orte = [path.join(E2E, 'node_modules'), process.env.EDUFY_TEST_NODE_MODULES, npmGlobalRoot()].filter(Boolean);
  for (const o of orte) {
    try { return require(require.resolve(name, { paths: [o] })); } catch (e) { /* weiter */ }
  }
  try { return require(name); } catch (e) { /* weiter */ }
  if (optional) return null;
  throw new Error('Modul "' + name + '" nicht gefunden. Installieren: (cd tests/e2e && npm install) bzw. npm i -g ' + name);
}
function modPfad(name, datei) {
  const orte = [path.join(E2E, 'node_modules'), process.env.EDUFY_TEST_NODE_MODULES, npmGlobalRoot()].filter(Boolean);
  for (const o of orte) {
    const p = path.join(o, name, datei);
    if (fs.existsSync(p)) return p;
  }
  return null;
}

const TYPEN = { html: 'text/html; charset=utf-8', js: 'application/javascript; charset=utf-8', mjs: 'application/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8', json: 'application/json; charset=utf-8', svg: 'image/svg+xml', woff2: 'font/woff2', woff: 'font/woff',
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', ico: 'image/x-icon', txt: 'text/plain; charset=utf-8', xml: 'application/xml', pdf: 'application/pdf' };

// Port-Bereich der aufrufenden Testdatei aus lib/ports.json (feste, eindeutige Blöcke à 10 Ports).
function portBereich() {
  const tab = JSON.parse(fs.readFileSync(path.join(__dirname, 'ports.json'), 'utf8'));
  const name = path.basename(process.argv[1] || '').replace(/\.test\.(js|py)$/, '');
  if (!(name in tab) || name.startsWith('_')) throw new Error('Kein Port-Bereich für "' + name + '" – in tests/e2e/lib/ports.json eintragen');
  return Number(process.env.EDUFY_TEST_PORT || 18900) + 10 * tab[name];
}

// Statischer Server für das Repo-Verzeichnis auf dem ersten freien Port des eigenen Bereichs
// (Argument früherer Versionen wird ignoriert – die Zuordnung steht nur noch in lib/ports.json).
async function startServer() {
  const start = portBereich();
  let letzter = null;
  for (let port = start; port < start + 10; port++) {
    try { return await serverAuf(port); } catch (e) { letzter = e; if (e.code !== 'EADDRINUSE') break; }
  }
  throw new Error('Ports ' + start + '–' + (start + 9) + ' belegt? EDUFY_TEST_PORT setzen. ' + (letzter && letzter.message));
}
const LEERE_KONFIG = "window.EDUFY_SUPABASE = { url: '', anonKey: '' };\n";
function serverAuf(port) {
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    // Tests nie gegen das echte Supabase-Projekt: Konfiguration immer leer ausliefern.
    // Tests mit Supabase-Stub ersetzen die Datei per page.route (hat Vorrang vor dem Server).
    if (p === '/js/supabase-config.js') {
      res.writeHead(200, { 'content-type': TYPEN.js, 'cache-control': 'no-store' });
      return res.end(LEERE_KONFIG);
    }
    const datei = path.join(REPO, path.normalize(p).replace(/^([/\\])+/, ''));
    if (!datei.startsWith(REPO + path.sep)) { res.writeHead(403); return res.end(); }
    fs.readFile(datei, (err, buf) => {
      if (err) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end('404'); }
      res.writeHead(200, { 'content-type': TYPEN[path.extname(datei).slice(1).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
      res.end(buf);
    });
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => resolve({ base: 'http://127.0.0.1:' + port + '/', port, close: () => new Promise((r) => server.close(r)) }));
  });
}

function pruefer() {
  const st = { ok: 0, fail: 0, fehlerListe: [] };
  st.ok_ = function (b, msg) {
    if (b) { st.ok++; if (process.env.EDUFY_TEST_VERBOSE) console.log('  ok   ' + msg); }
    else { st.fail++; st.fehlerListe.push(msg); console.log('  FAIL ' + msg); }
  };
  st.ende = function (titel) {
    console.log((titel || 'E2E') + ': ' + st.ok + ' bestanden, ' + st.fail + ' fehlgeschlagen');
    console.log('ERGEBNIS ' + st.ok + ' ' + st.fail);
    return st.fail ? 1 : 0;
  };
  return st;
}

function axeQuelle() {
  const p = modPfad('axe-core', 'axe.min.js');
  return p ? fs.readFileSync(p, 'utf8') : null;
}

function stub(name) { return fs.readFileSync(path.join(E2E, 'stubs', name), 'utf8'); }

// Ausgabeverzeichnis für Screenshots/PDFs (nicht im Repo)
function shotDir(name) {
  const d = path.join(process.env.EDUFY_TEST_SHOTS || path.join(os.tmpdir(), 'edufy-e2e-shots'), name);
  fs.mkdirSync(d, { recursive: true });
  return d;
}

module.exports = { REPO, E2E, mod, modPfad, startServer, portBereich, pruefer, axeQuelle, stub, shotDir };
