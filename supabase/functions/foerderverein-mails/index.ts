// Edufy – Edge Function „foerderverein-mails“ (Beschreibung: logik.ts)
// Deploy: supabase functions deploy foerderverein-mails
import { antwort, handle, LOG } from "./logik.ts";

Deno.serve(async (req: Request): Promise<Response> => {
  try {
    return await handle(req);
  } catch (_e) {
    console.error(LOG + " Unerwarteter Fehler");
    return antwort(req, 500, { error: "EDUFY:INTERN" });
  }
});
