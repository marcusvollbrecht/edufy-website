// =====================================================================
// Edufy – Edge Function „schueler-aufraeumen“ (Aufgabe S-009) – Logik
// (Einstieg: index.ts; Tests importieren diese Datei ohne Server-Start)
//
// Täglicher Lauf der Löschfristen des Schülerbereichs (Legal 3.6,
// datenschutz.html, Entscheidungen M-2 und M-7). Einrichtung des Zeitplans:
// docs/BETRIEB.md. Die Fristen selbst stehen in supabase_setup.sql
// (Funktionen schueler_aufraeumen_*, nur service_role).
//
// Schritte (Reihenfolge):
//   1. eltern_adressen        Eltern-Adresse aus ersetzten/fehlgeschlagenen/
//                             abgelaufenen, nicht erteilten Anfragen (7 Tage)
//   2. token_ab_16            token_hash erteilter Freigaben ab 16 → null
//   3. nachweise              Freigabe-Nachweise nach aufbewahren_bis
//   4. sperrliste             Sperrliste nach gesperrt_bis (12 Monate)
//   5. unbestaetigte_konten   Schülerkonten mit unbestätigter E-Mail (7 Tage)
//   6. loeschwarnung_*        Vorwarnung per Mail ab 24 Monaten − 30 Tagen
//                             ohne Anmeldung (höchstens EDUFY_AUFRAEUMEN_MAX_MAILS
//                             je Lauf, Rest am nächsten Tag)
//   7. inaktive_konten        Konten 24 Monate ohne Anmeldung UND Vorwarnung
//                             vor ≥ 30 Tagen löschen (ohne zugestellte Warnung
//                             wird nie gelöscht)
//   8. protokoll_alt          eigenes Protokoll nach 13 Monaten
//   Jeder Schritt ist idempotent; ein Fehler in einem Schritt hält die
//   anderen nicht auf (Fehlercode im Protokoll).
//
// Aufruf (nur Cron / Betrieb):
//   POST <SUPABASE_URL>/functions/v1/schueler-aufraeumen[?dry_run=1]
//   Header  x-edufy-cron-secret: <EDUFY_CRON_SECRET>
//   dry_run=1 zählt nur (keine Änderung, keine Mail); auch das wird protokolliert.
//   Antwort: { ok, dry_run, zaehler: { schritt: anzahl, … }, fehler: [CODE, …] }
//   Status: 200 ok · 401 Secret falsch/fehlt · 405 Methode · 500 Schritt
//   fehlgeschlagen (Zähler trotzdem in der Antwort) · 503 nicht konfiguriert
//
// Secrets:
//   EDUFY_CRON_SECRET          Pflicht, mindestens 32 Zeichen (z. B.
//                              `openssl rand -hex 32`). Ohne Secret: 503.
//   EDUFY_AUFRAEUMEN_MAX_MAILS optional, Standard 200 (1–1000)
//   Mail-Secrets wie schueler-eltern-freigabe (siehe ../_shared/mail.ts).
//   Ohne Mail-Konfiguration laufen alle Schritte außer den Vorwarnungen;
//   Konten werden dann nicht wegen Inaktivität gelöscht (keine Warnung).
//
// Deploy: supabase functions deploy schueler-aufraeumen --no-verify-jwt
//   (--no-verify-jwt: Der Aufruf braucht keinen Supabase-JWT; geschützt ist er
//   allein durch das Secret im Header – so steht kein Service-Role-Key im Cron.)
//
// Datenschutz: Protokolliert werden NUR Zähler und Fehlercodes (Tabelle
// betrieb_protokoll, die Datenbank lehnt alles andere ab). E-Mail-Adressen und
// Vornamen der Vorwarnungen werden nur zum Versand verwendet, nie geloggt.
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

export const LOG = "[schueler-aufraeumen]";

// Version des Mailtexts (Legal 6.0) – bei Textänderungen hochzählen
export const WARN_MAIL_VERSION = "loeschwarnung-v1-2026-12-02";

interface WarnKandidat {
  id: string;
  email: string;
  vorname: string;
  loeschung_ab: string;
}

interface WarnListe {
  anzahl: number;
  kandidaten: WarnKandidat[];
}

type Zaehler = Record<string, number>;

