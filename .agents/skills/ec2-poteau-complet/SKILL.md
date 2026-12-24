---
name: "ec2-poteau-complet"
description: "Dimensionnement complet d'un poteau rectangulaire en béton armé selon l'Eurocode 2, en cascade — compression centrée, puis flexion composée du 1er ordre (NEd ; NEd·max(2 cm ; h/30)), puis flexion composée avec second ordre — avec revérification du flambement après chaque choix de ferraillage, puis barres, cadres et recouvrement. Efforts personnalisables (normal le long de l'axe, moments d'extrémité par plan, charges horizontales, excentricités, poids propre, combinaisons G/Q/W ou ELU directs). Utiliser CE SKILL dès qu'il faut dimensionner, ferrailler ou vérifier un poteau (ou mât, console) en béton armé, ou qu'il est question d'élancement λ/λlim, de flambement, de second ordre, d'excentricité minimale, de NG/NQ ou NEd avec des moments de tête/pied. Ne PAS utiliser pour une section isolée en flexion composée (ec2-flexion-composee), la compression centrée seule (ec2-compression-simple), l'effort tranchant, une section circulaire avec moment, un portique à nœuds déplaçables, les voiles et fondations."
---

# EC2 — Poteau en béton armé complet

## Objectif

Enchaîner, pour un poteau rectangulaire, tout le dimensionnement : efforts → longueurs de flambement et élancements →
cascade de justification (3 niveaux) → choix des barres → cadres → recouvrement → note de calcul.
Le skill est un **orchestrateur** : le script `scripts/poteau_complet_ec2.py` appelle les skills voisins
(`ec2-compression-simple`, `ec2-flexion-composee`) et ne duplique aucune de leurs formules. Ne jamais refaire ces
calculs « à la main » : lancer le script, puis rédiger la note à partir de sa sortie.

## Quand l'utiliser

- Dimensionner ou ferrailler un poteau (bâtiment, mât, console), en compression centrée ou avec moments.
- Vérifier un poteau existant (ferraillage imposé) : `detailing.bars`.
- L'utilisateur donne des efforts à placer : normal en tête et intermédiaire, moments de tête/pied, vent, etc.
- Sections circulaires → `ec2-compression-simple` seul (compression centrée) ; une seule section (N, M) → `ec2-flexion-composee`.

## Dépendances

`ec2-compression-simple` et `ec2-flexion-composee` doivent se trouver à côté de ce skill (ou dans le dossier indiqué
par `EC2_SKILLS_ROOT`). Si le script répond « Skill dépendant introuvable », le dire à l'utilisateur au lieu d'improviser.

## Étape 0 — Collecte des données

1. Extraire de la conversation tout ce qui est déjà connu. Ne redemander aucune donnée fournie.
2. Pour le reste, utiliser un formulaire interactif : charger `mcp__visualize__read_me` (module `elicitation`), puis
   `show_widget` avec `assets/form-elicitation.html` en **retirant les groupes déjà renseignés** (voir le commentaire
   en tête du fichier). Si les efforts sont donnés en texte libre, les convertir sans reposer de question.
3. Données indispensables : b × h, hauteur libre l, contreventement et longueur de flambement l0 (ou liaisons), fck,
   fyk, efforts. Avec défauts signalés dans la note : cnom = 30 mm, φ(∞,t0) absent (A = 0,7 ; φef = 2), ψ0/ψ2
   par catégorie, k1 = k2 = 0,1 si l0 est déduit de 5.15.
4. h est la dimension dans le plan où l'utilisateur donne ses moments. Le poteau est toujours justifié dans les deux plans.

## Étape 1 — Traduire en JSON

Le schéma complet (actions, efforts directs, schéma statique, options) est dans `references/modele-de-charges.md` :
le lire avant de construire l'entrée. Résumé :

```json
{
  "section":  {"b_cm": 40, "h_cm": 45},
  "geometry": {"l_m": 3.0, "l0_m": 2.1, "braced": true},
  "materials":{"fck": 25, "fyk": 500, "phi_inf_t0": 2.4},
  "detailing":{"cnom_mm": 30},
  "loads":    {"mode": "actions", "self_weight": true, "actions": [
     {"name": "G",  "category": "G", "N_kN": 1390, "moments": {"y": {"top": 12, "bottom": -6}}},
     {"name": "Q",  "category": "Q", "N_kN": 900,  "psi0": 0.7, "psi2": 0.3,
      "axial": [{"z_m": 1.2, "N_kN": 80}]},
     {"name": "Vent","category": "W","psi0": 0.6, "psi2": 0,
      "transverse": [{"plane": "y", "type": "uniform", "q_kN_m": 3}]}]}
}
```

