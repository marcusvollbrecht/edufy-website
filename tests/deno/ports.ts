// Feste Port-Bereiche für die Deno-Tests (D-005) – Gegenstück zu tests/e2e/lib/ports.json.
// Jeder Test hat einen Block à 10 Ports (tests/deno/ports.json, Basis EDUFY_TEST_DENO_PORT = 18780) und nimmt die
// ersten freien Ports daraus. So stören sich zwei parallele Gesamtläufe nicht (vorher: feste Ports, der zweite Lauf
// sprach still mit den Servern des ersten).
// Als Modul:  import { freiePorts } from "./ports.ts";  const [mock, fn] = freiePorts("eltern_freigabe_http", 2);
// Als Skript: deno run --allow-read --allow-env --allow-net tests/deno/ports.ts aufraeumen_e2e 4   → "18790 18791 18792 18793"
const TAB: Record<string, number | string> = JSON.parse(Deno.readTextFileSync(new URL("./ports.json", import.meta.url)));

export function bereich(name: string): number {
  const block = TAB[name];
  if (typeof block !== "number") throw new Error('Kein Port-Bereich für "' + name + '" – in tests/deno/ports.json eintragen');
  return Number(Deno.env.get("EDUFY_TEST_DENO_PORT") ?? "18780") + 10 * block;
}

export function frei(port: number): boolean {
  try {
    Deno.listen({ hostname: "127.0.0.1", port }).close();
    return true;
  } catch (e) {
    if (e instanceof Deno.errors.AddrInUse) return false;
    throw e;
  }
}

export function freiePorts(name: string, anzahl: number): number[] {
  const start = bereich(name);
  const ports: number[] = [];
  for (let p = start; p < start + 10 && ports.length < anzahl; p++) if (frei(p)) ports.push(p);
  if (ports.length < anzahl) throw new Error("Ports " + start + "–" + (start + 9) + " belegt? EDUFY_TEST_DENO_PORT setzen.");
  return ports;
}

if (import.meta.main) {
  const [name, n] = Deno.args;
  console.log(freiePorts(name, Number(n || "1")).join(" "));
}
