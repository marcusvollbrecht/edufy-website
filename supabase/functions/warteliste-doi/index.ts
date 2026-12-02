// =====================================================================
// Edufy – Edge Function „warteliste-doi“ (Aufgabe G-005)
//
// Double-Opt-In für die Warteliste der Landingpage (index.html, #waitlist).
// Direktes Einfügen in public.waitlist ist für anon gesperrt; Einträge
// entstehen nur über diese Function.
//
// Ablauf (aktion "eintragen", Aufruf mit Anon-Key, ohne Anmeldung):
//   1. Angaben prüfen (Typ, Pflichtfelder, Längen, Einwilligungen).
//   2. Zufälliges Token (32 Byte, base64url) erzeugen, SHA-256-Hash bilden.
//   3. Mit Service-Role: rpc warteliste_doi_vorbereiten(...) – legt einen
//      UNBESTÄTIGTEN Eintrag an bzw. aktualisiert ihn, speichert NUR den Hash,
//      prüft das Rate-Limit (3 Mails je Adresse und Typ in 24 h, global 200/h).
//   4. Mail mit Link <SITE_URL>/warteliste-bestaetigt.html#token=<token>
//      (Bestätigen) bzw. …#token=<token>&aktion=abmelden (Abmelden). Das Token
//      steht im URL-Fragment und landet so nicht in Server-Logs.
//      Ist die Adresse bereits bestätigt, geht stattdessen eine kurze Info-Mail
//      „bereits eingetragen“ mit Abmeldelink raus. Die Antwort an das Formular
//      ist in beiden Fällen gleich (keine Auskunft, ob eine Adresse eingetragen ist).
//   5. rpc warteliste_doi_ergebnis(id, erfolg) – bei Fehlschlag wird ein
//      neuer, noch nie angeschriebener Eintrag wieder gelöscht.
//   Bestätigen/Abmelden selbst laufen ohne diese Function über die anon-RPCs
//   warteliste_bestaetigen / warteliste_abmelden (sql/landing_waitlist.sql).
//
// Mail-Anbieter: wie supabase/functions/schueler-eltern-freigabe (M-6):
//   smtp (Standard, EU-Postfach-Anbieter), brevo (EU; Tracking im Konto
//   abschalten), postmark/resend nur mit EDUFY_MAIL_ALLOW_NON_EU=true (Test).
//   Kein Öffnungs-/Klicktracking. Region: Aufruf mit region 'eu-central-1'.
//
// Secrets (Supabase → Edge Functions → Secrets; NIE im Code/Repo) – dieselben
// wie bei schueler-eltern-freigabe:
//   Automatisch: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
//   Pflicht:     EDUFY_SITE_URL, EDUFY_MAIL_FROM
//   Anbieter:    EDUFY_MAIL_PROVIDER, EDUFY_SMTP_HOST/PORT/USER/PASS, EDUFY_MAIL_API_KEY
//   Optional:    EDUFY_MAIL_FROM_NAME, EDUFY_MAIL_REPLY_TO, EDUFY_MAIL_API_URL,
//                EDUFY_MAIL_ALLOW_NON_EU, EDUFY_VERANTWORTLICH, EDUFY_ALLOWED_ORIGINS
//
// Fehler (JSON { error: "EDUFY:<CODE>" }):
//   UNGUELTIGE_ANFRAGE / EINWILLIGUNG_FEHLT (400), METHODE (405),
//   LIMIT_ERREICHT (429), MAIL_NICHT_KONFIGURIERT (503),
//   MAIL_VERSAND_FEHLGESCHLAGEN (502), INTERN (500)
//
// Deploy: supabase functions deploy warteliste-doi
// (JWT-Prüfung bleibt an – der Anon-Key ist ein gültiges JWT.)
// Datenschutz: Es werden weder Token noch E-Mail-Adressen oder Namen geloggt.
// =====================================================================

type Json = Record<string, unknown>;

type Provider = "brevo" | "postmark" | "resend" | "smtp";

interface MailConfig {
  provider: Provider;
  from: string;
  fromName: string;
  replyTo: string;
  apiKey: string;
  apiUrl: string;
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  smtpPass: string;
}

interface Mail {
  to: string;
  subject: string;
  text: string;
  html: string;
}

interface Vorbereitet {
  id: string;
  art: "bestaetigen" | "bereits_bestaetigt";
  email: string;
  typ: "schule" | "unternehmen" | "eltern";
  rolle: string | null;
}

