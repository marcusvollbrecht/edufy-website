// =====================================================================
// Edufy – Edge Function „foerderverein-mails“ (Sprint 4: F-003, F-006)
// Logik (Einstieg: index.ts; Tests importieren diese Datei ohne Server-Start)
//
// Vier Aktionen, Aufruf von den Förderverein-Seiten mit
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
// D) "schulleitung_bestaetigung"  (ohne Anmeldung, das Token ist der Nachweis) – F-014
//    Body: { aktion, token, art: "entscheidung" | "widerruf" }
//    Nach Zustimmung/Ablehnung bzw. Widerruf auf schulleitung-zustimmung.html:
//    Bestätigungsmail an die Schulleitung mit dem Inhalt der Erklärung, der
//    Textversion, dem Widerrufsweg und ihrem persönlichen Link (Nachweis für die
//    Akte). rpc fv_schulleitung_bestaetigung_vorbereiten(hash, art) liefert die
//    Daten nur EINMAL je Entscheidung/Widerruf (sonst { ok: true, bereits: true }).
//    Die Mail geht nur an die gespeicherte Schulleitungsadresse – nie an eine
//    Adresse aus der Anfrage.
//
// Mail-Anbieter, Secrets, Region: wie schueler-eltern-freigabe (siehe
// ../_shared/mail.ts). Kein Tracking. Es werden weder Token noch Adressen geloggt.
//   Pflicht: EDUFY_SITE_URL, EDUFY_MAIL_FROM, Anbieter-Secrets (EDUFY_MAIL_PROVIDER …)
//   Optional: EDUFY_ALLOWED_ORIGINS, EDUFY_VERANTWORTLICH
//
// Fehler (JSON { error: "EDUFY:<CODE>" }):
//   MAIL_NICHT_KONFIGURIERT (503), NICHT_ANGEMELDET (401), METHODE (405),
//   UNGUELTIGE_ANFRAGE / EMAIL_UNGUELTIG / SCHULLEITUNG_EMAIL_EIGEN / TOKEN_UNGUELTIG (400),
//   NICHT_IM_VEREIN (403), BEREITS_ANSPRECHPERSON / BEREITS_ZUGESTIMMT /
//   VEREIN_BEENDET / VEREIN_PAUSIERT / NOCH_NICHT_ENTSCHIEDEN (409), LIMIT_ERREICHT (429),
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
  einladung: "fv-einladung-mail-v2-2026-12-02",
  schulleitung: "fv-schulleitung-mail-v2-2026-12-02",
  beitritt: "fv-beitritt-mail-v1-2026-12-02",
  schulleitungBestaetigung: "fv-schulleitung-bestaetigung-mail-v1-2026-12-02",
};

// Wortlaut der Erklärung der Schulleitung – MUSS mit SL_TEXTE in
// schulleitung-zustimmung.html (und dashboard-foerderverein.html) übereinstimmen
// (Test: logik.test im Scratchpad bzw. Abgleich vor jeder Änderung) und zu
// edufy_fv_textversion('schulleitung') passen.
// ANWALT: Frage 1 und 2 (Inhalt der Erklärung, Gremien)
export const SL_ERKLAERUNG = {
  version: "schulleitung-zustimmung-v2-2026-12-02",
  befugnis: "Ich bin befugt, diese Erklärung für die Schulleitung unserer Schule abzugeben.",
  kenntnis:
    "Ich weiß, dass der Förderverein {verein} an den Einnahmen beteiligt wird, die Edufy mit Unternehmen über unsere Schule erzielt (Vergütung, keine Spende), und bin einverstanden, dass er Edufy an unserer Schule bekannt macht.",
  gremienFrage:
    "Müssen nach Ihrer Kenntnis weitere Gremien oder Stellen zustimmen (z. B. Schulkonferenz, Schulträger, Schulaufsicht)?",
  gremienOptionen: { nein: "Nein", ja: "Ja", weiss_nicht: "Weiß ich nicht" } as Record<string, string>,
  gremienHinweis:
    "Edufy klärt das mit Ihnen, für die Schule entstehen keine Pflichten. Bei „Ja“ oder „Weiß ich nicht“ wird der Förderverein erst aktiv, wenn Edufy bestätigt hat, dass alle nötigen Zustimmungen vorliegen.",
  kanaeleJa: "Der Förderverein darf den Einladungslink auch über Kanäle der Schule verteilen (nicht im Unterricht).",
  kanaeleNein: "Der Förderverein verteilt den Einladungslink nur über eigene Kanäle des Vereins.",
  widerrufWeg:
    "Sie können Ihre Zustimmung jederzeit ohne Begründung widerrufen: über Ihren persönlichen Link oder per E-Mail an hallo@edufy.world.",
};

