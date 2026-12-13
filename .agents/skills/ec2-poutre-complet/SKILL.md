---
name: "ec2-poutre-complet"
description: Dimensionnement complet d'une poutre en béton armé (isostatique ou continue) selon l'Eurocode 2 — de l'analyse structurale (méthode des 3 moments avec redistribution, ou méthode plastique/théorème statique) jusqu'au ferraillage en flexion et à l'arrêt des barres. Utiliser ce skill dès que l'utilisateur demande de dimensionner une poutre continue béton armé, de calculer les moments sur appuis d'une poutre à plusieurs travées à l'EC2, de comparer analyse élastique et plastique d'une poutre BA, ou de traiter l'arrêt des barres / l'ancrage sur une poutre. Ne couvre PAS la méthode de Caquot ni la méthode forfaitaire (BAEL) — hors périmètre volontairement.
---

# EC2 — Poutre béton armé complète (isostatique ou continue)

## Objectif

Ce skill couvre la chaîne complète de dimensionnement d'une poutre en béton armé selon l'Eurocode 2 :

1. Analyse structurale (moments fléchissants et efforts tranchants) — isostatique ou continue
2. Enveloppe des moments (max en travée, max sur appuis)
3. Ferraillage en flexion de chaque section critique (délégué au skill `ec2-flexion-simple` — ne pas dupliquer sa logique de calcul, l'appeler directement)
4. Arrêt des barres longitudinales et longueurs d'ancrage — épure complète (types I/II, groupes de barres)
5. Armatures transversales (effort tranchant) et leur répartition le long de la poutre — épure

**Dépendances** : ce skill s'appuie sur `ec2-flexion-simple` pour l'étape 3 et sur `ec2-effort-tranchant` pour l'étape 5 (calcul ponctuel de $A_{sw}/s$, décalage $a_1$, vérifications d'about). Si l'un des deux n'est pas disponible dans l'environnement, le signaler à l'utilisateur avant de commencer plutôt que d'improviser une logique parallèle.

Périmètre volontairement exclu : la méthode de Caquot et la méthode forfaitaire (BAEL) pour l'analyse structurale ne sont pas traitées — seules les méthodes propres à l'EC2 (analyse élastique linéaire §5.4/5.5, analyse plastique §5.6) sont utilisées, car ce sont les seules qui permettent de justifier un dimensionnement aujourd'hui. (La méthode de Caquot pour la répartition des *armatures d'âme*, elle, est une méthode EC2 à part entière — cf. `ec2-effort-tranchant` §6 — et n'a rien à voir avec la méthode de Caquot pour l'analyse structurale d'une poutre continue, exclue ci-dessus : ne pas confondre les deux.)

## Quand utiliser ce skill

- L'utilisateur demande le dimensionnement d'une poutre BA continue (plusieurs travées) ou isostatique
- Il demande les moments sur appuis d'une poutre continue selon l'EC2
- Il veut comparer analyse élastique et analyse plastique
- Il veut l'arrêt des barres longitudinales / les longueurs d'ancrage d'une poutre
- Il veut la répartition des armatures transversales (cadres/étriers) le long d'une poutre — épure complète, pas juste une section
- Il donne déjà un moment de calcul M_Ed ou un effort tranchant V_Ed pour UNE section isolée → ce n'est pas ce skill, rediriger vers `ec2-flexion-simple` ou `ec2-effort-tranchant` directement

## Collecte des données (élicitation)

Utiliser une forme interactive (module elicitation du Visualizer, comme dans `ec2-flexion-simple`) pour recueillir :

