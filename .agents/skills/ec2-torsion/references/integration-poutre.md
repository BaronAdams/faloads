# Proposition pour CaliSigma Structural — aucune modification de l'app

## 1. Un module poutre, plusieurs mécanismes explicites

Conserver « Poutre BA » et ajouter, dans ses paramètres, un groupe
« Torsion ». L'utilisateur choisit un mécanisme illustré, pas une collection
de facteurs peu expliqués :

- **Auvent porté** : coupe montrant la projection libre, les deux épaisseurs,
  la poutre porteuse et les bras de levier. Le générateur du cours construit
  G, Q et le couple linéique ; les blocages torsionnels restent explicites.
- **Charge excentrée** : ligne d'action décalée d'une valeur signée e par
  rapport à l'axe ; q·e n'est que la génération du couple, pas sa répartition.
- **Efforts d'analyse spatiale** : saisie/import des cas concomitants M/V/T.
  Exemple du cours : tablier courbe en caisson. Le rayon ne calcule pas T.
- **Compatibilité** : représentation dalle entre poutres, référence d'analyse
  redistribuée et statut « justification globale requise ». Pas de T=0 automatique.

Ces catégories sont des parcours d'entrée ; elles ne remplacent pas le choix
« torsion d'équilibre / de compatibilité » et sa justification structurelle.

## 2. Schéma et paramétrage

Un seul header compact de hauteur fixe : Projet, Géométrie, Charges, Vue,
Calcul, Résultats, puis Sélection. Les champs détaillés sont dans un dialog
compact sur ordinateur et un sheet inférieur sur mobile, avec confirmation.
Conserver DM Sans pour le texte et JetBrains Mono pour les nombres.

Le playground comporte le plan longitudinal, une coupe locale et une vue
schématique de l'excentricité. Afficher séparément les appuis de flexion et
les blocages en torsion. Le diagramme T est signé, avec axe, unités et valeurs
aux appuis, aux extrema et au changement de signe. Le survol affiche x et T.

Mobile : schéma au-dessus des champs, onglets courts Géométrie / Charges /
Appuis, retour et bouton Appliquer accessibles, pas de mini-tableur desktop.

## 3. Résultats en catégories

1. **Actions** : cas/combinaison et origine, concomitance M/V/T.
2. **Béton** : TRd,max, interaction T/V globale puis par paroi pour le caisson.
3. **Cadres** : besoin et aire réelle par paroi, topologie et brins actifs,
   diamètre, espacement, minima et limites.
4. **Longitudinaux** : AsT totale, répartition périphérique, ajout à la flexion,
   nomenclature réelle et réserves sans double comptage.
5. **Détails et ELS** : contrôles effectivement réalisés et contrôles ouverts.

Un contrôle du noyau réussi ne donne pas un badge global « conforme ».
Les paramètres modifiés périment les résultats, les diagrammes et les réactions
qui en dépendent, comme dans les autres analyses de l'application.

## 4. Évolution ultérieure du skill de poutre

Il pourra appeler `ec2-torsion` après l'analyse des actions puis reprendre le
bilan commun des aciers et les ancrages. Ce raccordement n'est **pas effectué
ici** : l'utilisateur a demandé des propositions visuelles sans modifier
la version courante. Les maquettes sont des images de conception ; elles
ne représentent pas une fonctionnalité déjà disponible dans un build.
