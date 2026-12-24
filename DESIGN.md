---
name: CaliSigma Structural
description: Inherited visual system for structural calculation workspaces.
colors:
  background: "#f6f7f9"
  foreground: "#191b20"
  card: "#fff"
  primary: "#416fd2"
  primary-foreground: "#fff"
  secondary: "#e9edf5"
  muted: "#eff1f4"
  muted-foreground: "#697181"
  accent: "#e4ebfc"
  destructive: "#cc454d"
  border: "#dfe3ea"
  input: "#d7dde7"
  plot: "#f9fafc"
  orange: "#c77626"
  purple: "#9464d4"
  teal: "#258b7a"
  dark-background: "#111316"
  dark-foreground: "#e9edf4"
  dark-card: "#191b20"
  dark-popover: "#20242c"
  dark-primary: "#5b8def"
  dark-secondary: "#242a36"
  dark-muted: "#20242b"
  dark-muted-foreground: "#929baa"
  dark-accent: "#23304c"
  dark-destructive: "#ef6c73"
  dark-border: "#2b303a"
  dark-input: "#333b48"
  dark-plot: "#12151b"
  dark-orange: "#f2a052"
  dark-purple: "#b791ee"
  dark-teal: "#4ec0aa"
  rc-blue: "#638deb"
  rc-orange: "#df843e"
  rc-green: "#65b69b"
  rc-torsion: "#bb8de8"
typography:
  headline:
    fontFamily: "DM Sans, sans-serif"
    fontSize: "20px"
    fontWeight: 500
  title:
    fontFamily: "DM Sans, sans-serif"
    fontSize: "18px"
    fontWeight: 600
  body:
    fontFamily: "DM Sans, sans-serif"
    fontSize: "14px"
    lineHeight: 1.65
  label:
    fontFamily: "DM Sans, sans-serif"
    fontSize: "13px"
    lineHeight: 1.5
  numeric:
    fontFamily: "JetBrains Mono, monospace"
    fontSize: "12px"
    letterSpacing: "-0.2px"
rounded:
  sm: "6px"
  md: "9px"
  lg: "12px"
  xl: "18px"
  rc-row: "8px"
  sheet-top: "20px"
  pill: "calc(infinity * 1px)"
spacing:
  control-gap: "8px"
  group-gap: "12px"
  form-gap: "14px"
  panel-gap: "16px"
  section-gap: "24px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.md}"
    height: "36px"
    padding: "8px 16px"
  button-outline:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.md}"
    height: "36px"
    padding: "8px 16px"
  button-secondary:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.md}"
    height: "36px"
    padding: "8px 16px"
  button-ghost:
    textColor: "{colors.foreground}"
    rounded: "{rounded.md}"
    height: "36px"
    padding: "8px 16px"
  button-destructive:
    backgroundColor: "{colors.destructive}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.md}"
    height: "36px"
    padding: "8px 16px"
  button-link:
    textColor: "{colors.primary}"
    rounded: "{rounded.md}"
    height: "36px"
    padding: "8px 16px"
  numeric-field:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.md}"
    height: "39px"
    typography: "{typography.numeric}"
  navigation-active:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.primary}"
    rounded: "{rounded.rc-row}"
    padding: "12px 14px"
  badge-secondary:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.pill}"
    padding: "2px 8px"
  card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.xl}"
    padding: "20px 0"
---

# Design System: CaliSigma Structural

## Overview

**Creative North Star: "CaliSigma Structural workspace"**

This records the inherited application, rather than establishing a new brand metaphor. Compact controls surround a technical drawing; graphite surfaces in dark mode, pale surfaces in light mode, restrained borders and blue actions support reading and editing structural data. DM Sans carries interface text and JetBrains Mono distinguishes numerical content.

The current Poutre BA / Poteau BA extension reuses this system for generic torsion actions, explanatory text and visible horizontal forces. Its composition and calculation scope remain in `.impeccable/rc-torsion-horizontal.md` and `docs/rc-torsion-horizontal.md`. No new visual world or shipping raster is introduced.

**Key Characteristics:**

- Compact workbench ribbon and a large technical canvas.
- Separate text and numerical typography.
- Semantic drawing colors with explicit labels and units.
- Parameter confirmation and visible calculation status.

Source of truth: `src/index.css`, `src/styles/rc-design.css`, the workspace/ribbon/editor styles, and their React components. Tokens above are observed values; the `dark-` entries record `.dark` overrides. Runtime components continue to use the existing semantic CSS variables.

## Colors

### Primary

Blue identifies primary actions, selection and keyboard focus. The light and dark values come from the same semantic `primary` variable.

### Secondary

Orange, purple and teal support technical distinctions. RC drawings have their own established blue, orange and green constants; the torsion trace and applied couples use `rc-torsion`. These drawing colors are separate from the theme accents and remain fixed in the current RC implementation.

### Neutral

Background, card, muted and plot surfaces establish the workspace layers. Foreground carries primary text; muted foreground carries supporting text. Border and input tokens distinguish containers and editable fields without heavy dividers. Popovers share the white card surface in light mode and have a distinct dark surface.

**The Labeled Color Rule.** Keep the visible quantity, unit and view label alongside diagram color; T, V, N, My and Mz have different meanings.

## Typography

DM Sans is bundled for interface text, with a sans-serif fallback. JetBrains Mono is bundled for number inputs, tabular values and RC drawing text, with a monospace fallback. No additional display family is introduced.

