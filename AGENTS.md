# CaliSigma Structural — continuité du projet

## Contexte à lire

- `README.md`, `PRODUCT.md`, `DESIGN.md` : application, utilisateurs et règles de design existantes.
- `docs/reprendre-projet.md` : état de reprise, vérifications et limites connues.
- `.agents/skills/README.md` puis seulement les skills pertinents. Le snapshot et ses dépendances sont dans `.agents/skills/versions.lock.json`.

Le produit actif utilise React/Vite, TypeScript, shadcn/ui et Tauri 2. Flutter est une référence archivée, pas le produit à reconstruire. `main` est la branche de référence. Vérifier les modifications existantes et l’état distant avant de publier. Pas de réinitialisation destructive, suppression de branche ou push forcé sans demande explicite.

## Préférences de travail

- Répondre en français. Mode économe en données : texte et liens ; pas d’images, vidéos, gros fichiers ou aperçus interactifs affichés automatiquement. Ne pas ouvrir un bureau distant pour une tâche textuelle. Charger les ressources visuelles des skills seulement si nécessaire à une tâche autorisée.
- Ne pas recopier l’historique du chat ni lancer tous les builds pour une simple question. Adapter les vérifications aux fichiers et comportements modifiés.
- Conserver les polices DM Sans / JetBrains Mono, le nom CaliSigma Structural et les icônes de projets approuvées, sauf demande contraire. Impeccable sert aux tâches UI/UX ; une sauvegarde de fichiers n’appelle pas une refonte.
- Conserver le ruban compact à hauteur fixe, les comportements desktop/mobile, les validations des formulaires, l’enregistrement automatique et la péremption des résultats après modification des données. Respecter les conventions de saisie et les unités déjà indiquées dans chaque projet.
- Les notes utilisent Arial pour le texte et LaTeX pour les expressions mathématiques. Conserver numérotation, unités, footer horodaté/paginé et choix des étapes du rapport.

## Calculs et skills

Ne pas changer une formule lors d’une simple opération d’archivage. Lire les hypothèses, unités, errata et dépendances du skill avant une modification numérique. Distinguer méthode de référence, moteur du skill et adaptateur de l’application. Ne pas mélanger silencieusement BAEL et EC2, éditions ou annexes nationales, ni déclarer calculée une vérification hors périmètre.

Les diamètres, granulats et enrobages sont en mm, les aciers en cm² (ou cm²/m pour les voiles), les espacements en cm, et d/z en m dans les résultats BA. Les anciennes sections/catalogues peuvent conserver leurs unités explicites : ne pas convertir un champ sans migrer ses données et ses tests.

Après modification d’un skill, contrôler `python3 tools/verify-project-skills.py` ; actualiser le manifeste par `--update` uniquement après une modification volontaire et relue. Maintenir la cohérence avec les moteurs embarqués, sans les régénérer à partir d’une version différente par inadvertance. Ne pas installer ou mettre à jour les outils de design/hook en arrière-plan pour lire ce dépôt.