interface Eintrag {
  typ: "schule" | "unternehmen" | "eltern";
  name: string;
  email: string;
  organisation: string | null;
  funktion: string | null;
  bundesland: string | null;
  ausbildungsplaetze: number | null;
  rolle: string | null;
  consent_privacy: boolean;
  consent_age: boolean | null;
}

// Version des Mailtexts – bei inhaltlichen Änderungen hochzählen
const MAIL_VERSION = "warteliste-doi-v1-2026-12-02";
const KONTAKT = "hallo@edufy.world";

const HTTP_STATUS: Record<string, number> = {
  UNGUELTIGE_ANFRAGE: 400,
  EINWILLIGUNG_FEHLT: 400,
  LIMIT_ERREICHT: 429,
  MAIL_NICHT_KONFIGURIERT: 503,
  MAIL_VERSAND_FEHLGESCHLAGEN: 502,
  METHODE: 405,
  INTERN: 500,
};

function env(name: string): string {
  return (Deno.env.get(name) ?? "").trim();
}

// ---------- CORS ----------
function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") ?? "";
  const allowed = env("EDUFY_ALLOWED_ORIGINS")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s !== "");
  let allow = "*";
  if (allowed.length > 0) {
    allow = allowed.indexOf(origin) !== -1 ? origin : allowed[0];
  }
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-region",
    "Vary": "Origin",
  };
}

function antwort(req: Request, status: number, body: Json): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(req), "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function fehler(req: Request, code: string): Response {
  return antwort(req, HTTP_STATUS[code] ?? 500, { error: "EDUFY:" + code });
}

// ---------- Konfiguration ----------
function mailConfig(): MailConfig | null {
  const provider = (env("EDUFY_MAIL_PROVIDER") || "smtp").toLowerCase();
  const from = env("EDUFY_MAIL_FROM");
  if (!from || !env("EDUFY_SITE_URL")) return null;
  const cfg: MailConfig = {
    provider: provider as Provider,
    from,
    fromName: env("EDUFY_MAIL_FROM_NAME") || "Edufy",
    replyTo: env("EDUFY_MAIL_REPLY_TO") || KONTAKT,
    apiKey: env("EDUFY_MAIL_API_KEY"),
    apiUrl: env("EDUFY_MAIL_API_URL"),
    smtpHost: env("EDUFY_SMTP_HOST"),
    smtpPort: Number(env("EDUFY_SMTP_PORT") || "465"),
    smtpUser: env("EDUFY_SMTP_USER"),
    smtpPass: env("EDUFY_SMTP_PASS"),
  };
  if (provider === "smtp") {
    return cfg.smtpHost && cfg.smtpUser && cfg.smtpPass ? cfg : null;
  }
  if (provider === "brevo") {
    return cfg.apiKey ? cfg : null;
  }
  if (provider === "postmark" || provider === "resend") {
    // M-6: US-Anbieter nur ausdrücklich für Tests
    if (env("EDUFY_MAIL_ALLOW_NON_EU").toLowerCase() !== "true") {
      console.error("[warteliste-doi] Nicht-EU-Mail-Anbieter ohne EDUFY_MAIL_ALLOW_NON_EU=true abgelehnt");
      return null;
    }
    return cfg.apiKey ? cfg : null;
  }
  return null;
}

function siteUrl(): string {
  let url = env("EDUFY_SITE_URL");
  while (url.endsWith("/")) url = url.slice(0, -1);
  return url;
}

function verantwortlich(): string {
  return env("EDUFY_VERANTWORTLICH") || "[Firma inkl. Rechtsform], [Anschrift]";
}

