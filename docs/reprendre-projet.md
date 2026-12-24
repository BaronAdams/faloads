# Reprendre CaliSigma Structural dans un nouveau chat

## Poutre BA : appuis physiques et crochets à 135°

La vue Armatures représente les poteaux avec les largeurs saisies, à la même
échelle que le béton de la poutre et les aciers. Les faces réelles et les axes
de longueur efficace sont distincts, notamment pour les appuis larges ; les
vues Structure/efforts conservent leurs symboles mécaniques. Les plans PDF/DXF
partagent cette géométrie physique.

Les nouvelles études proposent des crochets longitudinaux à 135° vers
l’intérieur. Le choix reste modifiable par extrémité dans Armatures → Ancrages
longitudinaux : 135°, 90° ou droit. Les anciennes études conservent leurs choix,
y compris le mode automatique historique ; les barres comprimées restent
droites. Le calcul conserve la demande d’ancrage sans réduction favorable de
forme et vérifie développé à l’axe, mandrin, béton dans la courbe et
encombrement. Un crochet impossible reste non satisfait. Voir la section 8 de
la référence locale [Arrêt des barres](../.agents/skills/ec2-poutre-complet/references/arret-barres.md).

Validation de ce complément : 324 tests TypeScript, 104 tests Python et les
références indépendantes ; 600 cas des modes historiques comparés sans
variation numérique. Quatre parcours desktop/mobile passent, avec exports
réels PDF/DXF, persistance des choix, contrôle des largeurs 30/60 cm et
légendes. Le plan PDF à deux feuilles et les captures desktop/mobile ont été
relus. Le build React/Vite et l’audit du calcul/note PDF de Poutre sous la CSP
Tauri passent, avec le moteur WASM local. Ces contrôles ne remplacent pas une
validation sur matériel natif.

## Paramètres Poutre BA et formats d’export

Poutre suit la convention Poteau : aucun onglet ni raccourci « Note et plans »
dans les paramètres ; l’icône de section cotée du ruban Définition ouvre
Géométrie. Le sélecteur de section type suit le prédimensionnement et conserve
le nom choisi après application et rechargement. Le prédimensionnement efface
une ancienne référence de section type ; les modifications manuelles du ruban
Poutre reviennent également à une section personnalisée.

Matériaux contient la durabilité : exposition et classe structurale en Select,
avec XC1/S4 par défaut. Les classes déjà renseignées restent conservées ; une
classe structurale absente est proposée dans le brouillon et Annuler ne la
persiste pas. L’exposition reste celle utilisée par les calculs de service.
L’enrobage minimal de durabilité demeure à fournir depuis le référentiel
applicable ; aucune table normative n’est déduite de ces valeurs par défaut.

Les champs utilisent les tooltips d’erreur communs, y compris pour les relations
beff/bw, hf/h et d/h, les nombres entiers de barres, le module Ecm et la référence
obligatoire en torsion de compatibilité. Identification et cartouche sont éditables dans les
dialogues de préparation/export. Les exports BA visibles restent PDF pour les
notes, PDF/DXF pour les plans concernés ; les générateurs de sources restent
internes. Voir [le contrat de la surface](../.impeccable/beam-parameters.md).

Validation locale : 321 tests TypeScript ; 31 parcours navigateur réussis sur 32,
le cas de ruban natif étant exclu du profil mobile. Les deux parcours spécialisés
de validation ont été rejoués avec les dernières règles de champ. Exports réels
PDF/DXF, persistance des cartouches, captures desktop/intermédiaire/mobile et
thèmes clair/sombre contrôlés. Ces essais navigateur ne constituent pas un test
sur matériel natif. Stocker les traces/captures de revue hors du dossier
surveillé par Vite : des snapshots HTML écrits sous ce dossier provoquent des
rechargements parasites qui invalident les résultats de parcours.

## Poteau BA : G/Q communs et exemple entre planchers

Le ruban affiche h pour la hauteur du fût (donnée de calcul l_m inchangée). Les schémas de saisie G/Q sont fixes : élévation commune, repère O au centre et point P(e_z,e_y) avec labels LaTeX MathJax précompilés. G, Q et les excentricités communes sont dessous ; les charges H conservent leur catégorie G/Q et leurs positions ou bornes. La limite de trente charges H est retirée. Les anciennes études avec moments, efforts locaux ou excentricités distinctes gardent leur éditeur détaillé.

