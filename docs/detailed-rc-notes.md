# Notes BA détaillées et source Typst

La [structure des sept chapitres et les cartouches modifiables](rc-report-specification.md)
reprend les exigences du 8 décembre 2026. Les statuts sont colorés dans les PDF
et sources Typst ; les applications numériques ont au plus trois décimales.
Les sous-parties et étapes de calcul sont numérotées de façon hiérarchique
dans tous les types de notes : `5.1`, `5.1.1`, etc., avec les mêmes numéros
dans les deux exports.

La note Poutre BA / Poteau BA est proposée en démarche complète par défaut.
Chaque étape reste sélectionnable en synthèse ou en détail. Les développements
comprennent une explication, la référence, la formule, l’application numérique,
le résultat et la conclusion. Les valeurs proviennent de la trace du moteur ;
les formules du document ne sont pas un second moteur de dimensionnement.

Les textes des notes Poutre BA et Poteau BA, les formules et les annotations
sont noirs. Les courbes et armatures gardent leurs couleurs, ainsi que les fonds
des cellules de vérification. Le rendu reconnaît les commandes LaTeX simples
suivies d’indices, les fragments délimités et les variantes de lettres grecques ;
le PDF contrôle les glyphes disponibles dans les fontes Arial réellement utilisées.

Le poteau détaille Fc, σs, Fs, As calculé, minimum et besoin de compression
simple. En flexion composée, chaque combinaison / plan possède ses états
d’équilibre N/M, contraintes signées, aire requise par face et enveloppe finale,
puis le calcul de la nomenclature réelle et du taux d’armatures. Les états
proviennent du moteur d’interaction source réévalué aux aires déjà obtenues ;
le ferraillage et les verdicts restent inchangés. Les combinaisons axiales sont
notées NEd / NELS,qp en kN ; les efforts directs ne sont pas recombinés comme G/Q.

## Couverture

- Matériaux : résistances de calcul, traction du béton et déformation de plastification.
- Poutre : table comprimée, moment réduit et limite, pivots, contrainte de l’acier,
  bras de levier, aciers tendus / comprimés, minima et itérations sur les lits.
- Poteau : compression centrée comme étape de cascade, flexion composée,
  transport du moment, référence pédagogique A/B/C, interaction finale sous N.
- Stabilité : imperfections, élancement initial et définitif, acier réel,
  rigidité ou courbure nominale, moment de second ordre et convergence.
- Cisaillement : VEd non réduit et réduit distincts, VRd,c, bielles, Asw/s,
  cadres, espacements, décalage et tableaux d’ancrage existants.
- ELS poutres : contraintes caractéristiques ; fissuration sous G + ψ2 Q ;
  dispense de déformation par L/d et calcul par courbures avec fluage/retrait. Les résultats ont une catégorie ELS dédiée.

Les unités sont m pour d/z, cm² pour les aciers et cm pour les espacements et
ouvertures de fissures. Les diamètres et l’enrobage restent en mm.

## BAEL et EC2

Le vocabulaire des pivots et des sections fictives du cours n’est pas présenté
comme une prescription normative autonome. Le transport du moment est une
identité d’équilibre ; le diagramme comprimé est intégré avec les résistances
EC2. La note distingue le coefficient de bloc λ = 0,8, le coefficient de
déformation λd du pivot C et l’élancement λ du poteau.

Les relations approchées de μlim et du bras de levier utilisées dans les skills
sont nommées comme relations pédagogiques du cours. Les coefficients BAEL de
résistance ou de flambement ne sont pas introduits dans les résistances EC2.
Le ferraillage final du poteau est symétrique et vérifié dans les deux plans ;
la référence de cours A/B/C n’est pas substituée à cette enveloppe finale.

## Limites des nouveaux ELS

La fissuration des poutres est calculée en flexion simple sous des cas élastiques
quasi permanents, avec les barres réellement présentes aux stations examinées.
Les positions incluent les maxima de moment, les changements de ferraillage et
un maillage. Les cas de tension supérieure et inférieure sont examinés séparément.
Ce contrôle ne démontre pas un maximum global exact entre toutes les stations.
Les fissures dues au retrait, à la température, aux déformations imposées et à la fissuration précoce restent hors
du modèle. ψ2 et wmax sont explicites et modifiables ; 0,3 et 0,03 cm sont des
valeurs initiales à confirmer, pas des limites universelles de l’EC2.

Le contrôle L/d, EC2 7.4.2, est une dispense du calcul détaillé de déformation.
Il n’affiche pas une flèche réelle, une flèche différée ou après cloisons. Un
échec signifie qu’un calcul détaillé est requis. La correction de contrainte
est plafonnée à 1,5 par prudence, choix de l’application explicitement indiqué.
Une travée unique encastrée garde K = 1 par prudence. Les cloisons fragiles
entraînent une correction pour les portées supérieures à 7 m.