Mât ou console : `"braced": false` (le schéma statique passe à `console`), l0 fourni (2·l pour un mât encastré en pied).
Efforts déjà combinés : `"mode": "direct"`. Poteau à vérifier : `detailing.bars = {"phi", "phi_i", "k", "m"}`.

## Étape 2 — Exécuter

```bash
python3 scripts/poteau_complet_ec2.py entree.json -o sortie.json
python3 scripts/selftest.py        # non-régression, 39 vérifications sur le livre de Paillé (à lancer si un script a été modifié)
python3 scripts/show.py sortie.json  # résumé compact de la cascade (contrôle rapide)
```

Sorties principales du JSON : `geometry` (λ, l0, e0 par plan), `imperfections`, `combinations`, `cases` (un cas =
combinaison × plan : N, M0, rm, φef), `cascade` (journal des niveaux), `final_stage`, `reinforcement.layout`,
`reinforcement.alternatives`, `reinforcement.transverse`, `reinforcement.lap`, `verification`, `fc_reference`
(méthode du cours, skill flexion composée), `checks`, `warnings`, `notes`, `all_ok`.
Toute erreur levée (section circulaire, voile, portique 5.16 sans l0, NEd ≤ 0, section insuffisante) se répète
telle quelle à l'utilisateur avec la suite à donner.

## Étape 3 — La cascade de décision

| Niveau | Quand | Dimensionnement | Sortie vers |
|---|---|---|---|
| 1 — compression centrée | **porte d'entrée stricte** : (a) tous les moments du 1er ordre ≤ NEd·max(2 cm ; h/30) **et** (b) λ ≤ λlim avec les coefficients par défaut (A = 0,7 ; B = 1,1 ; C = 0,7), dans les deux plans et toutes les combinaisons | `ec2-compression-simple` : As = (NEd − Ac·fcd)/σs ≥ As,min, **sans** vérifier la flexion composée | revérification avec l'acier choisi |
| 2 — flexion composée 1er ordre | porte du niveau 1 fermée (départ direct), ou niveau 1 rejeté à la revérification | (NEd ; M = max(M1er ordre ; NEd·max(2 cm ; h/30))) en tête, pied et section critique | revérification du flambement |
| 3 — second ordre | λ > λlim avec l'acier du niveau 2 | M_Ed = M0Ed + NEd·e_i + M2 (courbure ou rigidité), itération sur l'acier réel | contrôle final MRd ≥ MEd |

**Porte d'entrée du niveau 1.** Le test λ ≤ λlim par défaut se fait **avant** tout dimensionnement, avec l'acier encore inconnu
(λlim = 10,78/√n). S'il échoue, le niveau 1 est ignoré et le calcul démarre au niveau 2 : le journal (`cascade[0].reason`,
`cascade[0].entry_check`) dit quelle condition a fermé la porte (moments trop grands, ou λ, avec la valeur du plan le
plus défavorable). Si elle s'ouvre, le niveau 1 dimensionne puis **revérifie** avec l'acier réel (ω connu). Pour retrouver
l'ancien comportement (toujours tenter le niveau 1 quand les moments sont négligeables) : `options.strict_level1_entry: false`.