// ---------- Token ----------
function base64url(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

class RpcFehler extends Error {
  code: string;
  constructor(code: string) {
    super(code);
    this.code = code;
  }
}

async function rpc(name: string, params: Json): Promise<unknown> {
  const key = env("SUPABASE_SERVICE_ROLE_KEY");
  const res = await fetch(env("SUPABASE_URL") + "/rest/v1/rpc/" + name, {
    method: "POST",
    headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  const text = await res.text();
  if (!res.ok) {
    let msg = "";
    try {
      msg = String((JSON.parse(text) as { message?: string }).message ?? "");
    } catch (_e) {
      msg = "";
    }
    const idx = msg.indexOf("EDUFY:");
    throw new RpcFehler(idx !== -1 ? msg.slice(idx + 6).split("\n")[0].split(" ")[0] : "INTERN");
  }
  return text ? JSON.parse(text) : null;
}

function rpcCode(e: unknown): string {
  const code = e instanceof RpcFehler ? e.code : "INTERN";
  return code in HTTP_STATUS ? code : "INTERN";
}

// ---------- E-Mail-Bausteine ----------
function htmlEscape(s: string): string {
  return s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}


// Ein Mail-Absatz: Text (Klartext) und HTML werden aus denselben Teilen gebaut,
// damit beide Fassungen inhaltsgleich bleiben.
type Teil =
  | { art: "p"; text: string }
  | { art: "h"; text: string }
  | { art: "li"; items: string[] }
  | { art: "button"; label: string; href: string }
  | { art: "klein"; text: string };

function mailAusTeilen(to: string, subject: string, teile: Teil[], du: boolean): Mail {
  const textZeilen: string[] = [];
  const html: string[] = [
    '<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>' + htmlEscape(subject) + "</title></head>",
    '<body style="margin:0;padding:0;background:#F8FAFC;font-family:Arial,Helvetica,sans-serif;color:#1E293B;font-size:16px;line-height:1.55">',
    '<div style="max-width:600px;margin:0 auto;padding:24px 18px;background:#FFFFFF">',
    '<p style="font-size:24px;font-family:Georgia,serif;color:#0B1F3A;margin:0 0 18px">Edu<span style="color:#0B7A70">fy</span></p>',
  ];
  for (const t of teile) {
    if (t.art === "p") {
      textZeilen.push(t.text, "");
      html.push('<p style="margin:0 0 14px">' + htmlEscape(t.text).replaceAll("\n", "<br>") + "</p>");
    } else if (t.art === "h") {
      textZeilen.push(t.text.toUpperCase());
      html.push('<h2 style="font-size:17px;color:#0B1F3A;margin:22px 0 8px">' + htmlEscape(t.text) + "</h2>");
    } else if (t.art === "li") {
      for (const i of t.items) textZeilen.push("- " + i);
      textZeilen.push("");
      html.push('<ul style="margin:0 0 14px;padding-left:20px">' + t.items.map((i) => "<li>" + htmlEscape(i) + "</li>").join("") + "</ul>");
    } else if (t.art === "button") {
      textZeilen.push(t.href, "");
      html.push('<p style="margin:0 0 14px"><a href="' + htmlEscape(t.href) + '" style="display:inline-block;background:#0B7A70;color:#FFFFFF;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:8px">' + htmlEscape(t.label) + "</a></p>");
      html.push('<p style="margin:0 0 14px">' + (du ? "Falls der Knopf nicht funktioniert, kopiere diesen Link in deinen Browser:" : "Falls der Knopf nicht funktioniert, kopieren Sie diesen Link in Ihren Browser:") + '<br><a href="' + htmlEscape(t.href) + '" style="color:#0B7A70;word-break:break-all">' + htmlEscape(t.href) + "</a></p>");
    } else {
      textZeilen.push(t.text);
      html.push('<p style="margin:18px 0 0;font-size:12px;color:#475569">' + htmlEscape(t.text) + "</p>");
    }
  }
  html.push("</div></body></html>");
  return { to, subject, text: textZeilen.join("\n").trim() + "\n", html: html.join("\n") };
}

// ---------- Versand ----------
async function sendeMail(cfg: MailConfig, mail: Mail): Promise<boolean> {
  let res: Response;
  if (cfg.provider === "brevo") {
    // Tracking ist bei Brevo im Konto abzuschalten (per API nicht möglich, s. Kopf)
    res = await fetch(cfg.apiUrl || "https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": cfg.apiKey, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        sender: { email: cfg.from, name: cfg.fromName },
        to: [{ email: mail.to }],
        replyTo: { email: cfg.replyTo },
        subject: mail.subject,
        htmlContent: mail.html,
        textContent: mail.text,
      }),
    });
  } else if (cfg.provider === "postmark") {
    res = await fetch(cfg.apiUrl || "https://api.postmarkapp.com/email", {
      method: "POST",
      headers: { "X-Postmark-Server-Token": cfg.apiKey, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        From: cfg.fromName + " <" + cfg.from + ">",
        To: mail.to,
        ReplyTo: cfg.replyTo,
        Subject: mail.subject,
        HtmlBody: mail.html,
        TextBody: mail.text,
        MessageStream: "outbound",
        TrackOpens: false,
        TrackLinks: "None",
      }),
    });
  } else if (cfg.provider === "resend") {
    res = await fetch(cfg.apiUrl || "https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: "Bearer " + cfg.apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: cfg.fromName + " <" + cfg.from + ">",
        to: [mail.to],
        reply_to: cfg.replyTo,
        subject: mail.subject,
        html: mail.html,
        text: mail.text,
      }),
    });
  } else {
    // SMTP über nodemailer (npm-Import erst zur Laufzeit; Port 465 mit TLS). Kein Tracking.
    const spec = "npm:nodemailer@6.9.16";
    // deno-lint-ignore no-explicit-any
    const mod: any = await import(spec);
    const transporter = mod.default.createTransport({
      host: cfg.smtpHost,
      port: cfg.smtpPort,
      secure: cfg.smtpPort === 465,
      auth: { user: cfg.smtpUser, pass: cfg.smtpPass },
    });
    await transporter.sendMail({
      from: { name: cfg.fromName, address: cfg.from },
      to: mail.to,
      replyTo: cfg.replyTo,
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
    });
    return true;
  }
  if (!res.ok) {
    console.error("[warteliste-doi] Mail-Anbieter antwortet mit Status " + res.status);
    await res.body?.cancel();
    return false;
  }
  await res.body?.cancel();
  return true;
}

