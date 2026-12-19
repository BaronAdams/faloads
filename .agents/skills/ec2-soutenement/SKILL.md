---
name: ec2-soutenement
metadata:
  version: 1.5.0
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

La note utilisateur conserve les références normatives, les hypothèses et limites. La provenance des ouvrages et des skills reste dans la documentation de développement. Pour chaque section : As,calc, As,min puis As,req = max(As,calc ; As,min), avec application numérique, ainsi que les minima de face opposée et de répartition. Le plan de principe emploie les HA calculés, une plaque longitudinale de répartition sans échelle de longueur, un profil transversal proportionnel et deux plans de la semelle entière (nappe inférieure / supérieure), avec la bande des attentes A1/A2 ; l’enveloppe verticale est prolongée sur toute la hauteur sans arrêts non justifiés. Les longueurs d’ancrage restent des besoins, pas une validation automatique du nœud.

## Maintien des nappes

La planche MS-01 montre les U, épingles, cadres et ligatures dans les dispositions de l’ouvrage, sans catalogue de formes séparé. La vue en plan globale du voile est supprimée. Sa plaque longitudinale moyenne a une taille fixe : des doubles flèches indiquent le nombre de barres et leur pas réel pour chacune des deux faces aux altitudes des sections vérifiées. Les filants uniformes enveloppent les besoins ; leurs quantités répétées à plusieurs z ne s’additionnent pas. Les cotes d’altitude s’écrivent « z = … m » ; z = 0 m est le dessus de semelle. Ces cotes sont réservées au voile du soutènement, pas aux voiles BA indépendants. Une double flèche verticale H, distincte des aciers, est perpendiculaire aux horizontales sur chaque plaque. Deux plans distincts couvrent chacun toute la semelle, patin, bande du voile et talon ; ils donnent les aciers inférieurs et supérieurs, les inversions de flexion, les effectifs de répartition et les attentes par face. Leur géométrie est schématique, avec cotes réelles. Le profil transversal conserve une échelle isotrope indépendante de la longueur totale. Les symboles sont bornés en nombre ; les effectifs utilisent toujours les longueurs réelles et l’axe des nappes.

N=ceil((L−2a)/e_max)+1, e_réel=(L−2a)/(N−1), convention identique aux positions du modèle (une position si longueur libre nulle). Les décomptes concernent des positions de barres / lits filants, sans déterminer un débit commercial ou les recouvrements. Les contreforts gardent leurs armatures de section et leur nombre réel ; les nœuds restent à justifier. Si une section nécessite des maintiens (§9.6.4), le calcul réserve leur diamètre ≥max(6;φ/4) sous l’enrobage puis reprend sa flexion/ELS/cisaillement avec la hauteur utile réelle. Aucune résistance au cisaillement ou du nœud n’est créditée par ce dessin. Les ancrages restent à justifier. Pour les dimensions de départ en T, utiliser `ec2-predimensionnement` et la figure5.46 ; ne pas confondre cette proposition géométrique avec une vérification géotechnique.

Hors plots T/L (contrat spécifique ci-dessous), la présentation des espacements suit le contrat Voile : pas usuels indiqués comme limites maximales seulement si compatibles avec le pas réel, la limite calculée et le même effectif ; sinon pas réel arrondi à une décimale (≈). Le calcul et les quantités ne sont pas recalculés à partir des cotes arrondies.


## Plots T/L — planches MS-PL

La nouvelle demande de planches de plot remplace MS-01 **pour les T et L uniquement**. Lire [le contrat de détail](references/plots.md). Deux pages A4 paysage, cadre 10 mm, cartouche 277×22 mm. Page 1 : dessins dans la colonne gauche de 172 mm, notes techniques à puces rondes noires dans les 105 mm de droite. Page 2 : nomenclature pleine largeur. Repères R cerclés individuellement, communs aux formes, vues, effectifs et masses. La coupe et le nœud ont des échelles isotropes nommées ; les plans réduits sont explicitement sans échelle.

Les épingles 135° sont systématiques sur ces plots, même lorsque la dispense des maintiens courants serait possible : le moteur réserve leur diamètre avant le calcul de la hauteur utile. L'enveloppe constante des aciers est conservée. Les attentes et recouvrements sont ajoutés au métré. Les valeurs de préparation manquantes sont des **hypothèses de projet à valider**, pas des valeurs universelles de l'Eurocode. La planche reste « non libérée pour exécution » tant que la poussée au vide, la pression sous coudes, les interfaces, la durabilité et les zones de recouvrement n'ont pas été justifiées. Un ajustement géométrique ne ferme jamais ces contrôles.
