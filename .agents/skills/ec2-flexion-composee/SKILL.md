---
name: "ec2-flexion-composee"
description: >-
  Dimensionne les armatures d'une section rectangulaire ou en T en béton armé soumise à la FLEXION COMPOSÉE
  (N + M) selon l'Eurocode 2 : flexion-compression et flexion-traction. Classe la section (partiellement
  tendue, entièrement tendue, comprimée), calcule As1 et As2 à l'ELU, μlu couplé à l'ELS sans abaques,
  vérifie l'élancement d'un poteau et calcule le second ordre au-delà (rigidité ou courbure nominale, EC2
  5.8.7/5.8.8), puis propose le ferraillage. Utiliser dès que l'utilisateur parle de flexion composée,
  flexion-compression, flexion-traction, poteau, tirant, console, flambement, second ordre, rigidité ou
  courbure nominale, excentricité e0, ou donne NEd avec MEd sur une section en béton armé, même sans écrire
  « EC2 ». Ne PAS utiliser pour la flexion simple (ec2-flexion-simple), la compression centrée
  (ec2-compression-simple), l'effort tranchant (ec2-effort-tranchant) ni la méthode générale de l'équilibre
  (itérative, non implémentée).
---

# Dimensionnement en flexion composée – Eurocode 2

Ce skill met en œuvre le chapitre « Flexion composée » de *Pratique de l'Eurocode 2* (sections partiellement
tendues, entièrement tendues), complété par le support de cours « sections entièrement comprimées » (formules
du pivot C **sans abaques**) et par le chapitre « Instabilité de forme – Flambement » de *Maîtrise de
l'Eurocode 2*, J. Roux (second ordre : méthodes de la rigidité et de la courbure nominales, **sans abaques**
non plus — le calcul en flexion composée qui suit le second ordre réutilise le même moteur cas A/B/C). Il
s'appuie sur ec2-flexion-simple pour la méthode générale (la flexion composée se ramène à une flexion simple
autour des aciers tendus).

## Champ d'application

Couvre : section rectangulaire ou en T (table en haut), N de compression ou de traction, ELU et ELS,
trois cas — **A** partiellement tendue, **B** entièrement tendue, **C** comprimée (x > d, pivots B région 2b et C) —,
classification automatique, élancement d'un poteau isolé contreventé (imperfections par l0/400 ou par la
formule générale θi), et, si λ > λlim, le **second ordre** par la méthode de la rigidité nominale ou de la
courbure nominale (moment total M0Ed+M2 réinjecté dans le calcul en flexion composée), aciers
minimaux/maximaux, propositions de barres, ELS (non fissuré puis fissuré).

Ne couvre PAS : la méthode générale de l'équilibre (itérative, sans formule fermée — le dire si demandée),
les structures non contreventées / poteaux de portique (formules 5.15/5.16 de l0), la flexion déviée,
fck > 50 MPa, le palier incliné de l'acier (le calcul suppose un palier horizontal : plus sûr), un T avec
hf > 3h/7 en cas C, la torsion, l'effort tranchant, les ponts (αcc ≠ 1 à fournir). Si la demande sort de ce
périmètre, **le dire clairement** et proposer la suite.

## Étape 0 — Collecte des données

1. **Extraire d'abord ce qui est déductible** de la conversation et des fichiers joints. Ne jamais redemander
   une donnée déjà fournie.
