// =====================================================================
// Edufy – Edge Function „foerderverein-mails“ (Sprint 4: F-003, F-006)
// Logik (Einstieg: index.ts; Tests importieren diese Datei ohne Server-Start)
//
// Drei Aktionen, Aufruf von den Förderverein-Seiten mit
//   supabase.functions.invoke('foerderverein-mails', { body, region: 'eu-central-1' })
//
// A) "ansprechperson_einladen"  (angemeldet, JWT der Ansprechperson)
//    Body: { aktion, email }
//    Token (32 Byte, base64url) erzeugen → nur SHA-256-Hash speichern
//    (rpc fv_einladung_vorbereiten, Rate-Limit 5/24 h, max. 10 offene) →
//    Mail mit <SITE>/foerderverein-bestaetigung.html#einladung=<token>
//    (14 Tage gültig) → rpc fv_mail_ergebnis('einladung', …).
//
// B) "schulleitung_anfragen"  (angemeldet)
//    Body: { aktion, email }  – Adresse der Schulleitung (Freitext des Vereins)
//    rpc fv_schulleitung_anfrage_vorbereiten (Status-/Adressprüfung,
//    3/24 h) → Mail mit <SITE>/schulleitung-zustimmung.html#token=<token>
//    (30 Tage gültig) → rpc fv_mail_ergebnis('schulleitung', …): erst
//    dann wird eine ältere offene Anfrage ersetzt und der Verein steht auf
//    „wartet_auf_schulleitung“.
//
// C) "beitritt_anfragen"  (ohne Anmeldung möglich, Anon-Key genügt)
//    Body: { aktion, schulname, plz, vorname, nachname, email }
//    Für eine Schule ist schon ein Verein registriert: Die Ansprechpersonen
//    des Vereins bekommen eine Mail „<Name> (<Adresse>) bittet um Einladung“.
//    Die anfragende Person erfährt KEINE Daten des Vereins; die Antwort ist
//    immer gleich ({ ok: true }), egal ob ein Verein gefunden wurde.
//    Rate-Limit: 3/24 h je Verein und je anfragender Adresse (nur Hash gespeichert).
//
// Mail-Anbieter, Secrets, Region: wie schueler-eltern-freigabe (siehe
// ../_shared/mail.ts). Kein Tracking. Es werden weder Token noch Adressen geloggt.
//   Pflicht: EDUFY_SITE_URL, EDUFY_MAIL_FROM, Anbieter-Secrets (EDUFY_MAIL_PROVIDER …)
//   Optional: EDUFY_ALLOWED_ORIGINS, EDUFY_VERANTWORTLICH
//
// Fehler (JSON { error: "EDUFY:<CODE>" }):
//   MAIL_NICHT_KONFIGURIERT (503), NICHT_ANGEMELDET (401), METHODE (405),
//   UNGUELTIGE_ANFRAGE / EMAIL_UNGUELTIG / SCHULLEITUNG_EMAIL_EIGEN (400),
//   NICHT_IM_VEREIN (403), BEREITS_ANSPRECHPERSON / BEREITS_ZUGESTIMMT /
//   VEREIN_BEENDET / VEREIN_PAUSIERT (409), LIMIT_ERREICHT (429),
//   MAIL_VERSAND_FEHLGESCHLAGEN (502), INTERN (500)
//
// Textversionen: MAIL_VERSION wird je Einladung/Anfrage gespeichert. Bei
// inhaltlichen Änderungen hochzählen (Wortlaut über die Git-Historie).
// Stellen, die von der Anwaltsantwort abhängen: Kommentare „ANWALT: Frage x“.
//
// Deploy: supabase functions deploy foerderverein-mails
// (JWT-Prüfung durch Supabase bleibt an – der Anon-Key ist ein gültiges JWT.)
// =====================================================================
import {
  datumDe,
  env,
  KONTAKT,
  type Mail,
  mailAusTeilen,
  type MailConfig,
  mailConfig,
  ohneZeilenumbruch,
  sendeSicher,
  siteUrl,
  verantwortlich,
} from "../_shared/mail.ts";
import { type Json, rpc, RpcFehler } from "../_shared/supabase.ts";

