# Mur de soutènement BA

Les nouvelles études « Mur de soutènement » utilisent `rc-retaining` : géotechnique NF P94-281, puis sections BA avec la flexion EC2 du projet Poutre. Les anciennes estimations de soutènement restent consultables dans leur format initial.

Quatre géométries : mur poids en BA à dos vertical et face avant inclinée, T renversé, L sans patin côté aval, mur à contreforts côté remblai. Le canvas montre la coupe proportionnelle, la pente, les surcharges verticales et la résultante la plus excentrée après calcul. La saisie utilise le composant commun aux projets BA : Dialog centré sur desktop, Sheet en bas sur mobile. Appliquer confirme les modifications ; Annuler conserve les paramètres précédents. Toute modification rend les résultats périmés.

## Sources et skills

- [Géotechnique](../.agents/skills/ec7-soutenement/SKILL.md), version 1.0.0 : Cerema, *Application aux murs, NF P94-281*, mai 2017, complété par ADETS chapitre 5, mai 2015.
- [Béton armé](../.agents/skills/ec2-soutenement/SKILL.md), version 1.0.0 : sections critiques des mêmes sources, avec les calculs `materials`, `flexure`, `service` et résistance sans cadres du moteur Poutre existant. Les abaques ADETS et son αcc = 0,85 ne sont pas importés ; αcc = 1, γC = 1,50 et γS = 1,15.
- Dépendances : `ec7-semelle` pour Ménard et les données interprétées ; `ec2-flexion-simple` et `ec2-effort-tranchant` pour le BA. Les empreintes des sources et des versions locales sont fixées dans le manifeste.

Les exemples des skills recalculent le torseur des tableaux 38–39 du Cerema (p.89), les résistances avec les coefficients propres aux murs, les diagrammes ADETS (pp.41–42) et un cas limite analytique de Rankine. Les écarts et coquilles sont documentés. Le léger dépassement du glissement accepté dans le commentaire ADETS p.33 demeure défavorable dans le logiciel. Le seuil ELS est 1/2 et non le 1/15 imprimé dans son tableau 5.9. Les exemples ne prétendent pas reproduire les tables de poussée courbe Kérisel–Absi : l’application emploie Coulomb à coin plan.

## Enchaînement et données de sol

1. Géométrie du bloc, sol homogène du remblai, frottement de base et surcharges permanentes/variables uniformes infinies.
2. Poids et centres de gravité, écran fictif au bord du talon, poussées et combinaisons. Tous les effets d’une même source sont pondérés ensemble ; Q absent est aussi examiné.
3. Excentrement, aire efficace, portance nette et glissement drainé ; contact trapézoïdal ou triangulaire sans traction.
4. Tassement total Ménard, ou référence externe ; justifications de stabilité générale (approche 3), rotations et déplacements différentiels.
5. Dimensionnement BA seulement si les contrôles précédents sont satisfaits et les références requises renseignées. La présence d’une référence est une déclaration de l’utilisateur, pas un calcul du moteur.

Saisir `qnet` caractéristique **déjà corrigé pour l’inclinaison et le site**, minorant toutes les combinaisons, avant les facteurs de résistance. L’application ne déduit pas kp/kc, ple* ou qce des essais. γR,v = 1,4 ELU et 2,3 ELS ; γR,d,v = 1,0 in situ ou 1,7 drainé. Glissement : V tan δa /(1,1 × 0,9). Les coefficients des semelles de bâtiment ne sont pas transposés.

Les couches documentent le sol sous la base : épaisseur, poids volumique, pression limite, module Ménard, résistance de pointe et référence de l’essai. Elles figurent avec leurs couleurs dans la note, séparément du remblai homogène du modèle de poussée. Les modules équivalents de tassement sont interprétés et fournis en MPa ; les tassements sont restitués en mm. Les références sont effacées lorsqu’une modification de géométrie, d’actions ou de résistance exige leur réexamen.

## Sections BA et limites

Le voile est calculé en console au pied, à H/3, H/2 et 2H/3, avec son épaisseur locale. Le patin et le talon sont intégrés à partir des réactions et charges descendantes, avec enveloppe des deux signes de flexion. d, μ, μlim, α, z, As et les éventuels aciers comprimés viennent du même solveur que les poutres. Les espacements, minima, contraintes ELS et VEd ≤ VRd,c sont vérifiés. L’ancrage fourni est une **longueur requise**, sans certification des crochets et nœuds.

Pour les contreforts, le modèle ajoute une bande horizontale entre nervures, armée sur les deux faces pour l’enveloppe travée/appui, et une section de console par contrefort. Il conserve les enveloppes indépendantes de console du voile et du talon sans réduction favorable de plaque. **Le modèle bielles-tirants des contreforts, les nœuds et le transfert local au talon restent à justifier** : ce n’est pas un dimensionnement d’exécution complet.

Le domaine intégré est statique, drainé, hors nappe, à base horizontale. L’eau déclarée suspend le BA ; sous-pressions, HYD/UPL, écoulements, séisme, charges localisées, compactage bloqué, effets de construction, talus aval et bêches nécessitent un modèle complémentaire. Le calcul d’ouverture de fissures, le retrait, la thermique, les joints et les détails d’ancrage/recouvrement restent ouverts. `scope_complete` reste faux ; aucun résultat n’est présenté comme une conformité globale d’exécution.

## Note de calcul et vérification reproductible

La note reprend les données et couches, les actions, l’ensemble des combinaisons, les contrôles géotechniques avant le BA, puis les sections et une planche d’étude A4 paysage avec le cartouche commun. Les inégalités indiquent les deux opérandes numériques ; les cellules portent « Vérifié » en vert ou « Non vérifié » en rouge. Les expressions suivent le rendu Arial/LaTeX commun, avec footer horodaté/paginé. La planche est schématique et nomme les détails restant à justifier.

La [note de calcul MS-01 — PDF, 19 pages](soutenement-exemple/note-mur-MS01.pdf) et le [projet importable](soutenement-exemple/mur-MS01.json) sont disponibles.

Le [cas synthétique MS-01](../tools/fixtures/retaining-example.json) est distinct des ouvrages : H = 3,20 m, B = 3,50 m, pente 7°, g = 2 kPa et q = 8 kPa, qnet corrigé imposé = 550 kPa. Les références externes sont explicitement fictives. À titre de non-régression : MEd au pied = 68,748 kN·m/m ; tassement Ménard = 3,675 mm. Ce cas n’est pas une étude de site.

```bash
python3 tools/verify-project-skills.py
python3 -m unittest discover -s tests/ec2 -p test_retaining.py
npx vitest run src/domain/retaining/retaining.test.ts
npx playwright test e2e/retaining.spec.ts
npm run build
node tools/verify-retaining-production.mjs
```

Le dernier script vérifie le paquet de production sous la CSP Tauri, avec réseau externe bloqué : quatre types, desktop/mobile, suspension avant BA, repli sans worker et export PDF. Il nécessite les polices privées de test préparées par `tools/test-arial.mjs`, sans les redistribuer.

Validation locale du lot : 245 tests TypeScript, 85 tests Python et 14 parcours ciblés desktop/mobile (soutènement, voile, chaînage et vent) réussis. Les expressions de la note sont composées par MathJax ; un cas favorable et un cas défavorable sont exportés hors réseau. La revue de finition Impeccable conclut `ship` pour l’interface, sans certification des méthodes de calcul.
