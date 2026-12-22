# Poteau BA et formulaires communs

Mode Operate, correction du système existant, sans nouvelle identité.

THESIS : saisir une géométrie, des charges et une sélection de diamètres sans ambiguïté ni déplacement des champs.
OWN-WORLD : ruban compact, dialogs desktop/sheets mobile, DM Sans et JetBrains Mono conservés.
STORY : Géométrie avec section type et liaisons illustrées ; Matériaux avec durabilité ; Actions illustrées et excentricités ; Armatures avec diamètres autorisés ; cartouche dans la préparation des exports.
FIRST VIEWPORT : labels b et l visibles dans le ruban ; icône géométrie dédiée ; erreurs en tooltip ancré sous l’input ; une seule zone de défilement vertical par panneau.
FORM : seed: none (pinned). Monde épinglé par « Conserve les polices, les icônes approuvées, les conventions desktop/mobile » ; premier viewport fixé par « cache les labels des inputs b et L » et « mets un tooltip […] en bas de l’input ». Schémas géométriques vectoriels fonctionnels, pas d’image décorative.
FINISH : captures réelles desktop/mobile, contrôles de saisie, scrolls, calculs, PDF et revue fraîche. Pas de modification de DESIGN.md hors règles devenues obsolètes. Les contraintes EC2 de l’arrêt au niveau 1 restent actives.


## Vérification de la révision

- 316 tests TypeScript (38 fichiers), 96 tests Python et références indépendantes passent ; auto-test Poteau : 39 vérifications sans écart.
- `npm run check`, `npm run build`, intégrité des 16 skills / 196 fichiers et `git diff --check` passent.
- Parcours desktop/mobile : section type persistante, tooltip sans déplacement relatif des champs, liaisons et console cohérentes, expositions, diamètres autorisés, cartouche avant/après calcul et génération PDF réelle. Les champs de lecture des efforts partagent le même tooltip.
- Absence de scroll vertical imbriqué vérifiée dans les paramètres Poteau, Poutre, Voile et Semelle. Les parcours bâtiment, bibliothèque de sections et voiles avec raidisseurs passent.
- Quatre types de notes exportés depuis le paquet construit hors réseau avec CSP Tauri ; audit voiles à un et trois raidisseurs réussi avec les nouvelles paires de feuilles.
- Captures 1440 × 1000 et 390 × 844, dont forces en thèmes clair/sombre. Le ruban desktop natif est simulé dans le navigateur ; aucun essai matériel Windows n'est revendiqué.
- Les captures et les polices privées de test restent hors versionnement. Aucun changement de police distribuée.

## Revue de finition

Revue fraîche Impeccable : `fix` initial (contrat FORM, tooltip recouvrant les actions sur mobile, labels SVG trop petits). Corrections groupées : contrat `seed: none (pinned)` cité, défilement du seul corps pour loger le tooltip sans couvrir le footer, valeurs de longueur en HTML et vues de charges empilées sur mobile. Après recapture dans les deux tailles et thèmes, verdict `ship` sur ces trois corrections scorées. Ce verdict ne constitue ni une revue exhaustive supplémentaire de l'application ni une certification des calculs.
