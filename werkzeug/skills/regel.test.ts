import { describe, expect, it } from "vitest";
import { ANWEISUNG_MAX, pruefeAgentsMd, BESCHREIBUNG_MAX, HAUPTTEIL_MAX, pruefeAnweisung, pruefeSkill, verweise } from "./regel.ts";

const skill = (beschreibung: string, rumpf = "Ablauf.", name = "beispiel") => `---\nname: "${name}"\ndescription: "${beschreibung}"\n---\n\n${rumpf}\n`;

describe("pruefeSkill", () => {
  it("lässt einen kurzen Skill mit genannten Referenzen und optionaler projekt.md durch", () => {
    const inhalt = skill("Wann laden.", "Vorlagen in `references/vorlagen.md`.");
    expect(pruefeSkill({ ordner: "beispiel", inhalt, dateien: ["SKILL.md", "projekt.md", "references/vorlagen.md"] })).toEqual([]);
  });

  it("meldet einen falschen Namen und eine fehlende Beschreibung", () => {
    const messages = pruefeSkill({ ordner: "beispiel", inhalt: "---\nname: anders\n---\nText", dateien: ["SKILL.md"] }).map((b) => b.message);
    expect(messages).toEqual([expect.stringContaining("erwartet „beispiel“"), "description fehlt im Front Matter"]);
  });

  it("meldet eine lange Beschreibung und einen langen Hauptteil", () => {
    const inhalt = skill("x".repeat(BESCHREIBUNG_MAX + 1), "wort ".repeat(HAUPTTEIL_MAX + 1));
    const messages = pruefeSkill({ ordner: "beispiel", inhalt, dateien: ["SKILL.md"] }).map((b) => b.message);
    expect(messages).toEqual([expect.stringContaining("description hat"), expect.stringContaining("Wörter")]);
  });

  it("liest mehrzeilige YAML-Beschreibungen (>-, |) und prüft ihre echte Länge", () => {
    const gefaltet = `---\nname: beispiel\ndescription: >-\n  ${"a".repeat(200)}\n  ${"b".repeat(150)}\n---\n\nAblauf.\n`;
    const literal = `---\nname: beispiel\ndescription: |\n  ${"c".repeat(200)}\n  ${"d".repeat(150)}\n---\n\nAblauf.\n`;
    const kurz = "---\nname: 'beispiel'\ndescription: >-\n  Wann der Skill\n  geladen wird.\n---\n\nAblauf.\n";
    expect(pruefeSkill({ ordner: "beispiel", inhalt: gefaltet, dateien: ["SKILL.md"] }).map((b) => b.message)).toEqual([
      expect.stringContaining("description hat 351 Zeichen"),
    ]);
    expect(pruefeSkill({ ordner: "beispiel", inhalt: literal, dateien: ["SKILL.md"] }).map((b) => b.message)).toEqual([
      expect.stringContaining("description hat 351 Zeichen"),
    ]);
    expect(pruefeSkill({ ordner: "beispiel", inhalt: kurz, dateien: ["SKILL.md"] })).toEqual([]);
  });

  it("erkennt auch umbrochene Plain-/Anführungszeichen-Beschreibungen und Block-Header wie >2-", () => {
    const plain = `---\nname: beispiel\ndescription: ${"a".repeat(200)}\n  ${"b".repeat(150)}\n---\n\nAblauf.\n`;
    const zitiert = `---\nname: beispiel\ndescription: "${"c".repeat(200)}\n  ${"d".repeat(150)}"\n---\n\nAblauf.\n`;
    const einrueckungVorChomp = `---\nname: beispiel\ndescription: >2-\n  ${"e".repeat(200)}\n  ${"f".repeat(150)}\n---\n\nAblauf.\n`;
    expect(pruefeSkill({ ordner: "beispiel", inhalt: plain, dateien: ["SKILL.md"] }).map((b) => b.message)).toEqual([
      expect.stringContaining("description hat 351 Zeichen"),
    ]);
    expect(pruefeSkill({ ordner: "beispiel", inhalt: zitiert, dateien: ["SKILL.md"] }).map((b) => b.message)).toEqual([
      expect.stringContaining("description hat 351 Zeichen"),
    ]);
    expect(pruefeSkill({ ordner: "beispiel", inhalt: einrueckungVorChomp, dateien: ["SKILL.md"] }).map((b) => b.message)).toEqual([
      expect.stringContaining("description hat 351 Zeichen"),
    ]);
  });

  it("entquotet auch Werte, die im YAML erst auf der nächsten Zeile beginnen", () => {
    const gueltig = `---\nname:\n  "beispiel"\ndescription:\n  "${"a".repeat(BESCHREIBUNG_MAX)}"\n---\n\nAblauf.\n`;
    const leer = '---\nname: beispiel\ndescription:\n  ""\n---\n\nAblauf.\n';
    expect(pruefeSkill({ ordner: "beispiel", inhalt: gueltig, dateien: ["SKILL.md"] })).toEqual([]);
    expect(pruefeSkill({ ordner: "beispiel", inhalt: leer, dateien: ["SKILL.md"] }).map((b) => b.message)).toEqual(["description fehlt im Front Matter"]);
  });

  it("lässt erzeugte Skills lang", () => {
    const inhalt = skill("Wann laden.", "wort ".repeat(HAUPTTEIL_MAX + 1), "belegvorlage");
    expect(pruefeSkill({ ordner: "belegvorlage", inhalt, dateien: ["SKILL.md"] }, ["belegvorlage"])).toEqual([]);
  });

  it("meldet fehlende und nie genannte Referenzen", () => {
    const inhalt = skill("Wann laden.", "Siehe `references/fehlt.md`.");
    const messages = pruefeSkill({ ordner: "beispiel", inhalt, dateien: ["SKILL.md", "references/waise.md"] }).map((b) => b.message);
    expect(messages).toEqual([expect.stringContaining("references/fehlt.md genannt"), expect.stringContaining("references/waise.md nennt SKILL.md nicht")]);
  });
});

describe("verweise", () => {
  it("findet Pfade in Backticks und Links, ohne fremde Pfade", () => {
    expect(verweise("`references/a.md`, [b](references/b.md), docs/references/c.md")).toEqual(["references/a.md", "references/b.md"]);
  });
});

describe("pruefeAnweisung", () => {
  it("zählt Zeichen, nicht Bytes", () => {
    expect(pruefeAnweisung("CLAUDE.md", "ü".repeat(ANWEISUNG_MAX))).toEqual([]);
    expect(pruefeAnweisung("CLAUDE.md", "x".repeat(ANWEISUNG_MAX + 1))[0].message).toContain("höchstens");
  });
});

describe("pruefeAgentsMd", () => {
  it("meldet Skills, die AGENTS.md nicht nennt", () => {
    const inhalt = "Skills: `checks` (Prüfungen), `beitrag`.";
    expect(pruefeAgentsMd(inhalt, ["checks", "beitrag"])).toEqual([]);
    expect(pruefeAgentsMd(inhalt, ["checks", "release"]).map((b) => b.message)).toEqual([expect.stringContaining("`release`")]);
  });

  it("zählt einen Namen nur in Backticks, nicht als Teil eines längeren", () => {
    expect(pruefeAgentsMd("`beitrag-pruefen`", ["beitrag"])).toHaveLength(1);
  });
});
