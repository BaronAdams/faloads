# Plans de ferraillage harmonisés

Exemples produits par les générateurs réels de l’application. Chaque PDF comprend
la feuille de dessins/prescriptions et la feuille de nomenclature. Les variantes
complexes peuvent nécessiter une paire supplémentaire, sans supprimer de pièces.

- [Poutre](poutre.pdf)
- [Poteau](poteau.pdf)
- [Semelle isolée](semelle.pdf)
- [Voile avec raidisseurs en U](voile-u.pdf)
- [Chaînage](chainage.pdf)

Les modèles JSON associés reproduisent les paramètres et les hypothèses de ces
exemples. Lancer `node tools/verify-standard-plans.mjs` avec le serveur Vite en
fonction et les polices de test privées disponibles. `PLAN_AUDIT_KINDS` permet de
sélectionner les familles ; `PLAN_AUDIT_OUT` choisit le dossier de sortie.

Les aciers sont ceux du résultat actualisé. Les longueurs V/H de voile et les
filants de poteau/chaînage correspondent au corps représenté, hors ancrages et
recouvrements non définis : elles ne constituent pas un bordereau de débit final.
Ces réserves sont imprimées sur les feuilles. Les maintiens non façonnés restent
« À définir », sans masse inventée. Les ligatures ne sont pas des barres HA.
Le plan de semelle reste suspendu si la géotechnique ou les contrôles BA exigés
ne permettent pas sa génération. Aucun de ces exemples ne vaut plan d’exécution.

Le texte PDF emploie Arial et les mathématiques le moteur LaTeX existant. Les
fichiers privés de police utilisés pour vérifier les exports ne sont pas inclus
dans l’application. Le choix d’une solution embarquée reste en attente de la
réponse de l’utilisateur sur la licence / la police compatible proposée.
