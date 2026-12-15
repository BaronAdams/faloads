# Semelle de fondation

Le projet Semelle des nouvelles études utilise les moteurs TypeScript de [géotechnique](../.agents/skills/ec7-semelle/SKILL.md) et de [béton armé](../.agents/skills/ec2-semelle/SKILL.md). Les deux moteurs sont inclus au build Vite et utilisables hors ligne. Les études sans bloc `foundation` gardent leur estimation initiale sur contrainte admissible. Créer une nouvelle étude pour utiliser les deux moteurs.

## Saisie

Le workspace ouvre sur un schéma que vous pouvez zoomer et déplacer. Le ruban donne accès aux paramètres, au calcul et aux résultats. Les paramètres s’ouvrent dans une boîte de dialogue centrée sur desktop ou dans un panneau en bas sur mobile. Appliquer enregistre les changements et demande un nouveau calcul. Annuler conserve les données appliquées. Les résultats s’ouvrent à droite sur desktop ou en bas sur mobile, avec les catégories Géotechnique, Ferraillage BA et Contrôles Béton Armé. Les tableaux présentent l’essentiel ; les détails s’ouvrent à la demande selon la même convention que Poutre BA.

Dans la vue Structure, choisissez la combinaison de charges et la coupe. La vue Terrain montre la stratigraphie saisie. La vue Armatures reprend le détail calculé lorsque les contrôles géotechniques et BA le permettent.

1. Choisir, sur les figures, une semelle rectangulaire isolée ou une bande de 1 m de semelle filante. La direction B est perpendiculaire au mur. Un changement de type remet les efforts et les paramètres de résistance à zéro. Compléter les cotes en mètres.
2. Saisir G et Q caractéristiques du porteur en kN ou kN/m, ainsi que ψ₂. Les combinaisons ELU et ELS sont générées automatiquement, y compris l’absence de Q et les effets favorables/défavorables de G et des poids propres. Les poids de semelle et remblai ne sont ajoutés qu’une fois. Les moments signés MG/MQ et efforts horizontaux HG/HQ sont disponibles pour la géotechnique seule. Une figure situe la résultante e = M/V. Le glissement utilise l’enveloppe conservative H maximal et V permanent minimal, poids inclus. Les anciennes études conservent leurs efforts déjà combinés ; « Passer à la saisie G / Q » remplace explicitement ces actions après application des paramètres.
3. Renseigner q₀ après travaux sans fondation et qnet avant facteurs de résistance. Retenir une valeur minorante commune issue du rapport de sol et intégrant les effets d’inclinaison et de site. En compression centrée sur terrain horizontal, on peut saisir les paramètres équivalents pressiométriques ou pénétrométriques et le facteur de portance correspondant. La largeur proposée concerne la portance seule, à longueur constante. Confirmer à nouveau les paramètres avec le géotechnicien en cas de changement de dimensions.
4. Pour estimer le tassement final, choisir Ménard. Fournir des modules équivalents représentatifs de la base étudiée, le coefficient rhéologique, la contrainte effective avant travaux et le seuil du projet. Pour une filante, la longueur réelle intervient uniquement dans les coefficients de forme. Une confirmation de justification externe favorable peut être cochée à la place. Confirmer de même la stabilité générale et les autres états limites du site, les tassements différentiels et les rotations. Une référence courte de rapport/page peut être ajoutée facultativement ; aucune phrase entière n’est demandée. Ces confirmations restent déclaratives.
5. Choisir le support de coulage, la classe de béton, le diamètre, l’enrobage et le granulat puis calculer. Le BA est suspendu si un contrôle géotechnique est défavorable, en dehors du domaine ou sans justification. Une modification des dimensions, des actions ou de la résistance du sol efface les conclusions externes à reconfirmer. La note détaille chaque contrôle et joint, après validation des contrôles calculés, une planche A4 paysage avec cartouche. Le plan montre les nappes, les coupes, les longueurs développées et les éventuels crochets vérifiés.

## Terrain et sondages

Saisir les couches dans l’ordre, avec leur épaisseur, leur nature, leur poids volumique et les valeurs représentatives des essais. La note affiche les intervalles et la référence de chaque essai. La coupe rapprochée représente la semelle enfouie, son épaisseur et la profondeur D de sa base ; le profil complet reste visible à côté. Les deux échelles de profondeur sont indiquées et les largeurs sont schématiques. La couche située sous la base est repérée ; une assise hors du profil renseigné est signalée. Ce repérage ne remplace pas l’interprétation géotechnique. Les paramètres équivalents et les facteurs de calcul sont renseignés séparément après interprétation du sondage. Les notes complètes donnent les opérandes numériques de chaque comparaison calculée. Voir [l’exemple S2](semelle-exemple/README.md).

## Lecture

Le calcul BA exige des charges verticales centrées et une réaction uniforme. Les valeurs des aciers correspondent à la largeur complète de la semelle isolée ou à un mètre de filante. La nappe B est la plus basse. Pour un poteau, le contrôle de poinçonnement signale les contours interrompus par les bords. Les aciers affichés en présence d’un dépassement sont à revoir.

La note vérifie l’ancrage droit dans chaque sens. Si celui-ci est insuffisant, le module vérifie les crochets à 90° d’une semelle isolée, avec longueur développée, mandrin, passage entre les barres perpendiculaires et enrobage. La planche indique la forme retenue et les dimensions des crochets. Pour une filante qui nécessite des crochets, justifier le détail avec les armatures longitudinales. Justifier également les hypothèses de rigidité, les armatures de répartition et d’attente, les ELS et les autres contrôles ouverts avant exécution.

## Vérifications reproductibles

Les tests dans `src/domain/foundation.test.ts` reprennent les tableaux 36, 38 et 41 du guide Cerema de décembre 2015 et la traction de l’exemple de Paillé de 2013, pages 640–641. Les coefficients et les limites sont décrits dans les deux skills. Les ouvrages ne sont pas intégrés au dépôt.

- `python3 tools/verify-project-skills.py`
- `python3 tools/check-foundation-references.py`
- `node tools/verify-foundation-production.mjs` après le build
- `npx vitest run src/domain/foundation.test.ts src/domain/report.test.ts`
- `npx playwright test e2e/foundation.spec.ts` avec les polices de test préparées.
