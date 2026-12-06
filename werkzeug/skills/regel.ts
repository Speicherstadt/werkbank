/*
 * Regeln für die Skills in .agents/skills/: Die Beschreibung entscheidet, wann ein
 * Agent den Skill lädt, und steht in jeder Session im Kontext; sie bleibt deshalb kurz. Der Hauptteil wird bei jedem
 * Aufruf ganz gelesen; was nur ein Teil der Aufrufe braucht, liegt unter references/ und wird bei Bedarf geladen.
 */

/** Zeichen der Beschreibung im Front Matter; die längsten vor der Einführung hatten über 900 */
export const BESCHREIBUNG_MAX = 320;
/** Wörter im Hauptteil (SKILL.md ohne Front Matter), wie `wc -w` */
export const HAUPTTEIL_MAX = 1500;

export type Skill = { ordner: string; inhalt: string; dateien: string[] };
export type Befund = { skill: string; message: string };

const BLOCK_HEADER = /^[|>](?:[+-]?\d*|\d+[+-]?)(?:\s+#.*)?$/;

function entquoten(wert: string): string {
  if (wert.length >= 2 && ((wert.startsWith('"') && wert.endsWith('"')) || (wert.startsWith("'") && wert.endsWith("'")))) {
    return wert.slice(1, -1);
  }
  return wert;
}

function yamlFeld(kopf: string, name: string): string | undefined {
  const zeilen = kopf.split(/\r?\n/);
  const start = zeilen.findIndex((zeile) => new RegExp(`^${name}:(?:\\s|$)`).test(zeile));
  if (start < 0) return undefined;
  const rest = zeilen[start].slice(name.length + 1).trim();
  const block: string[] = [];
  for (let i = start + 1; i < zeilen.length; i++) {
    if (zeilen[i].trim() === "") block.push("");
    else if (/^\s+/.test(zeilen[i])) block.push(zeilen[i].trim());
    else break;
  }
  while (block.at(-1) === "") block.pop();
  if (BLOCK_HEADER.test(rest)) {
    const text = (rest.startsWith("|") ? block.join("\n") : block.join(" ")).trim();
    return text || undefined;
  }
  const text = entquoten((rest ? [rest, ...block] : block).join(" ").trim());
  return text || undefined;
}

export function frontMatter(inhalt: string): { name?: string; description?: string; rumpf: string } {
  const treffer = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(inhalt);
  if (!treffer) return { rumpf: inhalt };
  return {
    name: yamlFeld(treffer[1], "name"),
    description: yamlFeld(treffer[1], "description"),
    rumpf: inhalt.slice(treffer[0].length),
  };
}

const woerter = (text: string) => text.split(/\s+/).filter(Boolean).length;

/** Pfade unter references/, die der Text nennt, als Link oder in Backticks */
export function verweise(text: string): string[] {
  return [...new Set([...text.matchAll(/(?<![\w/])references\/[\w./-]+\.md/g)].map((t) => t[0]))];
}

/** `erzeugt`: Skills, die ein Skript schreibt (Nachschlagewerk); ihre Länge prüft das Projekt selbst */
export function pruefeSkill({ ordner, inhalt, dateien }: Skill, erzeugt: string[] = []): Befund[] {
  const befunde: string[] = [];
  const { name, description, rumpf } = frontMatter(inhalt);
  if (name !== ordner) befunde.push(`name „${name ?? ""}“ im Front Matter, erwartet „${ordner}“`);
  if (!description) befunde.push("description fehlt im Front Matter");
  else if (description.length > BESCHREIBUNG_MAX)
    befunde.push(`description hat ${description.length} Zeichen, höchstens ${BESCHREIBUNG_MAX}: nur sagen, wann der Skill geladen wird`);
  const anzahl = woerter(rumpf);
  if (!erzeugt.includes(ordner) && anzahl > HAUPTTEIL_MAX)
    befunde.push(`SKILL.md hat ${anzahl} Wörter, höchstens ${HAUPTTEIL_MAX}: was nur ein Teil der Aufrufe braucht, nach references/`);
  const referenzen = dateien.filter((datei) => datei.startsWith("references/"));
  const genannt = verweise(inhalt);
  for (const pfad of genannt) if (!dateien.includes(pfad)) befunde.push(`${pfad} genannt, gibt es aber nicht`);
  for (const datei of referenzen) if (!genannt.includes(datei)) befunde.push(`${datei} nennt SKILL.md nicht, kein Agent lädt sie`);
  return befunde.map((message) => ({ skill: ordner, message }));
}

/**
 * Zeichen in CLAUDE.md und AGENTS.md: Beide liest jede Session ganz. OpenClaw hält seine AGENTS.md unter 20.000
 * Zeichen; unsere lag bei der Einführung unter 7.000, die Grenze lässt Platz, ohne dass sie unbemerkt wächst.
 */
export const ANWEISUNG_MAX = 10000;

export function pruefeAnweisung(datei: string, inhalt: string): Befund[] {
  const zeichen = [...inhalt].length;
  if (zeichen <= ANWEISUNG_MAX) return [];
  return [{ skill: datei, message: `${zeichen} Zeichen, höchstens ${ANWEISUNG_MAX}: Schritte gehören in einen Skill, Regeln in docs/` }];
}

/**
 * Andere Agenten als Claude (Codex und weitere) finden die Skills über AGENTS.md, nicht über die Beschreibung im Front
 * Matter. Fehlt dort ein Skill, kennt ihn nur Claude.
 */
export function pruefeAgentsMd(inhalt: string, skills: string[]): Befund[] {
  return skills
    .filter((skill) => !inhalt.includes(`\`${skill}\``))
    .map((skill) => ({ skill: "AGENTS.md", message: `nennt den Skill \`${skill}\` nicht; andere Agenten als Claude finden ihn sonst nicht` }));
}
