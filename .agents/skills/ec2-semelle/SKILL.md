---
name: ec2-semelle
description: Calculer les nappes inférieures et contrôler le cisaillement et le poinçonnement de semelles centrées après contrôle géotechnique.
---
## Mode d’emploi
Exécuter ec7-semelle. Réserver scripts/steel.ts aux bases rectangulaires d’épaisseur constante, porteur centré rectangulaire, compression verticale, réaction uniforme, sans soulèvement. Vérifier la compatibilité de la rigidité avec cette hypothèse. Prendre Nu du porteur hors poids répartis compensés par le sol, en kN ou kN/m. Dimensions en m, cnom, HA et granulats en mm, résistances en MPa. Nappe B en dessous de L. Filante calculée par mètre transversal, répartition longitudinale à détailler séparément.
 
Paillé, Calcul des structures en béton, Eyrolles 2013, §14.4.2 pp.618–621, exemple pp.640–641. Dans chaque direction X, section à 0,35x du centre. F=Nu(X−0,70x)²/(7,2 d X), z=0,9d. L’exemple donne environ 1,76 MN avec Nu=4514 kN, X=2,60, x=0,60, d=0,65. Utiliser B500, γs=1,15 sans écrouissage (différent du 470 MPa de l’exemple). Compléments EC2 première génération §§6.2.2, 8.2 et 9.2.1.1, minimum de flexion de poutre retenu par prudence, entraxe plafonné par choix à 25 cm et 2h. Vérifier le passage des granulats. Cisaillement à d du nu sans armatures transversales, γc=1,5, σcp=0.
 
§14.4.7 pp.627–629, expressions 6.48–50. Pour un poteau intérieur, β=1. Aire intérieure ab+2(a+b)r+πr². Maximiser la sollicitation relative entre 0 et 2d par recherche de l’unique zéro de la dérivée du rapport proportionnel à (A−Aint)r/u. Limiter aux contours entiers. Si un bord intercepte les contours, ne pas conclure sur les autres tracés. Contrôle au nu sur u0 d avec plafond conservateur 0,4ν fcd. Ne pas valider le ferraillage sans justifier les ancrages (§14.4.3), les dispositions locales, les attentes, la fissuration et la durabilité. Vérifier les annexes nationales applicables.

Pour une semelle sous voile, rappeler le minimum de chaînage B500 de 1,6 cm² proposé par extension dans Paillé §14.4.5. Il ne remplace ni la répartition ni la justification des efforts de robustesse.
