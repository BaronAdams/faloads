# Paramètres Poutre BA

Mode : Operate. Refinement du système existant, `seed: none (pinned)`.

- Demande : reprendre la convention Poteau pour le ruban et les paramètres Poutre ; supprimer « Note et plans », ouvrir Géométrie par l’icône de section cotée, présenter exposition/structure en Select avec XC1/S4 par défaut.
- Géométrie conserve le prédimensionnement, puis le choix d’une section de l’étude. Son nom reste visible après choix, application et rechargement. Une géométrie redimensionnée automatiquement ou modifiée manuellement ne conserve pas une ancienne étiquette de section type.
- Matériaux accueille les exigences de durabilité ; l’exposition modifie toujours le champ utilisé pour les calculs de service. Les classes existantes sont conservées. Une classe structurale absente est proposée comme S4 dans le brouillon des paramètres ; Annuler ne modifie pas l’étude.
- Identification et cartouche se règlent dans les dialogues de préparation/export. Les exports BA présentent le PDF et, pour les plans concernés, le DXF ; aucun format source de développement n’est proposé.
- Les erreurs restent ancrées sous le champ dans le tooltip commun. Les relations beff/bw, hf/h et d/h sont expliquées au champ concerné. Aucun texte d’erreur ajouté dans le flux des champs.
- Le module Ecm, le diviseur entier de flèche, les nombres entiers de barres et la référence requise en torsion de compatibilité suivent aussi ce contrat d’erreur.
- Conserver DM Sans/JetBrains Mono, icônes approuvées, palette et ruban compact. Dialog desktop, sheet mobile, un corps défilant et actions Appliquer/Annuler accessibles. Les changements de paramètres décrits ci-dessus ne modifient pas les formules de flexion ou de cisaillement.

Validation : 321 tests TypeScript, 31 parcours réussis et un cas natif exclu du profil mobile, puis deux parcours ciblés des règles spécialisées. Exports réels PDF/DXF et persistance du cartouche contrôlés. Relecture des captures en 1440 × 1000, 1024 × 768 et 390 × 844 ; thèmes clair/sombre, état invalide, sélection de section, lecture seule et pied d’actions. Les captures et traces restent hors du dossier surveillé par Vite. Aucune validation sur matériel Windows/Android n’est revendiquée.

## Aperçu des appuis et retours longitudinaux

- La vue Armatures montre les poteaux avec leurs largeurs saisies, à la même échelle métrique que la poutre et les aciers. Les faces réelles sont distinguées des axes de longueur efficace ; les vues mécaniques conservent leurs symboles d’appui. Les PDF/DXF emploient les mêmes faces physiques, y compris pour les poteaux plus larges que la hauteur de poutre.
- Une nouvelle étude propose des crochets à 135° vers l’intérieur ; Armatures → Ancrages longitudinaux permet de choisir 90° ou droit à chaque extrémité. Les choix des études existantes restent conservés, y compris l’ancien mode automatique. Les barres comprimées restent droites.
- Les retours sont issus des dimensions vérifiées par le calcul : développé exact à l’axe, mandrin, béton dans la courbe et encombrement dans l’appui. Aucune réduction favorable de forme n’est prise pour le crochet. Un retour impossible demeure non satisfait ; aucune courbe décorative ne remplace le contrôle. La référence locale du skill documente cette extension.
- Les étiquettes des nappes, des largeurs d’appui et de la coupe restent hors du béton et au-dessus des commandes du canvas sur desktop/mobile. Les plans conservent leurs deux feuilles dessins/prescriptions et nomenclature.

Validation complémentaire : 324 tests TypeScript et 104 tests Python, références indépendantes de compression/flexion ; comparaison de 600 cas des trois anciens modes d’ancrage sans changement numérique. Quatre parcours desktop/mobile contrôlent les largeurs 30/60 cm, le défaut à 135°, les choix 90°/droit, le calcul périmé, la sauvegarde après rechargement et les exports réels PDF/DXF. Relecture du plan PDF à deux feuilles et des captures 1440 × 1000 et 390 × 844, légendes non tronquées. Build React/Vite et audit du calcul/note PDF Poutre sous CSP Tauri avec WASM local réussis ; la note affiche les quatre ancrages à 135° avec leurs développés.
