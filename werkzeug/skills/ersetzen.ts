import { cpSync, existsSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { PROJEKT_DATEI } from "./verteilung.ts";

/** Ersetzt einen Skill-Ordner aus der Werkbank und bewahrt eine eigene `projekt.md` des Projekts. */
export function skillErsetzen(quelle: string, ziel: string): void {
  const projektPfad = join(ziel, PROJEKT_DATEI);
  const projekt = existsSync(projektPfad) && statSync(projektPfad).isFile() ? readFileSync(projektPfad) : null;
  rmSync(ziel, { recursive: true, force: true });
  cpSync(quelle, ziel, { recursive: true });
  if (projekt !== null) writeFileSync(projektPfad, projekt);
}
