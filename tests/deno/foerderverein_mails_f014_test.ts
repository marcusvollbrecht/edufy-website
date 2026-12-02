// Edge Function foerderverein-mails (F-014): Schulleitungs-Bestätigungsmail, Anfrage v2, gemeinsame SL_TEXTE. Quelle: QA-Scratchpad deno/logik_test.ts
import {
  type Abh,
  baueSchulleitungBestaetigungMail,
  baueSchulleitungMail,
  handle,
  MAIL_VERSION,
  sha256Hex,
  SL_ERKLAERUNG,
  type SlBestaetigungDaten,
  tokenOk,
} from "../../supabase/functions/foerderverein-mails/logik.ts";
import { RpcFehler } from "../../supabase/functions/_shared/supabase.ts";
import type { Mail, MailConfig } from "../../supabase/functions/_shared/mail.ts";

Deno.env.set("EDUFY_SITE_URL", "https://edufy.example");
Deno.env.set("EDUFY_VERANTWORTLICH", "Test GmbH");
const ROOT = new URL("../../", import.meta.url).pathname;

function eq(a: unknown, b: unknown, msg = "") {
  if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error("ungleich " + msg + ": " + JSON.stringify(a) + " vs " + JSON.stringify(b));
}
function ok(b: boolean, msg: string) {
  if (!b) throw new Error("falsch: " + msg);
}

const TOKEN = "AbCdEfGhIjKlMnOpQrStUvWxYz0123456789_-abcde";
const DATEN: SlBestaetigungDaten = {
  id: "11111111-1111-1111-1111-111111111111",
  art: "entscheidung",
  email: "schulleitung@schule.de",
  entscheidung: "zustimmung",
  entschieden_am: "2026-12-02T10:00:00Z",
  name: "Dr. Krüger",
  funktion: "schulleitung",
  gremien_antwort: "weiss_nicht",
  gremien_details: null,
  schulkanaele_erlaubt: false,
  text_version: "schulleitung-zustimmung-v2-2026-12-02",
  widerrufen_am: null,
  widerruf_name: null,
  vereinsname: "Förderverein Gymnasium Musterstadt e. V.",
  schulname: "Gymnasium Musterstadt",
  ort: "Köln",
};

