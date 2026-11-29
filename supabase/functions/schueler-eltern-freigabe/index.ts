// =====================================================================
// Edufy – Edge Function „schueler-eltern-freigabe“ (Aufgaben S-002, S-005)
//
// Zwei Aufgaben:
//
// A) aktion "eltern_mail" (Standard) – Freigabe-E-Mail an ein Elternteil,
//    wenn ein Schülerkonto unter 16 angelegt wurde oder der Schüler
//    „erneut senden“ wählt.
//    1. Aufruf durch die Seite mit dem JWT des angemeldeten Schülers
//       (supabase.functions.invoke('schueler-eltern-freigabe', { body })).
//       Body (optional): { "eltern_email": "neue@adresse.de" } – nur um eine
//       vertippte Eltern-Adresse zu korrigieren.
//    2. Nutzer über /auth/v1/user prüfen (JWT echt?).
//    3. Zufälliges Token (32 Byte, base64url) erzeugen, SHA-256-Hash bilden.
//    4. Mit Service-Role: rpc schueler_eltern_mail_vorbereiten(student_id,
//       token_hash, eltern_email, mail_version) – speichert NUR den Hash und
//       die Version des Mailtexts, prüft Status, Sperrliste und Rate-Limit
//       (3 je Schüler / 5 je Eltern-Adresse in 24 h).
//    5. E-Mail (E-SK-1) mit Link <SITE_URL>/eltern-freigabe.html#token=<token>.
//       Das Token steht im URL-Fragment (#) und landet so nicht in Server-Logs.
//    6. rpc schueler_eltern_mail_ergebnis(consent_id, erfolg).
//
// B) aktion "eltern_entscheidung" – ein Elternteil lehnt ab oder widerruft
//    (M-2: das Konto wird gelöscht). Aufruf von eltern-freigabe.html OHNE
//    Anmeldung (Anon-Key), Body: { "aktion": "eltern_entscheidung", "token": "…" }.
//    1. rpc schueler_eltern_entscheidung_vorbereiten(token) – prüft: Link nicht
//       ersetzt, Kind (sicher) unter 16 (M-4), liefert Vorname + Kind-Adresse.
//    2. Mail an das Kind (E-SK-5) – VOR der Löschung.
//    3. rpc schueler_eltern_entscheidung_ausfuehren(token, kind_informiert) –
//       löscht das Konto; eine erteilte Freigabe wird als Nachweis archiviert.
//    Schlägt nur die Mail an das Kind fehl, wird trotzdem gelöscht (der Wille
//    der Eltern geht vor; kind_informiert = false wird im Nachweis vermerkt).
//    Ist der Mailversand gar nicht konfiguriert, wird NICHT gelöscht
//    (MAIL_NICHT_KONFIGURIERT), damit das Kind nie unangekündigt gelöscht wird.
//
// Mail-Anbieter (M-6: EU-Anbieter mit AV-Vertrag, kein Tracking)
//   * smtp  (Standard, empfohlen): SMTP des Postfach-Anbieters von
//           hallo@edufy.world, sofern Sitz/Verarbeitung in der EU. Kein Tracking.
//   * brevo (EU, Sitz Paris – zu prüfen): Transaktions-API. Öffnungs- und
//           Klicktracking lassen sich per API-Aufruf NICHT abschalten → im
//           Brevo-Konto unter Transaktional → Einstellungen → Tracking
//           deaktivieren (zu prüfen) und AV-Vertrag abschließen.
//   * postmark / resend (USA): nur mit EDUFY_MAIL_ALLOW_NON_EU=true (Test).
//           Nicht für den Pilot (DPF/SCC + Transfer-Folgenabschätzung nötig).
//           postmark: Tracking per Aufruf aus; resend: Tracking je Domain.
//   Region: Die Seiten rufen die Function mit region 'eu-central-1' auf
//   (Header x-region). Supabase-Projekt selbst in der EU anlegen.
//
// Secrets (Supabase → Edge Functions → Secrets bzw.
//   `supabase secrets set NAME=wert`). NIE im Code oder im Repo!
//   Automatisch vorhanden: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY
//   Pflicht:
//     EDUFY_SITE_URL        z. B. https://edufy.world (ohne / am Ende) – Basis für Links
//     EDUFY_MAIL_FROM       Absenderadresse, z. B. hallo@edufy.world
//   Anbieter:
//     EDUFY_MAIL_PROVIDER   smtp (Standard) | brevo | postmark | resend
//     EDUFY_SMTP_HOST, EDUFY_SMTP_PORT (Standard 465), EDUFY_SMTP_USER, EDUFY_SMTP_PASS (smtp)
//       Hinweis: Supabase Edge Functions sperren ausgehend Port 25 und 587 → Port 465 (TLS).
//     EDUFY_MAIL_API_KEY    API-Schlüssel (brevo, postmark, resend)
//   Optional:
//     EDUFY_MAIL_FROM_NAME  Standard „Edufy“
//     EDUFY_MAIL_REPLY_TO   Standard hallo@edufy.world
//     EDUFY_MAIL_API_URL    abweichender API-Endpunkt (z. B. lokaler Test)
//     EDUFY_MAIL_ALLOW_NON_EU  "true" erlaubt postmark/resend (nur interner Test)
//     EDUFY_VERANTWORTLICH  Rechtsträger + Anschrift für die Mail (nach GmbH-Gründung),
//                           Standard: Platzhalter „[Firma inkl. Rechtsform], [Anschrift]“
//     EDUFY_ALLOWED_ORIGINS kommagetrennt, z. B. https://edufy.world,https://www.edufy.world
//
// Textversionen (Legal 6.0): MAIL_VERSION wird je Link gespeichert,
//   KIND_MAIL_VERSION im Text der Kind-Mail. Bei jeder inhaltlichen Änderung
//   hochzählen; der Wortlaut lässt sich über die Git-Historie wiederherstellen.
//
// Fehler (JSON { error: "EDUFY:<CODE>" }):
//   MAIL_NICHT_KONFIGURIERT (503), NICHT_ANGEMELDET (401), METHODE (405),
//   UNGUELTIGE_ANFRAGE (400), LIMIT_ERREICHT (429), KEIN_SCHUELERKONTO (404),
//   KEINE_FREIGABE_NOETIG / GESPERRT (409), ELTERN_EMAIL_* (400),
//   TOKEN_UNGUELTIG (404), TOKEN_ERSETZT / LINK_GESCHLOSSEN / AB_16 (409),
//   MAIL_VERSAND_FEHLGESCHLAGEN (502), INTERN (500)
//
// Deploy: supabase functions deploy schueler-eltern-freigabe
// (JWT-Prüfung durch Supabase bleibt an – der Anon-Key ist ein gültiges JWT.)
// Datenschutz: Es werden weder Token noch E-Mail-Adressen geloggt.
// =====================================================================