export const LOG = "[foerderverein-mails]";

export const MAIL_VERSION = {
  einladung: "fv-einladung-mail-v1-2026-12-02",
  schulleitung: "fv-schulleitung-mail-v1-2026-12-02",
  beitritt: "fv-beitritt-mail-v1-2026-12-02",
};

const HTTP_STATUS: Record<string, number> = {
  NICHT_ANGEMELDET: 401,
  UNGUELTIGE_ANFRAGE: 400,
  EMAIL_UNGUELTIG: 400,
  SCHULLEITUNG_EMAIL_EIGEN: 400,
  NICHT_IM_VEREIN: 403,
  BEREITS_ANSPRECHPERSON: 409,
  BEREITS_ZUGESTIMMT: 409,
  VEREIN_BEENDET: 409,
  VEREIN_PAUSIERT: 409,
  LIMIT_ERREICHT: 429,
  UNGUELTIGER_HASH: 500,
  MAIL_NICHT_KONFIGURIERT: 503,
  MAIL_VERSAND_FEHLGESCHLAGEN: 502,
  METHODE: 405,
  INTERN: 500,
};

const FUNKTION_VEREIN: Record<string, string> = {
  vorsitz: "Vorsitz",
  stellv_vorsitz: "stellvertretender Vorsitz",
  kassenwart: "Kassenwart/Kassenwartin",
  schriftfuehrung: "Schriftführung",
  beisitz: "Beisitz",
  sonstiges: "Vorstand/Beauftragte",
};

// Abhängigkeiten (für Tests austauschbar)
export interface Abh {
  rpc: (name: string, params: Json) => Promise<unknown>;
  sende: (cfg: MailConfig, mail: Mail) => Promise<boolean>;
  nutzer: (authHeader: string) => Promise<string | null>;
  config: () => MailConfig | null;
  token: () => string;
}

// ---------- CORS / Antworten ----------
function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") ?? "";
  const allowed = env("EDUFY_ALLOWED_ORIGINS").split(",").map((s) => s.trim()).filter((s) => s !== "");
  let allow = "*";
  if (allowed.length > 0) allow = allowed.indexOf(origin) !== -1 ? origin : allowed[0];
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-region",
    "Vary": "Origin",
  };
}

export function antwort(req: Request, status: number, body: Json): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(req), "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function fehler(req: Request, code: string): Response {
  return antwort(req, HTTP_STATUS[code] ?? 500, { error: "EDUFY:" + code });
}

function rpcCode(e: unknown): string {
  const code = e instanceof RpcFehler ? e.code : "INTERN";
  return code in HTTP_STATUS ? code : "INTERN";
}