async function sendeSicher(cfg: MailConfig, mail: Mail): Promise<boolean> {
  try {
    return await sendeMail(cfg, mail);
  } catch (_e) {
    console.error("[warteliste-doi] Versand mit Ausnahme abgebrochen");
    return false;
  }
}

// ---------- Eingaben prüfen (ohne reguläre Ausdrücke) ----------
function text(v: unknown, max: number): string | null {
  if (v === undefined || v === null) return null;
  if (typeof v !== "string") throw new RpcFehler("UNGUELTIGE_ANFRAGE");
  const t = v.trim();
  if (t === "") return null;
  if (t.length > max) throw new RpcFehler("UNGUELTIGE_ANFRAGE");
  return t;
}

function emailPlausibel(e: string): boolean {
  if (e.length < 3 || e.length > 320) return false;
  for (const c of [" ", "\t", "\r", "\n", ",", ";", "<", ">", "\"", "(", ")"]) {
    if (e.indexOf(c) !== -1) return false;
  }
  const at = e.lastIndexOf("@");
  if (at < 1 || at !== e.indexOf("@")) return false;
  const domain = e.slice(at + 1);
  return domain.indexOf(".") > 0 && !domain.endsWith(".");
}

function pruefeEintrag(body: Json): Eintrag {
  const typ = body.typ;
  if (typ !== "schule" && typ !== "unternehmen" && typ !== "eltern") throw new RpcFehler("UNGUELTIGE_ANFRAGE");
  const name = text(body.name, 200);
  const email = text(body.email, 320);
  if (!name || !email || !emailPlausibel(email)) throw new RpcFehler("UNGUELTIGE_ANFRAGE");
  const organisation = typ === "eltern" ? null : text(body.organisation, 200);
  if (typ !== "eltern" && !organisation) throw new RpcFehler("UNGUELTIGE_ANFRAGE");
  const funktion = typ === "unternehmen" ? text(body.funktion, 200) : null;
  const bundesland = typ === "schule" ? text(body.bundesland, 60) : null;
  let plaetze: number | null = null;
  if (typ === "unternehmen" && body.ausbildungsplaetze !== undefined && body.ausbildungsplaetze !== null) {
    const n = body.ausbildungsplaetze;
    if (typeof n !== "number" || !Number.isInteger(n) || n < 0 || n > 100000) throw new RpcFehler("UNGUELTIGE_ANFRAGE");
    plaetze = n;
  }
  let rolle: string | null = null;
  if (typ === "eltern") {
    rolle = text(body.rolle, 20);
    if (rolle !== "elternteil" && rolle !== "schueler" && rolle !== "lehrkraft") throw new RpcFehler("UNGUELTIGE_ANFRAGE");
  }
  if (body.consent_privacy !== true) throw new RpcFehler("EINWILLIGUNG_FEHLT");
  if (typ === "eltern" && body.consent_age !== true) throw new RpcFehler("EINWILLIGUNG_FEHLT");
  // Explizite Feldzuordnung (kein Spread)
  return {
    typ,
    name,
    email,
    organisation,
    funktion,
    bundesland,
    ausbildungsplaetze: plaetze,
    rolle,
    consent_privacy: true,
    consent_age: typ === "eltern" ? true : null,
  };
}

