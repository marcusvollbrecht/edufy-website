// =====================================================================
// Edufy – gemeinsame Mail-Hilfen für Edge Functions (S-009 ausgelagert aus
// schueler-eltern-freigabe). Genutzt von:
//   * supabase/functions/schueler-eltern-freigabe
//   * supabase/functions/schueler-aufraeumen
// Der Ordner _shared wird von Supabase nicht als eigene Function deployt,
// sondern beim Deploy der beiden Functions mitgebündelt.
//
// Mail-Anbieter (M-6: EU-Anbieter mit AV-Vertrag, kein Tracking)
//   * smtp  (Standard, empfohlen): SMTP des Postfach-Anbieters von
//           hallo@edufy.world, sofern Sitz/Verarbeitung in der EU. Kein Tracking.
//   * brevo (EU, Sitz Paris – zu prüfen): Transaktions-API. Öffnungs- und
//           Klicktracking im Brevo-Konto abschalten (per API nicht möglich).
//   * postmark / resend (USA): nur mit EDUFY_MAIL_ALLOW_NON_EU=true (Test).
//
// Secrets (Supabase → Edge Functions → Secrets), für alle Functions gleich:
//   EDUFY_SITE_URL, EDUFY_MAIL_FROM (Pflicht), EDUFY_MAIL_PROVIDER,
//   EDUFY_SMTP_HOST, EDUFY_SMTP_PORT (Standard 465), EDUFY_SMTP_USER,
//   EDUFY_SMTP_PASS, EDUFY_MAIL_API_KEY, EDUFY_MAIL_FROM_NAME,
//   EDUFY_MAIL_REPLY_TO, EDUFY_MAIL_API_URL, EDUFY_MAIL_ALLOW_NON_EU,
//   EDUFY_VERANTWORTLICH
// Datenschutz: Hier wird nie eine E-Mail-Adresse oder ein Mailinhalt geloggt.
// =====================================================================

export type Provider = "brevo" | "postmark" | "resend" | "smtp";

export interface MailConfig {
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
  // Präfix für Logzeilen, z. B. "[schueler-aufraeumen]"
  logPrefix: string;
}

export interface Mail {
  to: string;
  subject: string;
  text: string;
  html: string;
}

// Ein Mail-Absatz: Text (Klartext) und HTML werden aus denselben Teilen gebaut,
// damit beide Fassungen inhaltsgleich bleiben.
// button.du = true: Ersatzhinweis in Du-Form (Mails an Schülerinnen und Schüler)
export type Teil =
  | { art: "p"; text: string }
  | { art: "h"; text: string }
  | { art: "li"; items: string[] }
  | { art: "button"; label: string; href: string; du?: boolean }
  | { art: "klein"; text: string };

export const KONTAKT = "hallo@edufy.world";

export function env(name: string): string {
  return (Deno.env.get(name) ?? "").trim();
}

// ---------- Konfiguration ----------
export function mailConfig(logPrefix: string): MailConfig | null {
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
    logPrefix,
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
      console.error(logPrefix + " Nicht-EU-Mail-Anbieter ohne EDUFY_MAIL_ALLOW_NON_EU=true abgelehnt");
      return null;
    }
    return cfg.apiKey ? cfg : null;
  }
  return null;
}

export function siteUrl(): string {
  let url = env("EDUFY_SITE_URL");
  while (url.endsWith("/")) url = url.slice(0, -1);
  return url;
}

export function verantwortlich(): string {
  return env("EDUFY_VERANTWORTLICH") || "[Firma inkl. Rechtsform], [Anschrift]";
}

// ---------- E-Mail-Bausteine ----------
export function ohneZeilenumbruch(s: string): string {
  return s.replaceAll("\r", " ").replaceAll("\n", " ").trim();
}

export function htmlEscape(s: string): string {
  return s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

export function datumDe(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Berlin" });
}

export function mailAusTeilen(to: string, subject: string, teile: Teil[]): Mail {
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
      const ersatz = t.du
        ? "Falls der Knopf nicht funktioniert, kopiere diesen Link in deinen Browser:"
        : "Falls der Knopf nicht funktioniert, kopieren Sie diesen Link in Ihren Browser:";
      textZeilen.push(t.href, "");
      html.push('<p style="margin:0 0 14px"><a href="' + htmlEscape(t.href) + '" style="display:inline-block;background:#0B7A70;color:#FFFFFF;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:8px">' + htmlEscape(t.label) + "</a></p>");
      html.push('<p style="margin:0 0 14px">' + ersatz + '<br><a href="' + htmlEscape(t.href) + '" style="color:#0B7A70;word-break:break-all">' + htmlEscape(t.href) + "</a></p>");
    } else {
      textZeilen.push(t.text);
      html.push('<p style="margin:18px 0 0;font-size:12px;color:#475569">' + htmlEscape(t.text) + "</p>");
    }
  }
  html.push("</div></body></html>");
  return { to, subject, text: textZeilen.join("\n").trim() + "\n", html: html.join("\n") };
}

// ---------- Versand ----------
export async function sendeMail(cfg: MailConfig, mail: Mail): Promise<boolean> {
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
    console.error(cfg.logPrefix + " Mail-Anbieter antwortet mit Status " + res.status);
    await res.body?.cancel();
    return false;
  }
  await res.body?.cancel();
  return true;
}

export async function sendeSicher(cfg: MailConfig, mail: Mail): Promise<boolean> {
  try {
    return await sendeMail(cfg, mail);
  } catch (_e) {
    console.error(cfg.logPrefix + " Versand mit Ausnahme abgebrochen");
    return false;
  }
}
