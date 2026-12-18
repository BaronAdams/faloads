# Règles exploitées et domaine

Le contrat des sections avec raidisseurs participants et leurs limites figure dans le [skill](../SKILL.md#raidisseurs-transversaux-participants). Il complète la méthode rectangulaire ci-dessous par une répartition élastique de section composée et un calcul local par bandes ; il ne constitue pas un calcul global non linéaire de section en T ou de bâtiment.

Page physique PDF = page imprimée −208. Référence normative de première génération, pas une transcription de la seconde génération EC2.

## 1. Stabilité et bandes (pp. 237–247)

l0=βH : libre en tête/encastré en pied β=2 ; deux rives maintenues β=1 ; trois rives β=1/[1+(H/(3L))²] ; quatre rives si L≥H : β=1/[1+(H/L)²], sinon β=L/(2H). Les retours doivent être réellement solidaires, de même hauteur, d’épaisseur ≥t/2, de longueur ≥H/5 ; ouvertures des retours à contrôler. Des ouvertures de hauteur >H/3 ou d’aire >A/10 invalident l’application globale des facteurs trois/quatre rives : décomposer les trumeaux. La réduction 0,85 supplémentaire suppose des liaisons rigides justifiées ; elle n’est pas activée par défaut.

λ=l0√12/t. Comparaison en béton non armé limitée à λ≤86, e incluant les imperfections. θi=αh/200, αh borné de 2/3 à 1 ; ei=max(θi l0/2,0,020m), plancher français explicite. Pour le calcul armé, e0,min=max(t/30,20mm) est un plancher sur le moment imparfait : M0Ed=max(|Mhorsplan|+NEd·ei ; NEd·e0,min). Ne pas ajouter deux fois les 20mm quand le moment du premier ordre est nul.

Sous N et M dans le plan : n(y)=N/L+12My/L³ en kN/m. La largeur d’une bande ne dépasse pas min(H/2,2Lcomprimée/3). L’intégrale sur chaque bande est utilisée, ΣNbande=N. Le moment hors plan est réparti par largeur ; ce n’est pas une analyse plaques/coques. La méthode ne calcule pas les singularités de pied ni les zones nodales.

## 2. Comparaison chapitre 12 (pp. 244–246)

fcd,pl=0,8fck/γC ; NRd1=b t fcd,pl (1−2e/t) ; Φ=min[1,14(1−2etot/t)−0,026l0/t ; 1−2etot/t] ; NRd12=b t fcd,pl Φ. Φ négatif signifie absence de résistance dans cette approche, pas résistance négative. Domaine fck≤50MPa. Le coefficient 1,07 évoqué en note comme proposition future n’est pas substitué à 1,14.

## 3. Dimensionnement armé

N/M : compatibilité des déformations, béton parabole-rectangle et acier élastoplastique ; déduire le moment de résistance autour du centre de gravité, pas autour de la nappe basse. Deux nappes symétriques, axe = cnom+φmaintien+φv/2 lorsque des maintiens sont requis, sinon cnom+φv/2, verticales au plus près de la face et horizontales derrière. Une bande en traction est calculée en acier seul de manière conservative.

Courbure nominale : EC2 §5.8.8, coefficient c=8 conservateur sans profil de moment longitudinal imposé (le c=10 sinusoïdal n’est pas présumé) ; rigidité nominale : §5.8.7, c0=8. Toujours utiliser l’inertie réelle b t³/12. Kc inclut le fluage. NB≤NEd invalide le candidat en rigidité : ne pas valider un moment artificiellement plafonné. Chaque nomenclature est réévaluée avec son propre Is et son axe réel. Le choix minimise la section d’acier parmi les φ autorisés et espacements de 5 à 40cm par pas de 1cm, sous contraintes ; ce n’est pas un optimum de coût de chantier global.

Minima recommandés EC2 §9.6 : Asv,min=0,002Ac total et Asv,max=0,04Ac hors recouvrements. Moitié par face. Horizontales à chaque face, As,h≥max(0,25 Asv ;0,001Ac), interprétation conservative en prenant Asv total. Le cours p.266 divise une seconde fois ses horizontales par deux ; ne pas reprendre cette réduction ambiguë. Le minimum français réduit dépend de NRd6 : il n’est pas interpolé sans calcul réel de NRd6.

Espacements : vertical ≤min(3t,400mm), horizontal ≤400mm. Libre ≥max(20mm,φ,dg+5mm). Si Asv>0,02Ac, épingles et maintien transversal à dimensionner selon §9.6.4. Les verticales étant au plus près des parements, prévoir aussi au moins 4 armatures transversales/m², sauf barres/treillis φ≤16mm et enrobage>2φ. L’application signale ces détails non résolus, sans conclure à la conformité.

Cisaillement EC2 §6.2.2 : calcul conservateur sans effet favorable de σcp, ρl plafonné à 0,02 et k≤2. Si VEd>VRd,c, étude bielles-tirants et VRd,max nécessaire. Aucune résistance n’est attribuée arbitrairement aux seules nappes constructives.

## 4. Chaînages (pp. 249–252, figures 4.40/4.41)

Minima pour fyk500 : CH/CV 1,20cm² ; RH 0,80 ; RV 0,68 ; RH1 1,88 dans les 0,50m supérieurs des baies ; AT 0,80cm²/m ; AV 0,48cm²/m avec espacement≤0,50m ; AH 0,96cm²/m avec espacement≤0,33m. Pour autre fyk multiplier par500/fyk. Ni ces chiffres ni un nombre arbitraire de HA10 ne remplacent les efforts exigés par §9.10.

Chaînage périphérique continu à chaque plancher/toiture à ≤1,20m du bord. Intérieurs continus dans les deux directions et ancrés aux périphériques. Chaînages verticaux des constructions préfabriquées ≥5 niveaux à justifier pour la situation accidentelle appropriée. Recouvrements ordinaires dans joints préfabriqués étroits à éviter ; assemblages mécaniques si nécessaire. Les aciers existants peuvent contribuer ; ne pas doubler automatiquement leur section.

Le projet calcule la traction avec fyd=fyk/1,15 : choix conservateur explicite pour une situation accidentelle dont γs peut être différent. Ancrage droit indicatif en bonnes conditions, α1…α5=1. Le mandrin minimal est un renseignement, pas la validation d’un coude dans un nœud réel.

## 5. Détails graphiques de maintien

φmaintien≥max(6mm;φv/4;φliaison saisi), série HA normalisée. Le moteur réserve cette épaisseur sous l’enrobage avant sélection des nappes si le taux dépasse2% ou si la dispense de §9.6.4 ne s’applique pas. La disposition proposée conserve un maillage ≤0,50m dans chaque direction (≥4/m²) aux intersections des nappes. En zone dense, chaque verticale est maintenue et le pas vertical est ≤0,6min(20φv;t;400mm), conservé sur toute la hauteur par prudence. Les épingles peuvent avoir leur propre pas lorsque le pas des horizontales est plus grand. Les ancrages restent ouverts et les contrôles correspondants ne sont pas transformés artificiellement en validations.

U de rive au diamètre des horizontales : retour indicatif calculé sans réduction favorable, mandrin minimal et encombrement affichés ; les longueurs de recouvrement et nœuds restent à détailler. VJ désigne une forme de principe de liaison, sans diamètre/force attribués faute d’efforts du nœud. Les fils de ligature sont dessinés sans résistance structurelle créditée.

Les armatures sont intégrées au plan complet (plan X–Y, profil de long X–Z, profil de large Y–Z), par projection du même modèle physique de nappes et de maintiens. Une page séparée de formes ne remplace pas leur implantation. Les profils représentent toute la structure et ses raidisseurs, sans découpe arbitraire en modules.