// ---------- Mails ----------
// Anrede wie im Formular: Sie; Du nur für Schülerinnen und Schüler (Tab Eltern/Schüler, Rolle „schueler“).
function istDu(v: Vorbereitet): boolean {
  return v.typ === "eltern" && v.rolle === "schueler";
}

function typText(v: Vorbereitet): string {
  if (v.typ === "schule") return "Schule / Förderverein";
  if (v.typ === "unternehmen") return "Unternehmen";
  if (v.rolle === "elternteil") return "Elternteil";
  if (v.rolle === "lehrkraft") return "Lehrkraft";
  return "Schülerin / Schüler";
}

function baueDoiMail(v: Vorbereitet, linkOk: string, linkAb: string, base: string): Mail {
  const du = istDu(v);
  const teile: Teil[] = du
    ? [
      { art: "p", text: "Hallo," },
      { art: "p", text: "du hast dich auf edufy.world für die Warteliste des Edufy-Pilots eingetragen (als " + typText(v) + "). Bitte bestätige noch kurz, dass diese E-Mail-Adresse dir gehört – erst dann bist du vorgemerkt." },
      { art: "button", label: "E-Mail-Adresse bestätigen", href: linkOk },
      { art: "p", text: "Der Link gilt 30 Tage. Wenn du nicht bestätigst, löschen wir deine Angaben nach 30 Tagen automatisch." },
      { art: "p", text: "Du warst das nicht? Dann ignoriere diese E-Mail einfach – oder lösche den Eintrag gleich hier: " + linkAb },
      { art: "p", text: "Abmelden kannst du dich jederzeit über diesen Link oder per E-Mail an " + KONTAKT + ". Deine Angaben geben wir nicht an Unternehmen weiter. Mehr dazu: " + base + "/datenschutz.html#warteliste" },
      { art: "p", text: "Verantwortlich: " + verantwortlich() + " · Impressum: " + base + "/impressum.html" },
      { art: "p", text: "Viele Grüße\nDein Edufy-Team" },
      { art: "klein", text: "(" + MAIL_VERSION + ")" },
    ]
    : [
      { art: "p", text: "Guten Tag," },
      { art: "p", text: "Sie haben sich auf edufy.world für die Warteliste des Edufy-Pilots eingetragen (als " + typText(v) + "). Bitte bestätigen Sie noch kurz, dass diese E-Mail-Adresse Ihnen gehört – erst dann sind Sie vorgemerkt." },
      { art: "button", label: "E-Mail-Adresse bestätigen", href: linkOk },
      { art: "p", text: "Der Link gilt 30 Tage. Ohne Bestätigung löschen wir Ihre Angaben nach 30 Tagen automatisch." },
      { art: "p", text: "Sie haben sich nicht eingetragen? Dann ignorieren Sie diese E-Mail einfach – oder löschen Sie den Eintrag gleich hier: " + linkAb },
      { art: "p", text: "Abmelden können Sie sich jederzeit über diesen Link oder per E-Mail an " + KONTAKT + ". Ihre Angaben geben wir nicht an Unternehmen weiter. Mehr dazu: " + base + "/datenschutz.html#warteliste" },
      { art: "p", text: "Verantwortlich: " + verantwortlich() + " · Impressum: " + base + "/impressum.html" },
      { art: "p", text: "Viele Grüße\nIhr Edufy-Team" },
      { art: "klein", text: "(" + MAIL_VERSION + ")" },
    ];
  const subject = du ? "Bitte bestätige deine Anmeldung bei Edufy" : "Bitte bestätigen Sie Ihre Anmeldung bei Edufy";
  return mailAusTeilen(v.email, subject, teile, du);
}

