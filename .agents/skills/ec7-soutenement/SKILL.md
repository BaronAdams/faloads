---
name: ec7-soutenement
metadata:
  version: 1.1.0
description: Établir les actions, combinaisons, excentrements, portance, glissement et tassement de murs poids, en T, en L et à contreforts selon le Cerema NF P94-281 de mai 2017.
---

## Sources à lire

Lire [méthode, domaine et conventions](references/methode.md) et [exemples et errata](references/exemples.md). Sources utilisateur, sans reprise des ouvrages complets dans le dépôt.

- Cerema, *Eurocode 7 — Application aux murs (NF P94-281)*, mai 2017, 176 pages PDF. Les pages imprimées correspondent au numéro PDF moins 2. SHA-256 `3fa3b5fa729525ece7f611a3d65ef617e277db04d4949cf3792fb9a5dc6cc462`.
- ADETS, *Chapitre 5 — Les murs de soutènement*, édition du PDF de mai 2015, 58 pages. SHA-256 `babc1835f1aee4ec1c22a2e3ec8e3c2c9813e0b91be88c272098a1c6b7efaa4d`.

## Contrat et dépendances

Le moteur [retaining_geo.py](scripts/retaining_geo.py) est la source du calcul livré dans l’application. Unités m, kN/m, kN·m/m, kPa et degrés. Ménard emploie les modules en MPa et fournit des mm. La méthode fait appel à `ec7-semelle` pour les références Ménard et l’interprétation des sondages, avec les coefficients spécifiques aux **murs**.

La base est horizontale. Le remblai est homogène, frottant, drainé et hors nappe. Le talus amont est rectiligne infini, 0 ≤ β < φ. Les surcharges G et Q sont verticales, uniformes et infinies, définies sur la projection horizontale. L’état actif exige une mobilité du mur compatible. Les murs bloqués, charges ponctuelles ou en bande, nappes et écoulements, séisme, chocs, bêches et talus aval requièrent des extensions de méthode. La saisie d’une nappe suspend la décision géotechnique intégrée.

## Procédure

1. Définir le bloc monolithique et le plan fictif vertical au bord du talon. Vérifier cotes, longueurs et domaine du sol. Documenter la stratigraphie et les valeurs équivalentes interprétées.
2. Déterminer les poids, leurs centres de gravité et les poussées de Coulomb. Distinguer cet écran de la face réelle employée en BA.
3. Combiner les sources permanentes indépendantes avec γG = 1 ou 1,35, en conservant un facteur commun à tous les effets d’une même source. Examiner Q absent ou à 1,5 Q. Ajouter les ELS caractéristique et quasi-permanent avec ψ₂ saisi.
4. Vérifier V > 0, ie = 1 − 2|e|/B ≥ 1/15 à l’ELU et ≥ 1/2 aux ELS, puis la portance nette. Le seuil conservateur |e| ≤ B/3 exige un complément de justification s’il est dépassé.
5. Vérifier le glissement drainé, sans cohésion ni butée. La résistance Rh,d vaut V tan δa /(1,1 × 0,9).
6. Vérifier le tassement Ménard avec la largeur efficace QP ou renseigner une justification externe. Stabilité générale en approche 3, mouvements différentiels et rotations font l’objet de conclusions géotechniques identifiées.
7. Fournir la décision préalable au BA à `ec2-soutenement`, avec toutes les combinaisons et la réaction de contact.

## Vigilances

qnet doit déjà inclure les réductions d’inclinaison et de site de **toutes** les combinaisons, selon l’étude de sol. Le moteur ne déduit pas automatiquement qnet des couches. γR,d,v = 1 pour les méthodes in situ et 1,7 pour une résistance drainée issue des paramètres de cisaillement. Les coefficients bâtiment 1,2 / 2,0 de `ec7-semelle` ne sont pas transposés. Les références externes ne sont pas des calculs effectués par le moteur. Aucun dépassement n’est accepté sur une valeur arrondie.

## Décomposition mécanique et bêche

Le résultat contient les poids et poussées individuels, avec repère, groupe de combinaison, coordonnées x/z et torseur caractéristique. Leur somme reproduit exactement les groupes V/H/M. La représentation simultanée des distributions et des résultantes n’ajoute pas une deuxième action.

Le diagnostic de bêche examine tous les ELU : Rcompl,req = max(0, |Hd| − Rh,d). Un résultat nul conclut seulement à l’absence de nécessité d’une bêche au titre du glissement. Un déficit impose une résistance complémentaire (bêche à étudier ou modification de fondation), sans crédit automatique de butée. Une bêche requiert le plan de rupture incliné de NF EN 1997-1 §9.3.1(8) et une justification spécifique de la mobilisation et pérennité du terrain. Voir Cerema p.58, ADETS pp.6 et 26.
