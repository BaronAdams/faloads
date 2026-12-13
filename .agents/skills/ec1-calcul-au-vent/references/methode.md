# Méthode, première génération de l’EC1

Pages citées = pages imprimées de l’article ; page physique PDF = page imprimée + 1.

## 1. Vitesse et exposition (pp. 5–11, tableau 5 p. 9)

vb = cdir cseason vb,0 ; qb = ρ vb² / 2. Le résultat N/m² est divisé par 1000 pour obtenir kPa. Valeurs de ρ explicites : 1,225 dans l’article, 1,25 en valeur EN recommandée.

z = max(z réel, zmin), kr = 0,19 (z0 / 0,05)^0,07 ; cr = kr ln(z/z0) ; vm = cr co vb ; Iv = kl / [co ln(z/z0)] ; qp = (1 + 7 Iv) ρ vm² / 2.

EN recommandé : (z0,zmin) en m : 0=(0,003;1), I=(0,01;1), II=(0,05;2), III=(0,3;5), IV=(1;10), kl=1.

Profil français de l’article : 0=(0,005;1), II=(0,05;2), IIIa=(0,2;5), IIIb=(0,5;9), IV=(1;15). kl = co × [1−0,0002 (log10(z0)+3)^6]. Le tableau arrondit kr et kl ; l’application garde les valeurs calculées.

## 2. Référence et façades (pp. 13–16, figures 18/19, tableau 7)

b perpendiculaire au vent ; d parallèle ; e=min(b,2h). Zones latérales : A sur e/5, B jusqu’à e, C au-delà, tronquées par d.

ze sur la face au vent : h≤b → h ; b<h≤2b → b pour la bande basse de hauteur b puis h ; h>2b → bande basse b, bande supérieure b, bandes intermédiaires de hauteur ≤b avec ze au sommet. Face sous le vent : ze=h. Intégrer les bandes qui traversent un étage ; ne pas évaluer simplement qp au centre de l’étage.

cpe,10 : A −1,2 ; B −0,8 ; C −0,5 ; D +0,7 si h/d≤0,25, +0,8 à partir de 1 ; E −0,3 si h/d≤0,25, −0,5 à 1, −0,7 à partir de 5. Interpolation **linéaire** en h/d. cpe,1 : A −1,4 ; B −1,1 ; C −0,5 ; D +1 ; E identique. Interpolation logarithmique en aire entre 1 et 10 m².

we=qp(ze)cpe ; wi=qp(zi)cpi ; wnet=we−wi. Pour les cas intérieurs +0,2/−0,3, garder un cas cohérent sur l’ensemble du bâtiment. Les tableaux locaux de l’application concernent A≥10m² ; utiliser la fonction `wallCoefficients` avec l’aire réelle pour une zone locale plus petite.

## 3. Résultante et dynamique (pp. 13, 15, 24)

F extérieure = cs·cd Σwe A. Sur bâtiment fermé prismatique, le bilan intérieur global se compense ; appliquer la réduction de corrélation D/E : 0,85 pour h/d≤1 ; 1 pour h/d≥5 ; interpolation linéaire entre les deux.

cs·cd=1 admis pour h<15m, ou charpente avec cloisons h<100m et h<4b. Les éléments de façade f>5Hz sont un autre cas, qui ne justifie pas le bâtiment entier. Hors domaine, demander une étude du coefficient structural.

Frottement négligeable si A parallèle ≤4 A perpendiculaire. Sinon Ffr=cfr qp Aref sur la partie située au-delà de min(2b,4h) depuis le bord au vent. Pour l’enveloppe de boîte de l’application, la résultante de frottement est distribuée aux niveaux proportionnellement à leur hauteur et prise au sommet pour son moment : approximation conservative explicitement nommée, distincte de l’intégration exacte des pressions D/E.

## 4. Test du cours et errata (pp. 33–35)

Poitiers : vb,0=22m/s, terrain IIIb, co=1, ρ=1,225, z=10m. qp≈0,418kPa ; direction est cdir=0,70 → qp≈0,205kPa. La formule imprimée p.35 écrit 0,0923 : c’est une coquille, le tableau et le résultat utilisent **0,923**. La légende « région 1 / 22m/s » est celle de cet exemple daté, pas une prescription géographique actuelle.

Les données nationales sont des entrées de projet ; la validation du site et de la période de retour reste requise.