// ---------- Token ----------
function base64url(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

export function neuesToken(): string {
  return base64url(crypto.getRandomValues(new Uint8Array(32)));
}

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

// ---------- Eingaben ----------
// Grobe Prüfung ohne Regex; die echte Prüfung ist der Versand (und die Datenbank).
export function emailOk(s: string): boolean {
  if (s.length < 6 || s.length > 254 || s.indexOf(" ") !== -1) return false;
  const at = s.indexOf("@");
  if (at < 1 || at !== s.lastIndexOf("@")) return false;
  const domain = s.slice(at + 1);
  const dot = domain.lastIndexOf(".");
  return dot > 0 && dot < domain.length - 2;
}

function textFeld(v: unknown, max: number): string | null {
  if (typeof v !== "string") return null;
  const s = ohneZeilenumbruch(v).replaceAll("<", "").replaceAll(">", "");
  if (s.length < 1 || s.length > max) return null;
  return s;
}

// ---------- Supabase Auth ----------
export async function angemeldeterNutzer(authHeader: string): Promise<string | null> {
  const res = await fetch(env("SUPABASE_URL") + "/auth/v1/user", {
    headers: { Authorization: authHeader, apikey: env("SUPABASE_ANON_KEY") },
  });
  if (!res.ok) {
    await res.body?.cancel();
    return null;
  }
  const user = (await res.json()) as { id?: string };
  return typeof user.id === "string" ? user.id : null;
}

// ---------- Mailtexte ----------
interface EinladungDaten {
  id: string;
  email: string;
  ablauf_am: string;
  vereinsname: string;
  schulname: string;
  ort: string;
  einladender_name: string;
}

export function baueEinladungMail(d: EinladungDaten, link: string, base: string): Mail {
  const wer = ohneZeilenumbruch(d.einladender_name);
  const verein = ohneZeilenumbruch(d.vereinsname);
  const schule = ohneZeilenumbruch(d.schulname) + ", " + ohneZeilenumbruch(d.ort);
  return mailAusTeilen(d.email, wer + " lädt Sie zu Edufy ein: " + verein, [
    { art: "p", text: "Guten Tag," },
    { art: "p", text: wer + " lädt Sie ein, als weitere Ansprechperson für den Förderverein „" + verein + "“ (" + schule + ") bei Edufy mitzuwirken." },
    { art: "p", text: "Edufy ist eine Plattform zur Berufs- und Studienorientierung für Schülerinnen und Schüler. Als Ansprechperson sehen Sie im Förderverein-Dashboard den Stand Ihres Vereins und können die nächsten Schritte erledigen." },
    { art: "button", label: "Einladung ansehen", href: link },
    { art: "p", text: "Der Link ist 14 Tage gültig (bis " + datumDe(d.ablauf_am) + "). Melden Sie sich bitte mit genau dieser E-Mail-Adresse an oder legen Sie damit ein Konto an. Sie haben die Einladung nicht erwartet? Dann ignorieren Sie diese E-Mail einfach." },
    { art: "h", text: "Datenschutz" },
    { art: "p", text: "Ihre E-Mail-Adresse hat uns " + wer + " für diese Einladung angegeben. Wir nutzen sie nur dafür und löschen eine nicht angenommene Einladung spätestens 30 Tage nach Ablauf. Einzelheiten: " + base + "/datenschutz.html" },
    { art: "p", text: "Verantwortlich: " + verantwortlich() + " · Impressum: " + base + "/impressum.html · Fragen: " + KONTAKT },
    { art: "p", text: "Viele Grüße\nIhr Edufy-Team" },
    { art: "klein", text: "(" + MAIL_VERSION.einladung + ")" },
  ]);
}

interface SchulleitungDaten {
  id: string;
  email: string;
  ablauf_am: string;
  vereinsname: string;
  schulname: string;
  ort: string;
  bundesland: string;
  anfragender_name: string;
  anfragende_funktion: string;
}

export function baueSchulleitungMail(d: SchulleitungDaten, link: string, base: string): Mail {
  const verein = ohneZeilenumbruch(d.vereinsname);
  const schule = ohneZeilenumbruch(d.schulname);
  const wer = ohneZeilenumbruch(d.anfragender_name);
  const funktion = FUNKTION_VEREIN[d.anfragende_funktion] ?? "Vorstand";
  return mailAusTeilen(d.email, "Bitte um Ihre Zustimmung: Förderverein der " + schule + " und Edufy", [
    { art: "p", text: "Sehr geehrte Damen und Herren," },
    { art: "p", text: "der Förderverein Ihrer Schule, „" + verein + "“, hat sich bei Edufy registriert. " + wer + " (" + funktion + ") bittet Sie als Schulleitung der " + schule + " (" + ohneZeilenumbruch(d.ort) + ") um Ihre Zustimmung." },
    { art: "h", text: "Was ist Edufy?" },
    { art: "p", text: "Edufy ist eine Online-Plattform zur Berufs- und Studienorientierung. Schülerinnen und Schüler nutzen sie kostenlos. Unternehmen zahlen für die Präsentation ihrer Ausbildungs- und Praktikumsangebote; in der aktuellen Pilotphase ist auch das für Unternehmen kostenlos." },
    { art: "h", text: "Worum wir Sie bitten" },
    // ANWALT: Frage 1 (§ 331 StGB – Inhalt der Zustimmung als Transparenzgrundlage), Frage 2 (Gremien je Land)
    {
      art: "li",
      items: [
        "Sie bestätigen, dass Sie Edufy kennen und dass Sie wissen, dass der Förderverein an den Einnahmen von Edufy beteiligt wird. Die Beteiligung ist eine Vergütung für den Verein, keine Spende. Während der Pilotphase gibt es keine Auszahlung.",
        "Sie sind einverstanden, dass der Förderverein Edufy an Ihrer Schule bekannt macht.",
        "Vertragliche Pflichten gegenüber Edufy übernimmt die Schule dadurch nicht. Edufy zahlt kein Geld an die Schule, die Schulleitung oder Lehrkräfte.",
        "Je nach Bundesland müssen außerdem weitere Gremien zustimmen, zum Beispiel die Schulkonferenz oder der Schulträger.",
      ],
    },
    { art: "p", text: "Den vollständigen Text, die Möglichkeit zuzustimmen oder abzulehnen und weitere Informationen finden Sie hier:" },
    { art: "button", label: "Anfrage ansehen und entscheiden", href: link },
    { art: "p", text: "Der Link ist 30 Tage gültig (bis " + datumDe(d.ablauf_am) + "). Eine Zustimmung können Sie jederzeit über denselben Link oder per E-Mail an " + KONTAKT + " widerrufen. Sie sind nicht zuständig oder kennen den Verein nicht? Dann können Sie die Anfrage auf der Seite ablehnen oder diese E-Mail ignorieren." },
    { art: "h", text: "Datenschutz" },
    { art: "p", text: "Ihre E-Mail-Adresse hat uns der Förderverein für diese Anfrage angegeben. Wir nutzen sie nur dafür. Wenn Sie entscheiden, speichern wir Ihre Entscheidung mit Name, Funktion, Zeitpunkt und der Version des Textes als Nachweis. Eine unbeantwortete Anfrage löschen wir spätestens 30 Tage nach Ablauf des Links. Einzelheiten: " + base + "/datenschutz.html" },
    { art: "p", text: "Verantwortlich: " + verantwortlich() + " · Impressum: " + base + "/impressum.html · Fragen: " + KONTAKT },
    { art: "p", text: "Mit freundlichen Grüßen\nIhr Edufy-Team" },
    { art: "klein", text: "(" + MAIL_VERSION.schulleitung + ")" },
  ]);
}

interface BeitrittDaten {
  vereinsname: string;
  schulname: string;
  ort: string;
}

export function baueBeitrittMail(
  to: string,
  d: BeitrittDaten,
  person: { vorname: string; nachname: string; email: string },
  base: string,
): Mail {
  const name = person.vorname + " " + person.nachname;
  return mailAusTeilen(to, name + " bittet um eine Einladung zu Ihrem Förderverein bei Edufy", [
    { art: "p", text: "Guten Tag," },
    { art: "p", text: name + " (" + person.email + ") wollte den Förderverein der " + ohneZeilenumbruch(d.schulname) + " (" + ohneZeilenumbruch(d.ort) + ") bei Edufy registrieren. Ihr Verein „" + ohneZeilenumbruch(d.vereinsname) + "“ ist dort schon registriert. Deshalb bittet " + person.vorname + " Sie um eine Einladung als weitere Ansprechperson." },
    { art: "p", text: "Sie kennen die Person und möchten sie dabeihaben? Dann laden Sie sie in Ihrem Förderverein-Dashboard unter „Ansprechpersonen“ mit dieser E-Mail-Adresse ein:" },
    { art: "button", label: "Zum Förderverein-Dashboard", href: base + "/dashboard-foerderverein.html#ansprechpersonen" },
    { art: "p", text: "Sie kennen die Person nicht? Dann müssen Sie nichts tun. Wir haben der Person keine Angaben zu Ihrem Verein oder zu Ihnen mitgeteilt. Die Adresse der Person speichern wir nicht im Klartext – nur einen Prüfwert für 30 Tage, um wiederholte Anfragen zu begrenzen." },
    { art: "p", text: "Verantwortlich: " + verantwortlich() + " · Impressum: " + base + "/impressum.html · Fragen: " + KONTAKT },
    { art: "p", text: "Viele Grüße\nIhr Edufy-Team" },
    { art: "klein", text: "(" + MAIL_VERSION.beitritt + ")" },
  ]);
}

// ---------- Aktionen ----------
async function nutzerAusAnfrage(req: Request, abh: Abh): Promise<string | null> {
  const auth = req.headers.get("authorization") ?? "";
  if (!auth.toLowerCase().startsWith("bearer ")) return null;
  return await abh.nutzer(auth);
}

async function einladen(req: Request, abh: Abh, cfg: MailConfig, body: Json): Promise<Response> {
  const userId = await nutzerAusAnfrage(req, abh);
  if (!userId) return fehler(req, "NICHT_ANGEMELDET");
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!emailOk(email)) return fehler(req, "EMAIL_UNGUELTIG");

  const token = abh.token();
  let d: EinladungDaten;
  try {
    d = (await abh.rpc("fv_einladung_vorbereiten", {
      p_user_id: userId,
      p_email: email,
      p_token_hash: await sha256Hex(token),
      p_mail_version: MAIL_VERSION.einladung,
    })) as EinladungDaten;
  } catch (e) {
    const code = rpcCode(e);
    if (code === "INTERN") console.error(LOG + " Einladung: Vorbereitung fehlgeschlagen");
    return fehler(req, code);
  }
  const base = siteUrl();
  const ok = await abh.sende(cfg, baueEinladungMail(d, base + "/foerderverein-bestaetigung.html#einladung=" + token, base));
  try {
    await abh.rpc("fv_mail_ergebnis", { p_art: "einladung", p_id: d.id, p_erfolg: ok });
  } catch (_e) {
    console.error(LOG + " Einladung: Versandergebnis nicht gespeichert");
  }
  if (!ok) return fehler(req, "MAIL_VERSAND_FEHLGESCHLAGEN");
  return antwort(req, 200, { ok: true, email: d.email, ablauf_am: d.ablauf_am });
}