type Json = Record<string, unknown>;

interface MailDaten {
  consent_id: string;
  eltern_email: string;
  vorname: string;
  ablauf_am: string;
}

interface EntscheidungDaten {
  art: "ablehnung" | "widerruf";
  vorname: string;
  kind_email: string | null;
}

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

// Versionen der Mailtexte (Legal 6.0) – bei Textänderungen hochzählen
const MAIL_VERSION = "eltern-mail-v2-2026-11-29";
const KIND_MAIL_VERSION = "kind-loeschung-v1-2026-11-29";
const KONTAKT = "hallo@edufy.world";

const HTTP_STATUS: Record<string, number> = {
  NICHT_ANGEMELDET: 401,
  UNGUELTIGE_ANFRAGE: 400,
  KEIN_SCHUELERKONTO: 404,
  GESPERRT: 409,
  KEINE_FREIGABE_NOETIG: 409,
  ELTERN_EMAIL_FEHLT: 400,
  ELTERN_EMAIL_UNGUELTIG: 400,
  ELTERN_EMAIL_GLEICH: 400,
  ELTERN_EMAIL_GESPERRT: 400,
  UNGUELTIGER_HASH: 500,
  LIMIT_ERREICHT: 429,
  TOKEN_UNGUELTIG: 404,
  TOKEN_ERSETZT: 409,
  LINK_GESCHLOSSEN: 409,
  AB_16: 409,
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
      console.error("[schueler-eltern-freigabe] Nicht-EU-Mail-Anbieter ohne EDUFY_MAIL_ALLOW_NON_EU=true abgelehnt");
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

// ---------- Supabase (ohne Bibliothek, nur fetch) ----------
async function angemeldeterNutzer(authHeader: string): Promise<string | null> {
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
    throw new RpcFehler(idx !== -1 ? msg.slice(idx + 6).split(" ")[0] : "INTERN");
  }
  return text ? JSON.parse(text) : null;
}

