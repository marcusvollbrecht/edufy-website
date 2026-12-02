// Edge Function foerderverein-mails: Einladung, Schulleitungs-Anfrage, Beitritt, Fehlercodes. Quelle: QA-Scratchpad denotest/logik_test.ts
import { handle, type Abh, sha256Hex, MAIL_VERSION } from "../../supabase/functions/foerderverein-mails/logik.ts";
import type { Mail, MailConfig } from "../../supabase/functions/_shared/mail.ts";

Deno.env.set("EDUFY_SITE_URL", "https://edufy.test/");
function eq(a: unknown, b: unknown, msg: string) { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(msg + ": " + JSON.stringify(a) + " != " + JSON.stringify(b)); }

function mock(opts: { user?: string | null; rpcErr?: string; beitritt?: Record<string, unknown>; mailOk?: boolean; cfg?: boolean }) {
  const calls: { name: string; params: Record<string, unknown> }[] = [];
  const mails: Mail[] = [];
  const abh: Abh = {
    rpc: async (name, params) => {
      calls.push({ name, params });
      if (opts.rpcErr && name !== "fv_mail_ergebnis") { const { RpcFehler } = await import("../../supabase/functions/_shared/supabase.ts"); throw new RpcFehler(opts.rpcErr); }
      if (name === "fv_einladung_vorbereiten") return { id: "e1", email: params.p_email, ablauf_am: "2026-12-16T10:00:00Z", vereinsname: "FV <b>Goethe</b>", schulname: "Goethe-Gymnasium", ort: "Musterstadt", einladender_name: "Maria Muster" };
      if (name === "fv_schulleitung_anfrage_vorbereiten") return { id: "s1", email: params.p_email, ablauf_am: "2027-01-01T10:00:00Z", vereinsname: "FV Goethe", schulname: "Goethe-Gymnasium", ort: "Musterstadt", bundesland: "NW", anfragender_name: "Maria Muster", anfragende_funktion: "vorsitz" };
      if (name === "fv_beitritt_anfrage_vorbereiten") return opts.beitritt ?? { gefunden: false };
      return { ok: true };
    },
    sende: async (_c: MailConfig, m: Mail) => { mails.push(m); return opts.mailOk ?? true; },
    nutzer: async () => opts.user === undefined ? "u1" : opts.user,
    config: () => opts.cfg === false ? null : ({ provider: "smtp" } as MailConfig),
    token: () => "TESTTOKEN-abcdefghijklmnopqrstuvwxyz012345",
  };
  return { abh, calls, mails };
}
function post(body: unknown, auth = true) {
  return new Request("https://f/x", { method: "POST", headers: auth ? { authorization: "Bearer jwt" } : {}, body: JSON.stringify(body) });
}

Deno.test("Einladung: Hash statt Token, Link mit Fragment, Ergebnis gespeichert", async () => {
  const m = mock({});
  const res = await handle(post({ aktion: "ansprechperson_einladen", email: " Kasse@Verein.de " }), m.abh);
  eq(res.status, 200, "Status");
  const prep = m.calls[0];
  eq(prep.name, "fv_einladung_vorbereiten", "RPC");
  eq(prep.params.p_email, "kasse@verein.de", "Adresse normalisiert");
  eq(prep.params.p_token_hash, await sha256Hex("TESTTOKEN-abcdefghijklmnopqrstuvwxyz012345"), "Hash");
  eq(prep.params.p_mail_version, MAIL_VERSION.einladung, "Version");
  if (JSON.stringify(prep.params).indexOf("TESTTOKEN") !== -1) throw new Error("Token im Klartext an DB");
  if (m.mails[0].text.indexOf("https://edufy.test/foerderverein-bestaetigung.html#einladung=TESTTOKEN") === -1) throw new Error("Link fehlt");
  if (m.mails[0].html.indexOf("<b>") !== -1) throw new Error("HTML nicht escaped");
  eq(m.calls[1], { name: "fv_mail_ergebnis", params: { p_art: "einladung", p_id: "e1", p_erfolg: true } }, "Ergebnis");
});

Deno.test("Einladung: ohne Anmeldung 401", async () => {
  const m = mock({ user: null });
  eq((await handle(post({ aktion: "ansprechperson_einladen", email: "a@b.de" }), m.abh)).status, 401, "401");
  eq((await handle(post({ aktion: "ansprechperson_einladen", email: "a@b.de" }, false), m.abh)).status, 401, "ohne Header");
  eq(m.calls.length, 0, "keine RPC");
});