- **Type de poutre** : isostatique (1 travée) ou continue (n travées)
- **Géométrie** : portées entre nus $l_n$ par travée, largeurs des appuis $t_i$, hauteur $h$, largeur $b_w$, enrobage $c$
- **Conditions d'appui** : appuis simples aux extrémités, ou encastrement (voir §12.2.3 — travée fictive)
- **Charges** : $G$ et $Q$ (uniformément réparties par défaut ; signaler si charges ponctuelles — hors périmètre V1, le prévenir)
- **Matériaux** : $f_{ck}$, classe d'acier (A, B ou C), $f_{yk}$
- **Méthode(s) d'analyse souhaitée(s)** : élastique seule, plastique seule, ou les deux (comparaison) — par défaut proposer les deux comme dans le cas de référence
- **Diagramme béton en flexion** : bloc rectangulaire simplifié fixe ($\lambda=0{,}8$, soit $C_{dg}=0{,}4$ et $R_{emp}=0{,}8$) — cohérent avec `ec2-flexion-simple`, ne pas redemander à l'utilisateur sauf s'il précise vouloir le parabole-rectangle
- **Répartition des armatures transversales, cas simple uniquement** (section constante, charges réparties) : Caquot (par défaut, plus rapide) ou épure directe (plus économique, ~10 % d'acier en moins, cf. `references/repartition-armatures-transversales.md` §6) — ne poser la question que si ce cas s'applique ; le cas général (charges concentrées/hauteur variable) n'a qu'une seule méthode, pas de choix à proposer
- **Poutre solidaire de ses appuis** (construction monolithique, poteaux/voiles coulés avec la poutre) ou appuis simples (posée sur voile/maçonnerie) ? Détermine si les vérifications complémentaires de `references/analyse-structurale.md` §5 (moment minimal au nu d'appui, aciers chapeau) s'appliquent — dans le doute, poser la question plutôt que supposer (les deux cas de référence validés precisent explicitement que ce n'est *pas* le cas pour eux, donc ne pas l'assumer par défaut)

## Étape 1 — Longueur effective à prendre en compte

Pour chaque travée (voir §6.6.2) :

$$l_{eff} = l_n + a_1 + a_2 \qquad a_i = \min\left[\tfrac{1}{2}t_i \; ; \; \tfrac{1}{2}h\right]$$

Les portées de rive ne sont pas modifiées par une longueur fictive (contrairement à Caquot, hors périmètre ici).

## Étape 2 — Analyse structurale

### Cas isostatique (1 travée)

Formules directes, charge uniformément répartie $p$ sur une travée de longueur $L$ :

$$M(x) = \tfrac{1}{2}p\,x(L-x) \qquad M_{max} = \tfrac{1}{8}pL^2 \text{ en } x=L/2$$

Combiner les cas de charge ELU : $p_1 = 1{,}35G+1{,}5Q$ (poids propre + exploitation).

### Cas continue — analyse élastique (méthode des 3 moments, §5.4)

Voir `references/analyse-structurale.md` pour le détail complet. Résumé du processus :

1. **Travées toutes égales et entièrement chargées** (pas de cas alterné à étudier) : utiliser le raccourci $M_{appui}=p_ul_{eff}^2/12$, $M_{travée}=p_ul_{eff}^2/24$ plutôt que le système matriciel — beaucoup plus rapide, vérifié sur l'Application n°1 de référence. Sinon (portées différentes, ou cas de charge alternés nécessaires), passer par le système complet ci-dessous.
2. **Cas de charge** (méthode générale) : $n+1$ cas pour $n$ travées — travées paires, travées impaires, puis une combinaison par appui intermédiaire (deux travées adjacentes chargées). Charge sur travée non chargée = $1{,}35G$ seul ; sur travée chargée = $1{,}35G+1{,}5Q$.
3. Pour chaque cas, résoudre le système tridiagonal des 3 moments (matrice $L$, inconnues $M_i$ sur appuis intermédiaires, $M_1=M_{n+1}=0$ si appuis simples aux extrémités — sinon transformer l'encastrement en travée fictive, §12.2.3).
4. **Écrêtage** (§9.2.1.2, toujours à appliquer, tous appuis) : $\Delta M_{Ed}=F_{Ed,sup}\cdot t/8$ — réduit le moment théorique compte tenu de la largeur réelle de l'appui, cf. `references/analyse-structurale.md`. Ne pas sauter cette étape.
5. **Redistribution (§5.5)**, sur option — appliquée seulement sur les cas donnant les moments d'appui maximaux (jamais sur les cas donnant les moments de travée maximaux), et plafonnée pour ne pas faire dépasser en travée le moment max obtenu par les cas de travées chargées. Utiliser la formule fermée validée de `references/analyse-structurale.md` (spécifique à $C_{dg}=0{,}4$/$R_{emp}=0{,}8$) — ne pas résoudre numériquement, la formule fermée est plus directe et déjà vérifiée.
6. **Moment en travée** à partir du moment isostatique de référence $\mu_0=\tfrac12 p\,x(L-x)$ et des moments d'appuis gauche/droite (déjà écrêtés).
7. Compiler l'enveloppe (max/min par travée et par appui, sur tous les cas).
8. Si la poutre est solidaire de ses appuis (réponse à l'élicitation) : appliquer les vérifications de `references/analyse-structurale.md` §5 (moment minimal au nu d'appui, aciers chapeau) — sinon les ignorer explicitement.

### Cas continue — analyse plastique (théorème statique, §5.6)

Voir `references/analyse-structurale.md`. Vérifier d'abord que l'analyse plastique est autorisée (classe d'acier B/C, $x/d_1$ dans la plage admissible, ratio moment travée/appui). **Travées toutes égales** : utiliser le raccourci $M_{appui}=M_{travée}=0{,}5\,M_{Ed0}$ (satisfait trivialement la condition de ratio) plutôt que de résoudre le mécanisme complet. **Portées inégales** : résoudre le moment plastique limite $M_{pl}$ par mécanisme (appui intermédiaire + travée adjacente), en généralisant le système à 4 équations/4 inconnues du document à $n$ travées.

### Comparaison

Si les deux méthodes sont demandées, présenter les deux enveloppes côte à côte (comme le tableau 12.7 du document de référence) et signaler à l'utilisateur si la méthode plastique conduit à une augmentation significative d'acier — dans ce cas, recommander l'analyse élastique comme référence de dimensionnement, sauf préférence contraire de l'utilisateur.

## Étape 3 — Ferraillage en flexion

Pour **chaque section critique** de l'enveloppe (moment max en travée par travée, moment max sur chaque appui) : utiliser le skill `ec2-flexion-simple` avec le $M_{Ed}$ correspondant, la géométrie ($b_w$, $d_1$) et les matériaux déjà collectés — ne pas redemander les données déjà connues, ne pas redupliquer la logique de calcul de $\mu_u$/$\alpha_u$/$A_s$.

## Étape 4 — Arrêt des barres longitudinales et ancrages (§8.4, §9.2.1.3, épure complète)

Voir `references/arret-barres.md`. Pour chaque travée dimensionnée, dans l'ordre :

1. Décalage $a_1$ de la courbe enveloppe des moments (vers l'extérieur) — obtenu auprès de `ec2-effort-tranchant` §8 (dépend de la méthode d'inclinaison des bielles choisie pour l'étape 5 ; ne pas le recalculer indépendamment)
2. Moment résistant de chaque groupe/lit d'armature $\overline{M_i}$
3. **Épure d'arrêt** : quand plus de deux groupes de barres sont arrêtés successivement, ne pas se limiter à une intersection isolée — construire l'épure complète (diagramme de type I ou II selon la distance entre points d'arrêt) pour optimiser les longueurs, cf. `references/arret-barres.md` §5-6
4. Longueur d'ancrage de référence $l_{b,rqd}$ puis de calcul $l_{bd}$ (coefficients $\alpha_1$ à $\alpha_5$)
5. **Acier minimal à conserver sur chaque appui** (rive ET intermédiaire) : vérifier $A_s \geq (V_{Ed}\,a_1/z + N_{Ed} + M_{Ed}/z)/f_{yd}$ à chaque appui — sur appui de rive $M_{Ed}=0$, sur appui intermédiaire $M_{Ed}$ = moment concomitant (déjà connu de l'étape 2, ne pas le redemander) ; cf. `references/arret-barres.md` §7
6. Longueur totale de chaque lit de barres

## Étape 5 — Armatures transversales (effort tranchant) et leur répartition

Voir `references/repartition-armatures-transversales.md`. Pour chaque travée :

1. Identifier les sections critiques : voisinage de chaque appui (rive et intermédiaire), et de part et d'autre de toute charge concentrée
2. Pour chaque section critique, appeler `ec2-effort-tranchant` avec le $V_{Ed}$ correspondant (déjà connu de l'analyse structurale, étape 2 — ne pas le redemander) pour obtenir $A_{sw}/s$, la nécessité d'armatures, et le décalage $a_1$ — ne pas redupliquer sa logique de calcul
3. **Répartition le long de la poutre** :
   - Poutre à section constante, charges uniquement réparties : deux méthodes valides — Caquot (`ec2-effort-tranchant` §6, par défaut) ou l'épure directe économique (`references/repartition-armatures-transversales.md` §6, ~10 % d'acier en moins) selon le choix fait à l'élicitation. Ne jamais mélanger les deux dans une même travée.
   - Poutre avec charge(s) concentrée(s) et/ou hauteur variable : appliquer la méthode générale de `references/repartition-armatures-transversales.md` §1-5 (courbe enveloppe $s(x)$, discrétisation par paliers croissants bornés par $\bar s$) — ni Caquot ni l'épure directe économique ne s'appliquent à ce cas
4. Barres relevées (`ec2-effort-tranchant` §7) uniquement si demandées ou si le tracé longitudinal s'y prête

## Format de sortie

Note de calcul structurée avec formules LaTeX et applications numériques pas à pas, cohérente avec le format déjà utilisé par `ec2-flexion-simple` et `ec2-effort-tranchant` :
- Hypothèses et données d'entrée
- Analyse structurale (méthode(s) choisie(s), cas de charge, écrêtage sur appui, enveloppe des moments et des efforts tranchants, vérifications monolithique/chapeaux si applicable)
- Ferraillage en flexion par section
- Arrêt des barres longitudinales (épure)
- Armatures transversales et leur répartition (épure)

## Validation

4 cas de test de référence (avec résultats attendus, issus d'un corrigé publié pour le cas continu, les armatures transversales et l'analyse structurale, et d'un calcul indépendant pour le cas isostatique) sont disponibles dans `references/test-cases.md` — à rejouer après toute modification de ce skill, avant tout usage réel. L'épure directe économique (`repartition-armatures-transversales.md` §6) est validée par le cas n°3 ; Caquot y est comparé mais reconstruit par une méthode équivalente faute de forme fermée fiable — traiter les comptages Caquot exacts avec un peu plus de prudence que ceux de l'épure directe. Le cas n°4 valide l'écrêtage, le raccourci travées égales (élastique et plastique) et la formule fermée de $\delta$.

**Non encore validés numériquement** (ajoutés à partir de *Pratique de l'Eurocode 2*, chapitre 10, sans exemple corrigé disponible pour ces points précis à ce stade) : l'épure d'arrêt multi-groupes (diagrammes type I/II), le contrôle d'acier minimal sur appui intermédiaire, et la méthode générale de répartition des armatures transversales (charges concentrées/hauteur variable). Traiter ces trois points avec prudence tant qu'un cas de test chiffré ne les a pas confirmés — le signaler à l'utilisateur si le résultat dépend fortement de l'un d'eux.