Le moteur du skill Poteau traite exactement les charges uniformes sur intervalle, avec discontinuités et extrema analytiques ajoutés à la grille de tracé. Les schémas et limites simple/console restent inchangés. Les choix de flambement sont nommés « Poteau entre 2 appuis classiques » et « Poteau entre 2 planchers » ; la seconde vue montre les planchers et k₁/k₂. Les cadres et épingles nécessaires ont des crochets 135° tournés vers le cœur dans l’app et le PDF ; les quantités et réserves de débit restent explicites.

Le [cas PC-210](poteau-PC210/README.md) conserve le modèle, le résultat du worker et la note exportée : 45 × 45 cm et 4 HA20, sous les hypothèses favorables k₁ = k₂ = 0,10 et un enrobage de départ de 35 mm. Les substitutions sensibles conservent la précision de Ac = 0,2025 m² ; les sous-titres PDF restent avec leur premier bloc. Validation : 320 tests TypeScript, 102 tests Python et références, 39 vérifications du skill, parcours ciblés et audit du paquet construit sous CSP Tauri. La revue graphique ne constitue pas une certification structurelle ni un essai sur matériel natif.

## Poteau BA et ergonomie des formulaires

Le Poteau n'a plus d'onglet Note et plans : durabilité/exigences sont dans
Matériaux ; identification et cartouche sont éditables lors de la préparation
PDF. Les exports visibles proposent PDF/DXF pour les plans et PDF pour la note.
Les générateurs LaTeX/Typst restent internes, sans option de source dans l'UI.
La section type est placée après le prédimensionnement et conserve son nom ;
les figures de liaisons et de charges illustrent les paramètres. ey est associé
au plan y (h), ez au plan z (b), conformément au contrat du moteur.

Les moments des nouvelles actions sont issus de N × e et des forces horizontales.
Les anciens moments imposés restent conservés avec un libellé explicite tant
que l'utilisateur ne choisit pas de les remplacer. Les efforts ELU directs
acceptent des excentricités ; le champ optionnel préserve les anciennes études.
Les diamètres autorisés sont filtrés avant l'optimisation, nombre de barres pair
et contrôles de disposition existants conservés. Le filtre est versionné dans
le skill Poteau et sa copie embarquée ; la provenance garde l'empreinte amont.
L'arrêt au niveau 1 reste conditionné à l'élancement et à la vérification EC2 de
l'excentricité minimale avec les aciers réels ; aucun contrôle n'a été désactivé.

Les champs Input/Textarea et Numeric partagent un tooltip de validation ancré,
avec description accessible ; les messages ne déplacent plus les champs.
Dialog/Sheet séparent en-tête, corps de travail défilant et pied d'actions.
Les scrollbars utilisent un curseur fin, une piste transparente, sans boutons.
Voir [.impeccable/column-parameters.md](../.impeccable/column-parameters.md).

## Plans BA : gabarit commun à deux feuilles

Poutre, Poteau, Semelle, Voile et Chaînage utilisent désormais le même contrat de
présentation que le mur : cadre A4 paysage à 10 mm et cartouche bas, vues et
prescriptions à puces rondes noires sur la première feuille, nomenclature par
repères cerclés sur la seconde. Les développés connus sont affichés au centième ;
les totaux/masses utilisent les valeurs non arrondies. Le pas maximal entier
n'est annoncé que si les positions existantes le respectent sans dépasser la
borne calculée ; sinon le pas réel reste affiché au dixième avec ≈.

Une paire supplémentaire conserve les lignes d'une nomenclature très dense ou
les raidisseurs de dispositions différentes. Les épures de poutre restent dans
la note de calcul, en dehors de la paire de ferraillage. L'export direct PDF de
Poutre/Poteau rassemble par défaut toutes les feuilles ; DXF reste
sélectionnable à la feuille. Les anciens repères de première feuille et les
cartouches personnalisés sont conservés.

Aucune quantité HA ni masse de ligature n'est inférée des symboles de fil.
Les longueurs hors nœuds sont explicitement distinguées du débit final ; cadres,
épingles et U sans façonnage calculé restent à détailler. Le chaînage ne fournit
pas de pas de confinement fictif. La suspension géotechnique/BA du plan de
semelle demeure applicable. Voir [exemples et portée](plans-ba/README.md).

