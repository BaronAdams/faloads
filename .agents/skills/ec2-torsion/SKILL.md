---
name: ec2-torsion
description: Dimensionne et vérifie à l'ELU la torsion des poutres en béton armé selon l'Eurocode 2 de première génération, à partir du chapitre Torsion de Pratique de l'Eurocode 2 fourni par l'utilisateur. Distingue torsion d'équilibre et de compatibilité, calcule section creuse équivalente, bielles, armatures transversales par paroi et longitudinales périphériques, et organise les interactions T+V et M+V+T avec les skills existants. À utiliser pour un couple TEd, une charge excentrée, un auvent porté par une poutre, un caisson ou des cadres fermés de torsion. Ne remplace pas une analyse spatiale ni les vérifications ELS de torsion.
---

# EC2 — Torsion des poutres en béton armé

## 1. Sources, portée et dépendances

Lire d'abord [les formules](references/formulas.md), [les corrections de lecture du cours](references/cours-et-errata.md) et [les contrats entre skills](references/dependencies.md).

Source principale : PDF utilisateur `Pratique de l'eurocode 2-411-447.pdf`,
37 pages physiques, **pages imprimées 393–429**, chapitre 9 « Torsion ».
Référentiel : EN 1992-1-1:2004, §§6.3, 9.2.3 ; pour le caisson de pont,
vérification par paroi citée par le cours, EN 1992-2 §6.3.2(104).
Les paramètres de l'annexe nationale applicable restent à préciser.

**Faire appel aux skills suivants selon les sollicitations**, en réutilisant les
données connues plutôt qu'en demandant un nouveau formulaire complet :

| Besoin | Skill à lire et à appliquer | Transfert indispensable |
|---|---|---|
| V concomitant non nul | `../ec2-effort-tranchant/SKILL.md` | V non réduit, V pour aciers, VRdc, VRdmax, z, Asw/s total, même cotθ |
| M concomitant non nul | `../ec2-flexion-simple/SKILL.md` | As de flexion par face, minima, aciers comprimés, disposition réelle |
| Analyse/enveloppes longitudinales, arrêts et ancrages | `../ec2-poutre-complet/SKILL.md` | M/V par cas et section, portée et conditions d'appui explicites |
| N non nul | `../ec2-flexion-composee/SKILL.md` | Étude N/M ; **le noyau torsion fourni reste limité à N=0** |

Les deux premiers sont des skills de méthode et de références, pas des API
Python importables. Les appeler signifie lire et appliquer leur méthode puis
transmettre un résultat traçable ; ne jamais prétendre qu'un import de moteur
existant a eu lieu. Si une dépendance nécessaire manque, indiquer précisément
le calcul restant au lieu de fabriquer ses résultats.

Le noyau exécutable couvre les rectangles pleins et caissons rectangulaires
monocellulaires, béton non précontraint C12/15 à C50/60, cadres à 90°, N=0,
1≤cotθ≤2,5. Cisaillement vertical symétrique à deux âmes pour le caisson.
Le cisaillement horizontal, les sections ouvertes minces avec gauchissement,
le multicellulaire à parois communes et l'optimisation complète du ferraillage
ne sont pas couverts par ce noyau.

## 2. Reconnaître le mécanisme avant de calculer

1. **Équilibre** : la torsion est nécessaire à l'équilibre, par exemple un
   auvent fixé sur le côté d'une poutre. Dimensionner pour les couples de calcul.
2. **Compatibilité** : une autre répartition des efforts après fissuration est
   possible. Ne pas proposer un simple interrupteur « ignorer la torsion ».
   Demander la référence de l'analyse redistribuée et vérifier que la stabilité
   et le ferraillage des éléments recevant les efforts transférés sont assurés.
   Le noyau n'effectue pas cette justification globale.
3. **Efforts connus** : un tablier courbe, une poutre de rive ou un porte-à-faux
   spatial n'est pas défini par une seule excentricité. Accepter les couples
   concomitants M/V/T issus d'une analyse spatiale justifiée.

Ne pas déduire T d'un diagramme de flexion dans un plan. Une force F
excentrée d'une distance e produit un couple F·e ; la répartition de ce couple
le long de la poutre dépend aussi des blocages en rotation de torsion.
**Encastrement en flexion et blocage en torsion sont deux données distinctes.**

## 3. Collecte minimale et unités

Déduire d'abord les données du contexte et des documents. Si des données
structurantes manquent, demander seulement celles-ci. En cas de proposition
d'interface : formulaire compact sur ordinateur, sheet inférieur sur mobile,
avec Annuler / Appliquer, aperçu qui se met à jour et valeurs non masquées.

- Géométrie en **m** : section, portée, excentricités, d, z, contour moyen,
  épaisseur équivalente et distance **à l'axe** des barres longitudinales.
- Matériaux en MPa ; efforts en kN et kN·m ; couple linéique en kN·m/m.
- Diamètres, enrobage et granulats en **mm** ; aires en **cm²** ; espacements
  en **cm**. Une densité transversale est en **cm²/m**, jamais en cm².
- M/V/T **concomitants** : même cas, même combinaison, même abscisse.
  Une enveloppe de M ne se combine pas arbitrairement avec les maxima de V et T.
- G et Q, poids propre inclus ou non, excentricité signée, état des blocages
  A et B, cas de charge, origine et version des résultats externes.