The recorded hierarchy covers the canvas heading, sheet title, base paragraph, sheet field label and number field. Dense ribbon labels use a smaller size (11px); RC section headings use a semibold size (14px). Torsion guidance and pending-detail text use a readable supporting size (13px) with generous line height (1.6). Canvas SVG sizes respond to drawing scale; they are not a universal CSS heading scale.

**The Number and Unit Rule.** Preserve the numerical font and the dedicated unit space in editable fields; units must not cover the digits.

## Layout

The project ribbon has a fixed desktop height (104px), two compact control rows and horizontal overflow. The RC canvas fills the remaining definite workspace. Parameter forms use grouped sections, two-column field grids, repeated bordered load rows and a separate confirmation footer.

Desktop details use a centered dialog capped at the observed width (600px) and viewport height (85dvh). Compact layouts use bottom sheets, scroll the parameter body and keep confirmation actions reachable. The editor's mobile fields have a minimum height (44px). Safe-area variables protect viewport edges. RC results use a sheet capped at the observed width (620px), horizontal table scrolling and sticky category controls; category controls scroll horizontally on small screens and reach the same touch height (44px).

The main workspace breakpoint is (1000px); small result navigation changes at (700px), and diameter choices change at (480px). These describe current responsive rules; runtime-specific desktop/mobile selectors also affect layout.

## Elevation & Depth

Resting cards are flat: the global card override removes the primitive shadow. Borders and tonal surfaces separate panels and fields. Dialogs and sheets use the existing soft overlay shadow and a dimmed backdrop. Focus uses a blue outline or ring; it is an interaction state rather than a new elevation tier.

State changes use the inherited short control transitions. Sheets retain their open/close timings; reduced-motion mode disables animations, transitions and smooth scrolling. Exact motion and shadow values live in the sidecar.

## Shapes

UI primitives use the existing radius scale. RC editable rows, verdicts and pending-detail panels use the smaller row radius. Mobile bottom sheets round only their top corners. Badges use a pill shape. Thin borders frame controls and groups; structural diagrams remain SVG geometry rather than decorative card illustrations.

## Components

Buttons retain the existing primary, destructive, outline, secondary, ghost and link variants. Primary confirms or runs an action; outline supports adding loads and cancelling; secondary marks selected tabs. Hover, keyboard focus and disabled states come from the shared primitives. Compact ribbon controls and mobile controls retain their contextual size overrides.

Numeric fields show a persistent label and unit, muted fill, border and monospaced editable value. Invalid fields use the destructive color. Their base height increases inside touch-oriented editor sheets.

Cards use a border, flat card surface and horizontal content padding. Sidebar navigation highlights the active destination with the accent surface and primary text; desktop runtime collapses it into its compact application rail. Mobile navigation sits above the safe area. Secondary badges provide small status/context labels.

RC load editors repeat the same row container for a title, remove action and field grid. Torsion guidance starts with text and expands through the existing disclosure. Horizontal forces remain in the column Actions form, with type, bending plane, intensity and position fields. The pending-detail panel uses normal foreground on muted fill and a text list; its message is not encoded by color alone.

The torsion view uses the existing position-reading interaction. Its title, critical value and trace have separate room; column diagrams keep quantity and combination labels above the trace. Result sections distinguish calculation needs from checks and detailing still open.

## Do's and Don'ts

### Do:

- **Do** reuse the semantic theme variables and existing control variants.
- **Do** preserve labels, units and numerical typography in forms and diagrams.
- **Do** keep parameter confirmation visible while long form content scrolls.
- **Do** retain readable guidance and explicit open checks beside partial results.

### Don't:

- **Don't** present a partial calculation as global compliance.
- **Don't** let diagram headings, values or controls obscure the plotted data.
- **Don't** hide horizontal force entry inside the column's end-moment inputs.

The last guardrail is specific to the current RC extension. Existing unrelated decorative captions and legacy dense text are outside this documentation pass; they are not promoted into reusable rules. Review captures show a browser-simulated Tauri runtime, not physical Windows or Android testing.

## Résultats BA et géométries

Les résultats de Poutre BA servent de référence aux autres sheets BA : catégories en tête, tableaux communs et Disclosure pour les détails. Le composant ResultStatus associe libellé et icône, en vert ou rouge dans les deux thèmes. Les géométries de mur et de fondation, ainsi que les sections avec raidisseurs et les liaisons du voile, sont choisies par figures radio accessibles au clavier. Le [contrat de cette surface](.impeccable/ba-results-and-foundations.md) conserve les règles de saisie et de décision géotechnique.

## Validation et défilement des formulaires

Les erreurs locales de saisie s’affichent dans un tooltip ancré sous le champ,
lié par aria-describedby ; elles ne prennent pas de place dans la grille.
Les erreurs de calcul ou de modèle restent des messages globaux. Les shells
Dialog/Sheet contiennent un corps de travail défilant, avec en-tête et actions
séparés ; les wrappers ne portent pas de second scroll vertical. Le curseur
de scrollbar est fin, sans boutons ni piste peinte. Les polices et couleurs
sémantiques existantes sont conservées.

Le Poteau organise ses paramètres en Géométrie, Matériaux, Actions, Armatures
et Méthode. Le cartouche relève de la préparation des exports. Les schémas
fonctionnels illustrent les liaisons de flambement, les charges et leurs
excentricités, sans se substituer aux vérifications de stabilité.
