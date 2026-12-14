# Méthode géotechnique du moteur

## Écran et signes

Cerema chap. 2, pp.16–24, ADETS §2.2.1 pp.9–11. La méthode de Coulomb est une théorie de coin plan, distincte des tables courbes de Kérisel–Absi du Cerema. L’application ne prétend pas reproduire ces tables. Pour un écran vertical, Ka = cos²φ / {cosδ[1 + √(sin(φ+δ)sin(φ−β)/(cosδ cosβ))]²}. Les composantes valent Kah = Ka cosδ et Kav = Ka sinδ. δ = β sur le plan fictif, convention de l’écran vertical simplifié ADETS, et δ = 0 sur le voile BA, choix conservateur pour la composante horizontale. δ des surcharges est aussi pris égal à β, sans crédit supplémentaire de frottement.

La largeur B vaut patin + épaisseur de voile à la base + talon. La hauteur de l’écran fictif va de la sous-face de semelle à son intersection avec le talus. Le poids du sol au-dessus du talon inclut le prisme du talus. Le voile du mur poids est trapézoïdal, avec face amont verticale. Le volume des contreforts est ajouté au béton et retiré du remblai.

L’axe x va du nez du patin x=0 vers le bord du talon x=B. L’origine des moments est le centre de la base. M positif déplace la résultante vers le patin. Chaque source fournit V, H et M cohérents. Une force verticale P en x contribue P(B/2−x). Une poussée horizontale H à la cote z contribue Hz.

## Combinaisons et vérifications

Cerema chap.2 §5 pp.28–30, chap.4 pp.43–55, chap.5 pp.56–58. Le moteur examine 1 / 1,35 pour le poids du béton, le groupe sol porté + poussée du sol et la surcharge permanente. La surcharge variable est absente ou à 1,5 Q. Le poids du remblai et sa poussée restent corrélés. Les facteurs sont appliqués aux sources, puis les efforts et chaque vérification sont recalculés. La présence d’un groupe de surcharge nul peut produire des combinaisons identiques, sans changer l’enveloppe.

Aux ELS, tous les G restent à 1 et Q vaut Qk ou ψ₂Qk. e=M/V, B′=max(0,B−2|e|), ie=B′/B. Excentrement ELU ie≥1/15, ELS ie≥1/2. Le moteur signale aussi |e|>B/3, pour lequel des précautions supplémentaires doivent être définies.

Portance Vd−R₀≤Rv,d avec R₀=Bq₀ et Rv,d=B′qnet/(γR,v γR,d,v). γR,v=1,4 à l’ELU fondamental et 2,3 aux ELS. γR,d,v=1,0 pour une méthode in situ, 1,7 pour une estimation drainée sur c′ et φ′. La saisie de qnet est une valeur nette caractéristique **déjà corrigée** d’inclinaison et de site, minorante commune à toutes les combinaisons. q₀ correspond au terrain après travaux sans mur. Le moteur n’interprète pas les essais pour l’utilisateur.

Glissement |Hd|≤Vd tanδa/(1,1×0,9), δa≤φ du domaine retenu. La cohésion et la butée sont négligées. L’équilibre de renversement est contrôlé par la position de la résultante dans la base, sans introduire de rapport global fictif de sécurité de 1,5.

## Réaction et tassement

Cerema chap.7 pp.66–68. Pour |e|≤B/6, q(x)=V/B[1+6e/B−12ex/B²]. Au-delà, la réaction est triangulaire sur la longueur 3(B/2−|e|), sans traction. Cette réaction vérifie force et moment et est intégrée dans les consoles de semelle en BA. Une pression maximale de contact ne remplace pas la vérification de portance en aire efficace.

Cerema chap.6 pp.59–65. sf=sc+sd, sc=α(q−qinitial)λc B/(9Ec), sd=2(q−qinitial)B₀(λd B/B₀)^α/(9Ed), B₀=0,60 m. Modules Ménard en MPa, q en kPa, résultats en mm. B est ici la largeur efficace QP, L la longueur renseignée, interpolation linéaire des coefficients de forme aux rapports 1/2/3/5/20. Le choix conserve une pression QP conservatrice V/B′. Une justification externe peut remplacer ce modèle. Les rotations, tassements différentiels, déformations de voisins et stabilité générale restent à documenter.

## Traçabilité du modèle mécanique et décision sur une bêche

Les forces sont décomposées : semelle, voile, contreforts éventuels, terres sur talon et patin, poussée permanente, surcharge g et q sur le talon et leurs poussées. Chaque force possède x et z ; M = V(B/2−x)+Hz. Les facteurs de sa source sont appliqués conjointement à V/H/M, sans ajouter les résultantes aux distributions. Les coordonnées du sol porté retranchent le volume des contreforts.

Le besoin de résistance complémentaire est le maximum, sur tous les ELU, de max(0, |Hd|−Rh,d). Le libellé « bêche non nécessaire » reste limité au glissement vérifié. Un déficit ne dimensionne pas une bêche et ne prouve pas qu’elle soit la seule solution. Le moteur reste sans bêche ; son plan de rupture incliné et sa butée effective ne sont pas modélisés. Cette limite reste bloquante pour le BA lorsque le glissement échoue.