**Police PDF : point ouvert.** La demande d'embarquer Arial nécessite soit des
fichiers accompagnés d'une licence de redistribution adaptée, soit l'accord de
l'utilisateur pour une police compatible embarquable (Arimo proposé). Le paquet
Arial privé des tests ne peut pas être copié dans le produit : voir
[pdf-typography.md](pdf-typography.md). Question adressée à l'utilisateur, sans
réponse au moment de cette révision ; le chargement actuel n'a pas été présenté
comme corrigé.

## Planches de plot T/L

La révision courante du PDF des murs en T/L utilise `src/domain/retaining/plot-detailing.ts` (barres, formes, quantités et masses) et `plot-plan.ts` (gabarit A4 paysage à 10 mm). Les poids et contreforts gardent MS-01. La saisie Armatures comporte les enrobages distincts voile/semelle, les longueurs de plot et de stock, l’exposition et le cartouche. Le moteur réserve les épingles systématiques avant la hauteur utile ; les anciennes études conservent leur enrobage commun en repli. Les références métier sont dans `ec2-soutenement` 1.5.0, avec copie embarquée et manifeste alignés.

Les [exemples T/L](retaining-plot-plans/README.md) joignent plans et notes complètes. Les plans portent leur horodatage et leur folio dans le cartouche, sans pied extérieur au cadre. Ancrages de préparation conservateurs, mandrins minimaux et place disponible ne valident ni les nœuds en ouverture, ni le confinement, ni la pression sous coudes. Les plans restent non libérés pour exécution. Les hypothèses de site et les géométries singulières absentes ne sont pas inventées.


Les plans T/L comportent maintenant exactement deux A4 paysage : dessins et notes à puces sur le premier, nomenclature pleine largeur sur le second. Repères de dessin cerclés, nombre HA/diamètre dans la nomenclature, espacements maximaux entiers et longueurs unitaires au centième. Les effectifs/masses suivent les pas retenus. La note définit le plot et distingue longueur totale/longueur étudiée ; les exemples ont Lmur=12 m et Lplot=6 m, phasage/joints à valider.

## Révision courante des plans de répartition

Les voiles et raidisseurs sont représentés par des plaques moyennes sans altitudes, avec flèche V horizontale et flèche H verticale bien distincte. Les altitudes « z = … m » sont réservées au voile de soutènement. Les pas usuels sont indiqués comme maxima compatibles ; sinon le pas réel est arrondi au dixième de cm, sans changer le calcul ou les effectifs. Les dispositions identiques partagent une plaque, les autres ont leur plan propre. Le soutènement présente cette plaque, son profil transversal et les deux nappes de toute la semelle, avec bande d’attentes ; il ne présente plus de plan global du voile. Les quantités utilisent les longueurs réelles, même pour 1000 m ; les repères répétés désignent les mêmes filants. Voir `.impeccable/distribution-plans.md`. Cette convention remplace celle des trois projections d’ensemble décrite dans l’historique ci-dessous.

## Point de départ

Dépôt : https://github.com/BaronAdams/faloads — branche `main`. L’application active est en React/Vite + TypeScript, shadcn/ui et Tauri 2 pour desktop/mobile. Le code Flutter reste archivé. Les données de projet sont locales.

La reprise s’appuie sur les fichiers Git, pas sur l’ancien historique de conversation. Lire d’abord `AGENTS.md`, `README.md`, `PRODUCT.md`, `DESIGN.md` et [l’index des skills](../.agents/skills/README.md). Les 16 skills utilisés pour ce projet sont maintenant versionnés, y compris leurs références, exemples, scripts et attributions. Le manifeste conserve les empreintes exactes des versions locales ; il ne prétend pas suivre automatiquement les nouveautés amont.

## Prédimensionnement et maintien des nappes

Le [prédimensionnement EC2](predimensionnement-ec2.md) ajoute le skill `ec2-predimensionnement` 1.0.0. Poteau, Poutre, Voile, Semelle, Mur en T, Escalier et Plancher possèdent une option automatique réactive et persistée. Les champs dérivés sont en lecture seule, avec cadenas et accent visuel ; décocher conserve les dimensions. Les recommandations des descentes isolées/bâtiment utilisent le même calcul de départ sans changer les sections servant aux poids propres. Les limites des proportions de guide restent explicites, notamment le T seul pour le soutènement et les dalles pleines pour les tableaux Husson.

