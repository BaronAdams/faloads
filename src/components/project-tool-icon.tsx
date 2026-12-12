import type { ReactNode, SVGProps } from "react";

/** Purpose-specific, two-dimensional drawings on the same 24-unit grid. */
export const projectToolDefinitions = {
  torsion: {
    label: "Torsion",
    purpose: "Couples appliqués, excentricités et reprise en torsion",
  },
  "horizontal-load": {
    label: "Forces horizontales",
    purpose: "Force latérale appliquée sur un poteau",
  },
  materials: { label: "Matériaux", purpose: "Béton, acier et résistances" },
  loads: {
    label: "Actions",
    purpose: "Charges et efforts appliqués à la structure",
  },
  reinforcement: {
    label: "Armatures",
    purpose: "Barres longitudinales, cadres et enrobage",
  },
  method: {
    label: "Méthode d’analyse",
    purpose: "Hypothèses et méthode de calcul de la structure",
  },
  catalogue: {
    label: "Dimensions types",
    purpose: "Sections du projet, largeur et hauteur",
  },
  results: {
    label: "Résultats",
    purpose: "Ouvrir les tableaux de valeurs calculées",
  },
  report: {
    label: "Note de calcul PDF",
    purpose: "Choisir les chapitres et générer la note PDF",
  },
  plan: {
    label: "Plan de ferraillage",
    purpose: "Coupes et plans cotés à exporter en PDF, DXF ou LaTeX",
  },
  saved: {
    label: "Projet enregistré",
    purpose: "Enregistrement du projet sur cet appareil",
  },
  "add-span": {
    label: "Ajouter une travée",
    purpose: "Prolonger la poutre par une nouvelle travée",
  },
  "floor-add": {
    label: "Ajouter un niveau",
    purpose: "Créer un étage dans le bâtiment",
  },
  "floor-copy": {
    label: "Dupliquer un niveau",
    purpose: "Choisir les éléments d’étage à recopier",
  },
  "floor-up": {
    label: "Monter le niveau",
    purpose: "Déplacer l’étage vers le haut dans l’ordre du bâtiment",
  },
  "floor-down": {
    label: "Descendre le niveau",
    purpose: "Déplacer l’étage vers le bas dans l’ordre du bâtiment",
  },
  grid: {
    label: "Grille du niveau",
    purpose: "Configurer les axes et les portées de l’étage actif",
  },
  roof: {
    label: "Toiture",
    purpose: "Configurer la charpente, sa géométrie et ses charges",
  },
  connections: {
    label: "Liaisons nodales",
    purpose: "Vérifier les connexions entre les éléments porteurs",
  },
  support: { label: "Appui", purpose: "Ajouter un appui à la poutre" },
  "distributed-load": {
    label: "Charge répartie",
    purpose: "Configurer un chargement linéique sur une barre",
  },
  moment: {
    label: "Moment appliqué",
    purpose: "Ajouter un couple à la structure",
  },
  member: {
    label: "Barre",
    purpose: "Relier deux nœuds par un élément de structure",
  },
  column: { label: "Poteau", purpose: "Ajouter un élément porteur vertical" },
  hinge: {
    label: "Rotule",
    purpose: "Insérer une articulation dans la poutre",
  },
  "beam-section": {
    label: "Tronçon de section",
    purpose: "Définir une portion de poutre de section différente",
  },
  "span-x": {
    label: "Travée X",
    purpose: "Ajouter une travée suivant l’axe X",
  },
  "span-y": {
    label: "Travée Y",
    purpose: "Ajouter une travée suivant l’axe Y",
  },
  rotation: {
    label: "Rotation θ",
    purpose: "Afficher la rotation des sections de la structure",
  },
} as const;
export type ProjectTool = keyof typeof projectToolDefinitions;

