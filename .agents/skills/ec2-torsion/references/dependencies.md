# Appels des skills et contrats de transfert

## 1. Nature des dépendances

Les installations locales de `ec2-effort-tranchant` et `ec2-flexion-simple`
contiennent des instructions et références, sans API Python. Le skill
`ec2-torsion` les orchestre au niveau de l'agent : lire leur SKILL.md et les
références requises, appliquer la méthode, conserver la démarche et la source
du résultat. Le noyau Python accepte **ce résultat**, il ne les invoque pas.

Ne pas substituer les moteurs de l'application à ces dépendances sans
connaître leur version, leurs unités et leurs limites. Le présent skill
reste utilisable hors du dépôt CaliSigma.

## 2. Transfert effort tranchant → torsion

Pour chaque cas et abscisse, fournir `shear_result` avec les clés suivantes :

| Clé | Sens |
|---|---|
| source_skill | Toujours `ec2-effort-tranchant` |
| evidence | `skill_result` pour une application effective de la méthode ; `course_reference` pour les fixtures du livre |
| case_id | Identique au cas des actions T et M |
| cot_theta | Inclinaison commune au calcul de torsion |
| fck_MPa, fyk_MPa, fcd_MPa, fywd_MPa | Matériaux et coefficients identiques |
| d_m, z_m | Hauteur utile et bras de levier |
| VEd_full_kN | Effort non réduit au point concerné, utilisé pour les bielles |
| VEd_steel_kN | Effort éventuellement réduit utilisé pour les cadres |
| VRdmax_kN, VRdc_kN | Résistances justifiées par le skill de cisaillement |
| Asw_s_total_cm2_m | Besoin global des branches de cisaillement ; peut comprendre un minimum |
| wall_distribution | V vertical symétrique uniquement : `{"left":0.5,"right":0.5}` |

Les minima et vérifications d'about de la dépendance restent applicables.
Le noyau contrôle la cohérence des cas, de θ, des matériaux et de VRdmax avec
la section. Il ne prouve pas qu'une valeur étiquetée `skill_result` a réellement
été calculée : conserver sa note ou son fichier source dans le dossier d'étude.

Le jeu de référence auvent calcule volontairement un ferraillage de
cisaillement avec V non réduit alors que le corrigé autorise un minimum :
c'est l'illustration pédagogique choisie par le livre, signalée comme telle.
Ne pas appliquer une réduction de cisaillement à T par analogie.

## 3. Transfert flexion → bilan longitudinal

Appeler `ec2-flexion-simple` pour chaque M concomitant. Conserver :

- section, béton, acier, d réel et enrobage ;
- signe de M et faces comprimées/tendues ;
- aire calculée, minimum, aire réelle et nomenclature sur chaque face ;
- compression d'acier disponible si une réduction de compression sous T
  est envisagée, avec justification de l'équilibre signé ;
- exigences ELS et géométrie des lits.

La torsion exige une aire totale périphérique. Répartir d'abord cette aire
entre parois puis affecter les barres sans double comptage des angles et
des aires engagées par M. Un contrôle de la seule somme de tous les aciers
n'est pas une vérification du cumul M+T.

Le script restitue le besoin par paroi, mais laisse le bilan des barres
réelles **en attente**. Le corrigé du livre sert de référence pédagogique,
pas de générateur de disposition validée pour toute section.

## 4. Orchestration de poutre et N non nul

`ec2-poutre-complet` peut fournir M/V, enveloppes et méthodes d'ancrage.
Il ne calcule actuellement pas T ; il n'est donc pas un solveur spatial
de remplacement. Réutiliser sa méthode de flexion seulement avec les
conditions d'appui et la convention de longueur correspondantes.

Si N≠0, appeler `ec2-flexion-composee` pour N/M. **Ne pas en déduire que
l'interaction N/M/V/T est couverte** : les bornes de θ et αcw peuvent changer.
Le noyau refuse cette situation tant qu'une extension spécifique n'est pas
justifiée. La dépendance est conditionnelle, pas nécessaire à la torsion pure.

## 5. Compatibilité, enveloppes et répartition

Pour une torsion de compatibilité, indiquer une référence d'analyse globale,
le cas redistribué, les éléments recevant les efforts et leurs vérifications.
Le script contrôle seulement l'identité du cas ; il ne valide ni le contenu
de la référence ni une hypothèse de redistribution.

Pour une enveloppe, répéter le calcul pour chaque jeu M/V/T réellement
concomitant et faire l'enveloppe des **besoins obtenus**. Les extrema isolés
de M, V et T peuvent venir de cas différents.

La répartition Caquot du skill de cisaillement peut proposer des positions
de cadres pour les cas admissibles. Contrôler ensuite chaque intervalle au
besoin combiné T/V de la paroi et aux espacements maximaux. Un diagramme
T non proportionnel à V rend invalide le transfert automatique de son épure.