const HTTP_STATUS: Record<string, number> = {
  NICHT_ANGEMELDET: 401,
  TOKEN_UNGUELTIG: 400,
  NOCH_NICHT_ENTSCHIEDEN: 409,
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

const FUNKTION_SL: Record<string, string> = {
  schulleitung: "Schulleiterin / Schulleiter",
  stellv_schulleitung: "Stellvertretende Schulleitung",
  sonstige_zeichnungsbefugt: "Andere zeichnungsbefugte Person",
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
    { art: "p", text: "Der Link ist 14 Tage gültig (bis " + datumDe(d.ablauf_am) + "). Melden Sie sich bitte mit genau dieser E-Mail-Adresse an oder legen Sie damit ein Konto an. Legen Sie ein neues Konto an, schicken wir Ihnen danach noch eine kurze E-Mail, mit der Sie Ihre Adresse einmalig bestätigen. Sie haben die Einladung nicht erwartet? Dann ignorieren Sie diese E-Mail einfach." },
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
        "Je nach Bundesland müssen außerdem weitere Gremien oder Stellen zustimmen, zum Beispiel die Schulkonferenz oder der Schulträger. Auf der Seite fragen wir Sie, ob das nach Ihrer Kenntnis nötig ist („Ja“, „Nein“ oder „Weiß ich nicht“). Edufy klärt das dann mit Ihnen – für die Schule entstehen daraus keine Pflichten gegenüber Edufy.",
      ],
    },
    { art: "p", text: "Den vollständigen Text, die Möglichkeit zuzustimmen oder abzulehnen und weitere Informationen finden Sie hier:" },
    { art: "button", label: "Anfrage ansehen und entscheiden", href: link },
    { art: "p", text: "Der Link ist 30 Tage gültig (bis " + datumDe(d.ablauf_am) + "). Sie müssen nicht sofort entscheiden. Fragen beantworten wir Ihnen gern vorab: " + KONTAKT + ". Auf der Seite können Sie die Anfrage auch drucken oder als PDF speichern. Nach Ihrer Entscheidung schicken wir Ihnen eine Bestätigung mit dem Inhalt Ihrer Erklärung. Eine Zustimmung können Sie jederzeit über denselben Link oder per E-Mail an " + KONTAKT + " widerrufen. Sie sind nicht zuständig oder kennen den Verein nicht? Dann können Sie die Anfrage auf der Seite ablehnen oder diese E-Mail ignorieren." },
    { art: "h", text: "Datenschutz" },
    { art: "p", text: "Ihre E-Mail-Adresse hat uns der Förderverein für diese Anfrage angegeben. Wir nutzen sie nur dafür und für die Bestätigung Ihrer Entscheidung. Wenn Sie entscheiden, speichern wir Ihre Entscheidung mit Name, Funktion, Ihren Angaben, Zeitpunkt und der Version des Textes als Nachweis. Eine unbeantwortete Anfrage löschen wir spätestens 30 Tage nach Ablauf des Links. Einzelheiten: " + base + "/datenschutz.html#schulleitung" },
    { art: "p", text: "Verantwortlich: " + verantwortlich() + " · Impressum: " + base + "/impressum.html · Fragen: " + KONTAKT },
    { art: "p", text: "Mit freundlichen Grüßen\nIhr Edufy-Team" },
    { art: "klein", text: "(" + MAIL_VERSION.schulleitung + ")" },
  ]);
}

export interface SlBestaetigungDaten {
  id: string;
  art: "entscheidung" | "widerruf";
  email: string;
  entscheidung: "zustimmung" | "ablehnung";
  entschieden_am: string;
  name: string;
  funktion: string;
  gremien_antwort: string | null;
  gremien_details: string | null;
  schulkanaele_erlaubt: boolean | null;
  text_version: string;
  widerrufen_am: string | null;
  widerruf_name: string | null;
  vereinsname: string;
  schulname: string;
  ort: string;
}

function zeitDe(iso: string): string {
  try {
    return new Date(iso).toLocaleString("de-DE", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Europe/Berlin",
    }) + " Uhr";
  } catch (_e) {
    return datumDe(iso);
  }
}

