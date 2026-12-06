import { cpSync, lstatSync, readFileSync, readlinkSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { PROJEKT_DATEI } from "./verteilung.ts";

type Gesichert = { art: "datei"; inhalt: Buffer } | { art: "symlink"; ziel: string } | null;

function projektLesen(ziel: string): Gesichert {
  if (!lstatSync(ziel, { throwIfNoEntry: false })?.isDirectory()) return null;
  const pfad = join(ziel, PROJEKT_DATEI);
  const eintrag = lstatSync(pfad, { throwIfNoEntry: false });
  if (!eintrag) return null;
  if (eintrag.isSymbolicLink()) return { art: "symlink", ziel: readlinkSync(pfad) };
  if (eintrag.isFile()) return { art: "datei", inhalt: readFileSync(pfad) };
  return null;
}

/** Ersetzt einen Skill-Ordner aus der Werkbank und bewahrt eine eigene `projekt.md` des Projekts. */
export function skillErsetzen(quelle: string, ziel: string): void {
  const projekt = projektLesen(ziel);
  const projektPfad = join(ziel, PROJEKT_DATEI);
  rmSync(ziel, { recursive: true, force: true });
  cpSync(quelle, ziel, { recursive: true });
  if (projekt?.art === "symlink") symlinkSync(projekt.ziel, projektPfad);
  else if (projekt?.art === "datei") writeFileSync(projektPfad, projekt.inhalt);
}