// Schritte mit einfacher Zählfunktion (Rückgabe int)
const SCHRITTE: Array<[string, string]> = [
  ["eltern_adressen", "schueler_aufraeumen_eltern_adressen"],
  ["token_ab_16", "schueler_aufraeumen_token_ab_16"],
  ["nachweise", "schueler_aufraeumen_nachweise"],
  ["sperrliste", "schueler_aufraeumen_sperrliste"],
  ["unbestaetigte_konten", "schueler_aufraeumen_unbestaetigt"],
];

export function antwort(status: number, body: Json): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

// ---------- Zugang: Secret im Header (zeitkonstant vergleichen) ----------
async function sha256(text: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
}

export async function secretPasst(gesendet: string, erwartet: string): Promise<boolean> {
  if (erwartet.length < 32 || gesendet === "") return false;
  const a = await sha256(gesendet);
  const b = await sha256(erwartet);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

export function istDryRun(url: string): boolean {
  const v = (new URL(url).searchParams.get("dry_run") ?? "").toLowerCase();
  return v === "1" || v === "true" || v === "ja";
}

function code(e: unknown): string {
  const c = e instanceof RpcFehler ? e.code : "INTERN";
  // nur Codes im erlaubten Format ins Protokoll
  let ok = c.length > 0 && c.length <= 40;
  for (const ch of c) {
    if (!((ch >= "A" && ch <= "Z") || (ch >= "0" && ch <= "9") || ch === "_")) ok = false;
  }
  return ok ? c : "INTERN";
}

function maxMails(): number {
  const n = Number(env("EDUFY_AUFRAEUMEN_MAX_MAILS") || "200");
  if (!Number.isFinite(n)) return 200;
  return Math.min(1000, Math.max(1, Math.floor(n)));
}

// ---------- Vorwarnung (M-7): Mail an das Konto ----------
export function baueWarnMail(k: WarnKandidat, base: string): Mail {
  const v = ohneZeilenumbruch(k.vorname);
  const ab = datumDe(k.loeschung_ab);
  return mailAusTeilen(k.email, "Dein Edufy-Konto wird bald gelöscht", [
    { art: "p", text: "Hallo " + v + "," },
    { art: "p", text: "du hast dich seit fast zwei Jahren nicht mehr bei Edufy angemeldet. Damit wir Daten nicht länger als nötig speichern, löschen wir Konten, die 24 Monate lang nicht genutzt wurden." },
    { art: "p", text: "Wenn du dich nicht anmeldest, löschen wir dein Konto ab dem " + ab + " – zusammen mit deiner Merkliste und deinen Plänen." },
    { art: "h", text: "Du willst dein Konto behalten?" },
    { art: "p", text: "Dann melde dich einfach einmal an. Mehr musst du nicht tun." },
    { art: "button", label: "Jetzt anmelden", href: base + "/dashboard-schueler.html#anmelden", du: true },
    { art: "h", text: "Du brauchst dein Konto nicht mehr?" },
    { art: "p", text: "Dann musst du nichts tun. Du kannst es nach der Anmeldung auch sofort selbst löschen (unter „Konto löschen“)." },
    { art: "p", text: "Datenschutz: " + base + "/datenschutz.html#registrierung-schueler" },
    { art: "p", text: "Verantwortlich: " + verantwortlich() + " · Impressum: " + base + "/impressum.html · Fragen: " + KONTAKT },
    { art: "p", text: "Dein Edufy-Team" },
    { art: "klein", text: "(" + WARN_MAIL_VERSION + ")" },
  ]);
}

async function vorwarnungen(dryRun: boolean, cfg: MailConfig | null, z: Zaehler, fehler: string[]): Promise<void> {
  z.loeschwarnung_gesendet = 0;
  z.loeschwarnung_fehlgeschlagen = 0;
  if (dryRun) {
    const l = (await rpc("schueler_loeschwarnung_kandidaten", { p_limit: 0, p_nur_zaehlen: true })) as WarnListe;
    z.loeschwarnung_faellig = Number(l.anzahl) || 0;
    return;
  }
  if (!cfg) {
    const l = (await rpc("schueler_loeschwarnung_kandidaten", { p_limit: 0, p_nur_zaehlen: true })) as WarnListe;
    z.loeschwarnung_faellig = Number(l.anzahl) || 0;
    if (z.loeschwarnung_faellig > 0) fehler.push("MAIL_NICHT_KONFIGURIERT");
    return;
  }
  const l = (await rpc("schueler_loeschwarnung_kandidaten", { p_limit: maxMails(), p_nur_zaehlen: false })) as WarnListe;
  z.loeschwarnung_faellig = Number(l.anzahl) || 0;
  const base = siteUrl();
  for (const k of l.kandidaten ?? []) {
    if (!k || typeof k.email !== "string" || k.email === "") continue;
    const ok = await sendeSicher(cfg, baueWarnMail(k, base));
    if (!ok) {
      z.loeschwarnung_fehlgeschlagen++;
      continue;
    }
    try {
      z.loeschwarnung_gesendet += Number(await rpc("schueler_loeschwarnung_gesendet", { p_student_id: k.id })) || 0;
    } catch (e) {
      // Mail ist raus, Zeitpunkt nicht gespeichert → morgen evtl. zweite Mail, aber nie eine Löschung ohne Warnung
      fehler.push("WARNUNG_SPEICHERN:" + code(e));
    }
  }
  if (z.loeschwarnung_fehlgeschlagen > 0) fehler.push("MAIL_VERSAND_FEHLGESCHLAGEN");
}

// ---------- Lauf ----------
export async function lauf(dryRun: boolean, cfg: MailConfig | null): Promise<{ zaehler: Zaehler; fehler: string[] }> {
  const z: Zaehler = {};
  const fehler: string[] = [];

  for (const [name, fn] of SCHRITTE) {
    try {
      z[name] = Number(await rpc(fn, { p_dry_run: dryRun })) || 0;
    } catch (e) {
      fehler.push(name.toUpperCase() + ":" + code(e));
    }
  }

  try {
    await vorwarnungen(dryRun, cfg, z, fehler);
  } catch (e) {
    fehler.push("LOESCHWARNUNG:" + code(e));
  }

  // Erst nach den Warnungen; gelöscht wird nur mit Warnung vor ≥ 30 Tagen
  try {
    z.inaktive_konten = Number(await rpc("schueler_aufraeumen_inaktiv", { p_dry_run: dryRun })) || 0;
  } catch (e) {
    fehler.push("INAKTIVE_KONTEN:" + code(e));
  }

  try {
    z.protokoll_alt = Number(await rpc("schueler_aufraeumen_protokoll", { p_dry_run: dryRun })) || 0;
  } catch (e) {
    fehler.push("PROTOKOLL_ALT:" + code(e));
  }

  return { zaehler: z, fehler };
}

export async function handle(req: Request): Promise<Response> {
  if (req.method !== "POST") return antwort(405, { error: "EDUFY:METHODE" });

  const erwartet = env("EDUFY_CRON_SECRET");
  if (erwartet.length < 32) {
    console.error(LOG + " EDUFY_CRON_SECRET fehlt oder ist kürzer als 32 Zeichen");
    return antwort(503, { error: "EDUFY:NICHT_KONFIGURIERT" });
  }
  if (!(await secretPasst(req.headers.get("x-edufy-cron-secret") ?? "", erwartet))) {
    await req.body?.cancel();
    return antwort(401, { error: "EDUFY:NICHT_BERECHTIGT" });
  }
  await req.body?.cancel();

  const dryRun = istDryRun(req.url);
  const start = Date.now();
  const { zaehler, fehler } = await lauf(dryRun, mailConfig(LOG));
  const dauer = Date.now() - start;

  try {
    await rpc("betrieb_protokoll_schreiben", {
      p_bereich: "schueler",
      p_dry_run: dryRun,
      p_zaehler: zaehler,
      p_fehler: fehler,
      p_dauer_ms: dauer,
    });
  } catch (e) {
    fehler.push("PROTOKOLL:" + code(e));
  }

  if (fehler.length > 0) console.error(LOG + " Lauf mit Fehlern: " + fehler.join(", "));
  return antwort(fehler.length > 0 ? 500 : 200, {
    ok: fehler.length === 0,
    dry_run: dryRun,
    zaehler,
    fehler,
    dauer_ms: dauer,
  });
}
