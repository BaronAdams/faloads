# PC-210-PP — Poteau avec poids propre ajouté

[Note de calcul PDF — 23 pages](PC-210-PP-note-de-calcul.pdf) · [Modèle](PC-210-PP.json) · [Résultat de l’application](PC-210-PP-resultat.json).

Variante de [PC-210](../poteau-PC210/README.md) : la charge permanente de 1 390 kN exclut cette fois le poids propre du poteau. Les autres données et hypothèses sont conservées. L’exemple est saisi, prédimensionné et calculé dans l’application ; la note est exportée depuis son dialogue de préparation, avec les deux planches de ferraillage. Les polices Arial sont incorporées dans le PDF ; aucun fichier de police privé n’est distribué avec ces sources.

| Donnée | Valeur |
| --- | --- |
| Hauteur libre | 2,10 m |
| Béton / acier | C25/30 / S500B |
| Charge permanente saisie | 1 390 kN, hors poids propre |
| Charge d’exploitation | 1 000 kN |
| Stabilité globale | Bâtiment contreventé par ailleurs ; poteau non participant |
| Souplesses k₁ et k₂ | 0,10 chacune : hypothèse favorable de planchers très rigides, à confirmer |
| Prédimensionnement | Section carrée, arrondie à 5 cm |
| Enrobage nominal | 35 mm ; durabilité à justifier |
| Fluage final | φ(∞,t₀) = 2 |
| Combinaison quasi permanente | ψ₂ = 0,30, à confirmer selon l’usage |
| Excentricités et charges H imposées | Nulles, non fournies ; imperfections et e₀ minimal calculés |

La section prédimensionnée reste 45 × 45 cm. Avec un poids volumique de 25 kN/m³ :

- Volume du poteau : 0,45 × 0,45 × 2,10 = 0,42525 m³.
- Poids propre ajouté : 0,42525 × 25 = 10,63125 kN.
- Charge permanente totale au pied : 1 390 + 10,63125 = 1 400,63125 kN.
- Effort ELU au pied : 1,35 × 1 400,63125 + 1,50 × 1 000 = 3 390,8521875 kN.

Avec l₀ = 1,240909 m, λ = 9,552523 ≤ λlim = 13,384851 : les effets du second ordre ne sont pas nécessaires dans ce cas. Le minimum de compression simple ne justifie pas le moment minimal NEd × 0,02 m : le calcul est poursuivi au premier ordre, avec MEd = 67,817044 kN·m.

| Résultat | Valeur |
| --- | --- |
| Acier minimal | 7,798960 cm² |
| Acier requis | 9,871981 cm² |
| Armatures retenues | 4 HA20, soit 12,566371 cm² |
| Moment résistant avec ces armatures | 87,191281 kN·m |
| Recouvrement indicatif | 100 cm, contre 95 cm dans la variante sans ajout de poids propre |

Cadres HA8 : maxima calculés de 40 cm en zone courante et 20 cm dans les zones de nœud ; implantation et compléments de recouvrement figurent dans les planches. Le recouvrement reste conditionné aux hypothèses d’adhérence et de proportion de barres recouvertes du modèle.

Les résultats numériques du calcul dans l’application ont été comparés au moteur Python pour cette variante ; les sections d’acier requise et fournie concordent exactement. La note de 23 pages a été contrôlée après export, y compris les expressions mathématiques et les planches.

Ces résultats restent conditionnés aux hypothèses de raideur. La durabilité de l’enrobage, le feu, les nœuds, les ancrages et les détails d’exécution restent explicitement à justifier ; la note ne vaut pas libération d’un plan pour exécution.
