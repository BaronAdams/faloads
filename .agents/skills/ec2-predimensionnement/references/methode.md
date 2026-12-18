# Méthode et provenance

## Références

- EN 1992-1-1:2004/2005, première génération et paramètres français identifiés dans les skills existants. Pas de transposition implicite de l’édition 2023.
- ADETS, *Le treillis soudé sous Eurocodes*, [édition accessible chez l’éditeur](https://www.adets.fr/livre-sur-lutilisation-du-treillis-soude-sous-eurocodes). [Chapitre 1](https://www.adets.fr/images/1_Livre/Chapitre-1---Gnralits.pdf), pp.85–86 imprimées, expressions 7.16/7.17 ; [chapitre 7](https://www.adets.fr/images/1_Livre/Chapitre-7---Les-ouvrages-particuliers.pdf), p.3 et pp.24–25 ; [chapitre 3](https://www.adets.fr/images/1_Livre/Chapitre-3---Les-fondations-superficielles-et-les-semelles-sur-pieux.pdf), p.54 ; [chapitre 5](https://www.adets.fr/images/1_Livre/Chapitre-5---Les-murs-de-soutnement.pdf), p.53, figure 5.46 du document utilisateur. Les pages de formules ont été relues, pas uniquement extraites en texte.
- [Concrete Centre, Deflection](https://www.concretecentre.com/Structural-design/Eurocode-2-concrete/Deflection.aspx) : recoupement des branches de 7.16 et des facteurs. Les plafonds spécifiques de l’annexe britannique ne sont pas importés en France.
- Photos jointes par l’utilisateur : tableaux attribués à **J.-M. Husson, Étude des structures en béton aux Eurocodes**. Leur attribution est celle des photos ; l’édition et la page de l’ouvrage original ne sont pas identifiées. Ne pas prétendre avoir consulté l’original ni confondre le passage séparé attribué à Jean-Louis Granju avec Husson.

## Poutres et dalles — transcription des photos

Poutre isostatique : h>L/14 ; b=max(a;0,5h), a largeur de l’élément d’appui. Continue : h>Lrive/18 et h>Lintérieur/20 ; hauteur commune déterminée par le maximum de toutes les exigences. Dans l’adaptateur, L est la portée entre axes, obtenue de la portée libre et des demi-largeurs d’appui. La largeur commune tient compte du plus grand appui. Consoles : pas de règle extrapolée depuis ces photos.

| Dalle pleine | Une direction | Deux directions |
| --- | --- | --- |
| Travée isolée | Lx<25e | Lx<30e |
| Travée de rive | Lx<30e | Lx<30e |
| Travée intermédiaire | Lx<35e | Lx<35e |

Lx désigne la petite portée ; e est l’épaisseur totale, pas d. Ces règles de guide ne dispensent pas de résistance, poinçonnement, fissuration, flèche, feu et durabilité. L’utilisateur choisit le fonctionnement dans une/deux directions conformément à ses appuis ; aucun fonctionnement bidirectionnel n’est déduit du seul rapport de portées.

## Critère de déformation et escalier

ρ0=0,001√fck. Pour ρ≤ρ0 : R=K[11+1,5√fck·ρ0/ρ+3,2√fck(ρ0/ρ−1)^(3/2)]. Sinon R=K[11+1,5√fck·ρ0/(ρ−ρ′)+√fck/12·√(ρ′/ρ0)]. Multiplier par310/σs. fck/σs en MPa, taux décimaux. Les autres facteurs de 7.4.2 restent nécessaires pour les cas concernés (sections en T, grandes portées et cloisons fragiles).

Paillasse simplement appuyée aux deux extrémités, réaction verticale possible : l est la projection horizontale et cosθ=l/√(l²+H²). g est la charge permanente par m² suivant pente, **hors poids propre uniforme de paillasse**, q par m² horizontal. Le g saisi doit inclure les marches et finitions correspondantes. pEd=1,35(g+25e)/cosθ+1,5q ; MEd=pEd·l²/8. Épaisseur itérée par pas de1cm, d=e−cnom−φ/2, ρsupposé=0,005, σs=310MPa, φ=12mm, cnom=30mm en pré-étude. Ces deux derniers paramètres sont des hypothèses de départ à confirmer, pas un enrobage de durabilité calculé.

La résistance de départ est celle d’une bande de1m à acier plastifié, fcd=fck/1,5 ; fyd=500/1,15 ; μ=ρfyd/fcd·(1−ρfyd/(2fcd)). Imposer d≥√(MEd/(1000fcdμ)) et d≥l/R. Les hypothèses limitent cette pré-étude ; absence d’analyse complète du ferraillage de l’escalier. Blondel décrit les marches, pas la résistance de paillasse.

## Poteaux et voiles

Réutilisation du coffrage du skill compression : Ac≥NEd/(1000(fcd+0,01σs)), avec σs=min(fyd;400MPa) pour fck≤50MPa. Poids propre ELU ajouté seulement si absent de l’effort fourni. Les recommandations des descentes utilisent l’effort **déjà cumulé au pied**, sans nouveau poids propre ni modification des sections saisies.

λ=l0/i ; i=t/√12 rectangulaire et i=a/4 circulaire ; λlim=20ABC/√n, n=NEd/(1000Acfcd). A=0,7 si φef inconnu, sinon1/(1+0,2φef) ; B=1,1 et C=0,7 pour ce dépistage initial. Le taux de1% reste hypothétique et ne constitue pas une proposition de nomenclature réelle.

Le moteur recherche la première section arrondie satisfaisant coffrage et élancement. Poteau carré ou circulaire ; voile plein L≥4t. Longueurs efficaces selon liaisons explicites. Pour un voile, aucun crédit favorable de raidisseur/retour n’est accordé dans le prédimensionnement. Le moment dans le plan augmente l’enveloppe de compression N+6|M|/L ; il ne constitue pas une interaction N/M complète et ne couvre pas la traction. Le calcul complet conserve son second ordre et les moments hors plan.

## Semelles

Cas centré, débords sensiblement égaux : rechercher B=b+2a0 et L=ℓ+2a0, ou L=1m en filante. Itérer par pas5cm et comparer toutes les lignes ELU/ELS de `foundationBearing`, qui applique les facteurs géotechniques du skill EC7 et inclut poids propre de semelle/remblai. Le net saisi ne doit jamais être employé directement comme une contrainte admissible ou une résistance ELU sans coefficients.

ADETS 3.4bis : amax/2≤d1,d2≤2amin. À débords égaux, retenir la borne inférieure, puis h≥d+cnom+1,5φ pour les deux lits superposés. Hauteur arrondie à5cm. Le cisaillement et le poinçonnement peuvent imposer une section plus forte ; seul le calcul complet peut le conclure.

## Mur en T

Figure5.46 : H est la hauteur totale depuis la sous-face de semelle. Base H/12 ; largeur B0=0,20+0,45H, majorée de15%. Épaisseur au pied H/12 ; tête environ H/24 avec minimum15cm ; fruit minimal2%. Patin entre H/8 et H/5. Le projet actuel utilise un voile constant : retenir l’enveloppe max(H/12;max(0,15;H/24)+0,02·Hlibre), arrondie à5cm. Choix de départ du patin H/6,5 dans la plage, le talon absorbe le reste ; ce choix dans une plage est une convention explicite. La hauteur totale est recalculée après arrondi de la base jusqu’à stabilité.

Les proportions n’intègrent pas la surcharge, pente ou résistance du terrain : elles ne sont ni une optimisation, ni une vérification de stabilité. Après toute modification des données, relancer la géotechnique puis le BA. Mur poids/L/contreforts : saisie manuelle faute de tableau de départ spécifique vérifié ; ne pas appliquer automatiquement le T à d’autres familles.
