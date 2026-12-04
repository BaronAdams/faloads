# Nomenclatures de la poutre BA

Les nouveaux projets utilisent une recherche automatique parmi les diamètres
HA8, HA10, HA12, HA14, HA16, HA20, HA25 et HA32. Le mode « Diamètres autorisés »
limite cette recherche aux cases cochées par l’utilisateur.

La recherche minimise la section d’acier réelle des dispositions constructibles.
Lorsque la nappe opposée est uniquement du montage, son acier entre aussi dans
ce critère. À section égale, elle privilégie moins de lits, moins de barres, puis
moins de diamètres. Ce critère porte sur la quantité d’acier à la section ; il
ne représente pas un devis global intégrant façonnage, main-d’œuvre et longueurs.

Chaque nappe comporte au plus deux diamètres, de rapport inférieur ou égal à
1,35 : notamment HA12/HA16, HA16/HA20 ou HA20/HA25. Cette limite est une
convention de simplicité de l’application, pas une prescription EC2.

Le placement reste symétrique. Il respecte la largeur, l’enrobage nominal, les
cadres, la dimension des granulats et les espacements libres au moins égaux à
max(20 mm ; dg + 5 mm ; diamètres voisins). Les lits supérieurs utilisent des
colonnes du premier lit. Le nombre maximal de lits vaut 2 par défaut, réglable
de 1 à 3. Le plafond de barres par lit vaut 0 pour automatique, ou au moins 2.
Les centres de gravité réels alimentent le calcul de d, de d’ et les contrôles
ELU/ELS. Les cages de chaque travée sont aussi vérifiées de chaque côté des appuis.

## Montage

Le montage automatique prend HA8 pour des longitudinaux HA8/HA10, HA10 pour
HA12/HA14/HA16, et HA12 à partir de HA20. Le plus grand diamètre sert de
référence pour une composition. Le choix manuel HA8, HA10, HA12, HA14 ou HA16
reste disponible en l’absence d’aciers comprimés requis. Son nombre vaut au moins 2 et couvre le nombre de
colonnes de la nappe tendue ainsi que les brins des cadres. Il tient en un seul
lit ; une impossibilité de placement est signalée. Le diamètre doit être
compatible avec l’enrobage. Le placement tient compte du mandrin des cadres,
afin de garder les barres à l’intérieur des angles arrondis.

Cette règle pratique ne remplace pas une armature comprimée calculée ni les
aciers supérieurs nécessaires sur appui d’une poutre continue. Les minima de
construction des appuis monolithiques restent pris en compte. Exemples :

- 2 HA20 + 1 HA25 → 3 HA12 de montage ;
- 2 HA25 → 2 HA12 de montage.
- 2 HA16 → 2 HA10 de montage ;
- 2 HA10 → 2 HA8 de montage.

Avec 11 cm² requis et HA20/HA25 autorisés, la proposition est 2 HA20 + 1 HA25,
soit 11,19 cm². Les résultats distinguent As calculé, As réel et nomenclature.
Les coupes, arrêts de barres, plans PDF/DXF et notes utilisent les diamètres
physiquement retenus, y compris les compositions.

## Unités et compatibilité

d, d’ et z sont affichés en m ; les sections d’acier en cm² et les espacements
en cm. Les diamètres d’acier et des granulats, l’enrobage et sa tolérance restent
en mm. Les longueurs d’ancrage et les abscisses des plans sont en m. Le moteur
garde ses unités internes mm/MPa, et les feuilles A4/DXF leurs coordonnées en mm.

Les anciens projets sans `bar_selection` conservent le calcul à diamètre unique
jusqu’à modification de leurs paramètres d’armatures. Les scripts originaux
des skills restent inchangés. Les tests couvrent les exemples ci-dessus, les
contraintes géométriques, les sous-ensembles de diamètres, les compositions
réelles dans les exports et les interactions desktop/mobile.

Les ancrages et les crochets sont décrits dans
[Ancrages et façonnage EC2](beam-anchorage.md).
