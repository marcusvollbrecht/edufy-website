// Mini-PostgREST für Tests: /rest/v1/rpc/<fn> → psql als service_role gegen E2E_DB (Verbindung über PGHOST/PGPORT/PGUSER);
// /mail → Mail-Mock (Brevo-Format), /mails und /rpcs zum Auslesen. Port: E2E_MOCK_PORT. Quelle: QA-Scratchpad s009/pgrest_mock.ts
const DB = Deno.env.get("E2E_DB") ?? "edufy_e2e";
const PORT = Number(Deno.env.get("E2E_MOCK_PORT") ?? "8789");
const FAIL_TO = (Deno.env.get("FAIL_TO") ?? "").split(",").filter((s) => s);
const mails: unknown[] = [];
const rpcs: string[] = [];
function lit(v: unknown): string {
  if (v === null || v === undefined) return "null";
  if (typeof v === "number" || typeof v === "boolean") return "'" + String(v) + "'";
  if (Array.isArray(v)) return "'{" + v.map((x) => '"' + String(x).replaceAll('"', '\\"') + '"').join(",").replaceAll("'", "''") + "}'";
  if (typeof v === "object") return "'" + JSON.stringify(v).replaceAll("'", "''") + "'";
  return "'" + String(v).replaceAll("'", "''") + "'";
}
async function psql(sql: string): Promise<{ ok: boolean; out: string; err: string }> {
  const p = new Deno.Command("psql", { args: ["-X", "-At", "-q", "-v", "ON_ERROR_STOP=1", "-d", DB], stdin: "piped", stdout: "piped", stderr: "piped" }).spawn();
  const w = p.stdin.getWriter();
  await w.write(new TextEncoder().encode(sql));
  await w.close();
  const o = await p.output();
  return { ok: o.success, out: new TextDecoder().decode(o.stdout).trim(), err: new TextDecoder().decode(o.stderr).trim() };
}
const j = (s: number, o: unknown) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json" } });
Deno.serve({ port: PORT, hostname: "127.0.0.1" }, async (req) => {
  const u = new URL(req.url);
  if (u.pathname === "/mails") return j(200, mails);
  if (u.pathname === "/rpcs") return j(200, rpcs);
  if (u.pathname === "/mail") {
    const m = JSON.parse(await req.text());
    const to = m.to[0].email;
    if (FAIL_TO.indexOf(to) !== -1) return j(500, {});
    mails.push({ to, subject: m.subject, text: m.textContent, html: m.htmlContent });
    return j(201, { messageId: "x" });
  }
  if (u.pathname.startsWith("/rest/v1/rpc/")) {
    if (req.headers.get("authorization") !== "Bearer svc" || req.headers.get("apikey") !== "svc") return j(401, { message: "JWT" });
    const fn = u.pathname.slice("/rest/v1/rpc/".length);
    if (!/^[a-z0-9_]+$/.test(fn)) return j(404, {});
    rpcs.push(fn);
    const body = JSON.parse((await req.text()) || "{}") as Record<string, unknown>;
    const args = Object.entries(body).map(([k, v]) => k + " => " + lit(v)).join(", ");
    const r = await psql("set role service_role; select coalesce(to_jsonb(public." + fn + "(" + args + "))::text, 'null');");
    if (!r.ok) return j(400, { message: r.err.replace(/^.*ERROR:\s+/s, "").split("\n")[0] });
    return new Response(r.out === "null" ? "" : r.out, { status: 200, headers: { "content-type": "application/json" } });
  }
  return j(404, {});
});
