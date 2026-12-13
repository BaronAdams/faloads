---
name: ec2-compression-simple
description: >-
  Dimensionne un poteau en béton armé en compression centrée (compression simple) selon l'Eurocode
  2 (EN 1992-1-1) : coffrage, longueur efficace l0, élancement (λ ≤ λlim), armatures
  longitudinales (As, As,min, As,max, choix des barres HA), armatures transversales (diamètre,
  espacements, zones de nœud), recouvrement des barres, vérification NEd ≤ NRd et schéma de
  ferraillage. Section rectangulaire ou circulaire. Utiliser CE SKILL dès que l'utilisateur
  demande de dimensionner, coffrer, ferrailler ou vérifier un poteau, une colonne ou un pieu en
  COMPRESSION CENTRÉE / SIMPLE — même sans mentionner "EC2" — dès que NEd, NG et NQ d'un poteau,
  hauteur libre, longueur de flambement, élancement, poteau de portique contreventé ou non,
  "recouvrement des barres" ou "cadres du poteau" sont évoqués. Ne PAS utiliser pour la flexion
  simple (voir ec2-flexion-simple), la flexion composée, le second ordre, les voiles ni les
  fondations.
---

# Dimensionnement d'un poteau en compression centrée – Eurocode 2

Ce skill met en œuvre la démarche du chapitre 6 « Compression centrée » de
*Pratique de l'Eurocode 2* : de l'effort normal ultime NEd jusqu'au schéma de
ferraillage complet du poteau (longitudinal, transversal, recouvrement).

## Champ d'application

Couvre : poteau isolé ou de portique, section rectangulaire ou circulaire,
sollicité **uniquement par un effort normal de compression NEd**, dont
l'élancement vérifie λ ≤ λlim (5.13N). Coffrage, armatures longitudinales et
transversales, recouvrement, vérification de la résistance.

Ne couvre PAS : flexion composée (moment donné), effets du second ordre
(λ > λlim), voiles (l/h < 3 ou h ≥ 4.b), poteaux à section ou effort normal
variables, descente de charges, fondations, calcul au feu, effort tranchant.
Si la demande sort de ce périmètre, **le dire clairement** et proposer la
suite (autre méthode / autre skill) au lieu de forcer le calcul.

Pour les poutres, dalles et nervures en flexion simple : skill
`ec2-flexion-simple`.

## Étape 0 — Collecte des données

1. **Extraire d'abord tout ce qui est déductible** de la conversation et des
   fichiers joints (descente de charges, plan, note de calcul). Ne jamais
   redemander une donnée déjà fournie.
2. Données nécessaires : forme de section et ce qui est imposé (b, h, a),
   hauteur libre l, NG et NQ (ou NEd), conditions d'extrémité ou k1/k2 ou l0,
   contreventé ou non, fck, nuance d'acier, cnom, recouvrement demandé ou non,
   poids propre déjà compris ou non.
3. S'il manque des données structurantes, appeler `mcp__visualize__read_me`
   (module `elicitation`) puis `mcp__visualize__show_widget` avec le gabarit
   `assets/form-elicitation.html` : le lire, **retirer les groupes déjà
   répondus**, puis l'afficher tel quel (zéro script, zéro onclick).
4. La réponse arrive comme message suivant : la lire, **ne pas la reformuler**
   dans le chat, lancer directement le calcul.
5. Champ encore manquant ou ambigu après le formulaire → une question ciblée
   en texte simple, jamais un second formulaire.
6. **Ne pas demander** : diagramme acier (σs découle de εc2 et fyd, voir
   `references/formulas.md` §1), ELS, nuance A/B/C (sans effet en compression).

**Limite connue** : la table EC2 des cmin,dur (tableau 4.4N) n'est pas
embarquée. Si cnom n'est pas donné, le demander ; à défaut de réponse, utiliser
30 mm **en le signalant** comme hypothèse.

**Hypothèses à confirmer explicitement** (les lister en fin de note quand
elles sont utilisées) :
- k1 = k2 = 0,10 (poteau moins raide que les poutres, encastrement quasi
  parfait) : c'est l'hypothèse la plus favorable pour l0.
