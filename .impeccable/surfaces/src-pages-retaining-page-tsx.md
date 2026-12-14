---
version: 1
slug: "src-pages-retaining-page-tsx"
primary_target: "src/pages/retaining-page.tsx"
related_targets: ["src/components/retaining-drawing.tsx","src/styles/retaining.css"]
---

Mur de soutènement BA — extension du workspace existant, mode Operate. Utilisateur ingénieur structure, données interprétées et notes de calcul ; interface française. Direction entièrement imposée par PRODUCT.md / DESIGN.md et la demande utilisateur. seed: none (pinned). Code-led, aucun changement de monde ni de DESIGN.md.

LAYOUT : ruban fixe, canvas technique partagé, bouton de paramètres et résultats. Même composant de saisie BA que Poteau/Poutre/Voile/Semelle : Dialog centré desktop, Sheet bas mobile. Cinq catégories, champs avec unités. Appliquer/Annuler explicites. Les anciennes estimations sont conservées.
COLOR : graphite/bleu du produit, ocre pour remblai, bleu pour sol de fondation. Vert/rouge avec libellés pour les vérifications, aucun verdict fondé sur la couleur seule.
TYPE : DM Sans interface, JetBrains Mono données/canvas ; Arial/LaTeX PDF.
SURFACE : projet local BA, coupe proportionnelle des quatre types, terrain incliné et flèches de surcharge. Aucun média ni aperçu ouvert automatiquement pour l’utilisateur.
FIRST VIEWPORT : mécanisme de la coupe réel visible et lisible, ruban et commandes immédiatement accessibles ; modifications par Dialog et calcul explicite. Interaction signature : pente et surcharge changent la coupe, le calcul vérifie d’abord GEO puis déverrouille BA. Résultats périmés après édition ; références du site effacées si les hypothèses changent. Mouvement partagé du canvas, zoom/panoramique ; pas d’animation décorative nouvelle.
FINISH : captures desktop 1440×1000 et mobile 390×844 (canvas, paramètres, résultats) ; pas de débordement ou labels illisibles ; contrôle métier/annulation/persistance et suspension BA ; PDF hors réseau sous CSP. Revue fraîche Impeccable et détecteur une fois. QUALITY BAR : espaces BA existants src/pages/wall-study-page.tsx et src/pages/rc-project-page.tsx ; pas de comp, extension du système imposé. Les limites de modèle sont explicitement affichées, notamment eau et contreforts.

Révision : ajouter une vue « Modèle mécanique » avec combinaison sélectionnée, distributions de poussée et de réaction, poids et résultantes ponctuelles repérées. Les réactions affichées sont les besoins d’équilibre, sans crédit indu de résistance. Le détail des forces et coordonnées reste accessible dans les résultats, y compris mobile. La note élimine le vocabulaire de développement, détaille As,req et le besoin de bêche ; sa planche coordonne coupe, deux faces et plan de semelle avec les HA calculés. Le nombre de pages du cas MS-01 reste ≤ 19 et la taille de police reste lisible.
