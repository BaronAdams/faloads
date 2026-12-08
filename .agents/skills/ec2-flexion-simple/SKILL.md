---
name: "ec2-flexion-simple"
description: Dimensionne les armatures longitudinales (aciers tendus As1 et, si besoin, aciers comprimés As2) d'une section rectangulaire ou en T en béton armé soumise à la flexion simple, selon l'Eurocode 2 (EN 1992-1-1). Calcule l'ELU (moment résistant, pivot A/B, aciers tendus/comprimés), vérifie sur demande les contraintes à l'ELS, l’ouverture des fissures et la flèche (dispense L/d ou intégration des courbures avec fluage/retrait), détermine la section minimale/maximale d'armatures, et propose un ferraillage réel (choix de barres, enrobages, espacement, dimensionnement d'un talon si besoin). Utiliser CE SKILL dès que l'utilisateur demande de dimensionner, ferrailler, ou calculer les armatures longitudinales d'une poutre, poutrelle, nervure ou dalle en béton armé travaillant en FLEXION SIMPLE selon l'Eurocode 2 — même si la demande ne mentionne pas explicitement "EC2" ou "organigramme", dès lors que des données telles que MEd, moment fléchissant, fck, classe d'acier, ou une section rectangulaire/en T de poutre sont évoquées.
---

# Dimensionnement en flexion simple – Eurocode 2

Ce skill met en œuvre la démarche de calcul EC2 pour le ferraillage longitudinal
d'une section rectangulaire ou en T sous flexion simple (organigrammes §9.1 à
§9.3 de *Pratique de l'Eurocode 2*).

## Champ d'application
Couvre : section rectangulaire ou en T, flexion simple, ELU (aciers tendus et
comprimés), ELS (contraintes, fissuration due aux charges, déformation, section min/max), ferraillage réel (enrobages,
espacement, talon).

Ne couvre PAS : flexion composée, effort tranchant, torsion, poinçonnement,
analyse structurale complexe (on suppose une poutre isostatique simple si les
sollicitations doivent être calculées à partir de charges).

## Étape 0 — Collecte des données via formulaire

Avec autant de paramètres, ne jamais compter sur un prompt en texte libre :
utiliser un **formulaire structuré** (widget d'élicitation) plutôt que
d'égrener les questions une à une dans le chat.

1. **Vérifier d'abord ce qui est déjà déductible** de la conversation ou
   d'un fichier joint (image de section, note de calcul). Ne jamais
   redemander une donnée déjà fournie.
2. S'il manque des données structurantes, appeler
   `mcp__visualize__read_me` (module `elicitation`) puis
   `mcp__visualize__show_widget` avec le gabarit HTML fourni dans
   `assets/form-elicitation.html` — le lire, retirer/adapter les groupes
   déjà répondus par le contexte, puis l'afficher tel quel (zéro script,
   zéro onclick : la coquille `.elicit-*` gère tout).
3. Le formulaire couvre : type de section, diagramme acier, ELS requis,
   classe d'exposition, nuance/ductilité acier, fck, bw, h, beff, hf, d',
   MEd, Mser, charges alternatives, diamètre de barre, diamètre des
   granulats, enrobage nominal, et un dépôt de plan/note de calcul
   optionnel. **Un champ = une seule donnée** — ne jamais regrouper
   plusieurs valeurs distinctes dans un même champ (ex. ne pas redemander
   bw et h ensemble dans un seul textarea) : si un champ doit être ajouté
   plus tard, lui donner son propre groupe.
4. La réponse arrive comme message suivant de l'utilisateur (une ligne
   récapitulative, ou le détail si un champ dépasse 200 caractères) —
   la lire et **ne pas la reformuler dans le chat**, l'utiliser directement
   pour lancer le calcul.
5. Si un champ reste manquant ou ambigu après le formulaire (ex. section
   partiellement décrite), reposer une question ciblée en texte simple —
   ne pas relancer tout le formulaire pour un seul champ.

