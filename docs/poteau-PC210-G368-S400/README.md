# PC-210-G368-S400 — Prédimensionnement puis calcul du poteau

[Note de calcul PDF — 21 pages](PC-210-G368-S400-note-de-calcul.pdf) · [Modèle](PC-210-G368-S400.json) · [Résultat de l’application](PC-210-G368-S400-resultat.json) · [Trace du prédimensionnement](predimensionnement.json).

Variante de [PC-210](../poteau-PC210/README.md), avec G = 368 kN, poids propre inclus, Q = 71,2 kN et fyk = 400 MPa. Le projet a été créé et calculé dans l’application : choix S400, saisie des actions, activation du prédimensionnement, puis lancement du dimensionnement automatique et export du PDF. Aucun diamètre longitudinal n’est imposé.

## Données et hypothèses

| Donnée | Valeur |
| --- | --- |
| Hauteur libre | 2,10 m |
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

NEd = 1,35 × 368 + 1,50 × 71,2 = **603,60 kN**. Avec fcd = 25/1,5 = 16,666667 MPa et fyd = 400/1,15 = 347,826087 MPa, le coffrage en compression avec 1 % d’acier supposé exige Ac ≥ 0,029962878 m². Ce taux est une hypothèse de départ du coffrage, pas la section d’acier finale.

La longueur efficace vaut l₀ = 1,240909 m. L’application recherche ensuite une section carrée par pas de 5 cm satisfaisant aussi le contrôle préliminaire d’élancement :

| Section | λ | λlim préliminaire | Contrôle d’élancement |
| --- | --- | --- | --- |
| 20 × 20 cm | 21,493 | 11,329 | Non vérifié |
| 25 × 25 cm | 17,195 | 14,161 | Non vérifié |
| **30 × 30 cm** | **14,329** | **16,994** | **Vérifié** |

La section préliminaire retenue est **30 × 30 cm**, soit Ac = 0,09 m².

## 2. Dimensionnement et choix automatique des barres

Le béton reprend Fc = 1 500 kN en compression centrée, supérieur à NEd = 603,60 kN : l’acier calculé par ce seul équilibre est nul. Le minimum réglementaire gouverne :

As,min = max(NEd/fyd ; 20 Ac) = max(1,73535 ; 1,80) = **1,80 cm²**.

L’application retient automatiquement **4 HA12, soit 4,523893 cm²**, disposés aux quatre angles. Le plus petit diamètre autorisé est HA12. Une alternative de 4 HA14 fournirait 6,157522 cm² ; elle n’est pas retenue.

Après choix des barres, λ = 14,328784 ≤ λlim = 19,295995 dans les deux plans. Le contrôle obligatoire sous l’excentricité minimale de 2 cm donne MEd = 12,072 kN·m ≤ MRd = 68,990804 kN·m. Le calcul s’arrête donc au niveau 1, compression centrée, après ces revérifications ; aucun dimensionnement au second ordre n’est nécessaire pour ce cas.

| Résultat | Valeur |
| --- | --- |
| Section | 30 × 30 cm |
| Effort normal ELU | 603,60 kN |
| Acier requis après minimum | 1,80 cm² |
| Armatures longitudinales retenues | 4 HA12, soit 4,523893 cm² |
| Cadres | HA8, conservés du précédent exemple |
| Espacement maximal retenu en zone courante | 20 cm |
| Espacement maximal retenu près des planchers | 10 cm |
| Recouvrement indicatif | 25 cm, selon les hypothèses d’adhérence et de proportion de barres recouvertes |

Le résultat du calcul dans l’application et celui du moteur Python ont des ferraillages et vérifications identiques. Le PDF a été relu après export : 19 pages de note et 2 planches de ferraillage A4 paysage, avec Arial incorporée et expressions mathématiques rendues.

Les hypothèses de raideur et de ductilité restent à confirmer. La durabilité de l’enrobage, le feu, les nœuds, les ancrages et les détails d’exécution restent à justifier ; la note ne vaut pas libération d’un plan pour exécution. Aucun fichier de police privé n’est distribué avec ces sources.
