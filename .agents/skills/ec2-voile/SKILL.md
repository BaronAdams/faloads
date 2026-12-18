---
name: ec2-voile
metadata:
  version: 2.3.0
description: Dimensionner un voile plein avec raidisseurs transversaux participants par bandes selon EC2, vérifier compression et second ordre local, proposer les nappes ; traiter séparément les chaînages constructifs et de robustesse.
---

# Voiles et chaînages en béton — EC2

Source : « Chapitre 4 — Les murs en béton », version datée 22 juin 2013, PDF utilisateur 58 pages, numéros imprimés 209–266. Première génération EN 1992-1-1:2004/2005, avec dispositions françaises identifiées. Lire [méthode](references/methode.md), [errata de l’exemple](references/exemple-et-errata.md) et [source](references/source.md).

## Dépendances conditionnelles

- **ec2-flexion-composee** : nécessaire au calcul de résistance N/M d’une bande armée et au second ordre. Réutiliser les lois parabole-rectangle et les méthodes de courbure/rigidité nominales ; ne pas mélanger une formule BAEL avec des coefficients EC2.
- **ec2-compression-simple** : comparaison facultative pour un trumeau assimilé à un poteau ; ne remplace pas automatiquement le chapitre 12.
- **ec2-effort-tranchant** : requis pour poursuivre en bielles-tirants lorsque VEd dépasse VRd,c ; les seules nappes minimales ne constituent pas une justification complète du cisaillement.
- **ec1-calcul-au-vent** : conditionnel si les sollicitations proviennent du vent ; le skill produit les actions, pas une répartition de contreventement par rigidités.
- **ec2-poutre-complet** : détails d’ancrages et de recouvrements uniquement si un chaînage se comporte aussi comme une poutre ; le minimum de chaînage ne dimensionne pas la flexion.

Les dépendances sont des skills frères sous `EC2_SKILLS_ROOT` ou le répertoire parent. Dans un checkout de CaliSigma, la copie existante et épinglée sous `public/ec2-engine/skills` peut aussi servir de dépendance. Une dépendance absente doit être signalée, jamais remplacée par un résultat fictif.

## Démarche Voile

1. Identifier rôle porteur/contreventement, géométrie, ouvertures et liaisons réelles. L≥4t ; sinon utiliser Poteau. Le calcul intégré accepte un voile principal **plein, rectangulaire, non sismique**, éventuellement complété de raidisseurs transversaux pleins et solidaires selon le contrat ci-dessous ; trumeaux, linteaux et retenue des terres sont des problèmes distincts.
2. Fournir pour chaque combinaison compatible NEd, MEd dans le plan, MEd hors plan et VEd. Le poids propre doit déjà être inclus dans NEd direct. Aucun maximum provenant d’une autre combinaison n’est ajouté silencieusement.
3. Calculer les contraintes de section et les bandes ; vérifier les règles de largeur et les maintiens latéraux avant de réduire l0.
4. Présenter la résistance non armée du chapitre 12 comme une comparaison, puis dimensionner les bandes armées en flexion composée avec imperfections et second ordre. L’application conserve toujours le second ordre, sans dispense favorable. La réduction supplémentaire 0,85 pour les liaisons rigides n’est pas prise automatiquement.
5. Proposer φ/espacement physique par face, vérifier les minima/maxima, l’enrobage et les espacements. Ne jamais annoncer « conforme » pour le voile entier quand ELS, feu ou ancrages restent à vérifier.
6. Vérifier VRd,c, puis appeler le skill effort tranchant pour tout calcul dépassant ce domaine. Dans l’application, ce dépassement reste une vérification non satisfaite, sans ferraillage de cisaillement fictif.
7. Documenter les efforts, les bandes, les aciers théoriques et réels, les faces, les hypothèses et les limites dans la note.

Script : [voile_ec2.py](scripts/voile_ec2.py). Les unités du modèle sont m, kN/kN·m, MPa ; aciers en cm²/m, espacements en cm, diamètres/enrobage/granulats en mm. La hauteur utile et l’axe des barres sont en m.