**Limite connue** : la table EC2 des cmin,dur (classe structurale × classe
d'exposition, Tableau 4.4N) n'est pas embarquée ici. Si l'utilisateur ne
donne pas cnom/cmin,dur dans le formulaire, le lui demander explicitement
plutôt que de le deviner.

## Déroulé du calcul

Toutes les formules détaillées sont dans `references/formulas.md` (organisé
par §, mêmes numéros que ci-dessous). Toujours lire ce fichier avant de
produire les calculs chiffrés.

1. **Matériaux** (§1) : λ, η, fcu, fctm/fct,eff, fyd, σc̄, σs̄
2. **Sollicitations** (§2) : γ = MEd/Mser
3. **Type de section** (§3) : MTu, comparaison à MEd → rectangulaire
   équivalente (largeur beff) ou vraie section en T (MEd1 sur bw)
4. **ELU** (§4) :
   - μlu (branche σc limitée à l'ELS [XD/XF/XS] ou non limitée [X0/XC/XA],
     et selon le diagramme acier choisi) — formule fermée, pas de table
   - μcu = MEd/(bw.d².fcu) ; comparer à μlu
   - μcu ≤ μlu → As2 = 0 : pivot A/B (αAB = εcu/(εcu+εud)), εs1, σs1
     (palier ou Hooke), zc, As1,u
   - μcu > μlu → As2 ≠ 0 : Mlu, σs2,e, As2, puis As1,u
   - As,min (fct,eff) et As,max (0,04.Ac)
5. **Ferraillage réel** (§5) : choix des barres, enrobage nominal, position
   réelle du CDG des lits, espacement, talon si nécessaire
6. **ELS** (§6, si demandé) : section non fissurée (σct vs fct,eff) puis
   fissurée si besoin (axe neutre, Icf, K, σc et σs1 vs limites).
   Lire également `references/els-fissuration-fleche.md` : contrôle direct wk
   sous G + ψ2 Q ; dispense L/d et/ou flèche calculée par courbures,
   fluage et retrait, avec hypothèses de durée explicites. L’ELS contraintes
   seul n’est pas une vérification de fissuration ou de flèche. La flèche
   après cloisons et l’historique de fissuration ne sont pas présumés vérifiés.
7. **Schéma de ferraillage** (§7) : une fois toutes les vérifications
   terminées, dessiner la coupe transversale avec le ferraillage réel via
   `mcp__visualize` (module `diagram`, approche « diagramme illustratif,
   coupe d'un objet physique »)

## Format de sortie

Produire une **note de calcul structurée**, façon document d'ingénierie
(reste dans le chat, sauf demande explicite de fichier — proposer un export
PDF/Word en fin de réponse) :
- Titres Markdown (`##`, `###`) reprenant les §§ de `references/formulas.md`
  (Hypothèses, Matériaux, Sollicitations, Type de section, ELU, Ferraillage
  réel, ELS, Synthèse)
- Avant chaque bloc de calcul, 1-2 phrases expliquant ce qui est calculé et
  pourquoi (jamais juste la formule brute sans contexte)
- **Chaque formule en LaTeX**, notation EC2 standard ($f_{cd}$, $\mu_{cu}$,
  $A_{s1}$, $\alpha_u$, $\varepsilon_{s1}$, …), affichée en bloc `$$...$$`
- Immédiatement après chaque formule : l'application numérique (AN) elle
  aussi en LaTeX avec les valeurs substituées, puis le résultat en gras ou
  encadré (`\boxed{}`)
- Présenter les applications numériques avec au plus trois décimales ; utiliser
  une notation scientifique pour les petites valeurs. Conserver les constantes
  normatives et la précision interne du calcul ; ne jamais calculer les verdicts
  à partir des nombres arrondis de la note.
- Si une itération est nécessaire (ex. hauteur utile réelle différente de
  l'hypothèse initiale), la présenter explicitement comme telle (« Itération
  1 », « Itération 2 »), pas juste le résultat final
- Terminer par un **tableau de synthèse** (Markdown) : section retenue,
  ferraillage, vérifications ELU/ELS avec statut O.K. / non conforme
- Signaler explicitement toute hypothèse retenue faute de donnée, et tout
  point nécessitant confirmation (enrobage insuffisant, etc.)

## Validation

6 applications numériques de référence (avec résultats corrigés) sont
disponibles dans `references/test-cases.md` pour valider ce skill avant
tout usage réel.

Le complément ELS ajoute un exemple publié JRC et des références analytiques
indépendantes. Son inventaire des sources distingue les extraits accessibles
de *Maîtrise de l’Eurocode 2* de ses chapitres complets non consultés.
