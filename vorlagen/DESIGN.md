# Gestaltung von <Projekt>

<!-- Vorlage aus https://github.com/Speicherstadt/werkbank (vorlagen/DESIGN.md).
     Maßstab für neue Seiten, Änderungen an der Oberfläche und den Skill `design-pruefen`.
     Platzhalter in <…> füllen; eine neue Gestaltungsregel kommt im selben Pull Request hierher. -->

Regeln für alles, was man in <Projekt> sieht und bedient, für Menschen und Agenten. Bei Widerspruch gilt diese Datei;
die konkreten Token-Werte stehen im Stylesheet der App (`<pfad/zu/styles.css>`), nicht doppelt hier.

## Grundsätze

- **Betriebsmodus:** <**Operate** / **Read**> – Arbeitswerkzeug für kleine Betriebe: Präzision, Überblick und Ruhe
  zählen mehr als Dekoration.
- **Ruhig und dicht:** viel Information auf wenig Platz, ohne Gedränge; keine Verläufe, keine Schatten außer an
  schwebenden Elementen (Dialoge, Popovers, Menüs).
- **Eine Hauptaktion je Ansicht**, dunkel bzw. im Akzent gefüllt (`primary`); alles andere umrandet (`outline`) oder
  schlicht (`ghost`). Zeilenaktionen sind nie `primary`.
- **Nichts springt:** Laden ersetzt keinen vorhandenen Inhalt; Buttons behalten beim Klick ihre Breite.
- **Speicherstadt-Basis:** neue Apps nutzen Tailwind CSS v4 mit Zinc-Grautönen, **Geist** und **Geist Mono** (selbst
  gehostet, keine fremden Schriftserver) sowie Hell- und Dunkelmodus (System-Standard, umschaltbar). Ältere Apps mit
  eigenem CSS (`haben`, `belegt`) behalten ihren Stil.

## Farben und Tokens

Farben nur als CSS-Variablen aus `<pfad/zu/styles.css>`, nie als rohe Farbwerte in Komponenten. Kein Status nur über
Rot/Grün: dazu immer Text oder Symbol mit Beschriftung.

| Token | Wofür |
| --- | --- |
| `<--bg / --background>`, `<--side / --muted>` | Seite, Seitenleiste und ruhige Flächen |
| `<--fg / --foreground>`, `<--muted-foreground>` | Text und Nebentext (mindestens 4,5:1 Kontrast) |
| `<--border>` | Linien, Rahmen von Karten und Tabellen |
| `<--primary>`, `<--primary-foreground>` | Hauptaktion und Text darauf |
| `<--accent>` | <Wofür der Akzent in dieser App steht> |
| `<--ok / --success>`, `<--warn / --warning>`, `<--danger>` | Erfolg, Warnung, Fehler/Löschen |

## Typografie, Icons und Maße

- **Geist** für Text, **Geist Mono** für Kennungen, Codes, Pfade und URLs; Ziffern in Tabellen mit `tabular-nums`.
- **4-px-Raster** für Abstände und Größen (2-px-Schritte nur unter 20 px), feste Typo-Skala statt freier Pixelwerte.
- **Icons** aus `lucide` / `lucide-react`, einheitliche Strichstärke, mit `aria-hidden` neben Text oder `aria-label`
  am Button.
- **Satzschreibung** (kein `uppercase` außer für Mono-Codes, kein `italic` für Labels).

## Aufbau und Bildschirmgrößen

- **Desktop:** <Seitenleiste links ab `md`/`lg`, Kopfzeile der Seite mit Titel links und Hauptaktion rechts>.
- **Handy (unter `md`):** <Tab-Leiste unten oder waagerecht scrollbare Navigation; Tabellen scrollen im eigenen Rahmen,
  nie die ganze Seite; Berührungsziele mindestens 44 px>.
- **Zustände:** jede Ansicht deckt Laden, Leer (mit nächstem Schritt) und Fehler (mit Ursache und Handlung, ohne
  interne Details) ab.

## Komponenten und Vorlagen

Styling und Layout bleiben im eigenen Repo (shadcn/ui-Prinzip); nur fehleranfällige Barrierefreiheits- und
Fokus-Mechanik kommt aus Headless-Primitives oder nativen Elementen (`<dialog>`):

- **React:** Radix (`radix-ui` / `@radix-ui/*`) mit lokalen Komponenten in `src/components/ui/` – Referenz:
  `Speicherstadt/kontext` und `Speicherstadt/verzweigt`.
- **Solid 2:** lokale Komponenten in `packages/ui/` – Referenz: `Speicherstadt/kennwort` und `Speicherstadt/soll`
  (langfristig gemeinsame Headless-Primitives über `bausteine`).
- **Wiederkehrende Seitenmuster (als Referenz statt Paket):**
  - Einstellungen mit linker Bereichsnavigation: `verzweigt` / `kontext`
  - Listen & Filter mit Tastatursteuerung (`j`/`k`, `?`-Hilfe): `verzweigt` / `kontext`
  - Bestätigungs- und Löschdialoge (Hauptaktion rechts, Löschen links): `kontext` / `abgeholt`
  - Anmeldung, Passkeys und 2FA-Karten: `haben` / `kontext`

## Barrierefreiheit und Bewegung

- Kontrast nach WCAG AA (4,5:1 für Text, 3:1 für Bedienelemente und Rahmen) hell und dunkel.
- Sichtbarer Fokusring (`:focus-visible`) auf allen interaktiven Elementen; Dialoge mit Fokusfalle, `Escape` und
  Rückkehr des Fokus nach dem Schließen.
- `prefers-reduced-motion: reduce` respektieren; keine Layout-Animationen (`transition-all`) und kein Wachsen bei
  Hover.

## Testdaten und Screenshots

- Screenshots nur mit ausgedachten Testdaten aus `<skript>` (`bun run screenshots`), in Hell und Dunkel. Nie echte
  Kundendaten.
