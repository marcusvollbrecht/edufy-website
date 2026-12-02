// =====================================================================
// Edufy – gemeinsamer RPC-Aufruf mit Service-Role (ohne Bibliothek, nur fetch).
// Genutzt von schueler-eltern-freigabe und schueler-aufraeumen.
// SUPABASE_URL und SUPABASE_SERVICE_ROLE_KEY stellt Supabase automatisch bereit.
// Fehler aus der Datenbank ('EDUFY:<CODE>') werden als RpcFehler(code) geworfen,
// alles andere als RpcFehler("INTERN"). Es wird nichts geloggt.
// =====================================================================
import { env } from "./mail.ts";

export type Json = Record<string, unknown>;

export class RpcFehler extends Error {
  code: string;
  constructor(code: string) {
    super(code);
    this.code = code;
  }
}

export async function rpc(name: string, params: Json): Promise<unknown> {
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
