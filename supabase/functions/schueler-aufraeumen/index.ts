// Edufy – Edge Function „schueler-aufraeumen“ (S-009): Einstiegspunkt.
// Beschreibung, Secrets, Aufruf und Deploy: siehe Kopf von logik.ts und docs/BETRIEB.md.
import { antwort, handle, LOG } from "./logik.ts";

Deno.serve(async (req: Request): Promise<Response> => {
  try {
    return await handle(req);
  } catch (_e) {
    console.error(LOG + " Unerwarteter Fehler");
    return antwort(500, { error: "EDUFY:INTERN" });
  }
});
