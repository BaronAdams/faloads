# Notes de calcul BA et cartouches — 8 décembre 2026

Cette version reprend la structure demandée pour les notes Poutre BA et Poteau BA.
Les sept chapitres sont sélectionnables, en synthèse ou en démarche complète.
Le domaine de validité reste annexé même si certains chapitres sont retirés.

## Poutre BA

1. **Données générales et hypothèses** : repère, niveau, file, localisation,
   schéma, EN 1990 / EN 1991 / EN 1992-1-1, annexe nationale déclarée,
   matériaux, diagramme acier, durabilité et enrobage.
2. **Géométrie et hauteur utile** : section rectangulaire / T, bw, h, beff, hf,
   portées nues et efficaces, estimation et position réelle des aciers.
3. **Charges et combinaisons** : inventaire facultatif des planchers,
   revêtements, cloisons et autres charges permanentes ; poids propre séparé ;
   Gk/Qk, dispositions ELU et trois familles ELS (caractéristique, fréquente,
   quasi permanente). ψ1 et ψ2 restent des données du projet.
4. **Sollicitations et courbes enveloppes** : méthode effectivement utilisée,
   moments et efforts tranchants ELU, moments ELS caractéristiques, redistribution
   identifiée, décalage al. La répartition Caquot des cadres n’est pas présentée
   comme une analyse forfaitaire des moments.
5. **Dimensionnement à l’ELU** : moment réduit et limite, aciers comprimés,
   aciers théoriques et réels en travée / sur appuis, minima et maximum,
   résistance des bielles, cadres, espacements et couture de la table.
6. **ELS** : contraintes béton / acier, compression QP dans le domaine du
   fluage linéaire lorsque les courbures sont calculées, ouverture des fissures,
   dispense L/d et/ou flèches instantanée / finale avec fluage et retrait.
7. **Dispositions constructives et plans** : nomenclature, ancrages de référence
   et de calcul, retours et mandrins, épure des arrêts, plans LaTeX avec
   cartouche, tableau des contrôles exécutés et points non justifiés.

La borne conservatrice σc ≤ 0,6 fck est explicitement contrôlée à l’ELS
caractéristique pour toutes les expositions ; le profil de dimensionnement
ELU et ses hypothèses ne sont pas modifiés. Les contrôles béton et acier sont
séparés pour éviter de faire passer un contrôle de compression sous le seul
nom d’une contrainte d’acier.

## Poteau BA

1. **Données générales et hypothèses** : identification, normes, matériaux,
   durabilité et enrobage.
2. **Géométrie et élancement** : section rectangulaire / circulaire, Ac,
   schéma, liaisons, l0 par plan, rayon de giration, λ et λlim définitif.
3. **Descente de charges et sollicitations** : actions Gk/Qk et autres actions
   variables, NEd, poids propre et moments du premier ordre dans les deux plans.
   La dégression éventuelle est celle de la descente de charges amont ; aucune
   nouvelle dégression n’est appliquée à des efforts déjà importés.
4. **Imperfections et second ordre** : θi, ei, e0,min, décision de stabilité,
   fluage effectif, courbure / rigidité nominale, M2 et convergence avec les
   barres réelles.
5. **ELU** : cascade compression / flexion composée, aciers requis, minima,
   maximum en zone courante et vérification de la résistance des barres retenues.
6. **Armatures transversales** : diamètre et pas des cadres, zones de nœud,
   recouvrements et besoins d’épingles.
7. **Dispositions et récapitulatif** : barres réelles, maximum de 8 % dans la
   zone de recouvrement, longueurs d’attente, plans, exigence de feu éventuelle,
   contrôles calculés et détails de maintien restant à valider.

Les moteurs sources des skills poteau / compression / flexion composée restent
inchangés et leurs empreintes sont toujours vérifiées par les tests.

## Précision et présentation communes aux notes

- Les applications numériques, résultats et tableaux sont présentés avec au
  plus **trois décimales** dans les exports PDF et Typst de tous les types de
  projets. Les petites valeurs utilisent une notation scientifique pour éviter
  une valeur nulle ou un arrondi disproportionné. Les coefficients normatifs
  des formules détaillées sont conservés.
- Les valeurs d’entrée et les verdicts sont calculés en pleine précision.
- Les cellules de statut sont vertes pour « Satisfait / Vérifié / Oui », rouges
  pour « Non satisfait / À corriger / Non vérifié ». Une description physique
  comme « Non fissurée » n’est pas interprétée comme un échec.