async function schulleitung(req: Request, abh: Abh, cfg: MailConfig, body: Json): Promise<Response> {
  const userId = await nutzerAusAnfrage(req, abh);
  if (!userId) return fehler(req, "NICHT_ANGEMELDET");
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!emailOk(email)) return fehler(req, "EMAIL_UNGUELTIG");

  const token = abh.token();
  let d: SchulleitungDaten;
  try {
    d = (await abh.rpc("fv_schulleitung_anfrage_vorbereiten", {
      p_user_id: userId,
      p_email: email,
      p_token_hash: await sha256Hex(token),
      p_mail_version: MAIL_VERSION.schulleitung,
    })) as SchulleitungDaten;
  } catch (e) {
    const code = rpcCode(e);
    if (code === "INTERN") console.error(LOG + " Schulleitung: Vorbereitung fehlgeschlagen");
    return fehler(req, code);
  }
  const base = siteUrl();
  const ok = await abh.sende(cfg, baueSchulleitungMail(d, base + "/schulleitung-zustimmung.html#token=" + token, base));
  try {
    await abh.rpc("fv_mail_ergebnis", { p_art: "schulleitung", p_id: d.id, p_erfolg: ok });
  } catch (_e) {
    console.error(LOG + " Schulleitung: Versandergebnis nicht gespeichert");
  }
  if (!ok) return fehler(req, "MAIL_VERSAND_FEHLGESCHLAGEN");
  return antwort(req, 200, { ok: true, email: d.email, ablauf_am: d.ablauf_am });
}

