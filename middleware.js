// Edufy – Zugangsschutz für den internen Test (Vercel Routing Middleware, läuft vor jeder Anfrage).
//
// Bis zur GmbH-Gründung darf die Website nicht öffentlich erreichbar sein (CLAUDE.md, Entscheidung Runde 2).
// Jede Seite und jede Datei verlangt deshalb Benutzername + Passwort (HTTP Basic Auth über HTTPS).
//
// Zugangsdaten stehen NICHT im Code, sondern in Vercel → Project → Settings → Environment Variables:
//   EDUFY_TEST_PASSWORT  (Pflicht, mind. 12 Zeichen)  – fehlt es, ist die Seite komplett gesperrt (503)
//   EDUFY_TEST_BENUTZER  (optional, Standard "edufy")
// Beim öffentlichen Start (Phase B, docs/SETUP-CHECKLISTE.md) diese Datei löschen.

// runtime 'nodejs': Vercel hat die Edge-Laufzeit für Middleware als veraltet markiert (Build-Warnung 2026-12-07).
export const config = { matcher: '/:path*', runtime: 'nodejs' };

const REALM = 'Edufy interner Test'; // nur ASCII (HTTP-Header)

function gleich(a, b) {
  // Vergleich mit konstanter Laufzeit (kein frühes Abbrechen beim ersten abweichenden Zeichen)
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  let diff = a.length ^ b.length;
  for (let i = 0; i < b.length; i++) diff |= (a.charCodeAt(i % (a.length || 1)) || 0) ^ b.charCodeAt(i);
  return diff === 0;
}

function zugangsdaten(header) {
  if (!header || header.slice(0, 6).toLowerCase() !== 'basic ') return null;
  let klar;
  try {
    const bytes = Uint8Array.from(atob(header.slice(6).trim()), (c) => c.charCodeAt(0));
    klar = new TextDecoder().decode(bytes);
  } catch (e) {
    return null;
  }
  const i = klar.indexOf(':');
  if (i < 0) return null;
  return { benutzer: klar.slice(0, i), passwort: klar.slice(i + 1) };
}

const KOPF = {
  'Content-Type': 'text/plain; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow',
};

export default function middleware(request) {
  // Wichtig: wörtlich process.env.NAME schreiben – Vercel setzt die Werte beim Build an genau diesen Stellen ein.
  const passwort = String(process.env.EDUFY_TEST_PASSWORT || '').trim();
  const benutzer = String(process.env.EDUFY_TEST_BENUTZER || '').trim() || 'edufy';

  if (passwort.length < 12) {
    // Lieber gesperrt als offen: ohne gültiges Passwort in Vercel kommt niemand hinein.
    // Code ohne Rückschluss auf das Passwort: PW_FEHLT = Variable kommt nicht an, PW_ZU_KURZ = unter 12 Zeichen.
    const code = passwort.length === 0 ? 'PW_FEHLT' : 'PW_ZU_KURZ';
    return new Response('Edufy ist im internen Test und derzeit nicht erreichbar. (Code: ' + code + ')', { status: 503, headers: KOPF });
  }

  const z = zugangsdaten(request.headers.get('authorization'));
  if (z && (gleich(z.benutzer, benutzer) & gleich(z.passwort, passwort))) {
    return undefined; // weiter zur eigentlichen Seite
  }

  return new Response('Edufy ist im internen Test. Zugang nur mit Testpasswort.', {
    status: 401,
    headers: Object.assign({ 'WWW-Authenticate': 'Basic realm="' + REALM + '", charset="UTF-8"' }, KOPF),
  });
}
