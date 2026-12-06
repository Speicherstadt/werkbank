import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { skillErsetzen } from "./ersetzen.ts";

const ordner: string[] = [];

function neu(): string {
  const pfad = mkdtempSync(join(tmpdir(), "werkbank-ersetzen-"));
  ordner.push(pfad);
  return pfad;
}

afterEach(() => {
  while (ordner.length > 0) rmSync(ordner.pop()!, { recursive: true, force: true });
});

describe("skillErsetzen", () => {
  it("kopiert einen neuen Skill mitsamt references", () => {
    const basis = neu();
    const quelle = join(basis, "quelle");
    const ziel = join(basis, "ziel");
    mkdirSync(join(quelle, "references"), { recursive: true });
    writeFileSync(join(quelle, "SKILL.md"), "neu\n");
    writeFileSync(join(quelle, "references/a.md"), "ref\n");

    skillErsetzen(quelle, ziel);

    expect(readFileSync(join(ziel, "SKILL.md"), "utf8")).toBe("neu\n");
    expect(readFileSync(join(ziel, "references/a.md"), "utf8")).toBe("ref\n");
    expect(existsSync(join(ziel, "projekt.md"))).toBe(false);
  });

  it("ersetzt den Skill und veraltete Dateien, bewahrt aber projekt.md", () => {
    const basis = neu();
    const quelle = join(basis, "quelle");
    const ziel = join(basis, "ziel");
    mkdirSync(quelle, { recursive: true });
    mkdirSync(join(ziel, "references"), { recursive: true });
    writeFileSync(join(quelle, "SKILL.md"), "stand werkbank\n");
    writeFileSync(join(ziel, "SKILL.md"), "stand alt\n");
    writeFileSync(join(ziel, "references/veraltet.md"), "weg\n");
    writeFileSync(join(ziel, "projekt.md"), "# Haben\n\nSKR03 und SKR04.\n");

    skillErsetzen(quelle, ziel);

    expect(readFileSync(join(ziel, "SKILL.md"), "utf8")).toBe("stand werkbank\n");
    expect(existsSync(join(ziel, "references/veraltet.md"))).toBe(false);
    expect(readFileSync(join(ziel, "projekt.md"), "utf8")).toBe("# Haben\n\nSKR03 und SKR04.\n");
  });

  it("bewahrt eine als Symlink angelegte projekt.md als Symlink ohne sie aufzulösen", () => {
    const basis = neu();
    const quelle = join(basis, "quelle");
    const ziel = join(basis, "ziel");
    mkdirSync(quelle, { recursive: true });
    mkdirSync(ziel, { recursive: true });
    writeFileSync(join(quelle, "SKILL.md"), "neu\n");
    writeFileSync(join(ziel, "SKILL.md"), "alt\n");
    writeFileSync(join(basis, "gemeinsam.md"), "# Gemeinsam\n");
    symlinkSync("../gemeinsam.md", join(ziel, "projekt.md"));

    skillErsetzen(quelle, ziel);

    expect(lstatSync(join(ziel, "projekt.md")).isSymbolicLink()).toBe(true);
    expect(readlinkSync(join(ziel, "projekt.md"))).toBe("../gemeinsam.md");
  });

  it("folgt keinem Symlink als Ziel-Ordner, um eine externe projekt.md hineinzukopieren", () => {
    const basis = neu();
    const quelle = join(basis, "quelle");
    const extern = join(basis, "extern");
    const ziel = join(basis, "ziel");
    mkdirSync(quelle, { recursive: true });
    mkdirSync(extern, { recursive: true });
    writeFileSync(join(quelle, "SKILL.md"), "neu\n");
    writeFileSync(join(extern, "projekt.md"), "geheim\n");
    symlinkSync(extern, ziel);

    skillErsetzen(quelle, ziel);

    expect(existsSync(join(ziel, "projekt.md"))).toBe(false);
    expect(readFileSync(join(ziel, "SKILL.md"), "utf8")).toBe("neu\n");
  });

  it("ersetzt ein bestehendes Ziel auch dann, wenn es eine reguläre Datei ist", () => {
    const basis = neu();
    const quelle = join(basis, "quelle");
    const ziel = join(basis, "ziel");
    mkdirSync(quelle, { recursive: true });
    writeFileSync(join(quelle, "SKILL.md"), "neu\n");
    writeFileSync(ziel, "keine mappe\n");

    skillErsetzen(quelle, ziel);

    expect(readFileSync(join(ziel, "SKILL.md"), "utf8")).toBe("neu\n");
  });
});