Voile 2.3.0 et Soutènement 1.3.0 réservent l’épaisseur des maintiens requis sous l’enrobage, puis recalculent les capacités. Les plans complets BA-VE / BA-V01 et MS-01 intègrent U/E/C/L et VJ dans les plaques de répartition, les coupes de repérage et les nappes de semelle, sans crédit fictif de cisaillement ni validation des jonctions. La note du voile commence par une géométrie orthogonale cotée. Les exemples T/U et MS-01 sont mis à jour. Le manifeste comprend 16 skills et 195 fichiers. Le statut final des tests et les limites sont à vérifier dans la PR de cette évolution ; ne pas annoncer un installateur avant constat du workflow concerné.

## Résultats BA, géométries et actions G/Q

Les résultats de Mur, Semelle, Voile et Chaînage reprennent les catégories, tableaux et détails à la demande de Poutre BA. Les verdicts communs associent texte, icône et couleur. Les géométries de mur et de semelle sont choisies sur des figures radio ; le schéma d’excentricité est placé auprès des moments.

Les nouvelles semelles possèdent un bloc `foundation.actions` avec G/Q caractéristiques et ψ₂. L’adaptateur `src/domain/foundation-actions.ts` construit l’enveloppe ELU/ELS sans modifier les formules des skills. Les anciennes études sans ce bloc gardent leurs actions combinées jusqu’à conversion explicite. Les justifications externes sont des confirmations déclaratives, à renouveler après modification des données concernées. Leur disponibilité ne signifie pas qu’elles ont été calculées par le logiciel. Le BA des semelles reste limité aux charges verticales centrées.

Les notes partagent une rédaction orientée utilisateur, sans vocabulaire de développement. Les noms de projets, auteurs et références documentaires saisis restent distincts de cette rédaction. La géométrie du mur précède son modèle mécanique dans la note.

Validation locale de cette révision : 252 tests TypeScript, 87 tests Python et les références indépendantes ; 32 parcours ciblés desktop/mobile, puis les parcours de finition concernés. Les exports de Poutre, Poteau, Voile, Chaînage, Semelle et des quatre types de soutènement ont été vérifiés hors réseau sous CSP Tauri. Les PDF exemples MS-01 (18 pages) et S2 (12 pages), son extrait et sa planche sont régénérés. Ces validations locales ne préjugent pas du statut des workflows GitHub du commit publié.

## Figures et implantation dans le sol

Les [figures de géométrie](geometries-illustrees/README.md) des semelles sont redessinées selon une projection cohérente. Les quatre liaisons du Voile sont sélectionnées sur figures, dans le même domaine de voile plein rectangulaire. La note de semelle montre son implantation et sa couche d’assise dans une coupe rapprochée, à côté du profil complet. Cette révision conserve 12 pages pour S2 ; validation locale : 254 tests TypeScript, 16 parcours ciblés desktop/mobile, captures claires/sombres et export hors réseau sous CSP Tauri. Les formules et les skills métier sont inchangés.

## Raidisseurs du Voile BA

Le projet Voile propose une section rectangulaire, un ou plusieurs raidisseurs transversaux pleins et solidaires. Les [exemples illustrés et notes VR-01/VR-03](voile-raidisseurs-exemple/README.md) présentent cette extension. La section participante, le centre G et les inerties sont calculés sans double compte ; les moments sont transportés selon la référence choisie. Le maintien latéral est contrôlé séparément et exige les conditions géométriques ainsi qu’une capacité déclarée justifiée. La largeur efficace participante et les jonctions ne sont pas déterminées automatiquement. Le calcul local par bandes ne remplace pas une analyse spatiale du bâtiment.

Le skill `ec2-voile` passe à 2.0.0. La source ADETS a été retrouvée avec la même empreinte que le document d’origine ; l’erratum de l’inertie de la section en T est documenté et testé. Les anciens modèles sans raidisseurs restent inchangés numériquement. Le manifeste contient 15 skills et 192 fichiers contrôlés. Validation locale : 256 tests TypeScript, 94 tests Python et références indépendantes, quatre tests portables du skill, 26 parcours ciblés desktop/mobile ; après les derniers ajustements, contrôles ciblés des raidisseurs et des équations, puis export des deux PDF sous CSP Tauri avec toutes les requêtes externes interdites. Les vues claires/sombres et les matrices/formules ont été relues visuellement. Le script `tools/verify-wall-stiffeners-production.mjs` reproduit le contrôle de production. Les workflows GitHub doivent être consultés pour le commit effectivement publié.

## Plans de ferraillage des voiles

