# Plans de ferraillage : famille BA

## Surface et mode
Read : feuilles techniques A4 paysage, lecture imprimée et PDF.

## Direction
Étendre le cadre à 10 mm et le cartouche inférieur des murs aux poutres,
poteaux, semelles, voiles et chaînages. Première feuille : vues et prescriptions
à puces noires ; seconde : nomenclature par repères cerclés.

## Hiérarchie
Géométrie et implantation en premier. Quantités, formes cotées, longueurs et
masses sur la feuille suivante. Une paire supplémentaire si une nomenclature
dense ou des raidisseurs différents demandent des vues distinctes.

## Contraintes conservées
Arial PDF, LaTeX mathématique, palette des aciers, DM Sans/JetBrains Mono UI.
Conserver les trajectoires calculées, cadres communs comptés une seule fois,
les jonctions ouvertes et les limites de débit non dimensionné.

## Décisions
Nomenclature « nombre HA diamètre ». Longueurs affichées au centième,
totaux avant arrondi. Pas maximal entier seulement compatible avec positions
et borne calculées ; sinon pas réel au dixième avec le signe approximation.

## Preuves attendues
Tests des quantités et trajets, exports PDF avec police embarquée et
inspection de chaque famille, feuilles distinctes des raidisseurs différents,
absence de dépassement et de texte masqué dans le cartouche.

## Direction contract

THESIS : comprendre les aciers dans les vues, retrouver leurs métrés par repère sur la seconde feuille.

OWN-WORLD : papier A4 blanc, cadre noir à 10 mm, cartouche bas et couleurs techniques existantes ; DESIGN.md conservé.

STORY : vue d’ensemble et détails nécessaires, prescriptions à puces noires, puis nomenclature pleine largeur.

FIRST VIEWPORT : deux feuilles par élément/tranche ; les raidisseurs identiques partagent une plaque, les dispositions différentes gardent leur paire. Épures de poutre conservées dans la note de calcul, séparées du plan de ferraillage à deux feuilles.

FORM : seed none (pinned). « Faire la même chose pour tous les autres plans de ferraillage ».

FINISH : revue fraîche sur les PDF réels et le contrôle d’export, tests de quantités, build et intégration des notes. Aucun raster livré dans le produit. Le traitement de la police reste conditionné au choix de licence demandé à l’utilisateur.

## Finition vérifiée

Revue fraîche : ship sur 18 captures (16 pages de huit variantes PDF et deux
captures du contrôle d’export desktop/mobile). Le repère B de la filante avait
un rappel flottant ; corrigé et recapturé vers la barre de coupe. La case de
l’export PDF reprend rc-toggle partagé après correction de l’héritage .field.
Aucun autre finding matériel. Pas de QUALITY BAR card distincte ; gabarit
utilisateur épinglé. Arial embarquée demeure hors verdict, en attente de réponse.
DESIGN.md préservé ; pas de raster produit. Revue graphique, pas certification
structurelle ni essai de matériel natif.

Contrôles : 312 tests TypeScript, check/build, intégrité 16 skills/196 fichiers,
quatre parcours cartouche/TEX et ancrages/DXF desktop/mobile ; huit exports de
plans ont exactement deux pages 297 × 210 mm. Quatre notes du paquet construit
(Poutre, Poteau, Voile, Chaînage) exportées hors réseau sous CSP Tauri, avec
Arial privée de test. Les deux planches de ferraillage restent intégrées et
les épures de poutre demeurent des dessins de calcul distincts.
