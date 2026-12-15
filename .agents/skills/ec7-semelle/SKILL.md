---
name: ec7-semelle
metadata:
  version: 1.3.0
description: Vérifier portance ELU/ELS, excentrement, glissement drainé et tassement Ménard de semelles superficielles avec paramètres géotechniques interprétés.
---

## Utilisation

Lire [la méthode et les limites](references/methode.md) puis [les exemples contrôlés](references/exemples.md). La source est le guide Cerema de décembre 2015, *Eurocode 7, Application aux fondations superficielles, NF P94-261*. Les pages indiquées sont les pages imprimées, identiques aux indices du PDF fourni. Ce guide décrit les normes de première génération. Confirmer leur applicabilité au projet.

Le moteur TypeScript [geo.ts](scripts/geo.ts) est importé directement par l’application. Node.js 24 permet aussi de l’importer avec `--experimental-strip-types`. Le manifeste du projet fixe l’empreinte exacte du moteur. Les essais de non-régression sont dans `src/domain/foundation.test.ts` et le recalcul arithmétique indépendant dans `tools/check-foundation-references.py`.

## Contrat d’entrée

Base horizontale, terrain horizontal hors nappe. Étude en approche 2, situations durables/transitoires. Fondation rectangulaire sous poteau ou bande transversale de 1 m sous mur. Actions compressives déjà combinées du porteur, hors semelle et remblai. B, L, h en m, N et H en kN, M en kN·m. En filante, N et H en kN/m et M en kN·m/m. Moments uniaxiaux signés à la base, transfert de H inclus. Un moment positif déplace la résultante vers le sens +B du dessin. Aucun moment suivant le second axe.

Le moteur de portance reçoit des actions déjà combinées. Les nouvelles études de l’application reçoivent G et Q caractéristiques : [l’adaptateur de combinaisons](../../../src/domain/foundation-actions.ts) examine γG = 1 / 1,35, γQ = 0 / 1,5 et le poids semelle + remblai à 1 / 1,35 aux ELU ; aux ELS, Q présent et absent, avec ψ₂ pour le quasi-permanent. N et M du porteur conservent un coefficient commun. Chaque cas appelle le même moteur de portance ; les cas déterminants sont présentés par état limite et tous les cas figurent dans la note détaillée. Le glissement utilise une enveloppe conservative H maximal / V permanent minimal, poids inclus. Les anciennes études sans bloc actions conservent leurs trois efforts déjà combinés et leur V favorable ; le passage à G/Q est explicite et remplace leurs actions après confirmation des paramètres. La masse volumique du béton vaut 25 kN/m³. Le remblai est une charge permanente uniforme. Le moteur ajoute une seule fois ces poids, avec γG = 1,35 à l’ELU et 1 aux ELS pour la portance.

Fournir qnet en kPa, avant facteurs de résistance, après corrections de site et d’inclinaison, sans y inclure la réduction d’aire A’/A calculée séparément. Retenir une valeur minorante commune aux cas et à la géométrie étudiés. q0 est la contrainte totale après travaux à la base, en l’absence de fondation. Une contrainte admissible ne constitue pas qnet. Pour le glissement fournir V favorable concomitant total, poids inclus, et δ d’interface.

## Enchaînement

1. Valider les données et leur origine. Les paramètres équivalents et facteurs de portance doivent provenir de l’interprétation géotechnique des essais.
2. Calculer V, excentrement et A’. Contrôler les limitations propres à chaque combinaison et les précautions au-delà de B/3.
3. Vérifier V − Aq0 ≤ A’qnet/(γRv γRd,v), avec γRd,v = 1,2 pour les essais pressiométriques et pénétrométriques.
4. Vérifier le glissement drainé sans cohésion ni butée.
5. Vérifier le tassement final par Ménard avec Ec, Ed, α et une limite propre au projet, ou joindre une conclusion justifiée par une méthode géotechnique adaptée.
6. Consigner le rapport et les conclusions de stabilité générale, des autres états limites applicables, des tassements différentiels et des rotations. Pour les contrôles non applicables, préciser pourquoi. Les références déclarées ne sont pas des calculs du moteur.
7. Transmettre au skill `ec2-semelle` les géométries acceptées et les actions verticales centrées, après clôture de ces contrôles. La note détaille les substitutions par état limite et situe la résultante de la combinaison la plus excentrée.

## Limites de l’adaptateur

L’application ne déduit ni p*le, ni qce, ni kp/kc à partir de sondages bruts. En mode pressiomètre/pénétromètre elle calcule seulement leur produit, pour le cas vertical centré et sans talus. Les modes avec efforts horizontaux exigent qnet déjà corrigé. La limitation d’excentrement est traitée suivant les tableaux 8 et 9, avec arrêt au-delà de e = B/3 car les précautions et tolérances complémentaires ne sont pas modélisées. Les ELS fréquents ne disposent pas d’une ligne dédiée. Le glissement non drainé, la stabilité générale, les interactions, les déplacements différentiels, la nappe, le séisme et les situations accidentelles demandent une étude complémentaire.
