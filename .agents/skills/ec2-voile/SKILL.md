---
name: ec2-voile
description: Dimensionner un voile plein rectangulaire par bandes selon EC2, vérifier compression et second ordre, proposer les nappes ; traiter séparément les chaînages constructifs et de robustesse.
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

1. Identifier rôle porteur/contreventement, géométrie, ouvertures et liaisons réelles. L≥4t ; sinon utiliser Poteau. Le calcul intégré accepte un voile **plein, rectangulaire, non sismique** ; trumeaux, linteaux et retenue des terres sont des problèmes distincts.
2. Fournir pour chaque combinaison compatible NEd, MEd dans le plan, MEd hors plan et VEd. Le poids propre doit déjà être inclus dans NEd direct. Aucun maximum provenant d’une autre combinaison n’est ajouté silencieusement.
3. Calculer les contraintes de section et les bandes ; vérifier les règles de largeur et les maintiens latéraux avant de réduire l0.
4. Présenter la résistance non armée du chapitre 12 comme une comparaison, puis dimensionner les bandes armées en flexion composée avec imperfections et second ordre. L’application conserve toujours le second ordre, sans dispense favorable. La réduction supplémentaire 0,85 pour les liaisons rigides n’est pas prise automatiquement.
5. Proposer φ/espacement physique par face, vérifier les minima/maxima, l’enrobage et les espacements. Ne jamais annoncer « conforme » pour le voile entier quand ELS, feu ou ancrages restent à vérifier.
6. Vérifier VRd,c, puis appeler le skill effort tranchant pour tout calcul dépassant ce domaine. Dans l’application, ce dépassement reste une vérification non satisfaite, sans ferraillage de cisaillement fictif.
7. Documenter les efforts, les bandes, les aciers théoriques et réels, les faces, les hypothèses et les limites dans la note.

Script : [voile_ec2.py](scripts/voile_ec2.py). Les unités du modèle sont m, kN/kN·m, MPa ; aciers en cm²/m, espacements en cm, diamètres/enrobage/granulats en mm. La hauteur utile et l’axe des barres sont en m.

## Démarche Chaînage (projet distinct)

Choisir CH, CV, RH, RV, RH1, attentes AT, liaisons de façade AV/AH, ou **tirant de robustesse calculé**. Distinguer les minima constructifs des figures 4.40–4.41 des efforts de traction imposés par EC2 §9.10. Le tirant calculé exige NEd>0, notamment pour un chaînage vertical reprenant un plancher après perte d’un porteur. Calculer As=max(As constructive, NEd/fyd), puis une nomenclature logeable. Les aciers déjà présents peuvent contribuer si continus et ancrés. Confirmer cette continuité ne vérifie pas numériquement les nœuds.

Script : [chainage_ec2.py](scripts/chainage_ec2.py). Pour les minima en cm²/m, multiplier par la largeur d’influence saisie. Les crochets/recouvrements, l’assemblage préfabriqué et le séisme nécessitent leurs justifications propres.

## Exécuter et vérifier

`python3 scripts/voile_ec2.py examples/voile-plein.json` ; `python3 scripts/chainage_ec2.py examples/chainage-CH.json`. Les scripts acceptent aussi un JSON sur stdin. Vérifications portables : `python3 -m unittest discover -s tests` depuis ce skill, avec la dépendance flexion composée installée comme skill frère. L’application embarque une copie identique via `tools/prepare-ec2.mjs` ; les tests de régression plus étendus sont dans `tests/ec2/test_walls.py` du dépôt.