function mockAbh(rpcAntwort: (name: string, p: Record<string, unknown>) => unknown, sendeOk = true) {
  const calls: { name: string; p: Record<string, unknown> }[] = [];
  const mails: Mail[] = [];
  const abh: Abh = {
    rpc: (name, p) => {
      calls.push({ name, p: p as Record<string, unknown> });
      return Promise.resolve().then(() => rpcAntwort(name, p as Record<string, unknown>));
    },
    sende: (_c: MailConfig, m: Mail) => {
      mails.push(m);
      return Promise.resolve(sendeOk);
    },
    nutzer: () => Promise.resolve(null),
    config: () => ({ provider: "smtp", from: "a@b.de" } as unknown as MailConfig),
    token: () => "x",
  };
  return { abh, calls, mails };
}
function req(body: unknown) {
  return new Request("https://f/", { method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json" } });
}

Deno.test("tokenOk", () => {
  ok(tokenOk(TOKEN), "gültig");
  ok(!tokenOk("kurz"), "zu kurz");
  ok(!tokenOk(TOKEN + "<"), "Sonderzeichen");
  ok(!tokenOk(42), "Zahl");
  ok(!tokenOk("a".repeat(201)), "zu lang");
});

Deno.test("Bestätigung: Mail an gespeicherte Adresse, Hash statt Token, Ergebnis gemeldet", async () => {
  const { abh, calls, mails } = mockAbh((n) => n === "fv_schulleitung_bestaetigung_vorbereiten" ? { senden: true, ...DATEN } : { ok: true });
  const r = await handle(req({ aktion: "schulleitung_bestaetigung", token: TOKEN, art: "entscheidung", email: "angreifer@evil.de" }), abh);
  eq(r.status, 200);
  eq(calls[0].name, "fv_schulleitung_bestaetigung_vorbereiten");
  eq(calls[0].p, { p_token_hash: await sha256Hex(TOKEN), p_art: "entscheidung" });
  eq(mails.length, 1);
  eq(mails[0].to, "schulleitung@schule.de", "Empfänger nur aus DB");
  const t = mails[0].text;
  ok(t.indexOf(SL_ERKLAERUNG.kenntnis.split("{verein}").join("„" + DATEN.vereinsname + "“")) !== -1, "Kenntnis-Text mit Verein");
  ok(t.indexOf(SL_ERKLAERUNG.gremienFrage + " Ihre Antwort: Weiß ich nicht") !== -1, "Gremienantwort");
  ok(t.indexOf(SL_ERKLAERUNG.gremienHinweis) !== -1, "Gremienhinweis bei weiß nicht");
  ok(t.indexOf(SL_ERKLAERUNG.kanaeleNein) !== -1, "Kanäle nein");
  ok(t.indexOf("Textversion: schulleitung-zustimmung-v2-2026-12-02") !== -1, "Textversion");
  ok(t.indexOf(SL_ERKLAERUNG.widerrufWeg) !== -1, "Widerrufsweg");
  ok(t.indexOf("https://edufy.example/schulleitung-zustimmung.html#token=" + TOKEN) !== -1, "persönlicher Link");
  ok(t.indexOf(MAIL_VERSION.schulleitungBestaetigung) !== -1, "Mailversion");
  ok(mails[0].html.indexOf("<script") === -1, "kein Script im HTML");
  eq(calls[1], { name: "fv_mail_ergebnis", p: { p_art: "schulleitung_bestaetigung", p_id: DATEN.id, p_erfolg: true } });
});

Deno.test("Bestätigung: schon verschickt → keine zweite Mail", async () => {
  const { abh, mails } = mockAbh(() => ({ senden: false }));
  const r = await handle(req({ aktion: "schulleitung_bestaetigung", token: TOKEN, art: "entscheidung" }), abh);
  eq(r.status, 200);
  eq(await r.json(), { ok: true, bereits: true });
  eq(mails.length, 0);
});

Deno.test("Bestätigung: Fehlerfälle", async () => {
  let m = mockAbh(() => ({}));
  let r = await handle(req({ aktion: "schulleitung_bestaetigung", token: "kurz", art: "entscheidung" }), m.abh);
  eq(r.status, 400); eq(await r.json(), { error: "EDUFY:TOKEN_UNGUELTIG" }); eq(m.calls.length, 0);
  r = await handle(req({ aktion: "schulleitung_bestaetigung", token: TOKEN, art: "quatsch" }), m.abh);
  eq(r.status, 400); eq(m.calls.length, 0);
  m = mockAbh(() => { throw new RpcFehler("NOCH_NICHT_ENTSCHIEDEN"); });
  r = await handle(req({ aktion: "schulleitung_bestaetigung", token: TOKEN, art: "widerruf" }), m.abh);
  eq(r.status, 409); eq(await r.json(), { error: "EDUFY:NOCH_NICHT_ENTSCHIEDEN" });
  m = mockAbh(() => { throw new RpcFehler("TOKEN_UNGUELTIG"); });
  r = await handle(req({ aktion: "schulleitung_bestaetigung", token: TOKEN, art: "entscheidung" }), m.abh);
  eq(r.status, 400);
  m = mockAbh((n) => n === "fv_schulleitung_bestaetigung_vorbereiten" ? { senden: true, ...DATEN, art: "widerruf", widerrufen_am: "2026-12-03T09:00:00Z" } : { ok: true }, false);
  r = await handle(req({ aktion: "schulleitung_bestaetigung", token: TOKEN, art: "widerruf" }), m.abh);
  eq(r.status, 502);
  eq(m.calls[1], { name: "fv_mail_ergebnis", p: { p_art: "schulleitung_widerruf", p_id: DATEN.id, p_erfolg: false } });
});

Deno.test("Mails: Widerruf und Ablehnung", () => {
  const w = baueSchulleitungBestaetigungMail({ ...DATEN, art: "widerruf", widerrufen_am: "2026-12-03T09:00:00Z", widerruf_name: "Dr. Krüger" }, "https://x/#token=t", "https://x");
  ok(w.subject.indexOf("Widerruf") !== -1, "Betreff Widerruf");
  ok(w.text.indexOf("Konten der Schülerinnen und Schüler bleiben bestehen") !== -1, "Konten bleiben");
  const a = baueSchulleitungBestaetigungMail({ ...DATEN, entscheidung: "ablehnung", gremien_antwort: null }, "https://x/#token=t", "https://x");
  ok(a.subject.indexOf("abgelehnt") !== -1, "Betreff Ablehnung");
  ok(a.text.indexOf(SL_ERKLAERUNG.kenntnis.slice(0, 30)) === -1, "Ablehnung ohne Kenntnis-Text");
  const z = baueSchulleitungBestaetigungMail({ ...DATEN, gremien_antwort: "nein", schulkanaele_erlaubt: true }, "https://x/#token=t", "https://x");
  ok(z.text.indexOf(SL_ERKLAERUNG.gremienHinweis) === -1, "kein Gremienhinweis bei nein");
  ok(z.text.indexOf(SL_ERKLAERUNG.kanaeleJa) !== -1, "Kanäle ja");
  // Zeilenumbruch-Injektion im Namen
  const inj = baueSchulleitungBestaetigungMail({ ...DATEN, name: "A\r\nBcc: x@y.de" }, "https://x/#token=t", "https://x");
  ok(inj.text.indexOf("\r\nBcc") === -1, "kein Header-Umbruch");
});

Deno.test("Anfrage-Mail an die Schulleitung: neue Gremien-Formulierung, v2", () => {
  const m = baueSchulleitungMail({ id: "i", email: "s@s.de", ablauf_am: "2027-01-01T00:00:00Z", vereinsname: "V", schulname: "S", ort: "O", bundesland: "NW", anfragender_name: "T", anfragende_funktion: "vorsitz" }, "https://x/#token=t", "https://x");
  ok(m.text.indexOf("„Weiß ich nicht“") !== -1, "Gremienfrage erwähnt");
  ok(m.text.indexOf("keine Pflichten gegenüber Edufy") !== -1, "keine Pflichten");
  ok(m.text.indexOf("Sie müssen nicht sofort entscheiden") !== -1, "nicht sofort");
  ok(m.text.indexOf(MAIL_VERSION.schulleitung) !== -1 && MAIL_VERSION.schulleitung.indexOf("v2") !== -1, "Version v2");
});

function slBlock(datei: string): string {
  const s = Deno.readTextFileSync(ROOT + datei);
  const a = s.indexOf("// SL-TEXTE-BEGINN");
  const b = s.indexOf("// SL-TEXTE-ENDE");
  ok(a !== -1 && b > a, "Marker in " + datei);
  return s.slice(a, b);
}
Deno.test("Gemeinsame Quelle: SL_TEXTE identisch in Seite und Dashboard, passt zu Mail und SQL", () => {
  const seite = slBlock("schulleitung-zustimmung.html");
  const dash = slBlock("dashboard-foerderverein.html");
  eq(seite, dash, "SL_TEXTE-Block");
  const T = new Function(seite + "\nreturn SL_TEXTE;")() as Record<string, unknown>;
  for (const k of ["version", "befugnis", "kenntnis", "gremienFrage", "gremienOptionen", "gremienHinweis", "kanaeleJa", "kanaeleNein", "widerrufWeg"]) {
    eq(T[k], (SL_ERKLAERUNG as Record<string, unknown>)[k], "Schlüssel " + k);
  }
  const sql = Deno.readTextFileSync(ROOT + "supabase_schulen_foerdervereine.sql");
  ok(sql.indexOf("when 'schulleitung' then '" + T.version + "'") !== -1, "SQL-Textversion = " + T.version);
  const slText = new Function(seite + "\nreturn slText;")() as (t: string, w: Record<string, string>) => string;
  eq(slText("a {verein} b {verein}", { verein: "X" }), "a X b X");
});