Le skill Voile 2.0.1 précise le contrat graphique issu de la coupe ADETS p.266, sans changer les méthodes de calcul. `src/domain/rc/wall-plans.ts` produit les primitives communes à l’atelier et aux PDF : une planche A4 paysage avec cartouche pour le voile principal, puis une par raidisseur, avec élévation, coupe horizontale de la section unie, détail des deux couches, diamètres et espacements réels. Les rives, ligatures, ancrages, recouvrements et jonctions non dimensionnés restent repérés J et à justifier. Aucun ST20 ou renfort HA10 n’est attribué automatiquement. Les anciens paramètres et l’étape de sélection `drawing` sont conservés ; les planches exportées sont jointes en fin de note sous `reinforcement-plan`.

Le bouton « Plan de ferraillage » et son sélecteur affichent ces planches dans le workspace ; un résultat périmé ne donne accès à aucun ancien plan. Les [exemples et extraits](voile-raidisseurs-exemple/README.md) couvrent un voile rectangulaire ainsi que les cas à un et trois raidisseurs. Validation : build React réussi, 260 tests TypeScript, 14 parcours ciblés desktop/mobile ; les quatre parcours de raidisseurs sont rejoués après finition. Les trois notes et les planches sont contrôlées sous CSP Tauri, avec inspection visuelle des rendus PDF et captures claires/sombres. Aucun calcul numérique de résistance n’est modifié par cette révision. Vérifier le statut des workflows du commit publié avant d’annoncer un installateur disponible.

## Grande vue de dessus des voiles avec raidisseurs

Les nouvelles notes joignent une seule planche complète BA-VE : vue en plan, profil de long et profil de large issus du même modèle physique d’armatures, couvrant le voile et tous ses raidisseurs. `orthographic-plan.ts` porte les projections communes et `wall-plans.ts` compose la cage. Les [exemples VT-01 en T et VU-01 en U](voiles-T-et-U/README.md) répondent aux deux dispositions demandées : raidisseur centré à une extrémité, puis deux retours du même côté aux extrémités. Les jonctions VJ restent à justifier.

Validation de cette révision : 262 tests TypeScript, quatre parcours de raidisseurs desktop/mobile, captures claires/sombres, export des deux exemples sous CSP Tauri et relecture des PDF. Le manifeste reste à 15 skills et 192 fichiers ; le skill Voile est en 2.0.2. Les workflows du commit publié doivent être vérifiés séparément. Sur la révision précédente 1463ca5, Check React/Rust, Windows, Linux et Android ont abouti ; macOS n’a pas obtenu de runner et le job iOS n’a pas abouti. Ne pas présenter tous les installateurs comme disponibles.

## Murs de soutènement

Voir [Mur de soutènement BA](soutenement.md) pour les deux nouveaux skills sourcés Cerema/ADETS, les quatre types et le modèle `rc-retaining`. Les nouvelles études passent par la vérification géotechnique avant le BA ; les anciennes estimations sont conservées. Le domaine intégré est statique drainé hors nappe. Les contreforts disposent d’enveloppes de sections ; leurs bielles-tirants et nœuds ne sont pas validés automatiquement. Les paramètres de sol sont interprétés par l’utilisateur, et les références externes restent déclaratives.

## Semelles superficielles

Voir [Semelle](semelle.md) pour les nouvelles études EC7 puis EC2 et les anciennes estimations. Les deux moteurs TypeScript sont directement importés depuis les skills.

## Historique du lot vent et voiles

Le commit `c3f541cdcb4754139d6eb28607fcb896a4b4b870` a ajouté les skills de vent/voile, le paramétrage EC1 des descentes sur voile et bâtiment, le dimensionnement de voile plein et le projet Chaînage. Voir [les méthodes et limites](ec1-walls-and-ties.md).

Les tests locaux de ce lot ont validé 224 cas TypeScript, 73 tests Python, les parcours concernés desktop/mobile et le moteur/PDF sous la CSP Tauri. Les workflows GitHub « Check React and Rust », « Build Tauri desktop » et « Build Tauri mobile » ont également terminé avec succès pour ce commit (vérification du 13 décembre 2026). Ces résultats sont un historique de validation de ce commit, pas un état supposé des commits futurs. Vérifier les derniers workflows GitHub Actions avant de donner des liens d’installateurs ; ne pas annoncer un build réussi ou un téléchargement disponible sans le constater.