const glyphs: Record<ProjectTool, ReactNode> = {
  torsion: (
    <>
      <path d="M3 10h18v4H3zM8 6C8 1 17 1 17 7v10c0 5-9 5-9 0" />
      <path d="m5 5 3 2 3-2m3 14 3-2 3 2" />
    </>
  ),
  "horizontal-load": (
    <>
      <path d="M11 3h6v17h-6zM3 11h7m-3-3 3 3-3 3M8 21h12m-11 0-2 2m7-2-2 2m7-2-2 2" />
    </>
  ),
  materials: (
    <>
      <path d="M3 7h11v13H3zM3 7l4-4h11l-4 4M14 7l4-4v8" />
      <path d="m6 11 1 1m3-2 1 1m-5 4 1 1m3 0 1 1M18 14v7m3-9v9m-4-3h5" />
    </>
  ),
  loads: (
    <>
      <path d="M3 18h18v3H3zM6 3v11m-2-2 2 2 2-2M12 3v11m-2-2 2 2 2-2M18 3v11m-2-2 2 2 2-2" />
    </>
  ),
  reinforcement: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <path d="m4 6 4 4m-3-7 6 6" />
      {[
        [8, 7],
        [16, 7],
        [8, 17],
        [16, 17],
      ].map(([cx, cy]) => (
        <circle
          key={`${cx}-${cy}`}
          cx={cx}
          cy={cy}
          r="1.5"
          fill="currentColor"
          stroke="none"
        />
      ))}
    </>
  ),
  method: (
    <>
      <path d="M3 15h18M5 16l-3 5h6zM19 16l-3 5h6z" />
      <path d="M15 2H8l4 5-4 5h7" />
    </>
  ),
  catalogue: (
    <>
      <rect x="3" y="3" width="12" height="12" />
      <path d="M3 21h12m-10-2-2 2 2 2m8-4 2 2-2 2M21 3v12m-2-10 2-2 2 2m-4 8 2 2 2-2" />
    </>
  ),
  results: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="1.5" />
      <path d="M3 8h18M3 14h18M10 8v13M6 11h1m-1 6h1M14 11h4m-4 6h3" />
    </>
  ),
  report: (
    <>
      <path d="M5 2h10l4 4v16H5zM15 2v5h4M8 9h5" />
      <text
        x="12"
        y="18"
        fontSize="7"
        fontWeight="600"
        textAnchor="middle"
        fill="currentColor"
        stroke="none"
      >
        PDF
      </text>
    </>
  ),
  plan: (
    <>
      <path d="M3 2h18v20H3zM3 18h18M15 18v4M7 6h10v8H7zM7 4h10M5 6v8" />
      {[
        [9, 8],
        [15, 8],
        [9, 12],
        [15, 12],
      ].map(([cx, cy]) => (
        <circle
          key={`${cx}-${cy}`}
          cx={cx}
          cy={cy}
          r=".8"
          fill="currentColor"
          stroke="none"
        />
      ))}
    </>
  ),
  saved: (
    <>
      <path d="M4 3h13l3 3v6M4 3v18h8M8 3v6h8V3M8 21v-7h5m1 4 3 3 5-6" />
    </>
  ),
  "add-span": (
    <>
      <path d="M2 13h20M5 15l-3 5h6zM19 15l-3 5h6zM13 5h8M17 1v8" />
    </>
  ),
  "floor-add": (
    <>
      <path d="M3 12h18v4H3zM5 16v5m14-5v5M4 21h16M14 5h8M18 1v8" />
    </>
  ),
  "floor-copy": (
    <>
      <path d="M2 14h15v4H2zM4 18v3m11-3v3M7 5h15v4H7zM9 9v2m11-2v2M4 5V2h10" />
    </>
  ),
  "floor-up": (
    <>
      <path d="M2 12h12v4H2zM4 16v5m8-5v5M2 5h12M19 20V3m-3 3 3-3 3 3" />
    </>
  ),
  "floor-down": (
    <>
      <path d="M2 8h12v4H2zM4 12v4m8-4v4M2 20h12M19 3v17m-3-3 3 3 3-3" />
    </>
  ),
  grid: (
    <>
      <path d="M6 3v13m6-13v13m6-13v13M3 6h18M3 12h18M4 21h16m-16-2v4m16-4v4" />
      <circle cx="6" cy="6" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="18" cy="12" r="1.3" fill="currentColor" stroke="none" />
    </>
  ),
  roof: (
    <>
      <path d="m2 14 10-11 10 11M3 18h18M5 16l7-9 7 9M12 7v11M6 18l6-5 6 5" />
    </>
  ),
  connections: (
    <>
      <path d="M3 16 8 11m3-4 5-5M3 3l5 5m4 2h8" />
      <circle cx="10" cy="9" r="2.5" />
      <circle cx="16.5" cy="17" r="3.5" />
      <path d="m19 19.5 3 3" />
    </>
  ),
  support: (
    <>
      <path d="M3 4h18M12 6l-6 9h12zM4 18h16m-14 0-2 3m7-3-2 3m7-3-2 3m7-3-2 3" />
    </>
  ),
  "distributed-load": (
    <>
      <path d="M3 19h18M4 4h16M5 4v11m-2-2 2 2 2-2M12 4v11m-2-2 2 2 2-2M19 4v11m-2-2 2 2 2-2" />
    </>
  ),
  moment: (
    <>
      <path d="M2 17h20M7 13a7 7 0 1 1 11-3m0-4v4h-4" />
      <circle cx="12" cy="17" r="1.3" fill="currentColor" stroke="none" />
    </>
  ),
  member: (
    <>
      <path d="m6 17 11-11m-9 13L19 8" />
      <circle cx="5" cy="19" r="2" />
      <circle cx="19" cy="5" r="2" />
    </>
  ),
  column: (
    <>
      <path d="M9 3h6v15H9zM5 18h14v3H5zM7 3h10" />
    </>
  ),
  hinge: (
    <>
      <path d="M2 13h7m6-1 7-6M2 16h7m7-2 6-5" />
      <circle cx="12" cy="13" r="3" />
    </>
  ),
  "beam-section": (
    <>
      <path d="M2 9h20v7H2zM8 6v13m8-13v13M10 12h4" />
    </>
  ),
  "span-x": (
    <>
      <path d="M3 5h18v14H3zM9 5v14M3 12h18m-9-4 5 0m-2-2 2 2-2 2" />
    </>
  ),
  "span-y": (
    <>
      <path d="M5 3h14v18H5zM5 9h14M12 3v18m3-9v5m-2-2 2 2 2-2" />
    </>
  ),
  rotation: (
    <>
      <path d="M3 20h10M5 17l13-9M6 14a8 8 0 0 1 10-4m-3-2 3 2-3 2" />
      <text
        x="18"
        y="21"
        fontSize="9"
        textAnchor="middle"
        fill="currentColor"
        stroke="none"
      >
        θ
      </text>
    </>
  ),
};

export function ProjectToolIcon({
  name,
  className = "",
  ...props
}: { name: ProjectTool } & Omit<SVGProps<SVGSVGElement>, "name" | "children">) {
  return (
    <svg
      {...props}
      data-project-tool-icon={name}
      className={`project-tool-icon size-4.5 ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {glyphs[name]}
    </svg>
  );
}
