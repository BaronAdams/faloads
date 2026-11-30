export const projectTypes = [
  {
    id: "beam",
    icon: "01C",
    label: "Analyse de poutres",
    description: "Appuis, charges, efforts et déplacements",
    family: "Analyse structurale",
  },
  {
    id: "frame",
    icon: "02B",
    label: "Analyse de portiques plans",
    description: "Nœuds, barres et portiques plans",
    family: "Analyse structurale",
  },
  {
    id: "column-load",
    icon: "03C",
    label: "Poteau isolé",
    description: "Descente de charges et aire tributaire",
    family: "Descente de charges",
  },
  {
    id: "wall-load",
    icon: "04B",
    label: "Voile isolé",
    description: "Charges verticales et action du vent",
    family: "Descente de charges",
  },
  {
    id: "building",
    icon: "05B",
    label: "Bâtiment complet",
    description: "Niveaux, panneaux et éléments porteurs",
    family: "Descente de charges",
  },
  {
    id: "column",
    icon: "06C",
    label: "Poteau",
    description: "EC2 : compression, flexion composée et stabilité du poteau",
    family: "Dimensionnement Béton Armé",
  },
  {
    id: "beam-size",
    icon: "07B",
    label: "Poutre",
    description: "EC2 : flexion, effort tranchant et ferraillage des poutres",
    family: "Dimensionnement Béton Armé",
  },
  {
    id: "wall",
    icon: "08C",
    label: "Voile",
    description: "Épaisseur et section de voile en béton armé",
    family: "Dimensionnement Béton Armé",
  },
  {
    id: "stairs",
    icon: "09A",
    label: "Escalier",
    description: "Géométrie des marches et paillasse en béton armé",
    family: "Dimensionnement Béton Armé",
  },
  {
    id: "ground-slab",
    icon: "10D",
    label: "Dallage",
    description: "Terre-plein, épaisseur, charges et quantités de béton",
    family: "Dimensionnement Béton Armé",
  },
  {
    id: "slab",
    icon: "11C",
    label: "Plancher",
    description: "Épaisseur de dalle pleine ou plancher à corps creux",
    family: "Dimensionnement Béton Armé",
  },
  {
    id: "retaining",
    icon: "12B",
    label: "Mur de soutènement",
    description: "Poussée des terres et dimensions du mur en béton armé",
    family: "Dimensionnement Béton Armé",
  },
  {
    id: "footing",
    icon: "13C",
    label: "Semelle de fondation",
    description: "Dimensions de semelle en béton armé, isolée ou filante",
    family: "Dimensionnement Béton Armé",
  },
] as const;
export type ProjectType = (typeof projectTypes)[number]["id"] | "balcony";
export const legacyBalcony = {
  id: "balcony",
  icon: "10C",
  label: "Balcon (archive)",
  description: "Ancienne étude de console, conservée pour réouverture",
  family: "Dimensionnement Béton Armé",
} as const;
export const typeInfo = (id: ProjectType) =>
  id === "balcony" ? legacyBalcony : projectTypes.find((t) => t.id === id)!;