- ρ = As/Ac = 1 % pour le coffrage ; arrondi de la dimension au multiple de
  5 cm supérieur.
- Barres recouvertes toutes dans la même section (ρ1 = 100 %), bonnes
  conditions d'adhérence (barres verticales).

## Étape 1 — Calculer avec le script

Les calculs d'un poteau enchaînent une trentaine de valeurs interdépendantes :
pour éviter les erreurs d'arithmétique, **exécuter le script** plutôt que
calculer à la main, puis rédiger la note à partir de sa sortie.

```bash
python scripts/compression_ec2.py entree.json
```

(le script est dans le dossier du skill ; il lit un JSON et écrit un JSON
détaillé sur stdout). Si aucun outil d'exécution n'est disponible, appliquer
`references/formulas.md` à la main, dans le même ordre.

### Schéma du JSON d'entrée

```json
{
  "section":  {"type": "rect", "b_cm": 40, "h_cm": null},
  "loads":    {"NG_kN": 1390, "NQ_kN": 1000, "add_self_weight": true},
  "geometry": {"l_m": 2.10, "braced": true, "k1": 0.1, "k2": 0.1},
  "materials":{"fck": 25, "fyk": 500},
  "detailing":{"cnom_mm": 30, "lap": true, "rho1": 100, "good_bond": true},
  "coefficients": {"phi_ef": null, "rm": null},
  "bars": {"n": 4, "phi": 20}
}
```

- `section.type` : `"rect"` ou `"circ"` (`"a_cm"` pour le diamètre).
  Une seule dimension donnée → l'autre est calculée (coffrage) ; les deux
  données → section imposée ; aucune → carré proposé. Circulaire sans `a_cm`
  → diamètre calculé.
- `loads` : soit `NG_kN` + `NQ_kN` (ELU 1,35/1,5), soit `NEd_kN` directement.
  `add_self_weight` : ajouter 1,35.ϖ.Ac.l (défaut vrai avec NG/NQ, faux avec
  NEd).
- `geometry` : `l_m` toujours. Longueur efficace, au choix : `l0_m` (ou
  `l0b_m` + `l0h_m`) ; ou `end_conditions` ∈ `encastre_libre`,
  `articule_articule`, `encastre_guide`, `encastre_articule`,
  `encastre_encastre` ; ou portique avec `braced` (true = contreventé,
  formule 5.15 ; false = non contreventé, 5.16), `k1`, `k2`.
- `materials` : `fck`, `fyk` ; optionnels `gamma_c`, `gamma_s`, `alpha_cc`.
  `fcd_override` / `fyd_override` servent uniquement à rejouer les chiffres
  arrondis d'un corrigé, **jamais en usage réel**.
- `detailing` : `cnom_mm`, `phi_l_mm` (diamètre longitudinal souhaité),
  `phi_t_mm`, `dg_mm` (défaut 20), `lap` (défaut vrai), `rho1`, `good_bond`,
  `welded`.
- `coefficients` : `phi_ef` (améliore A), `rm` (améliore C) — laisser à null
  si inconnus (A = 0,7 ; C = 0,7).
- `bars` : pour **vérifier** un ferraillage donné (n barres de diamètre phi).

### Lecture de la sortie