Deno.test("Fehlercodes aus der Datenbank", async () => {
  const m = mock({ rpcErr: "SCHULLEITUNG_EMAIL_EIGEN" });
  const res = await handle(post({ aktion: "schulleitung_anfragen", email: "a@b.de" }), m.abh);
  eq(res.status, 400, "Status");
  eq(await res.json(), { error: "EDUFY:SCHULLEITUNG_EMAIL_EIGEN" }, "Code");
  eq(m.mails.length, 0, "keine Mail");
  const m2 = mock({ rpcErr: "LIMIT_ERREICHT" });
  eq((await handle(post({ aktion: "schulleitung_anfragen", email: "a@b.de" }), m2.abh)).status, 429, "Limit");
  const m3 = mock({ rpcErr: "IRGENDWAS" });
  eq((await handle(post({ aktion: "schulleitung_anfragen", email: "a@b.de" }), m3.abh)).status, 500, "unbekannt → INTERN");
});

Deno.test("Schulleitung: Mailinhalt (Beteiligung, keine Pflichten, Gremien, Link)", async () => {
  const m = mock({});
  const res = await handle(post({ aktion: "schulleitung_anfragen", email: "leitung@schule.de" }), m.abh);
  eq(res.status, 200, "Status");
  const t = m.mails[0].text;
  for (const s of ["an den Einnahmen von Edufy beteiligt", "Vertragliche Pflichten gegenüber Edufy übernimmt die Schule dadurch nicht", "weitere Gremien", "https://edufy.test/schulleitung-zustimmung.html#token=TESTTOKEN", "widerrufen", "Vorsitz"]) {
    if (t.indexOf(s) === -1) throw new Error("fehlt: " + s);
  }
  if (t.indexOf("%") !== -1 || t.indexOf("30 %") !== -1) throw new Error("Prozentsatz in Mail");
});

Deno.test("Versand fehlgeschlagen → 502 + Ergebnis false", async () => {
  const m = mock({ mailOk: false });
  eq((await handle(post({ aktion: "schulleitung_anfragen", email: "a@b.de" }), m.abh)).status, 502, "502");
  eq(m.calls[1].params.p_erfolg, false, "Ergebnis false");
});

Deno.test("Beitritt: immer gleiche Antwort, Mail an alle Ansprechpersonen", async () => {
  const m = mock({});
  const body = { aktion: "beitritt_anfragen", schulname: "Goethe Gymnasium", plz: "12345", vorname: "Neu", nachname: "Person", email: "neu@x.de" };
  const r1 = await handle(post(body, false), m.abh);
  eq([r1.status, await r1.json()], [200, { ok: true }], "nicht gefunden");
  eq(m.mails.length, 0, "keine Mail");
  const m2 = mock({ beitritt: { gefunden: true, id: "b1", vereinsname: "FV", schulname: "Goethe", ort: "Ort", empfaenger: ["a@v.de", "b@v.de"] } });
  const r2 = await handle(post(body, false), m2.abh);
  eq([r2.status, await r2.json()], [200, { ok: true }], "gefunden");
  eq(m2.mails.map((x) => x.to), ["a@v.de", "b@v.de"], "Empfänger");
  if (m2.mails[0].text.indexOf("Neu Person (neu@x.de)") === -1) throw new Error("Name fehlt");
});

Deno.test("Beitritt: Eingaben geprüft", async () => {
  const m = mock({});
  eq((await handle(post({ aktion: "beitritt_anfragen", schulname: "X", plz: "12a45", vorname: "A", nachname: "B", email: "a@b.de" }), m.abh)).status, 400, "PLZ");
  eq((await handle(post({ aktion: "beitritt_anfragen", schulname: "X", plz: "12345", vorname: "", nachname: "B", email: "a@b.de" }), m.abh)).status, 400, "Vorname");
  eq((await handle(post({ aktion: "beitritt_anfragen", schulname: "X", plz: "12345", vorname: "A", nachname: "B", email: "kein" }), m.abh)).status, 400, "Mail");
  eq(m.calls.length, 0, "keine RPC");
});

Deno.test("Allgemein: Methode, Aktion, Konfiguration", async () => {
  const m = mock({});
  eq((await handle(new Request("https://f/x", { method: "GET" }), m.abh)).status, 405, "GET");
  eq((await handle(new Request("https://f/x", { method: "OPTIONS" }), m.abh)).status, 204, "OPTIONS");
  eq((await handle(post({ aktion: "x" }), m.abh)).status, 400, "Aktion");
  eq((await handle(new Request("https://f/x", { method: "POST", body: "[1]" }), m.abh)).status, 400, "Array");
  eq((await handle(post({ aktion: "schulleitung_anfragen", email: "a@b.de" }), mock({ cfg: false }).abh)).status, 503, "nicht konfiguriert");
});
