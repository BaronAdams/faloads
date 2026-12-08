# Notes de calcul BA et cartouches — 8 décembre 2026

Cette version reprend la structure demandée pour les notes Poutre BA et Poteau BA.
Les sept chapitres sont sélectionnables, en synthèse ou en démarche complète.
Le domaine de validité reste annexé même si certains chapitres sont retirés.

## Poutre BA

1. **Données générales et hypothèses** : repère, niveau, file, localisation,
   schéma, EN 1990 / EN 1991 / EN 1992-1-1, annexe nationale déclarée,
   matériaux, diagramme acier, durabilité et enrobage.
2. **Géométrie et hauteur utile** : section rectangulaire / T, bw, h, beff, hf,
   portées nues et efficaces, estimation et position réelle des aciers.
3. **Charges et combinaisons** : inventaire facultatif des planchers,
   revêtements, cloisons et autres charges permanentes ; poids propre séparé ;
   Gk/Qk, dispositions ELU et trois familles ELS (caractéristique, fréquente,
   quasi permanente). ψ1 et ψ2 restent des données du projet.
4. **Sollicitations et courbes enveloppes** : méthode effectivement utilisée,
   moments et efforts tranchants ELU, moments ELS caractéristiques, redistribution
   identifiée, décalage al. La répartition Caquot des cadres n’est pas présentée
   comme une analyse forfaitaire des moments.
5. **Dimensionnement à l’ELU** : moment réduit et limite, aciers comprimés,
   aciers théoriques et réels en travée / sur appuis, minima et maximum,
   résistance des bielles, cadres, espacements et couture de la table.
6. **ELS** : contraintes béton / acier, compression QP dans le domaine du
   fluage linéaire lorsque les courbures sont calculées, ouverture des fissures,
   dispense L/d et/ou flèches instantanée / finale avec fluage et retrait.
7. **Dispositions constructives et plans** : nomenclature, ancrages de référence
   et de calcul, retours et mandrins, épure des arrêts, plans LaTeX avec
   cartouche, tableau des contrôles exécutés et points non justifiés.

La borne conservatrice σc ≤ 0,6 fck est explicitement contrôlée à l’ELS
caractéristique pour toutes les expositions ; le profil de dimensionnement
ELU et ses hypothèses ne sont pas modifiés. Les contrôles béton et acier sont
séparés pour éviter de faire passer un contrôle de compression sous le seul
nom d’une contrainte d’acier.

## Poteau BA

1. **Données générales et hypothèses** : identification, normes, matériaux,
   durabilité et enrobage.
2. **Géométrie et élancement** : section rectangulaire / circulaire, Ac,
   schéma, liaisons, l0 par plan, rayon de giration, λ et λlim définitif.
3. **Descente de charges et sollicitations** : actions Gk/Qk et autres actions
   variables, NEd, poids propre et moments du premier ordre dans les deux plans.
   La dégression éventuelle est celle de la descente de charges amont ; aucune
   nouvelle dégression n’est appliquée à des efforts déjà importés.
4. **Imperfections et second ordre** : θi, ei, e0,min, décision de stabilité,
   fluage effectif, courbure / rigidité nominale, M2 et convergence avec les
   barres réelles.
5. **ELU** : cascade compression / flexion composée, aciers requis, minima,
   maximum en zone courante et vérification de la résistance des barres retenues.
6. **Armatures transversales** : diamètre et pas des cadres, zones de nœud,
   recouvrements et besoins d’épingles.
7. **Dispositions et récapitulatif** : barres réelles, maximum de 8 % dans la
   zone de recouvrement, longueurs d’attente, plans, exigence de feu éventuelle,
   contrôles calculés et détails de maintien restant à valider.

Les moteurs sources des skills poteau / compression / flexion composée restent
inchangés et leurs empreintes sont toujours vérifiées par les tests.

### Développement du calcul des aciers du poteau

La compression simple détaille séparément Fc, la contrainte de l’acier sous
εc2 = 2 ‰ (400 MPa au maximum dans ce domaine), Fs = max(NEd − Fc ; 0),
As calculé, les deux termes du minimum réglementaire et le besoin retenu.
L’étape indique si elle est informative ou effectivement retenue par la cascade.

La flexion composée présente les actions et la géométrie de la section critique
pour chaque combinaison et chaque plan, la compatibilité des déformations,
les contraintes signées des nappes, la résultante du béton et les équilibres
de N et M. L’aire requise par face est expliquée à partir de l’état du moteur
d’interaction, puis enveloppée dans les deux plans. Le calcul de la section
réelle distingue les barres d’angle et intermédiaires, ou les barres réparties
sur le cercle, et contrôle le taux d’armatures.

