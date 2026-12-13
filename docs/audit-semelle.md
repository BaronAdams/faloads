# Relecture des semelles EC7 et EC2

Relecture du 13 décembre 2026 des deux skills ajoutés au commit 1f7af68, de leurs exemples et de leur utilisation dans l’application. Les équations des pages utilisées ont été consultées dans les PDF, puis recalculées avec un script Python indépendant des moteurs TypeScript.

## Corrections issues de la relecture

- Le premier moteur imposait e ≤ B/6 à toutes les combinaisons. Cela rejetait certains cas admissibles. Il applique maintenant les limitations d’aire efficace des tableaux 8 et 9 du Cerema et signale le domaine spécial au-delà de e = B/3.
- Les ancrages restaient uniquement mentionnés parmi les vérifications ouvertes. Le critère suffisant d’ancrage droit de Paillé est maintenant calculé, en déduisant l’enrobage d’extrémité. Les crosses restent à justifier lorsque le critère échoue.
- L’hypothèse z = 0,9d ne disposait pas de contrôle du domaine de compression. Un contrôle du bloc rectangulaire et du taux maximal d’armatures a été ajouté.
- Le support de coulage est explicitement choisi. Les minima de 40 mm sur béton de propreté et 75 mm sur sol sont contrôlés, sans se substituer au choix d’enrobage de durabilité.
- Les entrées non finies ou incohérentes sont refusées, y compris dans les moteurs des skills. Un import détaillé Semelle marqué BAEL ne peut plus être interprété comme un calcul EC2.
- La note détaillée comprend maintenant les substitutions numériques de traction, les ancrages, les équations de résistance au cisaillement et les dimensions du contour critique.

## Comparaisons aux ouvrages

Le recalcul indépendant `python3 tools/check-foundation-references.py` reproduit les tableaux Cerema 35 et 41 en portance, 36 et 51 en tassement, et Paillé pp.640–641 pour la traction, le contour de poinçonnement et l’ancrage. Les calculs reprennent les données et arrondis publiés. Les tests TypeScript confrontent ensuite les moteurs à ces valeurs.

Le livre de Paillé adopte 470 MPa pour l’acier avec écrouissage, contre 434,783 MPa sans écrouissage dans l’application. Le contrôle publié de poinçonnement utilise β = 1,15, contre β = 1 pour le centrage exact du moteur. Le terme vmin est également calculé. Ces différences sont chiffrées dans les références du skill et couvertes par les tests.

Les références documentent les incohérences de transcription repérées dans les ouvrages, notamment le périmètre 5,227 m de Paillé et la répétition de la formule sc à la place de sd dans le paragraphe homogène du Cerema p.50. Les empreintes des deux PDF fournis sont enregistrées dans le manifeste. Les PDF sources ne sont pas redistribués.

## Exemple exportable

`tools/fixtures/foundation-example.json` fixe un exemple pédagogique sans site réel. Semelle carrée 2,40 m, hauteur 0,45 m, poteau 0,40 m, béton C25/30, HA16 et enrobage de 50 mm sur béton de propreté. Les actions du porteur sont 700/500/400 kN à l’ELU/ELS caractéristique/ELS quasi-permanent. Le calcul ajoute le poids propre et 10 kPa de remblai. qnet = 800 kPa et q0 = 18 kPa sont des paramètres illustratifs.

Les actions géotechniques totales sont 865,24, 622,40 et 522,40 kN. La résistance totale vaut 2846,537 kN à l’ELU et 1773,245 kN aux ELS. Le tassement Ménard est de 2,078 mm pour les modules de 15 MPa et α = 0,5 de l’exemple. Les tractions des deux nappes valent 464,451 et 484,215 kN. La proposition de 11 HA16 par direction satisfait les contrôles numériques implémentés. Les longueurs d’ancrage droit sont 0,312 et 0,325 m pour 0,480 m disponibles.

`tools/verify-foundation-production.mjs` remplit cet exemple dans le build distribué, interdit les requêtes externes, applique la CSP Tauri, vérifie les résultats sur 1440 et 390 px, exporte la note par le bouton de l’application et contrôle la sauvegarde ainsi que la péremption après modification. Il écrit le PDF, le JSON et les captures dans un dossier de travail. Le workflow de vérification exécute cette procédure.

## Limites maintenues

Les essais bruts, les profils de sol, les facteurs kp/kc, les corrections d’inclinaison et de talus et les modules équivalents doivent être interprétés séparément. Le BA excentré, les semelles de rive, les encuvements, les crosses, les attentes, les recouvrements, les vérifications détaillées des ELS et la rigidité globale restent hors du moteur actuel. Un contour de poinçonnement interrompu par un bord donne un avertissement explicite. Les contrôles calculés ne constituent pas une conformité globale.

Les parcours de rendu sont réalisés dans Chromium avec des tailles desktop/mobile et la CSP Tauri. Ils ne remplacent pas un essai physique sur Windows, macOS, Android ou iOS.

## Résultats de vérification

Les 235 tests TypeScript passent, ainsi que les comparaisons arithmétiques indépendantes et le contrôle d’intégrité des 13 skills. Le build de production passe. L’exemple et sa note ont été exécutés sur le bundle hors ligne avec la CSP Tauri, à 1440 et 390 px. La note a été relue sur ses cinq pages rendues. Un [exemplaire PDF et son dossier JSON](semelle-exemple/README.md) sont conservés pour fournir un lien reproductible.

## Complément sur la note et la clôture géotechnique

La note révisée suit l’ordre du chapitre 7 du Cerema. Elle détaille les actions, les aires efficaces, les coefficients de portance, le glissement et les contributions au tassement Ménard. Les paramètres interprétés sont identifiés dans le calcul. Le BA reste suspendu tant qu’un contrôle requis est défavorable ou qu’une justification manque. La stabilité du site et les déplacements différentiels sont consignés par référence à l’étude géotechnique.

La [version révisée de l’exemple S1](semelle-exemple/README.md) utilise les mêmes dimensions et une pression limite nette équivalente pédagogique de 1000 kPa avec kp = 0,80. Les références externes de cet exemple décrivent les hypothèses du cas fictif. La vue en plan repère l’excentrement signé et le plan A4 portrait reprend le cadre et le cartouche des autres plans de ferraillage.