Ces résultats décrivent le lot historique indiqué ; ils ne valident pas les modifications ultérieures.

## Domaines à respecter

- Vent EC1 : bâtiments fermés rectangulaires/prismatiques, directions horizontales, vitesse de site renseignée explicitement ; paramètres nationaux identifiés. Ne pas présenter cette méthode comme une vérification de toiture ou une répartition spatiale du contreventement par rigidités.
- Voile BA : voile plein, avec ou sans raidisseurs transversaux participants, à l’ELU ; méthode des bandes et second ordre dans l’épaisseur propre à chaque partie. La largeur efficace participante, les jonctions et le cisaillement des raidisseurs restent à justifier. Les ELS, ouvertures, séisme, feu, certaines dispositions/ancrages et le cisaillement au-delà de VRd,c ne sont pas tous dimensionnés. Les contrôles en attente restent visibles.
- Chaînage : distinguer minima constructifs et traction de robustesse fournie par l’analyse. Ne pas inventer un effort accidentel. Le dessin reste un schéma de principe, pas une justification automatique des nœuds.
- Poutre/Poteau BA et analyses : consulter leurs modèles, moteurs et tests actuels. Ne pas présumer que tous les domaines de l’EC2, la flexion déviée ou une analyse 3D globale sont couverts.
- Éditions : les nouveaux skills de vent et voile décrivent les normes de première génération utilisées par les documents de référence ; les références datées ne sont pas une carte nationale actualisée.

## Vérifications disponibles

```bash
python3 tools/verify-project-skills.py
npm run check
npm test
npm run test:ec2
npm run build
```

Les prérequis de développement et de build natif sont dans le README. Les scripts Python des skills utilisent la bibliothèque standard. Les cas d’auto-test des skills restent à côté de leurs scripts ; leurs dépendances doivent être présentes comme dossiers frères.

Les parcours navigateur utilisent Playwright. Pour une vérification de PDF, `tools/verify-rc-production.mjs` teste le build et la CSP Tauri ; les polices Arial de test se préparent via `tools/test-arial.mjs` et ne sont jamais distribuées dans l’application. Les sorties de tests, binaires, caches et pièces jointes ne sont pas des sources à versionner.

Pour la suite, choisir les vérifications pertinentes. Ne pas exécuter deux processus Playwright simultanés avec le même dossier `test-results` : leurs nettoyages de traces peuvent se gêner. Utiliser un seul lancement avec ses workers ou des sorties isolées.

## Mode économe en données

Répondre en français, avec du texte et des liens. Ne pas réafficher les illustrations de référence, captures, PDF, vidéos ou bureaux distants par défaut. Ne pas redemander les anciens ZIP déjà représentés dans `.agents/skills/`. Les aperçus visuels et démonstrations s’affichent à la demande de l’utilisateur. Une tâche de calcul ou de sauvegarde n’exige pas d’ouvrir une prévisualisation.

Un nouveau chat doit ouvrir ce dépôt et disposer des outils nécessaires. Les aides PDF système, connexions GitHub et outils Cloud sont fournis par Codex, pas par les fichiers de skills ; leur disponibilité se vérifie dans la session. Aucun identifiant, configuration privée ou outil interne de la plateforme n’est copié dans Git.

## Prompt de reprise

```text
Nous continuons CaliSigma Structural sur https://github.com/BaronAdams/faloads, branche main.

Ouvre le dépôt et lis AGENTS.md, README.md, PRODUCT.md, DESIGN.md, docs/reprendre-projet.md et .agents/skills/README.md. Utilise seulement les skills pertinents, dont les versions locales et dépendances sont conservées dans .agents/skills/versions.lock.json. Vérifie leur intégrité avec python3 tools/verify-project-skills.py.

L’application active est en React/Vite, TypeScript, shadcn/ui et Tauri 2. Conserve les polices, les icônes approuvées et les comportements desktop/mobile existants. Respecte les domaines de calcul et les limites documentés, notamment pour le vent, le voile et le chaînage.

Travaille en mode économe : réponses en français, texte et liens ; n’affiche des images, vidéos, PDF ou aperçus interactifs que si je te le demande. Ne recharge pas toutes les illustrations des skills et ne relance pas tous les builds pour une simple question.

Commence par vérifier la branche, les modifications locales et l’état des derniers workflows GitHub. Résume brièvement l’état constaté, puis demande-moi la prochaine tâche sans reprendre d’anciennes opérations au hasard.
```