L’adaptateur réévalue le moteur source aux aires déjà requises et retenues pour
exposer ces états ; il n’ajoute pas un autre algorithme de dimensionnement et
ne change ni les sections d’acier ni les verdicts. La référence pédagogique
du cours reste identifiée séparément ; les contraintes sont signées même si
une nappe devient tendue sous un effort normal de compression.

Les combinaisons de poteau emploient **NEd et NELS,qp en kN**. Les efforts ELU
saisis directement ne sont pas recombinés comme des actions caractéristiques ;
le poids propre éventuel est ajouté une seule fois. NELS,qp sert au fluage et
ne constitue pas une nouvelle vérification des contraintes ELS.

## Précision et présentation communes aux notes

- Les sous-parties de **tous les types de notes** portent une numérotation
  hiérarchique : `5.1`, puis `5.1.1`, `5.1.2` pour leurs étapes de calcul.
  Les numéros suivent les chapitres effectivement sélectionnés et restent
  identiques dans le PDF et la source Typst, sans double numérotation à l’export.
- Les applications numériques, résultats et tableaux sont présentés avec au
  plus **trois décimales** dans les exports PDF et Typst de tous les types de
  projets. Les petites valeurs utilisent une notation scientifique pour éviter
  une valeur nulle ou un arrondi disproportionné. Les coefficients normatifs
  des formules détaillées sont conservés.
- Les valeurs d’entrée et les verdicts sont calculés en pleine précision.
- Les cellules de statut sont vertes pour « Satisfait / Vérifié / Oui », rouges
  pour « Non satisfait / À corriger / Non vérifié ». Une description physique
  comme « Non fissurée » n’est pas interprétée comme un échec.
- Texte Arial **noir**, y compris les titres, références, formules, annotations
  et pieds de page. Les courbes, remplissages et barres conservent leurs couleurs ;
  les cellules de statut conservent leur fond vert/rouge avec du texte noir.
  Les commandes simples suivies d’indices (`\lambda_{lim}`, `\varphi_{ef}`),
  fragments LaTeX et lettres grecques sont rendus au lieu d’imprimer leur source.
  Le PDF vérifie aussi la présence des caractères dans les vraies fontes Arial
  importées et utilise le rendu mathématique si un caractère manque.
- Expressions mathématiques vectorielles LaTeX ; footer avec
  nom de l’application, date/heure et pagination, y compris sur les plans.
- NEd = 1,35 Gk + 1,5 Qk est la forme de base de l’effort normal ; les actions
  multiples conservent leurs coefficients ψ0. Pour les poutres et dallages,
  qEd est utilisé avec l’unité linéique / surfacique correspondante.

## Figures des notes et annotations du workspace

Le schéma mécanique Poutre BA représente la charge répartie avec une ligne
continue sur chaque travée chargée et des flèches régulières jusqu’aux deux
extrémités. Une travée sans charge ne reçoit pas de chargement fictif.

Les enveloppes des moments ELU, des efforts tranchants ELU et des moments ELS
caractéristiques ont des zones colorées, un axe global x en mètres et un axe
des ordonnées avec unité ; les valeurs positives sont tracées vers le haut.
Les valeurs aux appuis et aux extrêmes sont annotées et reprises dans un
tableau. Les extrema exacts des cas de charge sont ajoutés au maillage de
tracé. Les limites gauche/droite de l’effort tranchant à un appui intérieur
restent distinctes ; les étiquettes évitent les valeurs voisines et les axes.

Les épures A4 paysage représentent les demandes décalées et les résistances
ancrées sur une même échelle par nappe, avec remplissages rouge/bleu, valeurs
MEd/MRd aux nus, maxima annotés, largeurs des appuis, portée efficace et portée
nue. Les moments y sont présentés en valeur absolue pour chaque nappe. Les
groupes de barres indiquent leur nomenclature et leur longueur ; la nomenclature
complète reste jointe. Ces géométries et remplissages sont partagés par PDF,
LaTeX et DXF (calques de hachures solides).

Dans le workspace Poutre BA, G et Q occupent deux lignes distinctes par travée.
Les étiquettes sont limitées à la largeur de leur travée, y compris sur mobile ;
l’unité kN/m est commune lorsque plusieurs travées sont affichées. Les polices
de l’application et les valeurs de calcul sont conservées.

## Cartouches par projet

Dans **Paramètres → Note et plans**, renseigner : repère, niveau, file,
localisation, annexe nationale, classe structurale, cmin,dur fourni et éventuelle
exigence de résistance au feu. Pour la durabilité, cmin,dur est une donnée
justifiée par le projet ; aucune table d’annexe nationale n’est inventée.

