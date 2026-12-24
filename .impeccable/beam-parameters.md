# Paramètres Poutre BA

Mode : Operate. Refinement du système existant, `seed: none (pinned)`.

- Demande : reprendre la convention Poteau pour le ruban et les paramètres Poutre ; supprimer « Note et plans », ouvrir Géométrie par l’icône de section cotée, présenter exposition/structure en Select avec XC1/S4 par défaut.
- Géométrie conserve le prédimensionnement, puis le choix d’une section de l’étude. Son nom reste visible après choix, application et rechargement. Une géométrie redimensionnée automatiquement ou modifiée manuellement ne conserve pas une ancienne étiquette de section type.
- Matériaux accueille les exigences de durabilité ; l’exposition modifie toujours le champ utilisé pour les calculs de service. Les classes existantes sont conservées. Une classe structurale absente est proposée comme S4 dans le brouillon des paramètres ; Annuler ne modifie pas l’étude.
- Identification et cartouche se règlent dans les dialogues de préparation/export. Les exports BA présentent le PDF et, pour les plans concernés, le DXF ; aucun format source de développement n’est proposé.
- Les erreurs restent ancrées sous le champ dans le tooltip commun. Les relations beff/bw, hf/h et d/h sont expliquées au champ concerné. Aucun texte d’erreur ajouté dans le flux des champs.
- Le module Ecm, le diviseur entier de flèche, les nombres entiers de barres et la référence requise en torsion de compatibilité suivent aussi ce contrat d’erreur.
- Conserver DM Sans/JetBrains Mono, icônes approuvées, palette et ruban compact. Dialog desktop, sheet mobile, un corps défilant et actions Appliquer/Annuler accessibles. Aucune formule ni aucun domaine de calcul n’est modifié.

Validation : 321 tests TypeScript, 31 parcours réussis et un cas natif exclu du profil mobile, puis deux parcours ciblés des règles spécialisées. Exports réels PDF/DXF et persistance du cartouche contrôlés. Relecture des captures en 1440 × 1000, 1024 × 768 et 390 × 844 ; thèmes clair/sombre, état invalide, sélection de section, lecture seule et pied d’actions. Les captures et traces restent hors du dossier surveillé par Vite. Aucune validation sur matériel Windows/Android n’est revendiquée.
