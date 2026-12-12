# Actions de torsion et forces horizontales BA

## Interface

Dans **Poutre BA → Paramètres → Torsion**, l’utilisateur peut activer la
torsion, saisir une excentricité signée des charges G/Q par travée et ajouter
des couples ponctuels ou répartis caractéristiques. Les appuis de torsion
sont indépendants des appuis de flexion : au moins un blocage doit être
**choisi explicitement**. Aucune reprise de torsion n’est présumée lors de
l’activation. Une aide explique équilibre, compatibilité et différence M/T.

Les valeurs sont confirmées par le formulaire transactionnel existant :
dialog sur ordinateur, sheet inférieur sur mobile, Annuler / Appliquer.
Le ruban garde sa hauteur ; Torsion utilise une icône dessinée pour le couple
autour d’une poutre. Les textes et nombres gardent DM Sans / JetBrains Mono.

Dans **Poteau BA → Actions**, chaque action possède une section visible
**Forces horizontales** : ponctuelle à une hauteur depuis le pied ou uniforme
sur la hauteur, dans le plan My ou Mz, valeur caractéristique signée. Les
forces apparaissent sur la structure, avec sélection du plan de projection.
Elles alimentent les combinaisons et les moments de premier ordre du moteur
de poteau existant, puis sa cascade de dimensionnement et de second ordre.
En efforts directs, ces effets doivent déjà être inclus dans MEd. Le modèle
transversal du skill est un élément entre articulations ou une console ; les
longueurs de flambement ne sont pas un solveur global du portique.

## Calcul de torsion

Le module `public/ec2-engine/beam_torsion.py` utilise une analyse scalaire de
Saint-Venant à GJ uniforme, conditions de rotation bloquée/libre et charges
réparties ou couples nodaux. Les nœuds comprennent les appuis, les changements
de chargement et les couples ponctuels. Il vérifie l’équilibre des couples.
Le tracé est signé ; dT/dx = −mt et un couple ponctuel +C provoque un saut −C.
Les discontinuités gardent leurs deux valeurs limites dans les enveloppes.

Les actions de torsion suivent **les mêmes dispositions G/Q** que les cas de
flexion retenus. Le poids propre de la poutre reste centré. Les excentricités
s’appliquent aux charges externes ; un couple déjà représenté par e ne doit
pas être saisi une seconde fois. Les couples ponctuels sont repérés depuis
le nu gauche et transférés à l’abscisse de calcul avec le décalage d’appui.

Le noyau du skill `ec2-torsion` est embarqué localement sans modification.
Le cisaillement et la torsion utilisent θ=45° et des cadres à 90°. La section
creuse équivalente utilise les axes réels des barres, tef=max(A/u,2caxe).
Pour une section en T, seul le rectangle d’âme bw×h est crédité en torsion.
Les bielles utilisent V non réduit ; les aciers réservent aussi le V complet,
sans crédit indu de résistance au cisaillement d’un béton supposé non fissuré.

Les contrôles examinés sont les appuis, les extrémités des charges réparties
et les deux côtés des sauts, pour chaque cas concomitant. Entre ces points,
V et T sont affines ; la somme pondérée de leurs valeurs absolues ne peut
avoir de maximum intérieur supérieur aux deux extrémités de l’intervalle.

## Résultats et domaine déclaré

L’onglet **T** partage le survol et la saisie de position existants. Une
catégorie **Torsion** présente les bielles, As,T périphérique et les cadres
V+T par paroi. Les besoins enveloppés sont distingués des actions concomitantes
de la section critique. Un brin du cadre extérieur est compté dans chaque
paroi ; les brins internes de cisaillement ne sont pas crédités en torsion.

La disposition et les ancrages des compléments longitudinaux, le plan complet
des cadres V+T et l’ELS de torsion ne sont pas automatisés. Une torsion non
nulle produit donc `scope_complete: false` et des contrôles ouverts. Le plan
de flexion existant porte une mention visible dans chaque planche PDF/DXF/TeX.
Les notes comprennent les données de torsion, les réactions, les formules,
les besoins et ces limites, dans les chapitres choisis par l’utilisateur.

Une référence est obligatoire pour la compatibilité ; le calcul ne simule
pas de redistribution après fissuration et n’annule jamais T automatiquement.
Les caissons, le gauchissement et la torsion générale d’un assemblage spatial
ne sont pas résolus par ce modèle de poutre rectiligne.

## Vérification

- Tests Python de statique, exemples du cours, coefficients G/Q, équilibre,
  poids propre centré, refus des données incohérentes et non-régression désactivée.
- Tests TypeScript du modèle persistant, lecture de T, notes et marquage des plans,
  ainsi que du moment dû à une force horizontale sur un poteau en console.
- Parcours Playwright desktop/mobile : confirmation, calcul local, vues de
  diagrammes, résultats, plans de projection, persistance et résultats périmés.
- Captures du WebView simulé en navigateur ; aucun essai sur un appareil Windows
  ou Android physique n’est déduit de ces captures.