2. Données nécessaires : type de section et dimensions (b, h, d, d', et beff/hf si T), fck, nuance d'acier,
   classe d'exposition (XD/XF/XS ⇒ σc limitée), αe (15 par défaut, à signaler), maîtrise de la fissuration,
   sollicitations (NG, MG, NQ, MQ **ou** NEd, MEdG0, Nser, MserG0, moments pris au CDG du béton seul,
   compression +), et si poteau : l0, contreventé ou non, rm = M01/M02, b (autre plan). Si un second ordre est
   probable (poteau élancé, forte compression) : φef ou φ(∞,t0) (sinon 2 par défaut, à signaler), méthode
   souhaitée si l'énoncé l'impose (rigidité ou courbure — sinon courbure par défaut).
3. S'il manque des données structurantes, appeler `mcp__visualize__read_me` (module `elicitation`) puis
   `mcp__visualize__show_widget` avec `assets/form-elicitation.html` : le lire, **retirer les groupes déjà
   répondus** (et T / poteau si inutiles), l'afficher tel quel (zéro script, zéro onclick).
4. La réponse arrive comme message suivant : la lire, **ne pas la reformuler**, lancer le calcul.
5. Champ manquant ensuite → une question ciblée en texte simple, jamais un second formulaire.
6. **Ne pas demander** : diagramme de l'acier (palier horizontal), cnom (le skill ne dispose pas de la table
   cmin,dur ; si d n'est pas donné, le demander plutôt que le deviner).

**Hypothèses à signaler quand elles servent** : αe = 15 ; palier horizontal ; ei = l0/400 (élément isolé d'une
structure contreventée) ; Δe0 seulement si ferraillage symétrique ; χ = 1 en cas C ; barres choisies avec 3 files
par défaut (paramètre `n_files`).

## Étape 1 — Calculer avec le script

Ne pas calculer à la main : le calcul enchaîne des dizaines de valeurs et un solveur (μlu couplé à l'ELS,
section fissurée, moteur d'interaction). **Exécuter** :

```bash
python scripts/flexion_composee_ec2.py entree.json
```

Schéma du JSON d'entrée (unités : kN, kN·m, m pour l0, cm pour la section, cm² pour les aciers, MPa) :

```json
{
  "section":   {"type": "rect", "b_cm": 24, "h_cm": 55, "d_cm": 50, "dp_cm": 5},
  "materials": {"fck": 25, "fyk": 500, "alpha_e": 15, "exposure": "XD2", "crack_control": false},
  "loads":     {"NG_kN": 85, "MG_kNm": 90, "NQ_kN": 75, "MQ_kNm": 80},
  "slenderness": {"l0_m": 4.243, "braced": true, "rm": 0.3333, "b_cm": 24, "imperfection": "l0/400"},
  "actual_steel": {"As1_cm2": 12.06, "As2_cm2": 6.03},
  "options":   {"n_files": 3, "els_check": true, "compressed": {"chi": 1.0}}
}
```

- `section.type` : `"rect"` (`b_cm`) ou `"t"` (`bw_cm`, `beff_cm`, `hf_cm`).
- `loads` : soit `NG_kN`, `MG_kNm`, `NQ_kN`, `MQ_kNm` (ELU 1,35/1,5 et ELS G+Q calculés), soit
  `NEd_kN`, `MEdG0_kNm`, `Nser_kN`, `MserG0_kNm` directement. N > 0 compression, N < 0 traction.
- `slenderness` (poteau) : `l0_m` (ou `l_m` + `l0_factor`), `braced`, `rm`, `omega` (facultatifs), `b_cm` pour
  l'autre plan, `imperfection` (`"l0/400"` par défaut, `"theta"` avec `l_m`/`m_elements`, `"none"` ou une
  valeur en m), `symmetric_reinforcement` (ajoute Δe0). Omettre le bloc pour une poutre / un tirant.
  **Second ordre** (si λ > λlim, déclenché automatiquement — voir plus bas) : `method` (`"rigidite"` ou
  `"courbure"`, défaut courbure), `phi_ef` (effectif, direct — sert aussi au test d'élancement) ou
  `phi_inf_t0` (+ `NG_kN` et/ou `M0Eqp_kNm`, pour recalculer φef par le ratio φ(∞,t0)×M0Eqp/M0Ed), `c0`
  (rigidité, défaut 8), `c_curvature` (courbure, défaut 10), `n_bal` (défaut 0,40), `M0e_kNm` (moment
  équivalent 5.31 précalculé, si M01 ≠ M02).
- `actual_steel` : ferraillage réel déjà choisi (As1 = nappe basse/tendue, As2 = nappe haute/comprimée) pour
  l'ELS ; sinon le script utilise sa première proposition de barres.
- `options.compressed` (cas C) : `chi` (As/Asc, défaut 1), ou `Asc_cm2`, ou `As_cm2` imposée.
- `options.second_order` : `"auto"` (défaut — calcule M2 dès que λ > λlim) ou `"none"` (revient à un simple
  avertissement, comme avant l'ajout du second ordre — n'utiliser que si explicitement demandé).
- `materials` : `fcu_override`, `fyd_override`, `fctm_override`, `mu_lu_override` servent uniquement à
  **rejouer les chiffres arrondis d'un corrigé**, jamais en usage réel.

### Lecture de la sortie

`classification` (case A/B/C + raison), `loads`, `slenderness`, `second_order` (`null` si λ ≤ λlim ou
non applicable ; sinon méthode, grandeurs intermédiaires, `iterations`, `converged`, `MEd_kNm` = moment total
utilisé pour tout ce qui suit), `slenderness_recheck` (présent seulement quand une dispense a été accordée
sans second ordre : `omega_real`, `B_real` vs `B_assumed`, `lambda_lim_real`, `ok` — voir Étape 2), `elu`,
`minmax`, `reinforcement` (calculé / requis / candidats de barres),
`els` (non fissuré, fissuré, contraintes), `resistance` ou `cross_check_engine` (recoupement indépendant,
parabole-rectangle), `checks` (avec `ok`), `warnings`, `notes`, `all_ok`.

## Étape 2 — Règles de décision

Lire `classification`, `warnings` et `checks` **avant** d'écrire la note.

- **Bascule A → C** (`notes`) : As1 ≤ 0 en flexion simple équivalente ⇒ les aciers sont tous comprimés, ne pas
  présenter le résultat comme une section partiellement tendue.
- **λ > λlim** : par défaut, le second ordre est maintenant calculé (`second_order` non nul) — présenter M0Ed,
  M2 (ou l'amplification) et MEd comme une étape à part entière, pas comme une réserve. Si `second_order.converged`
  est faux, ou si `options.second_order="none"` a été utilisé exprès, le dire clairement : le résultat n'est
  alors pas exploitable tel quel.
- **Dispense accordée puis retirée** (`slenderness_recheck.ok = false`) : une fois l'acier réel connu, B=√(1+2ω)
  peut être plus petit que l'hypothèse par défaut (1,1), typiquement quand As,min gouverne. Voir « Format de
  sortie » ci-dessous : cette re-vérification est une étape à part entière de la note, jamais une parenthèse.
- **Méthode de la rigidité, convergence lente ou en dents de scie** (`second_order.iterations` oscille avant de
  se stabiliser) : normal, dû à la discontinuité de Kc à ρ=0,01 (formulas.md §16) — présenter le résultat final
  convergé, pas une itération intermédiaire ; le signaler en une phrase si l'utilisateur compare à un corrigé
  qui s'arrête après 1-2 passes (il trouvera probablement moins d'acier que le calcul convergé).
- **φef non fourni** : le skill prend 2 par défaut et le signale (`warnings`) — le présenter comme une
  hypothèse à confirmer, jamais comme une donnée du problème.
- **N = 0** : renvoyer vers `ec2-flexion-simple`. **Compression centrée** (M ≈ 0, e0 ≤ ei) : ec2-compression-simple.
- **As > As,max / aucune solution** : revoir le coffrage, pas de ferraillage forcé.
- **Armatures minimales gouvernantes** : le dire ; en cas C, pas d'axe neutre affiché (voulu).
- **ELS section fissurée avec x1 > d** : la nappe As1 n'est plus tendue, vérifier le modèle / cas C.
- **Comparaison avec le livre** : si l'utilisateur compare à un corrigé, rappeler que le corrigé lit μlu dans des
  tables (annexe A3) ; le skill le recalcule exactement. Les écarts connus des sources sont dans
  `references/formulas.md` §10 : les citer plutôt que les découvrir en direct (Ex. 1 : table décalée d'une ligne
  de γN ⇒ As2 = 5,44 et non 5,75 cm² ; le ferraillage retenu reste valable).

## Format de sortie

Produire une **note de calcul structurée**, façon document d'ingénierie (reste dans le chat, sauf demande de
fichier — proposer un export PDF/Word en fin de réponse) :

- Titres Markdown : Hypothèses et données · Matériaux · Sollicitations (imperfections, élancement) ·
  **Second ordre** (si `second_order` non nul : méthode, grandeurs intermédiaires, M0Ed → M2 → MEd) ·
  Classification de la section · ELU (selon le cas A/B/C) · Armatures minimales/maximales · Ferraillage retenu ·
  **Vérification finale de l'élancement** (dès qu'un bloc `slenderness` est fourni — voir ci-dessous) ·
  ELS · Synthèse. Sauter ce qui ne s'applique pas.
