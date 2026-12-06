import { cpSync, lstatSync, readFileSync, readlinkSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { PROJEKT_DATEI } from "./verteilung.ts";

type Gesichert = { art: "datei"; inhalt: Buffer } | { art: "symlink"; ziel: string } | null;

function projektLesen(pfad: string): Gesichert {
  const eintrag = lstatSync(pfad, { throwIfNoEntry: false });
  if (!eintrag) return null;
  if (eintrag.isSymbolicLink()) return { art: "symlink", ziel: readlinkSync(pfad) };
  if (eintrag.isFile()) return { art: "datei", inhalt: readFileSync(pfad) };
  return null;
}

/** Ersetzt einen Skill-Ordner aus der Werkbank und bewahrt eine eigene `projekt.md` des Projekts. */
export function skillErsetzen(quelle: string, ziel: string): void {
  const projektPfad = join(ziel, PROJEKT_DATEI);
  const projekt = projektLesen(projektPfad);
  rmSync(ziel, { recursive: true, force: true });
  cpSync(quelle, ziel, { recursive: true });
  if (projekt?.art === "symlink") symlinkSync(projekt.ziel, projektPfad);
  else if (projekt?.art === "datei") writeFileSync(projektPfad, projekt.inhalt);
}
