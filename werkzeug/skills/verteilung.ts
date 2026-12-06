/*
 * Was der Sync der Skills in einem Projekt ändert, ohne Zugriff auf Dateien oder GitHub. Die Werkbank kennt ihre
 * Skills; im Projekt merkt sich `.agents/skills/.werkbank.json`, welche von dort kamen. Nur diese ersetzt oder
 * entfernt der Sync, eigene Skills des Projekts (etwa `checks`) bleiben unberührt.
 */

export const MANIFEST = ".agents/skills/.werkbank.json";
export const PROJEKT_DATEI = "projekt.md";

export type Manifest = { skills: string[] };

/** Manifest aus dem Projekt; fehlt es oder ist es kaputt, kam bisher nichts aus der Werkbank */
export function manifestLesen(inhalt: string | null): Manifest {
  if (inhalt === null) return { skills: [] };
  try {
    const { skills } = JSON.parse(inhalt) as { skills?: unknown };
    return { skills: Array.isArray(skills) ? skills.filter((name): name is string => typeof name === "string") : [] };
  } catch {
    return { skills: [] };
  }
}

export type Plan = { ersetzen: string[]; entfernen: string[]; konflikte: string[] };

/**
 * `werkbank`: Skills der Werkbank; `projekt`: Ordner unter .agents/skills im Projekt; `manifest`: was zuletzt kam.
 * Ein Skill, den das Projekt selbst unter demselben Namen hat (im Ordner, aber nicht im Manifest), ist ein Konflikt:
 * Der Sync überschreibt ihn nicht, das entscheidet ein Mensch.
 */
export function planen(werkbank: string[], projekt: string[], manifest: Manifest): Plan {
  const vonWerkbank = new Set(manifest.skills);
  const konflikte = werkbank.filter((name) => projekt.includes(name) && !vonWerkbank.has(name));
  const ersetzen = werkbank.filter((name) => !konflikte.includes(name));
  const entfernen = manifest.skills.filter((name) => !werkbank.includes(name) && projekt.includes(name));
  return { ersetzen, entfernen, konflikte };
}

export function manifestText(skills: string[]): string {
  return `${JSON.stringify({ $kommentar: "Skills aus https://github.com/Speicherstadt/werkbank; der Sync ersetzt sie (projekt.md bleibt erhalten), Änderungen dort machen", skills: [...skills].sort() }, null, 2)}\n`;
}

/**
 * Skills, die AGENTS.md des Projekts nicht nennt: Die Skill-Prüfung in „PR-Regeln“ verlangt jeden (pruefeAgentsMd),
 * der Pull Request des Syncs bliebe sonst rot. Ohne AGENTS.md meldet die Prüfung das schon selbst.
 */
export function fehlendInAgentsMd(agents: string | null, skills: string[]): string[] {
  return agents === null ? [] : skills.filter((name) => !agents.includes(`\`${name}\``));
}

/** Kurze Erklärung je Skill aus vorlagen/AGENTS.md der Werkbank, wie `name` (Erklärung); ohne Klammer keine */
export function erklaerungen(vorlage: string): Record<string, string> {
  return Object.fromEntries([...vorlage.matchAll(/`([\w-]+)` \(([^)]*)\)/g)].map(([, name, text]) => [name, text.replace(/\s+/g, " ").trim()]));
}

/**
 * Trägt fehlende Skills in AGENTS.md des Projekts ein, damit der Pull Request des Syncs nicht an der Skill-Prüfung
 * scheitert. Nach der Vorlage endet die Liste der Werkbank mit dem Satz, der mit „Aus der Werkbank“ beginnt; die
 * Skills kommen vor dessen Punkt. Fehlt der Satz, kommt eine eigene Zeile unter „## Skills“, sonst ans Ende.
 * Wie es danach klingt, prüft ein Mensch im Pull Request.
 */
export function agentsMdErgaenzen(agents: string, fehlend: string[], texte: Record<string, string>): string {
  if (fehlend.length === 0) return agents;
  const liste = fehlend.map((name) => (texte[name] ? `\`${name}\` (${texte[name]})` : `\`${name}\``)).join(",\n");
  const start = agents.indexOf("Aus der Werkbank");
  const ende = start < 0 ? -1 : agents.slice(start).search(/\.(\s|$)/);
  if (ende >= 0) {
    const punkt = start + ende;
    return `${agents.slice(0, punkt)},\n${liste}${agents.slice(punkt)}`;
  }
  const zeile = `Weitere aus der Werkbank: ${liste}.`;
  const skills = /^## Skills[^\n]*\n/m.exec(agents);
  if (skills) {
    const nach = skills.index + skills[0].length;
    return `${agents.slice(0, nach)}\n${zeile}\n${agents.slice(nach)}`;
  }
  return `${agents.trimEnd()}\n\n## Skills\n\n${zeile}\n`;
}

export function prBeschreibung(werkbankSha: string, plan: Plan, fehlend: string[] = []): string {
  const zeilen = [
    `Übernimmt die Skills aus der Werkbank (Stand Speicherstadt/werkbank@${werkbankSha.slice(0, 7)}).`,
    "",
    `Ersetzt: ${plan.ersetzen.map((name) => `\`${name}\``).join(", ") || "nichts"}`,
  ];
  if (plan.entfernen.length > 0) zeilen.push(`Entfernt (nicht mehr in der Werkbank): ${plan.entfernen.map((name) => `\`${name}\``).join(", ")}`);
  if (plan.konflikte.length > 0)
    zeilen.push(
      "",
      `Nicht übernommen, weil das Projekt einen eigenen Skill mit demselben Namen hat: ${plan.konflikte.map((name) => `\`${name}\``).join(", ")}. Umbenennen oder löschen, dann übernimmt der nächste Sync ihn.`,
    );
  if (fehlend.length > 0)
    zeilen.push(
      "",
      `In AGENTS.md ergänzt: ${fehlend.map((name) => `\`${name}\``).join(", ")}, mit der Erklärung aus vorlagen/AGENTS.md der Werkbank. Ohne den Eintrag bliebe die Skill-Prüfung rot; die Formulierung bitte prüfen und bei Bedarf in diesem Pull Request anpassen.`,
    );
  zeilen.push(
    "",
    "Änderungen an diesen Skills gehören in die Werkbank, nicht hierher: Der nächste Sync überschreibt sie (eine eigene `projekt.md` im Skill-Ordner bleibt erhalten).",
  );
  return zeilen.join("\n");
}
