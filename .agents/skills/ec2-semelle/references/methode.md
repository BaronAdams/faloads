# Méthode BA et compléments

## Armatures de flexion

Paillé §14.4.2 pp.619–621, EN 1992-1-1 §9.8.2.2. Pour une direction de longueur X et un porteur de dimension x, F = Nu(X − 0,70x)²/(7,2dX), As = 10F/fyd en cm². Cette expression suppose une réaction uniforme centrée. Elle évite de confondre la méthode EC2 et l’ancienne formule BAEL des bielles Nu(X−x)/(8d).

dB = h − (cnom + φ/2)/1000, dL = h − (cnom + 3φ/2)/1000. Le bras de levier 0,9d est la simplification de Paillé. L’adaptateur vérifie M/(wd²fcd) ≤ 0,18, avec M = 0,9dF, ce qui assure z ≥ 0,9d pour le bloc rectangulaire équivalent de l’EC2. Si cette condition échoue, il faut revoir la section ou dimensionner la compression avec une méthode plus générale.

Le minimum retenu par prudence est max(0,0013, 0,26fctm/fyk)wd, avec fctm = 0,3fck^(2/3). Le taux maximal hors recouvrement est 4 % de la section brute. Le choix d’entraxe maximal min(25 cm, 2h) constitue une convention conservatrice de l’adaptateur. La distance libre doit atteindre max(φ, 20 mm, dg + 5 mm), EC2 §8.2.

## Ancrage et enrobage

Paillé §14.4.3 pp.621–623 et exemple p.641, EC2 §8.4. En bonne adhérence, pour φ ≤ 32 mm, fbd = 2,25 fctd avec fctd = 0,7fctm/1,5. La contrainte acier réellement sollicitée est σs = 10F/As, sans écrouissage. Tous les coefficients α sont pris à 1. lb,rqd = φσs/(4fbd). Pour des barres tendues, lbd = max(lb,rqd, 0,3lb,rqd, 10φ, 0,10 m). Le terme 0,3lb,rqd est dominé lorsque les coefficients sont tous à 1.

Le critère simplifié suffisant du livre est lbd ≤ X/4 − 0,175x. L’application soustrait aussi cnom à cette longueur disponible. En cas d’échec, elle affiche les besoins en acier avec une alerte d’ancrage et ne déclare pas la disposition validée. Aucun crochet n’est dimensionné automatiquement. Le contrôle du cisaillement reste conditionnel à un ancrage suffisant.

Les minima liés aux irrégularités du support sont 40 mm sur béton de propreté et 75 mm au contact direct du sol, EC2 §4.4.1.3(4), rappel p.639. Un enrobage supérieur peut être nécessaire pour l’exposition. L’application exige le choix du support et ne déduit pas la classe d’exposition.

## Cisaillement

Complément EC2 §6.2.2. En réaction uniforme, vEd = Nu/(BLd) max(0,(X−x)/2−d). Avec d en m, convertir de kPa vers MPa. Sans réduction pour transmission directe, k = min(2,1 + √(0,2/d)), ρl = min(0,02, As/(wd)), CRd,c = 0,18/1,5 = 0,12 et σcp = 0. vRd,c = max[0,12k(100ρl fck)^(1/3), 0,035k^(3/2)√fck]. Le coefficient 0,035 est la valeur du document de Paillé et celle retenue dans les exemples du skill Effort tranchant. L’expression française 0,053/γc donne 0,03533, légèrement plus favorable. Cette convention conservatrice est explicite.

## Poinçonnement

Paillé §14.4.7 pp.627–630, EC2 §6.4.4. En centrage exact β = 1. d est la moyenne des hauteurs des deux nappes. Sur un contour entier à la distance r du nu, Aint = bℓ + 2(b+ℓ)r + πr², u = 2(b+ℓ) + 2πr, Vred = Nu(1−Aint/(BL)), vEd = Vred/(ud), vRd(r) = vRd,c 2d/r. Employer la moyenne géométrique des pourcentages des deux directions, puis plafonner à 0,02. Les barres sont uniformément réparties et leur ancrage doit être assuré.

Le contour critique maximise (A−Aint)r/u. Sa dérivée s’annule lorsque (A−Aint)u0 = r u². Le membre de gauche diminue et le membre de droite croît, ce qui donne un unique maximum positif. Une dichotomie compare cet optimum à la borne min(2d, distance du nu au premier bord). Si le bord interrompt les contours avant 2d, le résultat reste partiel. Ne pas extrapoler le périmètre circulaire au-delà du bord.

Au nu, utiliser u0d pour la section de cisaillement, avec vEd = Nu/(u0d) et le plafond conservateur 0,4νfcd de Paillé, ν = 0,6(1−fck/250). La mention N/(ab) p.628 correspond à une pression de contact et ne remplace pas cette contrainte de poinçonnement. Le contrôle de compression locale du nœud et les attentes du poteau restent séparés.
