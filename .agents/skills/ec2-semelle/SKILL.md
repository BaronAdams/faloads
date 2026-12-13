---
name: ec2-semelle
metadata:
  version: 1.2.0
description: Calculer les armatures, vérifier leurs ancrages droits ou à 90° et contrôler le cisaillement et le poinçonnement de semelles rectangulaires centrées selon Paillé et l’EC2.
---

## Utilisation

Lire [la méthode et les limites](references/methode.md) et [les exemples et écarts de référence](references/exemples.md). La source principale est Jean-Marie Paillé, *Calcul des structures en béton, Guide d’application*, Eyrolles, 2013, chapitre 14. Les pages imprimées 605–646 correspondent aux pages 1–42 du PDF fourni. Les formules des images ont été relues visuellement, car l’extraction de texte les altère.

Commencer par `ec7-semelle`. Le moteur [steel.ts](scripts/steel.ts) est utilisé directement par l’application. Il couvre les semelles rectangulaires à épaisseur constante et porteur intérieur centré, sous compression verticale, réaction uniforme et sans soulèvement. Pour les moments, les cas de rive, les ouvertures et les encuvements, appliquer une méthode adaptée avec des contrôles supplémentaires. L’adaptateur ne calcule pas ces cas.

## Contrat

Dimensions en m, forces en kN ou kN/m pour une filante, résistances en MPa. Diamètres, granulats et enrobages en mm. Sections d’acier en cm² ou cm²/m. B500 avec fyd = 500/1,15 = 434,783 MPa, sans écrouissage. Bétons C20/25 à C35/45, γc = 1,5 et αcc = 1. Les compléments de flexion et de cisaillement s’appuient sur les références des skills `ec2-flexion-simple` et `ec2-effort-tranchant`. Ces deux skills ne couvrent pas le poinçonnement.

L’effort Nu du porteur exclut les poids répartis uniformes, compensés par la réaction correspondante du sol dans le calcul BA. La nappe B est inférieure à L. Les barres d’une filante sont calculées par mètre transversal. Les aciers longitudinaux de répartition, de chaînage et de robustesse doivent être détaillés séparément.

## Procédure

1. Contrôler la géotechnique, les cotes et les hypothèses de rigidité. Retenir un enrobage conforme au support de coulage, au sol et à l’exposition.
2. Calculer d de chaque nappe, F et As selon Paillé §14.4.2, avec z = 0,9d. Vérifier que le bloc de compression autorise ce bras de levier.
3. Retenir le minimum d’acier, un nombre entier de HA, l’entraxe et le passage des granulats. Contrôler le taux maximal.
4. Contrôler l’ancrage droit selon le critère suffisant du §14.4.3 sans réduction favorable. Pour une semelle isolée, si le critère échoue, contrôler les crochets à 90° selon EC2 §8.3–8.4 et reporter uniquement la disposition vérifiée au plan. Pour une filante, justifier la compatibilité des crochets avec le ferraillage longitudinal.
5. Vérifier le cisaillement à d du nu et les contours de poinçonnement jusqu’à 2d. La résistance sans armatures de cisaillement est conditionnée par l’ancrage effectif des aciers.
6. Conserver les vérifications ouvertes dans les résultats et la note PDF. Une simple quantité d’aciers ne constitue pas une validation d’exécution.

## Portée

Le cisaillement excessif ne déclenche pas un dimensionnement automatique d’étriers. Les contours interceptés par un bord empêchent une conclusion complète sur le poinçonnement. Les détails de filantes, les attentes, les recouvrements, les efforts de robustesse, les ELS de fissuration et contraintes, la durabilité et la validation de rigidité restent à justifier. Le contrôle d’ancrage droit est un critère suffisant et conservateur, pas une optimisation des longueurs.
