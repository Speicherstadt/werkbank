import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { agentsMdErgaenzen, erklaerungen, fehlendInAgentsMd, manifestLesen, manifestText, planen, prBeschreibung } from "./verteilung.ts";

describe("planen", () => {
  it("ersetzt die Skills der Werkbank und lässt eigene des Projekts stehen", () => {
    expect(planen(["beitrag", "tdd-review"], ["beitrag", "checks"], { skills: ["beitrag"] })).toEqual({
      ersetzen: ["beitrag", "tdd-review"],
      entfernen: [],
      konflikte: [],
    });
  });

  it("entfernt, was aus der Werkbank kam und dort nicht mehr ist", () => {
    expect(planen(["beitrag"], ["beitrag", "alt", "checks"], { skills: ["beitrag", "alt"] }).entfernen).toEqual(["alt"]);
  });

  it("überschreibt keinen eigenen Skill mit demselben Namen", () => {
    expect(planen(["release", "beitrag"], ["release"], { skills: [] })).toEqual({ ersetzen: ["beitrag"], entfernen: [], konflikte: ["release"] });
  });
});

describe("manifest", () => {
  it("liest ein fehlendes oder kaputtes Manifest als leer", () => {
    expect(manifestLesen(null)).toEqual({ skills: [] });
    expect(manifestLesen("{kaputt")).toEqual({ skills: [] });
    expect(manifestLesen(manifestText(["b", "a"]))).toEqual({ skills: ["a", "b"] });
  });
});

describe("prBeschreibung", () => {
  it("nennt Ersetztes, Entferntes und Konflikte", () => {
    const text = prBeschreibung("0123456789abcdef", { ersetzen: ["beitrag"], entfernen: ["alt"], konflikte: ["release"] });
    expect(text).toContain("werkbank@0123456");
    expect(text).toContain("Entfernt (nicht mehr in der Werkbank): `alt`");
    expect(text).toContain("eigenen Skill mit demselben Namen hat: `release`");
    expect(text).toContain("`projekt.md`");
  });
});

describe("fehlendInAgentsMd", () => {
  it("nennt Skills, die AGENTS.md des Projekts nicht in Backticks nennt", () => {
    expect(fehlendInAgentsMd("Skills: `beitrag`, tdd-review", ["beitrag", "tdd-review"])).toEqual(["tdd-review"]);
    expect(fehlendInAgentsMd(null, ["beitrag"])).toEqual([]);
  });

  it("nennt in der Beschreibung, was in AGENTS.md ergänzt wurde", () => {
    const plan = { ersetzen: ["sicherheit-pruefen"], entfernen: [], konflikte: [] };
    expect(prBeschreibung("0123456789abcdef", plan, ["sicherheit-pruefen"])).toContain("In AGENTS.md ergänzt: `sicherheit-pruefen`");
    expect(prBeschreibung("0123456789abcdef", plan)).not.toContain("AGENTS.md");
  });
});

describe("agentsMdErgaenzen", () => {
  const texte = { "sicherheit-pruefen": "Lücken mit Angriffstest belegen", neu: "etwas Neues" };
  const projekt = `# Hinweise

## Skills

Die Schritte stehen in .agents/skills. Aus der Werkbank (gleich in allen Projekten): \`beitrag\` (Branch und Pull
Request) und \`vorhaben-klaeren\` (Plan durchfragen).
Aus diesem Projekt: \`checks\` (alle Prüfungen).

## Nie
`;

  it("liest die Erklärungen aus der Vorlage, auch über Zeilenumbrüche", () => {
    expect(erklaerungen("`beitrag` (Branch,\nCommits), `release` und `tdd-review` (Review)")).toEqual({ beitrag: "Branch, Commits", "tdd-review": "Review" });
  });

  it("hängt fehlende Skills an den Satz der Werkbank, vor dessen Punkt", () => {
    const neu = agentsMdErgaenzen(projekt, ["sicherheit-pruefen", "ohne-text"], texte);
    expect(neu).toContain("(Plan durchfragen),\n`sicherheit-pruefen` (Lücken mit Angriffstest belegen),\n`ohne-text`.\nAus diesem Projekt: `checks`");
    expect(fehlendInAgentsMd(neu, ["sicherheit-pruefen", "ohne-text", "beitrag"])).toEqual([]);
  });

  it("legt ohne den Satz eine Zeile unter ## Skills an, ohne Abschnitt einen neuen", () => {
    expect(agentsMdErgaenzen("# A\n\n## Skills\n\nEigene.\n", ["neu"], texte)).toBe(
      "# A\n\n## Skills\n\nWeitere aus der Werkbank: `neu` (etwas Neues).\n\nEigene.\n",
    );
    expect(agentsMdErgaenzen("# A\n", ["neu"], texte)).toBe("# A\n\n## Skills\n\nWeitere aus der Werkbank: `neu` (etwas Neues).\n");
  });

  it("lässt AGENTS.md unverändert, wenn nichts fehlt", () => {
    expect(agentsMdErgaenzen(projekt, [], texte)).toBe(projekt);
  });

  it("findet die Erklärung von sicherheit-pruefen in der echten Vorlage", () => {
    const vorlage = readFileSync(new URL("../../vorlagen/AGENTS.md", import.meta.url), "utf8");
    expect(erklaerungen(vorlage)["sicherheit-pruefen"]).toContain("Angriffstest");
  });
});