function rpcCode(e: unknown): string {
  const code = e instanceof RpcFehler ? e.code : "INTERN";
  return code in HTTP_STATUS ? code : "INTERN";
}

// ---------- E-Mail-Bausteine ----------
function ohneZeilenumbruch(s: string): string {
  return s.replaceAll("\r", " ").replaceAll("\n", " ").trim();
}

function htmlEscape(s: string): string {
  return s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

function datumDe(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Berlin" });
}

// Ein Mail-Absatz: Text (Klartext) und HTML werden aus denselben Teilen gebaut,
// damit beide Fassungen inhaltsgleich bleiben.
type Teil =
  | { art: "p"; text: string }
  | { art: "h"; text: string }
  | { art: "li"; items: string[] }
  | { art: "button"; label: string; href: string }
  | { art: "klein"; text: string };

function mailAusTeilen(to: string, subject: string, teile: Teil[]): Mail {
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
      html.push('<p style="margin:0 0 14px">Falls der Knopf nicht funktioniert, kopieren Sie diesen Link in Ihren Browser:<br><a href="' + htmlEscape(t.href) + '" style="color:#0B7A70;word-break:break-all">' + htmlEscape(t.href) + "</a></p>");
    } else {
      textZeilen.push(t.text);
      html.push('<p style="margin:18px 0 0;font-size:12px;color:#475569">' + htmlEscape(t.text) + "</p>");
    }
  }
  html.push("</div></body></html>");
  return { to, subject, text: textZeilen.join("\n").trim() + "\n", html: html.join("\n") };
}