- Texte Arial et expressions mathématiques vectorielles LaTeX ; footer avec
  nom de l’application, date/heure et pagination, y compris sur les plans.
- NEd = 1,35 Gk + 1,5 Qk est la forme de base de l’effort normal ; les actions
  multiples conservent leurs coefficients ψ0. Pour les poutres et dallages,
  qEd est utilisé avec l’unité linéique / surfacique correspondante.

## Cartouches par projet

Dans **Paramètres → Note et plans**, renseigner : repère, niveau, file,
localisation, annexe nationale, classe structurale, cmin,dur fourni et éventuelle
exigence de résistance au feu. Pour la durabilité, cmin,dur est une donnée
justifiée par le projet ; aucune table d’annexe nationale n’est inventée.

Le cartouche comprend l’organisme, l’intitulé et la référence de l’affaire,
le dessinateur, le vérificateur, l’indice et la date. Ces informations sont
stockées dans le projet. L’édition de ces seuls textes conserve le calcul
actualisé ; changer une exigence d’enrobage ou de feu exige une actualisation.

Dans **Exporter le plan → Modifier le cartouche**, les mêmes champs peuvent
être modifiés ainsi que le titre et le numéro de la planche sélectionnée.
L’export réussi enregistre le cartouche dans le projet ; Annuler conserve les
valeurs précédentes. Les modifications sont reprises dans PDF, DXF et LaTeX,
y compris dans les plans inclus dans la note. Le format A4 paysage et les
échelles continuent à décrire la géométrie effective de la planche.

## Crochets et périmètre des vérifications

Le mode d’ancrage automatique essaie un coude à 90° constructible avec le
mandrin, la pression dans le béton, l’enrobage et la longueur développée
vérifiés. Si aucun coude ne tient mais qu’un ancrage droit est suffisant,
ce dernier peut être retenu. Un ancrage comprimé reste droit. Le choix manuel
Droit / Coude 90° reste possible dans les paramètres d’armatures.
Les plans longitudinaux, les détails et les exports partagent les mêmes
points physiques du moteur : un crochet décoratif non calculé n’est pas ajouté.

Certains points restent explicitement **non vérifiés**, au lieu de recevoir
un statut conforme : résistance au feu EN 1992-1-2, flexion déviée 5.8.9,
recouvrements des poutres, détail complet de maintien transversal, fissures dues
aux déformations imposées et flèche supplémentaire après pose des cloisons
sans historique de construction. La saisie de R30/R60/etc. enregistre une
exigence ; elle ne lance pas une vérification tabulaire qui n’existe pas dans
le moteur. La saisie d’une annexe identifie le référentiel, sans modifier
silencieusement les coefficients mécaniques du profil actuel.

## Vérification et aperçus

- 202 tests TypeScript, dont précision, couleurs, sept chapitres, cartouches et
  exports CAD / LaTeX.
- 51 tests numériques Python, plus les références de poteaux et flexion composée.
- 16 scénarios d’interface desktop/mobile : confirmations, export de chapitres,
  sauvegarde des cartouches, réouverture et calcul hors ligne / sans worker.
- Bundle de production testé avec la CSP Tauri, moteur WASM local et vrais PDF.
- Les cinq notes d’exemple sont générées par l’application ; les cinq sources
  Typst sont compilées indépendamment avec Arial.

Exemples : [Poutre BA](report-detail-preview/poutre-flexion-els.pdf),
[Poteau BA](report-detail-preview/poteau-courbure.pdf),
[poteau en rigidité nominale](report-detail-preview/poteau-rigidite.pdf),
[compression, pivot C](report-detail-preview/poteau-compression-c.pdf),
[flexion composée A](report-detail-preview/poteau-flexion-composee-a.pdf).

Aperçus : [cartouche desktop](report-detail-preview/cartouche-desktop.png),
[cartouche mobile](report-detail-preview/cartouche-mobile.png),
[statuts poutre](report-detail-preview/poutre-verifications.png),
[statuts poteau](report-detail-preview/poteau-recapitulatif.png),
[plan avec crochets](report-detail-preview/poutre-plan-crochets.png).

Les données de ces notes sont illustratives ; les informations de projet et
les exigences doivent être adaptées à chaque ouvrage.