- Pour les cadres : topologie, diamètre, nombre de brins **actifs par paroi**,
  espacement, fermeture et mode d'ancrage. Ne pas reprendre le nombre de brins
  de cisaillement global comme multiplicateur de torsion de chaque paroi.

## 4. Démarche de calcul

### 4.1 Analyse et section équivalente

Établir les actions et diagrammes signés. Pour l'auvent du cours, utiliser
le générateur `--mode auvent` : les deux extrémités sont encastrées en flexion
et bloquées en torsion, la portée d'analyse est explicitement 4 m.
Ne pas lui ajouter silencieusement des demi-largeurs d'appui.

Construire Ak et uk sur la ligne moyenne des parois. Pour le plein, définir
tef et vérifier la distance réelle aux axes ; pour le creux, utiliser les
épaisseurs réelles, sans compter les encorbellements extérieurs du tablier
comme capacité supplémentaire en torsion du caisson.

Pour le plein, déclarer `tef_basis: ec2_recommended` avec
tef=max(A/u,2caxe), ou `course_explicit` pour reproduire le choix idéalisé
du corrigé et sa plage déclarée. Ne pas confondre ces deux hypothèses.

### 4.2 Bielles et armatures

1. Fixer un **même θ** pour V et T ; calculer TRd,max et l'interaction béton
   avec V **non réduit**. Pour un caisson de pont, contrôler chaque paroi.
2. Appeler `ec2-effort-tranchant` si V≠0 avec cette inclinaison. Distinguer le
   besoin global de cisaillement et sa part dans chaque paroi.
3. Calculer Asw,T/s **par paroi** et Asl,T totale répartie sur le périmètre.
4. Additionner cisaillement et torsion dans chaque paroi, appliquer les minima
   et les espacements maximaux, choisir des cadres fermés correctement ancrés.
5. Si M≠0, appeler `ec2-flexion-simple`. Ajouter la part de torsion aux aciers
   tendus de chaque face. Ne créditer une réserve de compression que si son
   signe et son équilibre sont établis. Tenir un bilan de l'affectation des
   barres : une même aire ne peut pas être consommée deux fois.
6. Disposer au moins une barre longitudinale à chaque angle et compléter
   uniformément les faces avec un espacement périphérique ≤35 cm. Vérifier
   enrobage, entraxes, lits, fermetures, ancrages et recouvrements.
7. Recalculer la géométrie si les diamètres retenus déplacent les axes réels.
8. Refaire toutes les vérifications pour les autres sections et cas critiques.

### 4.3 Épures, réglage de θ et ELS

La répartition Caquot du cours est un **exemple précis**, pas une loi valable
pour toute distribution M/V/T. Appeler la dépendance d'effort tranchant pour
la répartition et contrôler le besoin combiné sur chaque intervalle et chaque
paroi. Ne pas réduire la torsion près d'un appui comme un effort tranchant.

Un angle d'équilibrage calculé avec les aciers **affectés à la torsion seule**
est une proposition à recontrôler, pas un moyen de créditer une seconde fois
les aciers déjà affectés à la flexion ou au cisaillement.

L'ELS de flexion du skill `ec2-flexion-simple` peut être appelé pour les
contraintes, la flèche et la fissuration de flexion. Il ne justifie pas à lui
seul la fissuration et la rotation dues à la torsion. Le chapitre fourni ne
donne pas de procédure complète chiffrée pour cet ELS : marquer cette partie
**à compléter**, avec les effets et combinaisons concernés.

## 5. Exécution reproductible

Depuis le dossier du skill :

```bash
python3 scripts/torsion_ec2.py examples/auvent-loads.json --mode auvent
python3 scripts/torsion_ec2.py examples/auvent-design.json
python3 scripts/torsion_ec2.py examples/bridge-box-design.json
python3 scripts/selftest.py
```

Le JSON refuse les unités implicites, NaN/infini, géométries impossibles,
angles hors limites, résultats V/T de cas différents et incohérences entre
matériaux ou inclinaisons. Le script ne choisit pas seul une annexe nationale.

Les exemples emploient `evidence: course_reference` pour les résultats du
skill d'effort tranchant reconstitués à partir du corrigé ; cela **ne signifie
pas qu'un skill a été invoqué par un programme**. Un calcul nouveau doit
utiliser les résultats effectivement produits selon la dépendance, avec
`evidence: skill_result` et sa traçabilité dans la note.

## 6. Restitution et intégration

Rendre une note numérotée : 1 Hypothèses et source des actions ; 2 Analyse et
signes ; 3 Section équivalente ; 4 Bielles ; 5 Cadres par paroi ; 6 Aciers
longitudinaux et cumul avec la flexion ; 7 Dispositions constructives et
épures ; 8 ELS et limites ; 9 Synthèse. Afficher formule LaTeX, substitution,
résultat et unité, besoin calculé puis aire réelle et nomenclature.

Ne jamais traduire `TORSION_ULS_CORE_OK_PENDING_FULL_DESIGN` par « poutre
conforme » : le noyau vérifie un sous-ensemble des exigences, et son JSON
conserve `complete_design_verified: false` avec les contrôles restant ouverts.

Pour CaliSigma Structural, voir [la proposition d'intégration](references/integration-poutre.md).
Ce skill est indépendant : sa création et les maquettes **ne modifient pas
l'application ni le skill d'orchestration de poutre existant**.