## Raidisseurs transversaux participants

Le document nomme « raidisseur » le mur transversal de l’exemple §6.4. Il ne s’agit pas d’un poteau isolé ni d’un treillis de liaison de prémur. [stiffeners.py](scripts/stiffeners.py) traite au plus douze raidisseurs pleins de même hauteur que le voile. `position_m` désigne le bord gauche du raidisseur suivant x, depuis l’extrémité gauche du voile. `length_m` est la **longueur participante totale perpendiculaire**, épaisseur du voile incluse ; elle doit être justifiée et ne pas dépasser la dimension physique. Sa largeur efficace n’est pas déterminée automatiquement. `thickness_m` est sa largeur suivant x ; `side` vaut `both`, `A` (+y) ou `B` (−y). Les intervalles suivant x ne se recouvrent pas. Ouvertures, hauteurs partielles et solidarité non justifiée bloquent ce calcul.

La section de béton est décomposée en rectangles **sans recouvrement** : voile principal et prolongements au-delà de ses faces. A, G, Ixx, Iyy et Ixy sont calculés par moments statiques et Huyghens. La répartition initiale est élastique : σ=N/A+a(x−xG)+b(y−yG), avec [Iyy Ixy ; Ixy Ixx]·[a ; b]=[M∥,G ; M⊥,G]. Les signes sont conservés. Par défaut, les moments sont fournis au centre du voile principal ; leur transport vers G est automatique. L’option `stiffenerMomentReference=section` désigne des moments déjà fournis à G. L’utilisateur confirme les efforts et les poids propres pour la section complète (`stiffenerLoadsConfirmed`). Aucun poids n’est ajouté silencieusement.

Les contraintes sont intégrées puis moyennées par bandes dans chaque partie, avec les mêmes limites de largeur que pour le voile rectangulaire. Les premiers moments du **champ élastique** sont conservés et servent au contrôle d’équilibre ; ils ne constituent pas une interaction N/M biaxiale non linéaire globale. Le calcul local réutilise les lois EC2 rectangulaires existantes, dans l’épaisseur propre à chaque partie, avec imperfections et second ordre. Une nomenclature uniforme enveloppe les besoins des parties : maximum des minima, minimum des maxima et contraintes de logement de la plus faible épaisseur. Les nœuds et ancrages ne sont pas dimensionnés ; le cisaillement est vérifié conservativement sur le seul voile principal, sans gain de section des raidisseurs.

La participation résistante et le maintien latéral sont **distincts**. Un raidisseur ne réduit l0 que si son maintien est déclaré justifié, que son épaisseur atteint t/2, sa longueur participante H/5, sa hauteur H, et qu’il est sans ouverture. Pour deux rives haut/bas, les panneaux libres entre raidisseurs qualifiés sont traités par les facteurs deux/trois/quatre rives ; la plus grande longueur efficace des panneaux est retenue pour toutes les bandes du voile principal. Les raidisseurs gardent conservativement l0=H pour leur propre second ordre. En console, l0=2H pour toutes les parties et aucun gain de maintien latéral n’est appliqué. La réduction 0,85 reste désactivée. Les anciens modèles sans liste de raidisseurs conservent leurs liaisons et leur calcul.

Ce modèle ne valide ni stabilité spatiale, torsion, redistribution plastique ou répartition du contreventement du bâtiment, ni résistance des jonctions et cisaillement propre aux raidisseurs. `scope_complete` reste faux. Les conditions et limites sont imprimées dans la note. Exemple : [voile-raidisseurs.json](examples/voile-raidisseurs.json).

## Démarche Chaînage (projet distinct)

Choisir CH, CV, RH, RV, RH1, attentes AT, liaisons de façade AV/AH, ou **tirant de robustesse calculé**. Distinguer les minima constructifs des figures 4.40–4.41 des efforts de traction imposés par EC2 §9.10. Le tirant calculé exige NEd>0, notamment pour un chaînage vertical reprenant un plancher après perte d’un porteur. Calculer As=max(As constructive, NEd/fyd), puis une nomenclature logeable. Les aciers déjà présents peuvent contribuer si continus et ancrés. Confirmer cette continuité ne vérifie pas numériquement les nœuds.