function baueBereitsMail(v: Vorbereitet, linkAb: string, base: string): Mail {
  const du = istDu(v);
  const teile: Teil[] = du
    ? [
      { art: "p", text: "Hallo," },
      { art: "p", text: "gerade wurde diese E-Mail-Adresse noch einmal für die Edufy-Warteliste angegeben (als " + typText(v) + "). Du bist bereits vorgemerkt – du musst nichts weiter tun. Deine gespeicherten Angaben haben wir nicht verändert." },
      { art: "p", text: "Möchtest du nicht mehr auf der Warteliste stehen? Hier kannst du dich abmelden:" },
      { art: "button", label: "Von der Warteliste abmelden", href: linkAb },
      { art: "p", text: "Fragen oder Änderungen: " + KONTAKT + " · Datenschutz: " + base + "/datenschutz.html#warteliste" },
      { art: "p", text: "Viele Grüße\nDein Edufy-Team" },
      { art: "klein", text: "(" + MAIL_VERSION + ")" },
    ]
    : [
      { art: "p", text: "Guten Tag," },
      { art: "p", text: "gerade wurde diese E-Mail-Adresse noch einmal für die Edufy-Warteliste angegeben (als " + typText(v) + "). Sie sind bereits vorgemerkt – Sie müssen nichts weiter tun. Ihre gespeicherten Angaben haben wir nicht verändert." },
      { art: "p", text: "Möchten Sie nicht mehr auf der Warteliste stehen? Hier können Sie sich abmelden:" },
      { art: "button", label: "Von der Warteliste abmelden", href: linkAb },
      { art: "p", text: "Fragen oder Änderungen: " + KONTAKT + " · Datenschutz: " + base + "/datenschutz.html#warteliste" },
      { art: "p", text: "Viele Grüße\nIhr Edufy-Team" },
      { art: "klein", text: "(" + MAIL_VERSION + ")" },
    ];
  return mailAusTeilen(v.email, du ? "Du stehst schon auf der Edufy-Warteliste" : "Sie stehen schon auf der Edufy-Warteliste", teile, du);
}

// ---------- Eintragen ----------
async function eintragen(req: Request, cfg: MailConfig, body: Json): Promise<Response> {
  let e: Eintrag;
  try {
    e = pruefeEintrag(body);
  } catch (err) {
    return fehler(req, rpcCode(err));
  }

  const token = base64url(crypto.getRandomValues(new Uint8Array(32)));
  const tokenHash = await sha256Hex(token);

  let v: Vorbereitet;
  try {
    v = (await rpc("warteliste_doi_vorbereiten", {
      p_typ: e.typ,
      p_name: e.name,
      p_email: e.email,
      p_organisation: e.organisation,
      p_funktion: e.funktion,
      p_bundesland: e.bundesland,
      p_ausbildungsplaetze: e.ausbildungsplaetze,
      p_rolle: e.rolle,
      p_consent_privacy: e.consent_privacy,
      p_consent_age: e.consent_age,
      p_token_hash: tokenHash,
    })) as Vorbereitet;
  } catch (err) {
    const code = rpcCode(err);
    if (code === "INTERN") console.error("[warteliste-doi] Vorbereitung fehlgeschlagen");
    return fehler(req, code);
  }

  const base = siteUrl();
  const seite = base + "/warteliste-bestaetigt.html#token=" + token;
  const mail = v.art === "bereits_bestaetigt"
    ? baueBereitsMail(v, seite + "&aktion=abmelden", base)
    : baueDoiMail(v, seite, seite + "&aktion=abmelden", base);
  const ok = await sendeSicher(cfg, mail);

  try {
    await rpc("warteliste_doi_ergebnis", { p_id: v.id, p_erfolg: ok });
  } catch (_err) {
    console.error("[warteliste-doi] Versandergebnis konnte nicht gespeichert werden");
  }

  if (!ok) return fehler(req, "MAIL_VERSAND_FEHLGESCHLAGEN");
  // Gleiche Antwort für neue und bereits bestätigte Adressen
  return antwort(req, 200, { ok: true });
}

// ---------- Handler ----------
async function handle(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(req) });
  if (req.method !== "POST") return fehler(req, "METHODE");

  const raw = await req.text();
  if (raw.length > 4000) return fehler(req, "UNGUELTIGE_ANFRAGE");
  let body: Json;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return fehler(req, "UNGUELTIGE_ANFRAGE");
    body = parsed as Json;
  } catch (_e) {
    return fehler(req, "UNGUELTIGE_ANFRAGE");
  }
  if (body.aktion !== undefined && body.aktion !== "eintragen") return fehler(req, "UNGUELTIGE_ANFRAGE");

  const cfg = mailConfig();
  if (!cfg) {
    console.error("[warteliste-doi] Mail-Anbieter oder EDUFY_SITE_URL nicht konfiguriert");
    return fehler(req, "MAIL_NICHT_KONFIGURIERT");
  }
  return await eintragen(req, cfg, body);
}

Deno.serve(async (req: Request): Promise<Response> => {
  try {
    return await handle(req);
  } catch (_e) {
    console.error("[warteliste-doi] Unerwarteter Fehler");
    return fehler(req, "INTERN");
  }
});
