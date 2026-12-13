# Exemple Paillé et écarts explicités

Paillé §14.6.1, pp.639–642, pages 35–38 du PDF fourni. Semelle 2,60 × 2,60 × 0,70 m sous un poteau 0,60 × 0,60 m. Nu = 4514 kN. Le livre retient dB = 0,65 m et dL = 0,63 m.

## Traction

Le recalcul donne FB = 1763,012295 kN et FL = 1818,980939 kN. Avec le diagramme incliné du livre et la contrainte de 470 MPa, AsB = 37,510900 cm² et AsL = 38,701722 cm². Les 12 HA20 et 13 HA20 du livre correspondent à ce choix.

L’application utilise un diagramme sans écrouissage à 500/1,15 = 434,782609 MPa. Pour les mêmes d, les besoins sont 40,549283 et 41,836562 cm². Les barres ne doivent donc pas être comparées sans expliquer les diagrammes d’acier. Les hauteurs utiles dépendent aussi de l’enrobage et des diamètres effectivement choisis.

## Poinçonnement à r = 0,45 m

Aint = 2,076172512 m² et u = 5,227433388 m. Le texte du livre contient aussi 5,277, mais la géométrie et le calcul utilisent 5,227. Avec N = 4600 kN et d = 0,65 m, le calcul donne vEd = 0,938016 MPa. En reprenant la majoration β = 1,15 du livre, on trouve 1,078718 MPa, soit les 1,08 MPa imprimés.

Le terme CRd,c k(100ρfck)^(1/3) × 2d/r vaut 0,965565 MPa avec ρ = 0,0023 et fck = 25. Le moteur prend aussi le maximum avec vmin, ce qui donne 0,980029 MPa. Dans les deux cas, l’exemple majoré à β = 1,15 échoue. Le moteur centré exact utilise β = 1 et un Nu net des poids uniformes. Ces différences sont intentionnelles et doivent être visibles dans la comparaison.

La valeur 4,6 MN du livre n’est pas la somme exacte de 4,514 MN et du poids majoré de la semelle. Ce poids vaut 0,159705 MN, d’où 4,673705 MN au total. Le moteur distingue les actions géotechniques totales et le chargement BA net des poids uniformes, conformément à la définition de ΔVEd p.628.

## Ancrage

Avec σs = 470 MPa, φ = 20 mm et fbd arrondi à 2,7 MPa, lb,rqd = 0,870370 m. Le critère de Paillé donne une longueur limite de 2,60/4 − 0,175×0,60 = 0,545 m, avant déduction d’enrobage. Les barres droites ne satisfont pas ce critère et le livre prévoit des crosses. Les détails du moteur avec acier sans écrouissage sont à comparer sur les efforts et la géométrie réellement retenus. Le calcul d’une crosse favorable ne ferme pas le poinçonnement interrompu par le bord.

Pour le cas original S2, avec 1080 kN, 2,70 × 2,25 × 0,46 m et HA16, le sens B donne 0,588 > 0,541 m et le sens L donne 0,433 ≤ 0,446 m. Dans le sens B, le mandrin intérieur de 65 mm et le retour de 80 mm donnent 143,617 mm de développé pour 133,866 mm requis. Le plan montre deux crochets à 90° par barre en B et des barres droites en L.

Le premier essai de poinçonnement du livre à 2d dépasse les bords. La vérification d’un seul contour à 2d ne permet donc aucune dispense de poinçonnement. Les tests couvrent le contour intérieur et le signalement des bords.

## Exemple excentré du livre

Le §14.6.2 pp.643–645 traite N = 3,36 MN et M = 336 kN·m, soit e = 0,10 m, sur 2 × 1,80 m. Sa géotechnique peut être vérifiée séparément avec des paramètres compatibles. La formule de traction devient Nu(X−0,70x)²/[7,2d(X−2e)] dans la première branche de Paillé. Le moteur BA de l’application refuse ce cas car il emploie une réaction uniforme centrée. Ne pas lui substituer silencieusement le Nu total dans la formule centrée. Les encuvements des §§14.5 et les détails du poteau partiellement comprimé ne sont pas couverts.