**Revérification du flambement (après chaque choix de barres)** : λ ≤ λlim = 20·A·B·C/√n avec ω calculé sur la
section **réelle** des barres choisies (et non sur l'acier théorique). Deux plans × toutes les combinaisons.

**Règle à expliquer clairement à l'utilisateur** — la cascade demandée ne vérifie pas d'abord la section sous
(NEd ; NEd·e0) au niveau 1. Or l'EC2 6.1(4) l'exige quel que soit λ, et elle demande 1,7 à 1,9 fois plus d'acier que la
compression centrée. Le script applique donc : « passage au niveau 2 si λ > λlim **ou** si la section n'est pas
justifiée sous NEd·e0 ». Conséquence sur 12.7.3.3 : 10,3 cm² (niveau 1 seul) contre 19,6 cm² (niveau 2). Si
l'utilisateur veut la cascade littérale, mettre `options.min_eccentricity_check: false` : le script s'arrête alors au
niveau 1 quand λ ≤ λlim et émet un avertissement « section non justifiée sous e0 ». Ne jamais désactiver cette
vérification sans que l'utilisateur l'ait demandé.

## Étape 4 — Rédiger la note de calcul

Suivre l'ordre ci-dessous ; chaque formule en LaTeX avec les valeurs numériques issues du JSON ; ne jamais arrondir
avant le résultat final ; nommer explicitement le **niveau atteint** et pourquoi on y est passé.

1. **Données** : section, matériaux (fcd, fyd), l, l0 et λ par plan, contreventement, cnom, d'.
2. **Efforts** : tableau des combinaisons (N au pied, moments de tête/pied, M0Ed, rm) ; imperfection
   θi, e_i ; e0 minimale ; φef ; poids propre inclus.
3. **Niveau 1** : résultat de la porte d'entrée (λ, λlim par défaut, moments) ; si elle s'ouvre : Fc, Fs, As ; barres ; revérification λ vs λlim (A, B, C, n) ; contrôle sous NEd·e0.
4. **Niveau 2** (si atteint) : moment de calcul de chaque section, As par face et par plan, `fc_reference` (cas A/B/C
   de la méthode du cours) pour la section la plus chargée ; barres ; revérification de λ.
5. **Niveau 3** (si atteint) : méthode, φef, (courbure : Kr, Kφ, 1/r, M2 ; rigidité : EI, NB, β), MEd = M0Ed + M2,
   journal d'itération, contrôle MRd ≥ MEd avec le ferraillage réel.
6. **Ferraillage retenu** : disposition (angles φc, intermédiaires φi, par face), As réel, As,min/As,max, épingles
   éventuelles, espacement libre ; alternatives à présenter en une ligne chacune ; cadres (φt, espacements courant
   et de nœud), recouvrement (σsd, l0).
7. **Synthèse** (tableau) : niveau atteint, barres, cadres, recouvrement, taux de travail MEd/MRd par section.
8. **Hypothèses à confirmer et limites** : défauts utilisés (cnom, ψ, φ(∞,t0), k1/k2), avertissements du script
   (flexion déviée non vérifiée, d' réel), et les limites ci-dessous.

Proposer, sans l'imposer, un schéma de la section ferraillée (Visualizer) ou un export de la note.

## Règles d'or

- **rm = 1 pour un mât** (non contreventé) : sinon faux « flambement négligeable » (12.9.3).
- **Imperfection** : e_i = max(θi·l0/2 ; 2 cm) avec αm = √(0,5(1 + 1/m)) **avec racine** ; le skill
  `ec2-flexion-composee` actuel l'écrit sans racine : ne pas s'appuyer sur lui pour e_i (`references/test-cases.md` §4).
- **Ferraillage symétrique** : résultats non comparables directement aux aciers asymétriques du livre (le dire).
- **N de calcul** : N au pied (poids propre inclus) pour toutes les sections — choix prudent.
- **Formule de l'annexe nationale** (kh·ks·α) : non implémentée ; ne pas la mélanger aux résultats du skill.
- **Flexion déviée** : si le script avertit de moments dans les deux plans, le dire : la vérification 5.8.9 reste à faire.
- Ne pas prétendre qu'un écart avec le livre est une erreur du skill sans consulter `references/test-cases.md` (écarts
  expliqués : σs, symétrie, deux plans, erreurs du livre en 12.7.3.4).

## Limites (V1)

Section rectangulaire ; pas de portique à nœuds déplaçables (5.16), de méthode générale, de flexion déviée, de
section circulaire avec moment, de poteau en T/L, d'ELS, de combinaisons accidentelles ou sismiques ; barres
intermédiaires ignorées dans MRd et Is ; ferraillage symétrique ; fck ≤ 50 MPa.

## Références

- `references/modele-de-charges.md` — conventions, schéma JSON complet, exemples d'efforts.
- `references/cascade-et-formules.md` — formules, règles de décision, barres/cadres/recouvrement, délégation aux skills voisins.
- `references/test-cases.md` — tableau livre / skill, écarts expliqués, erreurs du livre, défauts connus.
- `scripts/examples/` — entrées complètes (6 exemples du chapitre 12, 1 en mode vérification, 1 d'efforts personnalisés, 1 poteau trapu pour le niveau 1), `scripts/selftest.py`.

## Sélection des diamètres dans CaliSigma

Le champ optionnel `detailing.allowed_diameters` limite les diamètres commerciaux
considérés à la liste explicitement choisie. Le filtre s'applique aux angles et
aux barres intermédiaires avant l'optimisation existante ; les espacements,
l'enrobage, les limites de taux et le nombre pair sont conservés. En son absence,
la plage historique min/max reste applicable. La cascade reste inchangée :
l'arrêt au niveau 1 exige la revérification avec l'acier réel et le contrôle
EC2 de l'excentricité minimale. L'interface ne désactive pas ce dernier.

## Charges horizontales localisées

Une charge répartie uniforme accepte `z_start_m` et `z_end_m` (m depuis le pied),
avec 0 ≤ début < fin ≤ l. Sans ces champs, elle porte sur toute la hauteur.
Le profil applique l'équilibre exact des charges sur leur intervalle, pour
les schémas simple/console existants. Les positions ponctuelles, bornes des
intervalles et extrema analytiques complètent la grille d'affichage ; le
maximum de calcul n'est pas réduit à la grille. Cela ne remplace pas une
analyse globale de portique.
