# PC-300-G368-S400 — Poteau de 3 m : prédimensionnement et aciers théoriques

[Note de calcul PDF — 21 pages](PC-300-G368-S400-note-de-calcul.pdf) · [Modèle](PC-300-G368-S400.json) · [Résultat de l’application](PC-300-G368-S400-resultat.json) · [Trace du prédimensionnement](predimensionnement.json).

Variante du [poteau de 2,10 m](../poteau-PC210-G368-S400/README.md), avec une hauteur libre portée à 3,00 m. Les autres données et hypothèses sont conservées. La section a été prédimensionnée avant le calcul du ferraillage, dans un nouveau projet de l’application. Aucun diamètre longitudinal n’est imposé.

## Données et hypothèses conservées

| Donnée | Valeur |
| --- | --- |
| Hauteur libre | 3,00 m |
| Béton | C25/30 |
| Nuance d’acier | S400, fyk = 400 MPa |
| Ductilité | Classe B conservée du précédent exemple, à confirmer |
| Charge permanente G | 368 kN, poids propre inclus ; aucun ajout séparé |
| Charge d’exploitation Q | 71,2 kN |
| Stabilité globale | Bâtiment contreventé par ailleurs ; poteau non participant au contreventement |
| Longueur efficace | Poteau entre deux planchers, k₁ = k₂ = 0,10 ; hypothèse favorable de planchers très rigides, à confirmer |
| Enrobage nominal | 35 mm ; durabilité à justifier |
| Fluage final | φ(∞,t₀) = 2 |
| Coefficient quasi permanent | ψ₂ = 0,30, à confirmer selon l’usage |
| Excentricités et charges horizontales imposées | Nulles, non fournies ; imperfections et excentricité minimale calculées |
| Diamètres longitudinaux autorisés | HA12, HA14, HA16, HA20, HA25 et HA32 |

## 1. Prédimensionnement

NEd = 1,35 × 368 + 1,50 × 71,2 = **603,60 kN**. Le poids propre étant déjà dans G, cet effort reste identique au cas précédent. Avec fcd = 16,666667 MPa, fyd = 347,826087 MPa et 1 % d’acier supposé pour le coffrage, Ac ≥ 0,029962878 m². Le taux de 1 % ne représente pas le besoin d’acier final.

La longueur efficace passe à l₀ = **1,772727 m**. La recherche de section carrée par pas de 5 cm donne :

| Section | λ | λlim préliminaire | Contrôle d’élancement |
| --- | --- | --- | --- |
| 20 × 20 cm | 30,705 | 11,329 | Non vérifié |
| 25 × 25 cm | 24,564 | 14,161 | Non vérifié |
| 30 × 30 cm | 20,470 | 16,994 | Non vérifié |
| **35 × 35 cm** | **17,545** | **19,826** | **Vérifié** |

La section préliminaire retenue est donc **35 × 35 cm**, soit Ac = 0,1225 m².

## 2. Acier calculé, minimum et acier réel

La résultante de compression du béton vaut Fc = 1 000 × 0,1225 × 16,666667 = **2 041,666667 kN**. Elle dépasse NEd = 603,60 kN. Le déficit d’effort est donc ramené à zéro dans le calcul d’acier :

As,calc = 10 × max(NEd − Fc ; 0)/σs = **0 cm²**.

Ce résultat théorique hors minimum ne dispense pas d’armatures. Le minimum EC2 gouverne :

As,min = max(NEd/fyd ; 20 Ac) = max(1,73535 ; 2,45) = **2,45 cm²**.

| Section d’acier | Résultat |
| --- | --- |
| Acier calculé par l’équilibre de compression, hors minimum | 0 cm² |
| Minimum réglementaire | 2,45 cm² |
| Acier théorique requis après application du minimum | **2,45 cm²** |
| Acier réel automatiquement retenu | **4 HA12 = 4,523893 cm²** |

Les quatre barres HA12 sont disposées aux angles ; HA12 est le plus petit diamètre autorisé. L’alternative 4 HA14 fournit 6,157522 cm² et n’est pas retenue.

Après choix des barres, λ = **17,545450 ≤ 21,988016 = λlim** dans les deux plans. Le contrôle sous l’excentricité minimale de 2 cm donne **MEd = 12,072 ≤ MRd = 93,363457 kN·m**. Le calcul s’arrête au niveau 1, compression centrée, après ces revérifications. Aucun dimensionnement au second ordre n’est nécessaire dans les hypothèses de ce cas.

Cadres HA8 conservés, avec espacements maximaux retenus de **20 cm en zone courante** et **10 cm près des planchers**, sur une hauteur de zone de nœud de 35 cm. Recouvrement indicatif : **35 cm**, suivant les hypothèses d’adhérence et de proportion de barres recouvertes du modèle. Les espacements d’implantation figurent dans les planches.

La section préliminaire augmente de 30 × 30 à 35 × 35 cm, et le minimum d’acier de 1,80 à 2,45 cm². Le ferraillage réel reste 4 HA12.

Le ferraillage et les vérifications du calcul dans l’application concordent exactement avec le moteur Python. La note a été relue après export : 19 pages de calcul et 2 planches A4 paysage ; expressions mathématiques rendues et Arial incorporée. Aucun fichier de police privé n’est distribué avec ces sources.

Les hypothèses de raideur et de ductilité restent à confirmer. La durabilité de l’enrobage, le feu, les nœuds, les ancrages et les détails d’exécution restent à justifier ; la note ne vaut pas libération d’un plan pour exécution.