async function beitritt(req: Request, abh: Abh, cfg: MailConfig, body: Json): Promise<Response> {
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const vorname = textFeld(body.vorname, 100);
  const nachname = textFeld(body.nachname, 100);
  const schulname = textFeld(body.schulname, 200);
  const plz = typeof body.plz === "string" ? body.plz.trim() : "";
  if (!vorname || !nachname || !schulname || plz.length !== 5) return fehler(req, "UNGUELTIGE_ANFRAGE");
  for (let i = 0; i < plz.length; i++) {
    const c = plz.charCodeAt(i);
    if (c < 48 || c > 57) return fehler(req, "UNGUELTIGE_ANFRAGE");
  }
  if (!emailOk(email)) return fehler(req, "EMAIL_UNGUELTIG");

  let d: Json;
  try {
    d = (await abh.rpc("fv_beitritt_anfrage_vorbereiten", {
      p_schulname: schulname,
      p_plz: plz,
      p_email: email,
    })) as Json;
  } catch (e) {
    const code = rpcCode(e);
    if (code === "INTERN") console.error(LOG + " Beitritt: Vorbereitung fehlgeschlagen");
    return fehler(req, code);
  }
  // Immer dieselbe Antwort – die anfragende Person erfährt nichts über den Verein
  if (d.gefunden !== true) return antwort(req, 200, { ok: true });

  const empfaenger = Array.isArray(d.empfaenger) ? (d.empfaenger as unknown[]).filter((x) => typeof x === "string") as string[] : [];
  const base = siteUrl();
  let irgendeiner = false;
  for (const to of empfaenger) {
    const ok = await abh.sende(cfg, baueBeitrittMail(to, d as unknown as BeitrittDaten, { vorname, nachname, email }, base));
    irgendeiner = irgendeiner || ok;
  }
  try {
    await abh.rpc("fv_mail_ergebnis", { p_art: "beitritt", p_id: d.id, p_erfolg: irgendeiner });
  } catch (_e) {
    console.error(LOG + " Beitritt: Versandergebnis nicht gespeichert");
  }
  if (!irgendeiner && empfaenger.length > 0) return fehler(req, "MAIL_VERSAND_FEHLGESCHLAGEN");
  return antwort(req, 200, { ok: true });
}

