# CaliSigma Structural

Application de calcul de structures, développée avec React/Vite et Tauri 2
pour les interfaces web, desktop et mobile. Les utilisateurs créent des
études locales, configurent leurs modèles, calculent, lisent les résultats
et préparent des notes de calcul ainsi que des plans de ferraillage.

Les surfaces de projet sont des outils de travail : la priorité est la
lisibilité des données et schémas, la confirmation des paramètres et la
distinction entre résultats actualisés, données modifiées et contrôles
restant ouverts. Les mécanismes de calcul et leurs limites doivent être
explicites ; un résultat partiel ne constitue pas une conformité globale.

L’identité existante associe DM Sans aux textes et JetBrains Mono aux
nombres, avec des surfaces graphite, un accent bleu pour les actions et un
canvas technique quadrillé. Le desktop emploie un ruban compact de hauteur
fixe et des dialogs ; le mobile emploie des sheets inférieurs avec des
actions de confirmation accessibles. Les icônes et les schémas structurels
sont conservés dans le langage visuel du projet.

L’extension courante concerne uniquement les actions génériques de torsion
de Poutre BA et la saisie visible de forces horizontales de Poteau BA.
Voir [le domaine fonctionnel et numérique](docs/rc-torsion-horizontal.md).
