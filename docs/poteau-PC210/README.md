# PC-210 — Poteau entre deux planchers

[Note de calcul PDF — 23 pages](PC-210-note-de-calcul.pdf) · [Modèle](PC-210.json) · [Résultat du worker de l’application](PC-210-resultat.json).

Exemple saisi, prédimensionné et calculé dans CaliSigma Structural. La note est exportée depuis le dialogue de préparation de l’application, avec ses deux planches de ferraillage. Les polices Arial sont incorporées dans le PDF ; aucun fichier de police privé n’est distribué avec ces sources.

| Donnée | Valeur | Origine |
| --- | --- | --- |
| Hauteur libre | 2,10 m | Demande utilisateur |
| Béton | C25/30 | Demande utilisateur |
| Acier | S500B | Demande utilisateur |
| G | 1 390 kN, poids propre inclus | Demande utilisateur ; aucun poids propre ajouté séparément |
| Q | 1 000 kN | Demande utilisateur |
| Stabilité globale | Bâtiment contreventé par ailleurs ; poteau non participant | Interprétation de « non intégré au contreventement » |
| Souplesses k₁ et k₂ | 0,10 chacune | Hypothèse favorable de planchers très rigides, à confirmer |
| Section de départ | Carrée, arrondie à 5 cm | Convention du prédimensionnement automatique |
| Enrobage nominal | 35 mm | Valeur de départ de l’application, durabilité à justifier |
| Fluage final | φ(∞,t₀) = 2 | Valeur de départ de l’application |
| Combinaison quasi permanente | ψ₂ = 0,30 | Valeur de départ à confirmer selon l’usage |
| Excentricités et charges H imposées | Nulles | Non fournies pour cet exemple ; imperfections et e₀ minimal calculés |

Résultat : section 45 × 45 cm, NEd = 3 376,50 kN ; l₀ = 1,240909 m ; λ = 9,552523 ≤ λlim = 13,417813. Le minimum de compression simple ne justifie pas NEd × 0,02 m : passage au premier ordre, MEd = 67,53 kN·m. As requis = 9,507388 cm² ; 4 HA20 retenus, soit 12,566371 cm² ; MRd = 89,525532 kN·m.

Cadres HA8 : maxima calculés de 40 cm en zone courante et 20 cm dans les zones de nœud ; implantation et compléments de recouvrement figurent dans les planches. Recouvrement indicatif de 95 cm avec les hypothèses d’adhérence et de proportion de barres recouvertes du modèle.

Ces résultats restent conditionnés aux hypothèses de raideur. La durabilité de l’enrobage, le feu, les nœuds, les ancrages et les détails d’exécution restent explicitement à justifier ; la note ne vaut pas libération d’un plan pour exécution.