`materials`, `loads`, `effective_length`, `coffrage` (Ac requis, contrôle
préliminaire de λ), `section`, `longitudinal` (Fc, Fs, As calc / min / max /
req, candidats de barres), `transverse`, `layout` (enrobage, espacements,
épingles), `lap` (fbd, σsd, lb,rqd, α6, l0, positions des nappes),
`final_slenderness`, `resistance` (NRd, taux d'utilisation), `checks`
(liste de vérifications avec `ok`), `warnings`, `notes`, `summary`, `all_ok`.

## Étape 2 — Règles de décision

Lire `checks`, `warnings` et `notes` **avant** d'écrire la note :

- **l/h < 3 ou h ≥ 4.b** → ce n'est pas un poteau : arrêter, dire qu'il
  s'agit d'un voile (hors périmètre).
- **Contrôle préliminaire λ > λlim** (coffrage, A/B/C par défaut) : situation
  normale et **provisoire** — le cours poursuit avec « écart faible ». Le dire
  et attendre le verdict de l'étape finale.
- **Verdict final λ > λlim** → l'hypothèse de compression centrée est fausse.
  Ne pas présenter le résultat comme valide : proposer d'augmenter la
  section, de réduire l0 (revoir les liaisons), ou de passer en flexion
  composée avec second ordre (hors périmètre). Donner le ferraillage calculé
  comme **indicatif seulement**.
- **As > As,max** → revoir le coffrage (augmenter la section), pas de
  ferraillage forcé.
- **Fs ≤ 0 (béton seul suffisant)** ou **As,min gouverne** → As = As,min ;
  relayer l'avertissement sur σsd et le recouvrement.
- **Choix des barres** : proposer le ferraillage du script et **au moins
  une alternative** (`longitudinal.candidates`) ; rappeler la série
  commerciale (pas de HA18 ni HA22).
- **Écarts avec un corrigé de cours** : les résultats exacts diffèrent de
  1 à 3 % des chiffres arrondis d'un livre ; l'expliquer si l'utilisateur
  compare.

## Format de sortie

Produire une **note de calcul structurée**, façon document d'ingénierie
(reste dans le chat, sauf demande explicite de fichier — proposer un export
PDF/Word en fin de réponse) :

- Titres Markdown (`##`, `###`) : Hypothèses et données · Matériaux ·
  Sollicitation · Longueur efficace et élancement · Coffrage · Armatures
  longitudinales · Armatures transversales · Recouvrement · Vérifications
  finales · Synthèse. (Sauter « Coffrage » si la section est imposée ;
  « Recouvrement » si non demandé.)
- Avant chaque bloc de calcul, 1-2 phrases sur ce qui est calculé et pourquoi.
- **Chaque formule en LaTeX**, notation EC2 ($f_{cd}$, $N_{Ed}$, $\lambda_{lim}$,
  $A_{s,min}$, $l_{b,rqd}$…), en bloc `$$...$$`, suivie **immédiatement** de
  l'application numérique en LaTeX avec les valeurs substituées, puis du
  résultat en gras ou `\boxed{}`.
- Présenter le contrôle de λ en **deux temps**, comme le cours : provisoire au
  coffrage, définitif après ferraillage.
- Numéroter les itérations explicitement quand il y en a.
- Terminer par un **tableau de synthèse** : section retenue, armatures
  longitudinales, cadres (φt, espacements courant / nœud / recouvrement),
  l0 de recouvrement, et chaque vérification avec statut O.K. / non conforme
  (rendre les `checks` du script).
- Terminer par la liste des **hypothèses retenues faute de donnée** et des
  **points à confirmer** (k1/k2, cnom, ρ = 1 %, ρ1 = 100 %, nature des
  liaisons).
- Signaler les points d'attention du cours quand ils s'appliquent
  (`references/formulas.md` §11), sans les répéter si la question ne s'y
  prête pas.
- Ajouter en fin de note le **schéma de ferraillage** (§10 de
  `references/formulas.md`) : coupe transversale + élévation avec zone de
  recouvrement, via `mcp__visualize__read_me` (module `diagram`) puis
  `mcp__visualize__show_widget`. Ne pas décrire le schéma en texte après
  l'avoir affiché.

## Validation

Le corrigé du cours (poteau 40×45, 4 HA20, cadres HA8, recouvrement 85 cm) et
des cas de régression sont dans `references/test-cases.md`. Avant toute
modification du script ou des formules, rejouer :

```bash
python scripts/compression_ec2.py scripts/example_corrige_arrondis_livre.json
```

et vérifier les décisions du corrigé (h = 45 cm, 4 HA20, φt = 8 mm, e = 40 cm,
l0 = 85 cm, nappes 4-14-14-21-14-14-4).