- **Vérification finale de l'élancement, toujours en étape visible et numérotée** (jamais reléguée à une
  parenthèse) — c'est la démarche même des applications du chapitre flambement : on vérifie l'élancement une
  1re fois avec A, B, C par défaut (ω, φef, rm inconnus), on dimensionne, **puis on revérifie l'élancement avec
  l'acier réellement trouvé** avant de conclure. Toujours écrire cette étape, dans les deux cas :
  - Pas de second ordre au 1er passage (`slenderness_recheck` présent) : reprendre $\omega_{réel}$, $B_{réel}$,
    $\lambda_{lim,réel}$ en LaTeX (§18 de `references/formulas.md`), conclure O.K. si `slenderness_recheck.ok`
    est vrai. Si faux, dire explicitement que la dispense initiale (B=1,1 par défaut) n'est plus valable une
    fois l'acier connu, que le second ordre a donc été appliqué rétroactivement, et présenter alors **le
    dimensionnement corrigé** (`second_order` non nul) comme le résultat — le 1er dimensionnement écarté n'est
    mentionné qu'en une phrase, jamais présenté comme le résultat final.
  - Second ordre déjà nécessaire dès le 1er passage (`second_order` non nul dès le départ) : présenter la
    convergence de la boucle comme cette même vérification a posteriori — rappeler que `second_order.iterations`
    montre l'aciers utilisé pour EI/ω à chaque passe et l'acier qu'il faut en retour, et conclure sur l'auto-
    cohérence finale (`second_order.converged`), exactement comme l'étape 8/9 « vérifier que As ≤ As,prov » des
    applications du livre.