Le cartouche comprend l’organisme, l’intitulé et la référence de l’affaire,
le dessinateur, le vérificateur, l’indice et la date. Ces informations sont
stockées dans le projet. L’édition de ces seuls textes conserve le calcul
actualisé ; changer une exigence d’enrobage ou de feu exige une actualisation.

Dans **Exporter le plan → Modifier le cartouche**, les mêmes champs peuvent
être modifiés ainsi que le titre et le numéro de la planche sélectionnée.
L’export réussi enregistre le cartouche dans le projet ; Annuler conserve les
valeurs précédentes. Les modifications sont reprises dans PDF, DXF et LaTeX,
y compris dans les plans inclus dans la note. Le format A4 paysage et les
échelles continuent à décrire la géométrie effective de la planche.

## Crochets et périmètre des vérifications

Le mode d’ancrage automatique essaie un coude à 90° constructible avec le
mandrin, la pression dans le béton, l’enrobage et la longueur développée
vérifiés. Si aucun coude ne tient mais qu’un ancrage droit est suffisant,
ce dernier peut être retenu. Un ancrage comprimé reste droit. Le choix manuel
Droit / Coude 90° reste possible dans les paramètres d’armatures.
Les plans longitudinaux, les détails et les exports partagent les mêmes
points physiques du moteur : un crochet décoratif non calculé n’est pas ajouté.

Certains points restent explicitement **non vérifiés**, au lieu de recevoir
un statut conforme : résistance au feu EN 1992-1-2, flexion déviée 5.8.9,
recouvrements des poutres, détail complet de maintien transversal, fissures dues
aux déformations imposées et flèche supplémentaire après pose des cloisons
sans historique de construction. La saisie de R30/R60/etc. enregistre une
exigence ; elle ne lance pas une vérification tabulaire qui n’existe pas dans
le moteur. La saisie d’une annexe identifie le référentiel, sans modifier
silencieusement les coefficients mécaniques du profil actuel.

## Vérification et aperçus

- 207 tests TypeScript réussis, dont symboles grecs, LaTeX, texte noir,
  numérotation, formules détaillées et export. Les 18 tests concernés ont été
  rejoués après les derniers ajustements de présentation et de pagination.
- 53 tests Python réussis, ainsi que les références poteaux et flexion composée.
  Les tests supplémentaires contrôlent les équilibres de N/M des états exposés
  et l’absence de modification du ferraillage source.
- 2 scénarios desktop/mobile rejoués : vrais téléchargements PDF / Typst avec
  sélection des chapitres. Les essais G/Q et cartouches restent référencés
  dans l’historique.
- Bundle de production testé avec la CSP Tauri, moteur WASM local et vrais PDF.
- Les sept notes d’exemple sont générées par l’application ; les sept sources
  Typst sont compilées indépendamment avec Arial.

Exemples : [Poutre BA](report-detail-preview/poutre-flexion-els.pdf),
[poutre continue, enveloppes et épures](report-detail-preview/poutre-continue-enveloppes.pdf),
[Poteau BA](report-detail-preview/poteau-courbure.pdf),
[compression simple](report-detail-preview/poteau-compression-simple.pdf),
[poteau en rigidité nominale](report-detail-preview/poteau-rigidite.pdf),
[compression, pivot C](report-detail-preview/poteau-compression-c.pdf),
[flexion composée avec second ordre](report-detail-preview/poteau-flexion-composee-a.pdf).

Nouveaux aperçus : [calcul en compression simple](report-detail-preview/poteau-compression-simple-calcul.png),
[calcul d’acier par face en flexion composée](report-detail-preview/poteau-flexion-composee-calcul.png),
[combinaisons en N](report-detail-preview/poteau-combinaisons.png) et
[symboles des imperfections](report-detail-preview/poteau-symboles.png).

Aperçus : [cartouche desktop](report-detail-preview/cartouche-desktop.png),
[cartouche mobile](report-detail-preview/cartouche-mobile.png),
[statuts poutre](report-detail-preview/poutre-verifications.png),
[statuts poteau](report-detail-preview/poteau-recapitulatif.png),
[plan avec crochets](report-detail-preview/poutre-plan-crochets.png).

Aperçus de cette révision : [schéma mécanique](report-detail-preview/poutre-schema-mecanique.png),
[enveloppes](report-detail-preview/poutre-enveloppes-annotees.png),
[effort tranchant](report-detail-preview/poutre-effort-tranchant-annote.png),
[épure cotée](report-detail-preview/poutre-epure-annotee.png),
[workspace desktop](report-detail-preview/charges-workspace-desktop.png) et
[workspace mobile](report-detail-preview/charges-workspace-mobile.png).

Les données de ces notes sont illustratives ; les informations de projet et
les exigences doivent être adaptées à chaque ouvrage.