Le calcul optionnel EC2 7.4.3 fournit maintenant les flèches instantanée et
finale sous G + ψ2 Q. Il interpole les états I/II, avec les aciers présents aux
stations et aux arrêts de barres. Les moments d’appui ELS sont résolus pour
assurer la continuité des rotations ; les cas de charge sont intégrés séparément.
Le fluage utilise Ecm/(1+φ) ; la courbure de retrait est ajoutée avec son signe.
La flèche est présentée en cm et comparée à L/n, n=250 initialement.

Les paramètres Matériaux proposent Ecm (0=relation EC2/quartzite), φ, retrait
libre et n. φ=2 et 300µm/m sont des hypothèses initiales explicites à confirmer.
La courbure de retrait ne vérifie pas les fissures de retrait empêché.
Le domaine du fluage linéaire σc,QP≤0,45fck et les aciers élastiques sont
contrôlés ; dépassement ou non-convergence ne produit pas de statut conforme.
Le modèle ne suit pas l’historique de construction, les fissurations antérieures
ou précoces ; la flèche après pose des cloisons reste non vérifiée.
Les anciennes études n’activent pas silencieusement le calcul par courbures.

Le [skill flexion simple](../.agents/skills/ec2-flexion-simple/SKILL.md) installé
est désormais versionné avec un [complément ELS](../.agents/skills/ec2-flexion-simple/references/els-fissuration-fleche.md)
détaillant les formules, sources réellement lues, domaines et exemples.

Les contraintes, fissures et déformations ELS du **poteau** ne sont pas encore
calculées. La note et la catégorie ELS le disent explicitement. Le fluage
effectif du second ordre ELU n’est jamais présenté comme une validation ELS.
Les limites de feu, séisme, flexion déviée et durabilité déjà indiquées demeurent.

## Sources consultées

Consultation le 7 décembre 2026, référentiel EN 1992-1-1 de première génération.