// ---------- E-SK-1: Mail an die Eltern ----------
// Entscheidungen: M-2 (Ablehnung/Widerruf ⇒ Löschung, keine 30-Tage-Frist),
// M-3 (nur das Konto), M-4 (ab 16 entscheidet das Kind). R-S8: nur Vorname.
function baueElternMail(d: MailDaten, link: string, base: string): Mail {
  const v = ohneZeilenumbruch(d.vorname);
  const bis = datumDe(d.ablauf_am);
  const subject = "Bitte um Ihre Entscheidung: " + v + " möchte Edufy nutzen";
  return mailAusTeilen(d.eltern_email, subject, [
    { art: "p", text: "Guten Tag," },
    { art: "p", text: v + " hat bei Edufy ein Konto angelegt und Ihre E-Mail-Adresse als Adresse eines Elternteils angegeben. Weil " + v + " nach eigener Angabe jünger als 16 Jahre ist, fragen wir Sie, ob Sie damit einverstanden sind." },
    { art: "h", text: "Was ist Edufy?" },
    { art: "p", text: "Edufy ist eine kostenlose Website zur Berufs- und Studienorientierung für Schülerinnen und Schüler: Berufe und Ausbildungsvergütungen, Studiengänge, Förderungen und Bildungswege." },
    { art: "h", text: "Was hat " + v + " angegeben?" },
    { art: "p", text: "Vorname, Geburtsmonat und -jahr, Klasse, Schulform und die eigene E-Mail-Adresse – freiwillig auch Name und Postleitzahl der Schule – sowie gegebenenfalls eine Merkliste und persönliche Pläne. Nachname, Adresse, Fotos oder Noten fragen wir nicht ab. Die einzelnen Angaben sehen Sie auf der Entscheidungsseite." },
    { art: "h", text: "Was bedeutet Ihre Freigabe?" },
    {
      art: "li",
      items: [
        "Bis zu Ihrer Entscheidung ist das Konto eingeschränkt: " + v + " kann Inhalte ansehen, eine Merkliste und persönliche Pläne führen.",
        "Mit Ihrer Freigabe darf " + v + " das Konto so nutzen, wie es heute ist.",
        "Kontakt zu Unternehmen ist bei Edufy derzeit nicht möglich. Bevor diese Funktion für " + v + " freigeschaltet wird, fragen wir Sie noch einmal gesondert.",
        "Unternehmen erhalten von uns keine persönlichen Daten von " + v + ".",
        "Ab 16 Jahren kann " + v + " nach dem Datenschutzrecht selbst entscheiden. Ihr Link zum Ablehnen oder Widerrufen gilt dann nicht mehr.",
      ],
    },
    { art: "h", text: "So entscheiden Sie" },
    { art: "button", label: "Zur Entscheidungsseite", href: link },
    { art: "p", text: "Auf dieser Seite können Sie freigeben oder ablehnen. Zum Freigeben ist der Link 14 Tage gültig (bis " + bis + "). Lehnen Sie ab, löschen wir das Konto; " + v + " bekommt vorher eine kurze Nachricht. Eine Freigabe können Sie jederzeit widerrufen – über denselben Link oder per E-Mail an " + KONTAKT + ". Auch dann löschen wir das Konto. Wenn Sie nichts tun, bleibt das Konto eingeschränkt." },
    { art: "h", text: "Sie kennen " + v + " nicht?" },
    { art: "p", text: "Dann wurde Ihre Adresse vermutlich vertippt. Wählen Sie auf der Seite „Ich kenne dieses Kind nicht“ – dann löschen wir Ihre Adresse und schicken Ihnen keine weiteren Anfragen. Sie können diese E-Mail auch einfach ignorieren." },
    { art: "h", text: "Datenschutz" },
    { art: "p", text: "Ihre E-Mail-Adresse hat uns " + v + " angegeben. Wir nutzen sie nur für diese Anfrage (Art. 6 Abs. 1 lit. f DSGVO – unser berechtigtes Interesse ist es, die Zustimmung der Eltern einzuholen). Wenn Sie entscheiden, speichern wir Ihre Entscheidung mit Zeitpunkt, Ihrem Namen, Ihrer E-Mail-Adresse und der Version dieser Texte als Nachweis. Sie haben das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung und Widerspruch sowie auf Beschwerde bei einer Datenschutz-Aufsichtsbehörde. Speicherfristen und Einzelheiten: " + base + "/datenschutz.html#eltern-freigabe" },
    { art: "p", text: "Verantwortlich: " + verantwortlich() + " · Impressum: " + base + "/impressum.html · Fragen: " + KONTAKT },
    { art: "p", text: "Viele Grüße\nIhr Edufy-Team" },
    { art: "klein", text: "(" + MAIL_VERSION + ")" },
  ]);
}

// ---------- E-SK-5: Mail an das Kind vor der Löschung ----------
function baueKindMail(to: string, vorname: string): Mail {
  const v = ohneZeilenumbruch(vorname);
  return mailAusTeilen(to, "Dein Edufy-Konto wurde gelöscht", [
    { art: "p", text: "Hallo " + v + "," },
    { art: "p", text: "ein Elternteil hat die Freigabe für dein Edufy-Konto abgelehnt oder zurückgenommen. Deshalb haben wir dein Konto mit deiner Merkliste und deinen Plänen gelöscht. Sprich am besten mit deinen Eltern darüber. Ab 16 kannst du selbst entscheiden und ein neues Konto anlegen." },
    { art: "p", text: "Fragen? " + KONTAKT },
    { art: "p", text: "Dein Edufy-Team" },
    { art: "klein", text: "(" + KIND_MAIL_VERSION + ")" },
  ]);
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
    console.error("[schueler-eltern-freigabe] Mail-Anbieter antwortet mit Status " + res.status);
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
    console.error("[schueler-eltern-freigabe] Versand mit Ausnahme abgebrochen");
    return false;
  }
}

