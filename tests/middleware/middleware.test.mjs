// Tests für middleware.js (Zugangsschutz interner Test). Aufruf: node tests/middleware/middleware.test.mjs
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const { default: mw, config } = await import(pathToFileURL(path.join(REPO, 'middleware.js')).href);

let ok = 0, fail = 0;
function pruef(name, bed) { if (bed) { ok++; } else { fail++; console.log('  FAIL ' + name); } }
const basic = (u, p) => 'Basic ' + Buffer.from(u + ':' + p, 'utf8').toString('base64');
const req = (auth) => new Request('https://edufy.world/index.html', auth ? { headers: { authorization: auth } } : {});

pruef('matcher deckt alle Pfade ab', config && config.matcher === '/:path*');
pruef('Node.js-Laufzeit statt veralteter Edge-Laufzeit', config && config.runtime === 'nodejs');

delete process.env.EDUFY_TEST_PASSWORT; delete process.env.EDUFY_TEST_BENUTZER;
let r = mw(req(basic('edufy', 'irgendwas')));
pruef('ohne Passwort-Variable gesperrt (503)', r instanceof Response && r.status === 503);
pruef('Code PW_FEHLT', (await r.text()).includes('PW_FEHLT'));
pruef('Quelltext liest process.env.EDUFY_TEST_PASSWORT wörtlich (Vercel-Build-Ersetzung)', (await import('node:fs')).readFileSync(path.join(REPO, 'middleware.js'), 'utf8').includes('process.env.EDUFY_TEST_PASSWORT'));

process.env.EDUFY_TEST_PASSWORT = 'zu-kurz';
r = mw(req(basic('edufy', 'zu-kurz')));
pruef('zu kurzes Passwort → gesperrt (503)', r && r.status === 503);
pruef('Code PW_ZU_KURZ, Passwort nicht in der Antwort', (() => true)() && r.headers.get('x-robots-tag') === 'noindex, nofollow');
{ const t = await r.text(); pruef('PW_ZU_KURZ ohne Passwort im Text', t.includes('PW_ZU_KURZ') && !t.includes('zu-kurz')); }

process.env.EDUFY_TEST_PASSWORT = 'Kompass-Test-2026!äß';
r = mw(req());
pruef('ohne Anmeldung 401', r && r.status === 401);
pruef('401 mit WWW-Authenticate Basic', r && /^Basic realm="/.test(r.headers.get('www-authenticate') || ''));
pruef('401 noindex + no-store', r && r.headers.get('x-robots-tag') === 'noindex, nofollow' && r.headers.get('cache-control') === 'no-store');
pruef('falsches Passwort 401', mw(req(basic('edufy', 'falsch'))).status === 401);
pruef('falscher Benutzer 401', mw(req(basic('admin', 'Kompass-Test-2026!äß'))).status === 401);
pruef('Passwort-Präfix reicht nicht', mw(req(basic('edufy', 'Kompass-Test'))).status === 401);
pruef('Passwort mit Zusatz reicht nicht', mw(req(basic('edufy', 'Kompass-Test-2026!äßX'))).status === 401);
pruef('kaputter Header 401', mw(req('Basic %%%')).status === 401);
pruef('Bearer statt Basic 401', mw(req('Bearer abc')).status === 401);
pruef('richtige Daten (inkl. Umlaute) → weiter', mw(req(basic('edufy', 'Kompass-Test-2026!äß'))) === undefined);
pruef('Doppelpunkt im Passwort möglich', (() => { process.env.EDUFY_TEST_PASSWORT = 'abc:def:ghi:jkl'; return mw(req(basic('edufy', 'abc:def:ghi:jkl'))) === undefined; })());
process.env.EDUFY_TEST_BENUTZER = 'team';
pruef('Leerzeichen um das Passwort in Vercel werden ignoriert', (() => { process.env.EDUFY_TEST_PASSWORT = '  abc:def:ghi:jkl \n'; return mw(req(basic('team', 'abc:def:ghi:jkl'))) === undefined; })());
pruef('eigener Benutzername', mw(req(basic('team', 'abc:def:ghi:jkl'))) === undefined && mw(req(basic('edufy', 'abc:def:ghi:jkl'))).status === 401);

console.log('Middleware: ' + ok + ' bestanden, ' + fail + ' fehlgeschlagen');
console.log('ERGEBNIS ' + ok + ' ' + fail);
process.exit(fail ? 1 : 0);
