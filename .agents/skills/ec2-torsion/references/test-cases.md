# Exemples et validation numérique

## 1. Auvent — cours p.409–421

Deux encastrements en flexion, deux blocages en torsion ; L=4,00 m.
Poutre 0,36×0,72 m ; d=0,65 m ; tef=0,09 m, axe idéalisé=0,04 m.
Projection libre 3,60 m ; épaisseurs 0,16/0,08 m ; béton 25 kN/m³ ;
Q=1 kN/m² sur une largeur 3,96 m ; fck=25 MPa ; fyk=500 MPa ;
αcc=1 ; γc=1,5 ; γs=1,15 ; cotθ=1.

| Grandeur | Noyau sans arrondi intermédiaire | Corrigé arrondi |
|---|---:|---:|
| G linéique | 17,280 kN/m | 17,28 |
| Q linéique | 3,960 kN/m | 3,96 |
| Couple permanent | 19,224 kN·m/m | 19,23 |
| Couple d'exploitation | 7,128 kN·m/m | 7,13 |
| qEd | 29,268 kN/m | 29,3 |
| mtEd | 36,6444 kN·m/m | 36,66 |
| M aux appuis | −39,024 kN·m | −39,07 |
| V d'appui | 58,536 kN | 58,60 |
| T à A / milieu / B | +73,2888 / 0 / −73,2888 kN·m | ±73,32 |
| Ak / uk | 0,1701 m² / 1,80 m | identique |
| TRd,max | 137,781 kN·m | environ 138 |
| VRd,max | 947,7 kN | environ 950 |
| Interaction béton | 0,59369 | environ 0,591 |
| Asl,T totale | 8,91874 cm² | 8,88 |
| Asw,T/s par paroi | 4,95486 cm²/m | environ 4,93 |
| V+T dans une paroi verticale | 6,10556 cm²/m | environ 6,09 |
| HA8 à 8 cm, un brin par paroi | 6,28319 cm²/m | suffisant pour le modèle |
| Espacement maximal | 27 cm | 27 |

Le besoin V est reconstitué selon la démarche illustrative du cours,
malgré V<VRdc. La fixture l'identifie comme `course_reference`.
Pour la flexion, le cours retient As,min=3,12 cm². Son dessin propose en haut
2HA20+1HA16 (8,294 cm²) et en bas/côtés 5HA12 (5,655 cm²).
**Ce plan n'est pas validé par le noyau** : revoir l'axe réel des HA20 et
le cumul par face, décrits dans les errata.

L'épure pédagogique Caquot sur une demi-portée place les cadres à
4, 12, 20, 29, 38, 48, 58, 69, 80, 93, 106, 122, 138, 158, 178 et
200 cm du nu, puis symétrie sans doubler le cadre central. Le noyau
n'en fait pas un algorithme générique de répartition.

## 2. Tablier courbe en caisson — cours p.421–429

Efforts **fournis** : V=1720 kN, T=290 kN·m ; q=189 kN/m ; d=1,00 m,
V pour aciers=1531 kN. M n'est pas fourni : `M_kNm: null`, et non zéro.
Rayon 200 m : information de contexte, ne génère pas ces efforts.
Caisson 4,00×1,10 m ; hourdis supérieur 0,25 m ; inférieur 0,30 m ;
âmes 0,30 m. Largeur totale de dalle 7 m, sans majoration de la capacité
de torsion par les deux encorbellements extérieurs de 1,50 m.
fck=30 MPa, fyk=500 MPa ; coefficients identiques ; cotθ=1.

| Grandeur | Résultat |
|---|---:|
| Ak / uk | 3,0525 m² / 9,05 m |
| TRd,max global sur paroi minimale | 8058,6 kN·m |
| VRd,max global | 2851,2 kN |
| Interaction globale | 0,63924 |
| Interaction âme avec flux qui s'ajoutent | 0,63324 |
| Asw,T/s par paroi | 1,09255 cm²/m |
| V+T requis par âme | 20,6553 cm²/m |
| Petits cadres HA12 à 10 cm, deux brins dans l'âme | 22,6195 cm²/m |
| Minimum de la paroi de 30 cm | 2,62907 cm²/m |
| Petits cadres HA12 à 75 cm dans les hourdis | 3,01593 cm²/m |
| Asl,T totale additionnelle | 9,88755 cm² |

Le contour des axes pris à 4 cm mesure 9,88 m : densité nécessaire
1,00076 cm²/m. Quatre HA6/m fournissent 1,13097 cm²/m. Une disposition
réelle doit encore vérifier angles, nombres entiers de barres et espacements
par face. Ces HA6 constituent l'apport de torsion, pas le ferraillage complet
de flexion du tablier.

## 3. Tests exécutables et portée

`python3 scripts/selftest.py` couvre :

- les deux calculs chiffrés ci-dessus et les arrondis du cours ;
- le signe et l'équilibre des diagrammes, blocage A seul/B seul/deux blocages,
  refus de deux extrémités libres sous couple net ;
- unité des aires, minimum à T=0, fctd du seuil de faible torsion ;
- détection des bielles insuffisantes et de l'espacement excessif ;
- distinction entre un brin d'un cadre extérieur et deux brins dans une paroi ;
- refus d'unités incohérentes, NaN, infinis, booléens numériques, géométrie
  impossible, θ hors limite, cas ou matériaux différents ;
- dépendance V obligatoire, N non couvert, M inconnu, compatibilité non justifiée ;
- rigidités de contours indépendants et équilibrage d'aciers réservés à T.

Les résultats JSON ne proclament jamais une conformité globale : la note
doit compléter les contrôles longitudinaux, ancrages, ELS et analyse globale.
