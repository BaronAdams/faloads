---
name: "ec2-effort-tranchant"
description: Dimensionne les armatures d'effort tranchant (armatures d'âme — cadres, étriers, épingles, barres relevées) d'une section rectangulaire, en T ou en T à talon en béton armé, selon l'Eurocode 2. Calcule la nécessité d'armatures (VRd,c), l'inclinaison des bielles (méthode variable ou standard θ=45°), Asw/s et son espacement (dont la répartition Caquot), les pourcentages min/max, la règle du décalage, les vérifications d'about (aciers inférieurs, ancrage, bielle d'about) et, en T, la jonction hourdis-nervure ou talon-nervure. Utiliser CE SKILL dès que l'utilisateur demande de dimensionner, ferrailler ou vérifier les armatures d'EFFORT TRANCHANT, les armatures d'âme, les cadres/étriers, ou l'about d'une poutre en béton armé selon l'Eurocode 2 — même sans mention explicite d'"EC2", dès lors que VEd, effort tranchant, cadres, étriers, VRd,c, VRd,max, ou une bielle de béton sont évoqués.
---

# Dimensionnement des armatures d'effort tranchant – Eurocode 2

Ce skill met en œuvre la démarche de calcul EC2 pour le ferraillage
transversal (armatures d'âme) d'une section rectangulaire, en T ou en T à
talon soumise à l'effort tranchant (chapitre 8 « Effort tranchant » et
organigramme §12 de *Pratique de l'Eurocode 2*).

## Champ d'application
Couvre : nécessité d'armatures (VRd,c), méthode de l'inclinaison variable
des bielles ET méthode standard (θ=45°), calcul de Asw/s, pourcentage
minimal/maximal, espacements (longitudinal/transversal max), répartition
pratique selon Caquot, barres relevées à 45° en complément, règle du
décalage (arrêt des barres longitudinales), vérifications d'about (aciers
inférieurs sur appui, ancrage, bielle d'about), jonction hourdis-nervure
(section en T) et jonction talon-nervure (poutre à talon).

Ne couvre PAS : poinçonnement (dalles/semelles), flexion composée,
torsion, interaction effort tranchant/flexion transversale des poutres-
caissons de ponts, hauteur variable (formule VRd=VRd,s+Vccd+Vtd
mentionnée en formulas.md §5 du document source mais non détaillée ici —
demander le complément Vccd+Vtd si l'utilisateur le fournit), analyse
structurale complexe (on suppose une poutre isostatique simple si les
sollicitations doivent être calculées à partir de charges — sinon demander
VEd directement, y compris depuis un skill de calcul de poutre comme
[[rdm-poutre]] ou [[ec2-poutre-complet]] si le résultat est disponible
plus haut dans la conversation).

Ce skill ne calcule PAS le ferraillage longitudinal (flexion) — pour cela,
utiliser le skill `ec2-flexion-simple` séparément (les deux skills ne sont
pas encore chaînés automatiquement : à appeler l'un après l'autre si les
deux vérifications sont demandées).

## Étape 0 — Collecte des données via formulaire

Avec autant de paramètres, ne jamais compter sur un prompt en texte libre :
utiliser un **formulaire structuré** (widget d'élicitation) plutôt que
d'égrener les questions une à une dans le chat.

1. **Vérifier d'abord ce qui est déjà déductible** de la conversation ou
   d'un fichier joint (image de poutre, note de calcul, résultat d'un
   dimensionnement en flexion simple fait plus haut dans la conversation —
   notamment bw, h, d, fck, nuance d'acier, ferraillage longitudinal Al/
   As1/As). Ne jamais redemander une donnée déjà fournie.
2. S'il manque des données structurantes, appeler
   `mcp__visualize__read_me` (module `elicitation`) puis
   `mcp__visualize__show_widget` avec le gabarit HTML fourni dans
   `assets/form-elicitation.html` — le lire, retirer/adapter les groupes
   déjà répondus par le contexte, puis l'afficher tel quel (zéro script,
   zéro onclick : la coquille `.elicit-*` gère tout).
3. Le formulaire couvre : type de section (rectangulaire/T/T à talon),
   méthode de calcul (inclinaison variable/standard/les deux), inclinaison
   des armatures d'âme, géométrie (bw, h, d, beff, hf, répartition des
   aciers du talon), matériaux, VEd (ou charges pour le calculer), charge
   concentrée éventuelle près d'un appui, type de poutre (isostatique/
   continue), aciers longitudinaux en travée Al (pour les abouts), choix
   pour l'ancrage (calcul complet ou forfait 15.φ), enrobage, diamètre de
   barre, et un dépôt de plan/note de calcul optionnel. **Un champ = une
   seule donnée** — ne jamais regrouper plusieurs valeurs distinctes dans
   un même champ.
4. La réponse arrive comme message suivant de l'utilisateur (une ligne
   récapitulative, ou le détail si un champ dépasse 200 caractères) — la
   lire et **ne pas la reformuler dans le chat**, l'utiliser directement
   pour lancer le calcul.
