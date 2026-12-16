---
name: ec2-soutenement
metadata:
  version: 1.1.1
description: Dimensionner les bandes du voile, du patin, du talon et les éléments de murs poids, en T, en L ou à contreforts avec le moteur de flexion EC2 de CaliSigma, après validation géotechnique.
---

Lire [la méthode BA](references/methode.md) et [les références et tests](references/exemples.md). Sources utilisateur identiques à `ec7-soutenement`, avec leurs empreintes dans ce skill. Le Cerema chap.8 pp.69–73 définit la démarche structurelle, l’ADETS chap.5 §4 pp.34–52 les sections critiques et dispositions. Les abaques de flexion synthétiques ADETS sont remplacés par `ec2-flexion-simple`, implémenté dans `public/ec2-engine/beam_sections.py`.

## Dépendances et procédure

1. Appeler `ec7-soutenement` et interrompre le BA si un contrôle géotechnique ou une justification préalable reste ouvert.
2. Établir les diagrammes de poussée sur la face réelle du voile et les réactions sous semelle. Calculer les sections S1/S4/S5/S6 du voile, patin et talon. Conserver l’enveloppe des combinaisons et les inversions de flexion.
3. Appeler `ec2-flexion-simple` avec le béton choisi et l’acier B500 à palier horizontal, αcc=1, γc=1,5, γs=1,15. Utiliser les mêmes fonctions `materials`, `flexure`, `service` que les poutres de l’application. Conserver µ, µlim, α, z et les éventuels aciers comprimés.
4. Choisir des HA uniformément répartis, des espacements constructibles et des aciers de face opposée et de répartition. Vérifier les contraintes ELS sur les aciers retenus.
5. Appeler le contrôle sans armatures transversales d’`ec2-effort-tranchant`, via `shear` du même adaptateur. Un dépassement est défavorable et impose d’augmenter la section ou de compléter le dimensionnement transversal.
6. Calculer la longueur d’ancrage sans réduction favorable et afficher les nœuds restant à détailler. Ne pas confondre cette longueur avec une validation automatique des ancrages ou du ferraillage d’exécution.

## Domaine des quatre types

Le mur poids est un voile trapézoïdal à face amont verticale, avec calcul des sections horizontales d’une console verticale sous la poussée. Les T et L ont un voile d’épaisseur constante. Le L dispose d’un talon côté remblai et d’un patin nul. Les contreforts se situent côté remblai. Le voile et le talon conservent une enveloppe de console indépendante, sans réduction favorable de plaque. Une bande horizontale simplement appuyée entre contreforts et une enveloppe de console par contrefort sont ajoutées.

Le contrefort est un élément à hauteur variable, souvent une région de discontinuité. Son calcul de section fournit un besoin d’acier, et exige un complément explicite de modèle bielles-tirants, de nœuds et de transfert au talon. Cette limite est affichée dans l’interface et la note. Le moteur ne déclare jamais une validation d’exécution complète du mur.

## Restitution professionnelle

La note utilisateur conserve les références normatives, les hypothèses et limites. La provenance des ouvrages et des skills reste dans la documentation de développement. Pour chaque section : As,calc, As,min puis As,req = max(As,calc ; As,min), avec application numérique, ainsi que les minima de face opposée et de répartition. Le plan de principe emploie les HA calculés, une vue en plan, un profil de long et un profil de large de l’ouvrage entier avec repères coordonnés ; l’enveloppe verticale est prolongée sur toute la hauteur sans arrêts non justifiés. Les longueurs d’ancrage restent des besoins, pas une validation automatique du nœud.

## Maintien des nappes

La planche complète MS-01 intègre dans ses trois vues coordonnées, issues des mêmes barres physiques : U de rive/tête, épingles conditionnelles, cadres des zones denses, ligatures et VJ de jonctions. Aucune planche séparée de formes de maintien n’est ajoutée. La vue en plan représente le voile coupé à mi-hauteur (altitude cotée) et la semelle projetée ; les autres lits restent visibles dans les deux profils. Cette convention évite de superposer tous les niveaux d’un parement incliné. Les deux nappes de semelle, les inversions de flexion et tous les contreforts sont représentés sur la longueur entière ; les espacements de répartition proviennent du calcul. Si une section nécessite des maintiens (§9.6.4), le calcul réserve leur diamètre ≥max(6;φ/4) sous l’enrobage puis reprend sa flexion/ELS/cisaillement avec la hauteur utile réelle. Aucune résistance au cisaillement ou du nœud n’est créditée par ce dessin. Les ancrages restent à justifier. Pour les dimensions de départ en T, utiliser `ec2-predimensionnement` et la figure5.46 ; ne pas confondre cette proposition géométrique avec une vérification géotechnique.
