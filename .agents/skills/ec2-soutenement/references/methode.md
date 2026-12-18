# Méthode structurelle

## Actions et sections

Cerema chap.8 pp.69–73, ADETS §4.2–4.3 pp.34–36. Le calcul est réalisé par mètre longitudinal. Le voile travaille en console verticale sous poussée triangulaire des terres et poussée uniforme des surcharges. L’effet favorable de la compression verticale est négligé pour dimensionner ses aciers. Les sections sont au pied, à H/3, H/2 et 2H/3 au-dessus de la semelle. Pour le mur poids, l’épaisseur varie linéairement entre la base et la tête.

À une section de hauteur retenue z, M=Kah(γz³/6+qz²/2), V=Kah(γz²/2+qz). Pondérer les sources comme en géotechnique. Pour le patin et le talon, intégrer la pression de contact et toutes les charges verticales, dont poids propre et sol porté. La quadrature par points milieux utilise 240 subdivisions. Conserver les deux signes du moment et désigner la face tendue correspondante. Le cisaillement au nu sans réduction est conservateur.

Pour les contreforts, une enveloppe complémentaire de bande de voile horizontale est calculée sur la portée libre s−trib, sous la pression maximale au pied. M=pL²/8, V=pL/2. Les deux faces reçoivent la même section d’acier principale, enveloppe conservatrice travée/appui. Le contrefort reprend l’effort de sa largeur tributaire s. Son calcul de section verticale à la base utilise b=trib et h=talon. Les effets favorables de plaque bidirectionnelle sont ignorés. Cette simplification ne remplace pas les bielles-tirants et nœuds du contrefort.

## Flexion commune avec CaliSigma

Lire `ec2-flexion-simple/references/formulas.md`. Le code appelle les fonctions existantes, sans remplacer la flexion par As=M/(0,9dfyd). d=min(0,9h, h−cnom−φmaintien−φ/2) et d′=cnom+φmaintien+φ/2, avec φmaintien=0 si non requis, aciers en une nappe par face. Le d réel est utilisé aux ELS. µ=M/(bd²fcd), µlim vient du moteur existant, α=(1−√(1−2µ))/0,8 et le bras de levier est celui de l’adaptateur commun. Les aciers comprimés sont conservés quand µ dépasse µlim. fcd=fck/1,5, fyd=500/1,15, diagramme sans écrouissage.

La nomenclature retient un diamètre saisi et un nombre entier de barres par mètre. L’entraxe est au plus min(250 mm,2h), convention conservatrice. La distance libre est au moins max(φ,20 mm,dg+5 mm). Les aciers de face opposée et de répartition ont au moins max(0,2As,0,001bh). Cette convention de minima ne clôt pas la justification de retrait et thermique. Les deux nappes restent sous 4 % de la section brute.

Aux ELS caractéristiques, la section homogénéisée fissurée ou non fissurée est calculée avec les aciers réels, αe=15. Les contraintes sont comparées à 0,8fyk et 0,6fck, avec le second seuil retenu pour toutes les classes de manière conservatrice. L’ouverture wk, les joints, les variations thermiques et le retrait restent à contrôler.

## Cisaillement et ancrage

Les fonctions du moteur poutre calculent VRd,c et VRd,max. Le présent module compare VEd à VRd,c sans réduction pour charge proche d’appui et sans crédit de compression. Il ne dimensionne pas de cadres de voile ou de dalle automatiquement. Une valeur défavorable apparaît comme telle.

Bonne adhérence, fbd=2,25fctd et lb,rqd=φσs/(4fbd). lbd=max(lb,rqd,10φ,100 mm), coefficients α tous à 1. σs est déduit du moment et des aciers réellement proposés. La longueur est un besoin à reporter dans un détail de nœud. Les formes, mandrins, retours, attentes et recouvrements sont à justifier. Le moteur ne dessine pas de crochets décoratifs déclarés vérifiés.

Le moteur source est `scripts/retaining_rc.py`. Son adaptateur `public/ec2-engine/retaining_design.py` importe la copie versionnée du script et le moteur de flexion existant. Les unités internes sont mm/MPa/kN, les résultats utilisateurs en cm²/m, m, kN/m et kN·m/m.

## Détails de maintien

Même contrat constructif que le skill Voile : si As1+As2>0,02bh ou absence de dispense φ≤16 et cnom>2φ, réserver φmaintien≥max(6;φ/4), réévaluer la section et reporter son axe réel. Les propositions de maillage intégrées aux plaques de répartition, au profil transversal et aux deux nappes de semelle de MS-01 ne valident ni les ancrages, ni les régions de discontinuité des contreforts. Aucun cadre n’est dimensionné pour reprendre un VEd>VRdc dans ce module.