- Jean Roux, [Pratique de l’Eurocode 2, Eyrolles](https://www.eyrolles.com/BTP/Livre/pratique-de-l-eurocode-2-9782212120448/) : fiche éditeur, sommaire et extraits autorisés. Les développements techniques locaux sont ceux des skills fournis par l’utilisateur, pas une nouvelle lecture intégrale de ce livre.
- Jean Roux, [Maîtrise de l’Eurocode 2, Eyrolles](https://www.eyrolles.com/BTP/Livre/maitrise-de-l-eurocode-2-9782212121605/) : fiche éditeur et extraits autorisés ; le sommaire confirme les chapitres flambement, fissuration et déformation. L’intégralité payante n’a pas été téléchargée depuis une copie non autorisée.
- [JRC89037 — Eurocode 2: Design of concrete buildings, worked examples](https://publications.jrc.ec.europa.eu/repository/handle/JRC89037), rapport public complet : §§1.4–1.5, §3.3 ; exemple de fissuration à mi-travée, p.99 : sr,max ≈ 188,1 mm, déformation ≈ 1,09×10⁻³, wk ≈ 0,20 mm. Ce cas est rejoué dans les tests numériques.
- [The Concrete Centre, Deflection](https://www.concretecentre.com/Structural-design/Eurocode-2/Deflection.aspx) : guide public, méthode des courbures, interpolation I/II, fluage, retrait et précautions sur les charges de construction.
- Les six skills EC2 fournis, avec leurs formules, cas de référence et limites ; les scripts sources des skills restent inchangés et leurs empreintes sont testées.
- [Documentation Typst](https://typst.app/docs/), [mise en page](https://typst.app/docs/reference/layout/page/) et [images vectorielles](https://typst.app/docs/reference/visualize/image/).

Les extraits d’ouvrages et le PDF JRC ne sont pas redistribués dans le dépôt.

## Export Typst

Le bouton **Source Typst** exporte les mêmes chapitres que le bouton PDF. La
source est autonome : formules LaTeX rendues en SVG vectoriels, dessins et plans
incorporés, aucune bibliothèque Typst distante ni ressource CDN. Le corps de
texte reste en Arial. Les textes de projet sont échappés comme chaînes, sans
interprétation de code Typst.

Le PDF immédiat de l’application continue à utiliser pdfmake, MathJax et les
plans LaTeX. Ce changement n’impose pas un compilateur Typst aux téléphones.
Il ne faut pas confondre l’export de source avec une migration du moteur PDF.
La compilation indépendante a été vérifiée avec Typst 0.15.1 :

```sh
typst compile --font-path /chemin/vers/Arial note.typ note.pdf
```

Arial doit être installé ou fourni par une source licenciée ; ses fichiers
bruts ne sont pas embarqués dans l’application ou le dépôt. Les plans gardent
leur cartouche A4 paysage. La source est modifiable et recompilable hors ligne.

## Aperçus reproductibles

`tools/capture-detailed-reports.mjs` produit les notes et sources réelles dans
[`report-detail-preview/`](report-detail-preview/), ainsi que des captures de
l’interface en contexte desktop et mobile simulé dans Chromium. Les valeurs
de ces exemples illustrent les branches du moteur ; chaque ouvrage réel
nécessite ses propres données et son référentiel applicable.

| Cas                                             | Note PDF                                                    | Source reproductible                                          |
| ----------------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------- |
| Poutre : flexion, cisaillement et ELS           | [PDF](report-detail-preview/poutre-flexion-els.pdf)         | [Typst](report-detail-preview/poutre-flexion-els.typ)         |
| Poutre continue : enveloppes et épures annotées | [PDF](report-detail-preview/poutre-continue-enveloppes.pdf) | [Typst](report-detail-preview/poutre-continue-enveloppes.typ) |
| Poteau : courbure nominale                      | [PDF](report-detail-preview/poteau-courbure.pdf)            | [Typst](report-detail-preview/poteau-courbure.typ)            |
| Poteau : rigidité nominale                      | [PDF](report-detail-preview/poteau-rigidite.pdf)            | [Typst](report-detail-preview/poteau-rigidite.typ)            |
| Compression / pivot C, sans recouvrement        | [PDF](report-detail-preview/poteau-compression-c.pdf)       | [Typst](report-detail-preview/poteau-compression-c.typ)       |
| Compression simple circulaire                   | [PDF](report-detail-preview/poteau-compression-simple.pdf)  | [Typst](report-detail-preview/poteau-compression-simple.typ)  |
| Flexion composée avec second ordre              | [PDF](report-detail-preview/poteau-flexion-composee-a.pdf)  | [Typst](report-detail-preview/poteau-flexion-composee-a.typ)  |

Le [PDF compilé indépendamment par Typst](report-detail-preview/poutre-flexion-els-typst.pdf)
montre aussi les plans A4 paysage et leur pied de page. La pagination peut
différer de celle du PDF produit par pdfmake.

Aperçus : [démarche en flexion](report-detail-preview/poutre-demarche.png),
[fissuration](report-detail-preview/poutre-els.png),
[pivot C](report-detail-preview/poteau-pivot-c.png),
[résultats desktop](report-detail-preview/els-desktop.png) et
[résultats mobile](report-detail-preview/els-mobile.png).

Les figures actualisées montrent la [charge répartie continue](report-detail-preview/poutre-schema-mecanique.png),
les [enveloppes avec repères et valeurs](report-detail-preview/poutre-enveloppes-annotees.png),
les [sauts d’effort tranchant aux appuis](report-detail-preview/poutre-effort-tranchant-annote.png)
et l’[épure avec dimensions d’appuis et valeurs MEd/MRd](report-detail-preview/poutre-epure-annotee.png).
Les deux nappes d’épure présentent les moments en valeur absolue, sur une
échelle commune demande/résistance par nappe. Les remplissages sont également
exportés en LaTeX et en DXF. Dans le workspace, les annotations G/Q sont
séparées sur [desktop](report-detail-preview/charges-workspace-desktop.png)
et sur [mobile](report-detail-preview/charges-workspace-mobile.png).

Les nouveaux développements sont visibles sur les captures de
[compression simple](report-detail-preview/poteau-compression-simple-calcul.png),
[flexion composée](report-detail-preview/poteau-flexion-composee-calcul.png),
[combinaisons axiales](report-detail-preview/poteau-combinaisons.png) et
[symboles grecs](report-detail-preview/poteau-symboles.png).

## Validation

- 207 tests TypeScript, dont symboles grecs / LaTeX, texte noir, numérotation et diagrammes annotés, rendu des formules
  et substitutions pour rectangle, T, compression circulaire, flexion composée
  A/C et les deux méthodes de second ordre. Les 18 tests concernés passent
  également après les ajustements de présentation et de pagination.
- 53 tests Python, 39 contrôles de références poteaux, et les
  références de flexion composée, intégration de courbures comparée aux solutions
  analytiques simple/encastrée/continue, raffinement de maillage et dépassement
  du domaine de fluage ; aucune modification des scripts sources des skills.
- Vérifications du bundle de production : WASM local, restrictions CSP Tauri et
  téléchargement d’un vrai PDF pour poutre et poteau.
- 2 scénarios d’interface rejoués sur desktop/mobile : choix des chapitres et vrais exports
  PDF / Typst. Les essais antérieurs couvrent l’absence de chevauchement G/Q, les paramètres ELS persistants,
  le calcul hors ligne et le fallback sans worker.
- Compilation effective des sept sources avec Typst 0.15.1 et Arial ; inspection
  des pages, des formules, des plans et de leurs pieds de page.

Les paramètres de fluage et de retrait sont visibles sur
[desktop](report-detail-preview/els-parametres-desktop.png) et
[mobile](report-detail-preview/els-parametres-mobile.png).
Le calcul de flèche est détaillé sur les
[pages de courbures](report-detail-preview/poutre-fleche.png) et
[d’intégration et de vérification](report-detail-preview/poutre-fleche-suite.png).