// ---------- A) Eltern-Mail ----------
async function elternMail(req: Request, cfg: MailConfig, body: Json): Promise<Response> {
  const auth = req.headers.get("authorization") ?? "";
  if (!auth.toLowerCase().startsWith("bearer ")) return fehler(req, "NICHT_ANGEMELDET");
  const studentId = await angemeldeterNutzer(auth);
  if (!studentId) return fehler(req, "NICHT_ANGEMELDET");

  let elternEmail: string | null = null;
  if (body.eltern_email !== undefined && body.eltern_email !== null) {
    if (typeof body.eltern_email !== "string") return fehler(req, "UNGUELTIGE_ANFRAGE");
    elternEmail = body.eltern_email.trim().toLowerCase() || null;
  }

  const token = base64url(crypto.getRandomValues(new Uint8Array(32)));
  const tokenHash = await sha256Hex(token);

  let daten: MailDaten;
  try {
    daten = (await rpc("schueler_eltern_mail_vorbereiten", {
      p_student_id: studentId,
      p_token_hash: tokenHash,
      p_eltern_email: elternEmail,
      p_mail_version: MAIL_VERSION,
    })) as MailDaten;
  } catch (e) {
    const code = rpcCode(e);
    if (code === "INTERN") console.error("[schueler-eltern-freigabe] Vorbereitung fehlgeschlagen");
    return fehler(req, code);
  }

  const base = siteUrl();
  const link = base + "/eltern-freigabe.html#token=" + token;
  const ok = await sendeSicher(cfg, baueElternMail(daten, link, base));

  try {
    await rpc("schueler_eltern_mail_ergebnis", { p_consent_id: daten.consent_id, p_erfolg: ok });
  } catch (_e) {
    console.error("[schueler-eltern-freigabe] Versandergebnis konnte nicht gespeichert werden");
  }

  if (!ok) return fehler(req, "MAIL_VERSAND_FEHLGESCHLAGEN");
  return antwort(req, 200, { ok: true, eltern_email: daten.eltern_email, ablauf_am: daten.ablauf_am });
}

// ---------- B) Ablehnung / Widerruf durch die Eltern ----------
async function elternEntscheidung(req: Request, cfg: MailConfig, body: Json): Promise<Response> {
  const token = typeof body.token === "string" ? body.token.trim() : "";
  if (token.length < 20 || token.length > 200) return fehler(req, "TOKEN_UNGUELTIG");

  let d: EntscheidungDaten;
  try {
    d = (await rpc("schueler_eltern_entscheidung_vorbereiten", { p_token: token })) as EntscheidungDaten;
  } catch (e) {
    return fehler(req, rpcCode(e));
  }

  // E-SK-5: Kind vorher informieren
  let informiert = false;
  if (d.kind_email) {
    informiert = await sendeSicher(cfg, baueKindMail(d.kind_email, d.vorname));
  }

  let ergebnis: Json;
  try {
    ergebnis = (await rpc("schueler_eltern_entscheidung_ausfuehren", {
      p_token: token,
      p_kind_informiert: informiert,
    })) as Json;
  } catch (e) {
    const code = rpcCode(e);
    if (code === "INTERN") console.error("[schueler-eltern-freigabe] Löschung fehlgeschlagen");
    return fehler(req, code);
  }
  return antwort(req, 200, { ok: true, zustand: ergebnis.zustand, art: ergebnis.art, kind_informiert: informiert });
}

// ---------- Handler ----------
async function handle(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(req) });
  if (req.method !== "POST") return fehler(req, "METHODE");

  const raw = await req.text();
  if (raw.length > 2000) return fehler(req, "UNGUELTIGE_ANFRAGE");
  let body: Json = {};
  if (raw.trim() !== "") {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return fehler(req, "UNGUELTIGE_ANFRAGE");
      body = parsed as Json;
    } catch (_e) {
      return fehler(req, "UNGUELTIGE_ANFRAGE");
    }
  }
  const aktion = body.aktion === undefined ? "eltern_mail" : body.aktion;
  if (aktion !== "eltern_mail" && aktion !== "eltern_entscheidung") return fehler(req, "UNGUELTIGE_ANFRAGE");

  const cfg = mailConfig();
  if (!cfg) {
    console.error("[schueler-eltern-freigabe] Mail-Anbieter oder EDUFY_SITE_URL nicht konfiguriert");
    return fehler(req, "MAIL_NICHT_KONFIGURIERT");
  }

  if (aktion === "eltern_entscheidung") return await elternEntscheidung(req, cfg, body);
  return await elternMail(req, cfg, body);
}

Deno.serve(async (req: Request): Promise<Response> => {
  try {
    return await handle(req);
  } catch (_e) {
    console.error("[schueler-eltern-freigabe] Unerwarteter Fehler");
    return fehler(req, "INTERN");
  }
});