// ---------- Handler ----------
export const standardAbh: Abh = {
  rpc,
  sende: sendeSicher,
  nutzer: angemeldeterNutzer,
  config: () => mailConfig(LOG),
  token: neuesToken,
};

export async function handle(req: Request, abh: Abh = standardAbh): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(req) });
  if (req.method !== "POST") return fehler(req, "METHODE");

  const raw = await req.text();
  if (raw.length > 2000) return fehler(req, "UNGUELTIGE_ANFRAGE");
  let body: Json;
  try {
    const parsed: unknown = JSON.parse(raw || "null");
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return fehler(req, "UNGUELTIGE_ANFRAGE");
    body = parsed as Json;
  } catch (_e) {
    return fehler(req, "UNGUELTIGE_ANFRAGE");
  }
  const aktion = body.aktion;
  if (aktion !== "ansprechperson_einladen" && aktion !== "schulleitung_anfragen" && aktion !== "beitritt_anfragen") {
    return fehler(req, "UNGUELTIGE_ANFRAGE");
  }
  const cfg = abh.config();
  if (!cfg) {
    console.error(LOG + " Mail-Anbieter oder EDUFY_SITE_URL nicht konfiguriert");
    return fehler(req, "MAIL_NICHT_KONFIGURIERT");
  }
  if (aktion === "ansprechperson_einladen") return await einladen(req, abh, cfg, body);
  if (aktion === "schulleitung_anfragen") return await schulleitung(req, abh, cfg, body);
  return await beitritt(req, abh, cfg, body);
}