- Avant chaque bloc, 1-2 phrases sur ce qui est calculé et pourquoi.
- **Chaque formule en LaTeX** (notation EC2 : $N_{Ed}$, $e_0$, $M_{EdA}$, $\mu_{lu}$, $A_{s1}$, $\psi$, $\delta_G$…),
  en bloc `$$...$$`, suivie **immédiatement** de l'application numérique en LaTeX puis du résultat en gras ou
  `\boxed{}`.
- Toujours écrire la relation **$A_{s1} = \mathcal{A}_{s1} - N/\sigma_{s1}$** (cas A) avec le signe de N en clair.
- Terminer par un **tableau de synthèse** : cas retenu, armatures calculées / retenues, vérifications ELU/ELS avec
  O.K. / non conforme (rendre les `checks`).
- Lister les **hypothèses retenues faute de donnée** et les **points à confirmer** (αe, cnom/d réel, ei, χ).
- Ajouter le **schéma de ferraillage** (§19 de `references/formulas.md`) via `mcp__visualize__read_me`
  (module `diagram`) puis `mcp__visualize__show_widget`. Ne pas le redécrire en texte.

## Validation

Les exemples corrigés des deux livres et les cas de régression sont dans `references/test-cases.md`. Avant
toute modification du script ou des formules, rejouer `python scripts/selftest.py` (0 échec attendu) : il
contrôle le tableau ψ/δG du cours, l'intégration numérique indépendante, le solveur fissuré contre la cubique
du livre, μlu contre les tableaux A3, les 3 applications de flexion composée, les formules de second ordre
(rigidité et courbure nominales) contre les 3 applications du chapitre flambement (y compris le fluage
recalculé par ratio et l'imperfection par la formule θi générale), et la re-vérification de l'élancement avec
l'acier réel (dispense accordée puis retirée, et le cas contraire où elle se trouve reconfirmée).
