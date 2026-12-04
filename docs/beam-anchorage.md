# Poutre BA : ancrages et crochets

Les références des skills ont été relues :

- `ec2-flexion-simple/references/formulas.md`, §5 : enrobage et placement réel ;
- `ec2-effort-tranchant/references/formulas.md`, §9.2 : adhérence, longueur d’ancrage et appui d’about ;
- `ec2-poutre-complet/references/arret-barres.md`, §§3–4 : longueurs d’ancrage et possibilité d’ancrage courbe à la rive.

Elles ne décrivent pas complètement les mandrins et les retours des cadres.
Ces points ont été complétés avec EN 1992-1-1:2004, §§8.3, 8.4 et 8.5,
tableau 8.1N et figure 8.5. La première génération de l’EC2 reste celle du
moteur existant ; les valeurs nationales peuvent être différentes.

Sources consultées :

- [Texte EC2, chap. 8](https://regbar.com/wp-content/uploads/2019/09/bs_en_1992-1-1-2004_eurocode_2.pdf#page=134)
- [Concrete Centre : Detailing, mandrins et ancrages](https://www.thisisconcrete.co.uk/TCC/media/TCCMediaLibrary/PDF%20attachments/Lecture-9-Detailing-PHG-A1-Rev-12-16-Nov-17.pdf)
- [Eurocode Applied : longueurs d’ancrage et coefficients](https://eurocodeapplied.com/design/en1992/anchorage-and-lap-length-table)

## Paramètres et calcul

Chaque rive peut utiliser un ancrage droit, un coude à 90°, ou le mode
automatique : droit s’il tient, sinon recherche d’un coude constructible.
Les mandrins minimaux sont 4 diamètres jusqu’à HA16 et 7 diamètres au-delà.
Le contrôle de pression dans le béton au début du cintrage applique EC2 (8.1),
avec l’effort résiduel après adhérence de la partie droite. Aucune dispense
par barre transversale et aucune réduction favorable de longueur par la forme
ne sont utilisées. Le développé est mesuré sur la ligne moyenne : partie
droite + arc + retour. Le retour longitudinal est au moins 5 diamètres.

La largeur réelle de l’appui, l’enrobage et la hauteur sont contrôlés. Si la
forme demandée ne tient pas, le contrôle échoue avec une explication. Un coude
ne fournit aucun crédit d’ancrage en compression : les barres concernées
restent droites. Les contrôles d’about et d’enveloppe de capacités existants
restent actifs. Les abscisses de l’épure sont des coordonnées équivalentes de
développement ; elles ne sont pas la projection horizontale d’un crochet.

Les cadres peuvent recevoir des crochets à 135° (retour au moins 5 diamètres
et 5 cm) ou 90° (10 diamètres et 7 cm). Les retours rentrent dans la cage.
Le placement réel des barres tient compte des angles cintrés et alimente le
recalcul de d. Des valeurs minimales de mandrin et de retour peuvent être
imposées dans les paramètres avancés ; elles ne peuvent réduire les minima.

Les plans et l’espace de travail emploient les mêmes chemins géométriques.
Les PDF/TikZ et les DXF conservent les cotes, couleurs, retours et mandrins.
Une planche de détail est ajoutée lorsqu’un coude longitudinal est présent.
Il reste un plan de principe : raccordements entre travées, façonnages hors
de ces formes, confinement des nœuds, séisme et plan d’exécution complet ne
sont pas déduits automatiquement.

## Vérification et captures

Les tests vérifient les seuils du montage, le choix manuel, les développés,
les mandrins, la pression du béton, la place disponible, l’absence de crédit
des crochets comprimés et les entités CAD. Les exemples originaux des skills
restent inchangés et sont rejoués.

Les [captures](beam-anchorage-preview/) proviennent des composants réels et
du moteur Python/WASM. Le script `tools/capture-beam-anchorage.mjs` utilise
les dimensions desktop et mobile ; il simule le pont Tauri pour le layout de
bureau. Le test Windows des builds utilise aussi ces paramètres dans le vrai
WebView2 et enregistre des captures natives dans son artefact de diagnostics.

Le workflow `Publish application downloads` publie des installateurs et APK
sur une GitHub Release après vérification que les builds réussis appartiennent
au même commit. Les liens `/releases/download/...` sont des téléchargements de
fichiers, sans passer par le workspace Codex. Le paquet iOS reste destiné au
simulateur Intel, et ne s’installe pas sur iPhone.