Script : [chainage_ec2.py](scripts/chainage_ec2.py). Pour les minima en cm²/m, multiplier par la largeur d’influence saisie. Les crochets/recouvrements, l’assemblage préfabriqué et le séisme nécessitent leurs justifications propres.

## Exécuter et vérifier

`python3 scripts/voile_ec2.py examples/voile-plein.json` ; `python3 scripts/chainage_ec2.py examples/chainage-CH.json`. Les scripts acceptent aussi un JSON sur stdin. Vérifications portables : `python3 -m unittest discover -s tests` depuis ce skill, avec la dépendance flexion composée installée comme skill frère. L’application embarque une copie identique via `tools/prepare-ec2.mjs` ; les tests de régression plus étendus sont dans `tests/ec2/test_walls.py` du dépôt.

## Plans de ferraillage

Les élévations deviennent des plaques de répartition à longueur schématique, cotées L/H. Les plaques moyennes portent une flèche V horizontale et une double flèche H verticale, nettement séparée des aciers. Les effectifs et espacements sont indiqués par face, sans altitudes z pour le Voile BA ou ses raidisseurs. Les horizontales portent le nombre de lits par face et leur pas vertical. Les raidisseurs de mêmes dimensions locales, implantation de jonction et nomenclature partagent une plaque avec multiplicité explicite ; toute disposition différente reçoit sa propre plaque. La coupe horizontale de repérage conserve toutes les parties et les jonctions, avec axe longitudinal schématique. Les dessins utilisent le cartouche commun, les cotes réelles et des symboles de répétition bornés, quelle que soit la longueur.

Les effectifs de positions sont N=ceil((L−2a)/e_max)+1 et e_réel=(L−2a)/(N−1), avec une position unique si la longueur libre est nulle. a est l’axe réel de la nappe, maintien réservé inclus. Ce décompte ne fournit pas les pièces de débit, longueurs commerciales ou recouvrements. Les quantités d’un groupe sont annoncées par raidisseur, avec nombre d’éléments identiques indiqué.

Ne pas reprendre automatiquement le treillis ST20, les 2/4 HA10 ou les ligatures de l’exemple. Diamètres et espacements proviennent du calcul actualisé. Le contour du béton est l’union des parties, sans face interne fictive. Chaque raidisseur conserve ses deux nappes et son repère dans l’ensemble. Les jonctions VJ sont en pointillé et restent à justifier, sans force, diamètre ni résistance fictifs. Les ancrages, recouvrements et nœuds ouverts ne sont pas transformés en validations par le dessin.

## Armatures de maintien et géométrie

Les plans ajoutent U aux rives libres, épingles selon §9.6.4, cadres dans les zones Asv>0,02Ac, ligatures d’assemblage et repères VJ aux jonctions. Leurs diamètres, maillages et repères sont indiqués sur les plaques de répartition et la coupe de repérage. Les crochets et jonctions restent à justifier ; aucun crédit de cisaillement n’est ajouté. Lorsque des épingles/cadres sont requis, leur diamètre est réservé devant la nappe verticale et les capacités sont recalculées avec cet axe. La note commence par une géométrie orthogonale cotée (plan/élévation) et son tableau de raidisseurs.

## Présentation des espacements

Les effectifs, positions et quantités d’acier calculés ne sont pas modifiés pour simplifier la cote. Un pas usuel (5, 7,5, 10, 12,5, 15, 17,5, 20, 22,5, 25, 30, 35 ou 40 cm) peut être indiqué comme maximum e≤s uniquement s’il couvre le pas réel, ne dépasse pas la limite du calcul et conserve le même N. Sinon, afficher le pas réel arrondi à une décimale en cm avec ≈. Ce choix est une convention graphique compatible avec le résultat, pas une nouvelle prescription EC2 ni une modification de la résistance. Les espacements calculés dans les tableaux/résultats sont affichés au plus au dixième, avec ≈ si arrondis.
