// Edge Function schueler-eltern-freigabe über HTTP (S-004/S-008): Function läuft als eigener Prozess,
// Supabase-REST/Auth und Mail-Anbieter (Brevo-Format) werden von einem Mock in diesem Test beantwortet.
// Quelle: QA-Scratchpad s009/test_freigabe.sh + mock_freigabe.ts (dort nur Vorher/Nachher-Vergleich, hier mit Erwartungswerten).
// Ports: erste zwei freie aus dem Block „eltern_freigabe_http“ (tests/deno/ports.json, Basis EDUFY_TEST_DENO_PORT 18780).
import { freiePorts } from "./ports.ts";
const [MOCK, FN] = freiePorts("eltern_freigabe_http", 2);
const FN_DATEI = new URL("../../supabase/functions/schueler-eltern-freigabe/index.ts", import.meta.url).pathname;

const log: { path: string; body: string }[] = [];
let kindMailScheitert = false;
const j = (s: number, o: unknown) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json" } });

function eq(ist: unknown, soll: unknown, msg: string) {
  if (JSON.stringify(ist) !== JSON.stringify(soll)) throw new Error(msg + ": ist " + JSON.stringify(ist) + " soll " + JSON.stringify(soll));
}

Deno.test("schueler-eltern-freigabe über HTTP", async (t) => {
  const ac = new AbortController();
  const mock = Deno.serve({ port: MOCK, hostname: "127.0.0.1", signal: ac.signal, onListen() {} }, async (req) => {
    const u = new URL(req.url);
    const body = req.method === "POST" ? await req.text() : "";
    log.push({ path: u.pathname, body });
    if (u.pathname === "/auth/v1/user") return req.headers.get("authorization") === "Bearer gut" ? j(200, { id: "kid-1" }) : j(401, {});
    if (u.pathname === "/rest/v1/rpc/schueler_eltern_mail_vorbereiten") return j(200, { consent_id: "c1", eltern_email: "mama@x.de", vorname: "Lena", ablauf_am: "2026-12-13T10:00:00Z" });
    if (u.pathname === "/rest/v1/rpc/schueler_eltern_mail_ergebnis") return new Response(null, { status: 204 });
    if (u.pathname === "/rest/v1/rpc/schueler_eltern_entscheidung_vorbereiten") {
      const p = JSON.parse(body);
      if (p.p_token.startsWith("ERSETZT")) return j(400, { message: "EDUFY:TOKEN_ERSETZT" });
      if (p.p_token.startsWith("AB16")) return j(400, { message: "EDUFY:AB_16" });
      return j(200, { art: "ablehnung", vorname: "Lena", kind_email: "lena@x.de" });
    }
    if (u.pathname === "/rest/v1/rpc/schueler_eltern_entscheidung_ausfuehren") return j(200, { zustand: "konto_geloescht", art: "ablehnung" });
    if (u.pathname === "/mail") {
      const m = JSON.parse(body);
      if (kindMailScheitert && m.to[0].email === "lena@x.de") return j(500, {});
      return j(201, { messageId: "x" });
    }
    return j(404, {});
  });

  const fn = new Deno.Command(Deno.execPath(), {
    args: ["run", "--allow-net", "--allow-env", FN_DATEI],
    env: {
      DENO_SERVE_ADDRESS: "tcp:127.0.0.1:" + FN,
      SUPABASE_URL: "http://127.0.0.1:" + MOCK, SUPABASE_ANON_KEY: "anon", SUPABASE_SERVICE_ROLE_KEY: "svc",
      EDUFY_SITE_URL: "https://edufy.example", EDUFY_MAIL_FROM: "hallo@edufy.example", EDUFY_MAIL_PROVIDER: "brevo",
      EDUFY_MAIL_API_KEY: "k", EDUFY_MAIL_API_URL: "http://127.0.0.1:" + MOCK + "/mail",
    },
    stdout: "piped", stderr: "piped",
  }).spawn();
  const F = "http://127.0.0.1:" + FN;
  try {
    // warten, bis die Function antwortet
    let bereit = false;
    for (let i = 0; i < 100 && !bereit; i++) {
      try { await (await fetch(F, { method: "OPTIONS" })).body?.cancel(); bereit = true; } catch { await new Promise((r) => setTimeout(r, 100)); }
    }
    if (!bereit) throw new Error("Function startet nicht auf Port " + FN);
    const post = async (auth: string | null, body: unknown) => {
      const h: Record<string, string> = { "content-type": "application/json" };
      if (auth) h.authorization = "Bearer " + auth;
      const r = await fetch(F, { method: "POST", headers: h, body: JSON.stringify(body) });
      return { status: r.status, json: await r.json() };
    };
    await t.step("ohne gültigen Login 401", async () => eq(await post("schlecht", {}), { status: 401, json: { error: "EDUFY:NICHT_ANGEMELDET" } }, "401"));
    await t.step("Eltern-Mail senden", async () => {
      eq(await post("gut", {}), { status: 200, json: { ok: true, eltern_email: "mama@x.de", ablauf_am: "2026-12-13T10:00:00Z" } }, "Mail");
      const m = log.filter((l) => l.path === "/mail").map((l) => JSON.parse(l.body));
      eq(m.length, 1, "eine Mail");
      eq(m[0].to[0].email, "mama@x.de", "Empfänger");
      eq(/token=[A-Za-z0-9_-]{43}/.test(m[0].htmlContent + m[0].textContent), true, "Link mit Token");
      const vorb = log.filter((l) => l.path === "/rest/v1/rpc/schueler_eltern_mail_vorbereiten").map((l) => JSON.parse(l.body));
      eq(vorb.length === 1 && /^[0-9a-f]{64}$/.test(String(vorb[0].p_token_hash)), true, "nur Hash an die Datenbank");
    });
    await t.step("unbekannte Aktion 400", async () => eq(await post("gut", { aktion: "x" }), { status: 400, json: { error: "EDUFY:UNGUELTIGE_ANFRAGE" } }, "400"));
    await t.step("Entscheidung: ersetzter Link 409", async () =>
      eq(await post("anon", { aktion: "eltern_entscheidung", token: "ERSETZT-xxxxxxxxxxxxxxxxxxxxx" }), { status: 409, json: { error: "EDUFY:TOKEN_ERSETZT" } }, "ersetzt"));
    await t.step("Entscheidung: Kind ist 16 → 409", async () =>
      eq(await post("anon", { aktion: "eltern_entscheidung", token: "AB16-xxxxxxxxxxxxxxxxxxxxxxxx" }), { status: 409, json: { error: "EDUFY:AB_16" } }, "ab16"));
    await t.step("Entscheidung: Ablehnung löscht, Kind informiert", async () =>
      eq(await post("anon", { aktion: "eltern_entscheidung", token: "GUT-xxxxxxxxxxxxxxxxxxxxxxxxx" }), { status: 200, json: { ok: true, zustand: "konto_geloescht", art: "ablehnung", kind_informiert: true } }, "ok"));
    await t.step("Kind-Mail scheitert → trotzdem gelöscht, kind_informiert=false", async () => {
      kindMailScheitert = true;
      eq(await post("anon", { aktion: "eltern_entscheidung", token: "GUT-xxxxxxxxxxxxxxxxxxxxxxxxx" }), { status: 200, json: { ok: true, zustand: "konto_geloescht", art: "ablehnung", kind_informiert: false } }, "fail");
    });
    await t.step("Token zu kurz 404", async () => eq(await post(null, { aktion: "eltern_entscheidung", token: "x" }), { status: 404, json: { error: "EDUFY:TOKEN_UNGUELTIG" } }, "kurz"));
    await t.step("CORS: x-region erlaubt", async () => {
      const r = await fetch(F, { method: "OPTIONS" });
      await r.body?.cancel();
      eq((r.headers.get("access-control-allow-headers") ?? "").includes("x-region"), true, "allow-headers");
    });
    await t.step("Protokoll ohne Mailadressen/Token", async () => {
      fn.kill("SIGTERM");
      const o = await fn.output().catch(() => null);
      const txt = o ? new TextDecoder().decode(o.stdout) + new TextDecoder().decode(o.stderr) : "";
      eq(/@|[A-Za-z0-9_-]{43}/.test(txt), false, "Function-Log enthält Adresse oder Token: " + txt);
    });
  } finally {
    try { fn.kill("SIGTERM"); } catch { /* schon beendet */ }
    try { await fn.status; } catch { /* egal */ }
    ac.abort();
    await mock.finished;
  }
});