export function baueSchulleitungBestaetigungMail(d: SlBestaetigungDaten, link: string, base: string): Mail {
  const verein = "„" + ohneZeilenumbruch(d.vereinsname) + "“";
  const schule = ohneZeilenumbruch(d.schulname) + ", " + ohneZeilenumbruch(d.ort);
  const person = ohneZeilenumbruch(d.name ?? "") + (FUNKTION_SL[d.funktion] ? " (" + FUNKTION_SL[d.funktion] + ")" : "");
  const fuss = [
    { art: "p" as const, text: "Ihr persönlicher Link zum Ansehen, Drucken (auch als PDF) und Widerrufen – bitte nicht weitergeben:" },
    { art: "button" as const, label: "Erklärung ansehen", href: link },
    { art: "h" as const, text: "Datenschutz" },
    { art: "p" as const, text: "Diese Bestätigung schicken wir Ihnen als Nachweis Ihrer Entscheidung. Gespeichert sind Ihre Entscheidung, Name, Funktion, Ihre Angaben, Zeitpunkt und Textversion – keine IP-Adresse. Einzelheiten: " + base + "/datenschutz.html#schulleitung" },
    { art: "p" as const, text: "Verantwortlich: " + verantwortlich() + " · Impressum: " + base + "/impressum.html · Fragen: " + KONTAKT },
    { art: "p" as const, text: "Mit freundlichen Grüßen\nIhr Edufy-Team" },
    { art: "klein" as const, text: "(" + MAIL_VERSION.schulleitungBestaetigung + ")" },
  ];
  if (d.art === "widerruf") {
    return mailAusTeilen(d.email, "Bestätigung: Widerruf Ihrer Zustimmung – Förderverein " + verein, [
      { art: "p", text: "Sehr geehrte Damen und Herren," },
      { art: "p", text: "hiermit bestätigen wir den Widerruf Ihrer Zustimmung für den Förderverein " + verein + " (" + schule + ")." },
      {
        art: "li",
        items: [
          "Widerrufen am: " + zeitDe(d.widerrufen_am ?? "") + (d.widerruf_name ? " durch " + ohneZeilenumbruch(d.widerruf_name) : ""),
          "Ursprünglich zugestimmt am: " + zeitDe(d.entschieden_am) + " durch " + person,
        ],
      },
      { art: "p", text: "Der Förderverein macht Edufy nicht mehr über Ihre Schule bekannt; sein Einladungslink funktioniert nicht mehr. Der Verein sieht den Widerruf in seinem Dashboard. Die Konten der Schülerinnen und Schüler bleiben bestehen; sie gehören ihnen. Für Sie ist nichts weiter zu tun." },
      ...fuss,
    ]);
  }
  if (d.entscheidung === "ablehnung") {
    return mailAusTeilen(d.email, "Bestätigung: Sie haben die Anfrage des Fördervereins " + verein + " abgelehnt", [
      { art: "p", text: "Sehr geehrte Damen und Herren," },
      { art: "p", text: "hiermit bestätigen wir Ihre Ablehnung der Anfrage des Fördervereins " + verein + " (" + schule + ")." },
      {
        art: "li",
        items: [
          "Abgelehnt am: " + zeitDe(d.entschieden_am) + " durch " + person,
          SL_ERKLAERUNG.befugnis,
          "Textversion: " + ohneZeilenumbruch(d.text_version),
        ],
      },
      { art: "p", text: "Der Förderverein sieht die Ablehnung in seinem Dashboard. Für Sie ist nichts weiter zu tun. Wenn Sie es sich anders überlegen, kann der Verein Ihnen eine neue Anfrage schicken." },
      ...fuss,
    ]);
  }
  const gremien = SL_ERKLAERUNG.gremienOptionen[d.gremien_antwort ?? ""] ?? "keine Angabe";
  const offen = d.gremien_antwort === "ja" || d.gremien_antwort === "weiss_nicht";
  return mailAusTeilen(d.email, "Bestätigung Ihrer Zustimmung – Förderverein " + verein + " und Edufy", [
    { art: "p", text: "Sehr geehrte Damen und Herren," },
    { art: "p", text: "vielen Dank. Hiermit bestätigen wir Ihre Zustimmung für den Förderverein " + verein + " (" + schule + "). Diese E-Mail ist Ihr Nachweis; Sie können sie zur Akte nehmen oder an Schulkonferenz, Schulträger oder Schulaufsicht weitergeben." },
    { art: "h", text: "Ihre Erklärung" },
    {
      art: "li",
      items: [
        "Zugestimmt am: " + zeitDe(d.entschieden_am) + " durch " + person,
        SL_ERKLAERUNG.befugnis,
        SL_ERKLAERUNG.kenntnis.split("{verein}").join(verein),
        SL_ERKLAERUNG.gremienFrage + " Ihre Antwort: " + gremien +
          (d.gremien_details ? " (" + ohneZeilenumbruch(d.gremien_details) + ")" : ""),
        d.schulkanaele_erlaubt ? SL_ERKLAERUNG.kanaeleJa : SL_ERKLAERUNG.kanaeleNein,
        "Textversion: " + ohneZeilenumbruch(d.text_version),
      ],
    },
    // ANWALT: Frage 2 (Gremien) – Muster B.6 Infoschreiben
    ...(offen ? [{ art: "p" as const, text: SL_ERKLAERUNG.gremienHinweis + " Wir melden uns dazu bei Ihnen." }] : []),
    { art: "p", text: "Was das bedeutet: Vertragliche Pflichten gegenüber Edufy übernimmt die Schule dadurch nicht. Edufy zahlt kein Geld an die Schule, die Schulleitung oder Lehrkräfte; Geld fließt – nach der Pilotphase – nur an den Förderverein." },
    { art: "h", text: "Widerruf" },
    { art: "p", text: SL_ERKLAERUNG.widerrufWeg + " Der Förderverein macht Edufy dann nicht mehr bekannt; die Konten der Schülerinnen und Schüler bleiben bestehen." },
    ...fuss,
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

// Token aus dem Link (base64url, ohne Regex geprüft)
export function tokenOk(t: unknown): t is string {
  if (typeof t !== "string" || t.length < 20 || t.length > 200) return false;
  for (let i = 0; i < t.length; i++) {
    const c = t.charCodeAt(i);
    const ok = (c >= 48 && c <= 57) || (c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c === 45 || c === 95;
    if (!ok) return false;
  }
  return true;
}

async function schulleitungBestaetigung(req: Request, abh: Abh, cfg: MailConfig, body: Json): Promise<Response> {
  const token = body.token;
  const art = body.art;
  if (!tokenOk(token)) return fehler(req, "TOKEN_UNGUELTIG");
  if (art !== "entscheidung" && art !== "widerruf") return fehler(req, "UNGUELTIGE_ANFRAGE");
  let d: Json;
  try {
    d = (await abh.rpc("fv_schulleitung_bestaetigung_vorbereiten", {
      p_token_hash: await sha256Hex(token),
      p_art: art,
    })) as Json;
  } catch (e) {
    const code = rpcCode(e);
    if (code === "INTERN") console.error(LOG + " Bestätigung Schulleitung: Vorbereitung fehlgeschlagen");
    return fehler(req, code);
  }
  if (d.senden !== true) return antwort(req, 200, { ok: true, bereits: true });
  const base = siteUrl();
  const daten = d as unknown as SlBestaetigungDaten;
  const ok = await abh.sende(cfg, baueSchulleitungBestaetigungMail(daten, base + "/schulleitung-zustimmung.html#token=" + token, base));
  try {
    await abh.rpc("fv_mail_ergebnis", {
      p_art: art === "widerruf" ? "schulleitung_widerruf" : "schulleitung_bestaetigung",
      p_id: daten.id,
      p_erfolg: ok,
    });
  } catch (_e) {
    console.error(LOG + " Bestätigung Schulleitung: Versandergebnis nicht gespeichert");
  }
  if (!ok) return fehler(req, "MAIL_VERSAND_FEHLGESCHLAGEN");
  return antwort(req, 200, { ok: true });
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
  if (
    aktion !== "ansprechperson_einladen" && aktion !== "schulleitung_anfragen" && aktion !== "beitritt_anfragen" &&
    aktion !== "schulleitung_bestaetigung"
  ) {
    return fehler(req, "UNGUELTIGE_ANFRAGE");
  }
  const cfg = abh.config();
  if (!cfg) {
    console.error(LOG + " Mail-Anbieter oder EDUFY_SITE_URL nicht konfiguriert");
    return fehler(req, "MAIL_NICHT_KONFIGURIERT");
  }
  if (aktion === "ansprechperson_einladen") return await einladen(req, abh, cfg, body);
  if (aktion === "schulleitung_anfragen") return await schulleitung(req, abh, cfg, body);
  if (aktion === "schulleitung_bestaetigung") return await schulleitungBestaetigung(req, abh, cfg, body);
  return await beitritt(req, abh, cfg, body);
}