5. Si un champ reste manquant ou ambigu après le formulaire, reposer une
   question ciblée en texte simple — ne pas relancer tout le formulaire
   pour un seul champ.
6. **Poutre continue** : ce skill ne calcule pas VEd pour une poutre
   continue (voir Champ d'application) — demander VEd directement à
   chaque appui/section d'intérêt si l'utilisateur a choisi ce cas dans le
   formulaire.

## Déroulé du calcul

Toutes les formules détaillées sont dans `references/formulas.md` (organisé
par §, mêmes numéros que ci-dessous). Toujours lire ce fichier avant de
produire les calculs chiffrés.

1. **Sollicitations** (§0) : VEd (non réduit, au nu d'appui) si non donné
   directement
2. **Matériaux** (§1) : fcd, fctd, fywd, ν1, ν'
3. **Efforts tranchants de référence** (§2) : VEd0 (charges réparties) et/
   ou V'Ed0 (charges concentrées près appui) — distinguer soigneusement
   VEd (non réduit, sert à VRd,max), VEd0/V'Ed0 (réduits, servent au calcul
   des armatures et à VRd,c)
4. **Nécessité d'armatures** (§3) : VRd,c1, VRd,c2 — si VEd0/V'Ed0 ≤ VRd,c,
   passer directement au ferraillage minimal (§5.1), sinon poursuivre
5. **Calcul des armatures d'âme** (§4) : selon la méthode choisie par
   l'utilisateur (inclinaison variable §4.1, standard §4.2, ou les deux en
   comparaison) — cotgθ, VRd,max, Asw/s, borne maximale, puis vérification
   complémentaire si charge concentrée près appui (§4.3)
6. **Pourcentage et dispositions constructives** (§5) : ρw,min, choix
   pratique de Asw et s0, espacements max
7. **Répartition Caquot** (§6) : si poutre à section constante et charges
   réparties — toujours produire un tableau de répartition (voir format ci-
   dessous) si l'utilisateur ne dit pas explicitement de le sauter
8. **Barres relevées** (§7) : uniquement si demandées ou si le tracé s'y
   prête
9. **Règle du décalage** (§8) : al, pour information sur l'arrêt des
   barres longitudinales
10. **Vérifications d'about** (§9) : armature inférieure, ancrage, bielle
    d'about
11. **Jonction hourdis-nervure** (§10, si section en T) ou **jonction
    talon-nervure** (§11, si talon)
12. **Schéma de ferraillage** (§12) : une fois toutes les vérifications
    terminées

## Format de sortie

Produire une **note de calcul structurée**, façon document d'ingénierie
(reste dans le chat, sauf demande explicite de fichier — proposer un export
PDF/Word en fin de réponse) :
- Titres Markdown (`##`, `###`) reprenant les §§ de `references/formulas.md`
  (Sollicitations, Matériaux, Efforts tranchants de référence, Nécessité
  d'armatures, Armatures d'effort tranchant, Dispositions constructives,
  Répartition, Vérifications d'about, Jonction hourdis-nervure/talon,
  Synthèse)
- Avant chaque bloc de calcul, 1-2 phrases expliquant ce qui est calculé et
  pourquoi (jamais juste la formule brute sans contexte)
- **Chaque formule en LaTeX**, notation EC2 standard ($V_{Ed}$, $V_{Rd,c}$,
  $\cot\theta$, $A_{sw}/s$, …), affichée en bloc `$$...$$`
- Immédiatement après chaque formule : l'application numérique (AN) elle
  aussi en LaTeX avec les valeurs substituées, puis le résultat en gras ou
  encadré (`\boxed{}`)
- Le tableau de répartition Caquot (§6) présenté sous forme de tableau
  Markdown (espacement / nombre théorique / nombre cumulé / nombre arrondi
  / nombre de répétitions / abscisses), comme dans le document source
- Si les deux méthodes (inclinaison variable et standard) sont demandées,
  les présenter en parallèle avec un court paragraphe de comparaison
  (espacement obtenu, décalage al) plutôt que deux notes de calcul
  disjointes
- Terminer par un **tableau de synthèse** (Markdown) : armatures d'âme
  retenues (diamètre, nombre de brins, espacement de départ, suite de
  Caquot le cas échéant), armatures d'about, armatures de couture
  hourdis/talon le cas échéant, avec statut O.K. / non conforme pour
  chaque vérification
- Signaler explicitement toute hypothèse retenue faute de donnée (ex. :
  Δx=leff/4, arrondi de cotgθ, choix de k pour la reprise de bétonnage),
  et tout point nécessitant confirmation

## Validation

3 applications numériques de référence (avec résultats corrigés) sont
disponibles dans `references/test-cases.md` pour valider ce skill avant
tout usage réel — elles couvrent respectivement : poutre en T à charges
réparties (méthode standard ET inclinaison variable, répartition Caquot,
about, jonction hourdis-nervure), poutre rectangulaire avec charge
concentrée près appui (condition complémentaire gouvernante, armatures
droites et inclinées), et poutre à talon (about, jonction talon-nervure).
