// Edge Function schueler-aufraeumen (S-009): Secret-Prüfung, Dry-Run, Warnmail. Quelle: QA-Scratchpad s009/logik_test.ts
import { baueWarnMail, handle, istDryRun, secretPasst } from "../../supabase/functions/schueler-aufraeumen/logik.ts";
function eq(a: unknown, b: unknown) { if (a !== b) throw new Error("ist " + String(a) + " soll " + String(b)); }
const S = "x".repeat(32);
Deno.test("secret: korrekt", async () => eq(await secretPasst(S, S), true));
Deno.test("secret: falsch", async () => eq(await secretPasst(S + "y", S), false));
Deno.test("secret: leer", async () => eq(await secretPasst("", S), false));
Deno.test("secret: erwartetes Secret zu kurz", async () => eq(await secretPasst("abc", "abc"), false));
Deno.test("dry_run Parameter", () => {
  eq(istDryRun("http://x/?dry_run=1"), true); eq(istDryRun("http://x/?dry_run=true"), true);
  eq(istDryRun("http://x/?dry_run=0"), false); eq(istDryRun("http://x/"), false);
});
Deno.test("Warnmail: Datum, Link, Version, kein Zeilenumbruch im Vornamen", () => {
  Deno.env.set("EDUFY_SITE_URL", "https://edufy.example");
  const m = baueWarnMail({ id: "1", email: "a@x.de", vorname: "Lena\nBcc: x", loeschung_ab: "2027-01-15T10:00:00+00:00" }, "https://edufy.example");
  eq(m.text.includes("ab dem 15. Januar 2027"), true);
  eq(m.text.includes("Hallo Lena Bcc: x,"), true);
  eq(m.html.includes("kopiere diesen Link in deinen Browser"), true);
  eq(m.text.includes("loeschwarnung-v1-2026-12-02"), true);
});
Deno.test("handle: ohne Secret-Konfiguration 503", async () => {
  Deno.env.delete("EDUFY_CRON_SECRET");
  const r = await handle(new Request("http://x/", { method: "POST" }));
  eq(r.status, 503); await r.body?.cancel();
});
Deno.test("handle: falsches Secret 401, keine RPC", async () => {
  Deno.env.set("EDUFY_CRON_SECRET", S);
  Deno.env.set("SUPABASE_URL", "http://127.0.0.1:9"); // würde scheitern, falls aufgerufen
  const r = await handle(new Request("http://x/", { method: "POST", headers: { "x-edufy-cron-secret": "falsch" } }));
  eq(r.status, 401); await r.body?.cancel();
});
