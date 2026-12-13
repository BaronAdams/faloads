# Reprendre CaliSigma Structural dans un nouveau chat

## Point de départ

Dépôt : https://github.com/BaronAdams/faloads — branche `main`. L’application active est en React/Vite + TypeScript, shadcn/ui et Tauri 2 pour desktop/mobile. Le code Flutter reste archivé. Les données de projet sont locales.

La reprise s’appuie sur les fichiers Git, pas sur l’ancien historique de conversation. Lire d’abord `AGENTS.md`, `README.md`, `PRODUCT.md`, `DESIGN.md` et [l’index des skills](../.agents/skills/README.md). Les 15 skills utilisés pour ce projet sont maintenant versionnés, y compris leurs références, exemples, scripts et attributions. Le manifeste conserve les empreintes exactes des versions locales ; il ne prétend pas suivre automatiquement les nouveautés amont.

## Murs de soutènement

Voir [Mur de soutènement BA](soutenement.md) pour les deux nouveaux skills sourcés Cerema/ADETS, les quatre types et le modèle `rc-retaining`. Les nouvelles études passent par la vérification géotechnique avant le BA ; les anciennes estimations sont conservées. Le domaine intégré est statique drainé hors nappe. Les contreforts disposent d’enveloppes de sections ; leurs bielles-tirants et nœuds ne sont pas validés automatiquement. Les paramètres de sol sont interprétés par l’utilisateur, et les références externes restent déclaratives.

## Semelles superficielles

Voir [Semelle](semelle.md) pour les nouvelles études EC7 puis EC2 et les anciennes estimations. Les deux moteurs TypeScript sont directement importés depuis les skills.

## Historique du lot vent et voiles

Le commit `c3f541cdcb4754139d6eb28607fcb896a4b4b870` a ajouté les skills de vent/voile, le paramétrage EC1 des descentes sur voile et bâtiment, le dimensionnement de voile plein et le projet Chaînage. Voir [les méthodes et limites](ec1-walls-and-ties.md).

Les tests locaux de ce lot ont validé 224 cas TypeScript, 73 tests Python, les parcours concernés desktop/mobile et le moteur/PDF sous la CSP Tauri. Les workflows GitHub « Check React and Rust », « Build Tauri desktop » et « Build Tauri mobile » ont également terminé avec succès pour ce commit (vérification du 13 décembre 2026). Ces résultats sont un historique de validation de ce commit, pas un état supposé des commits futurs. Vérifier les derniers workflows GitHub Actions avant de donner des liens d’installateurs ; ne pas annoncer un build réussi ou un téléchargement disponible sans le constater.

Le présent lot archive les skills et prépare la reprise. Il ne change pas les calculs ni l’interface de l’application.

## Domaines à respecter

- Vent EC1 : bâtiments fermés rectangulaires/prismatiques, directions horizontales, vitesse de site renseignée explicitement ; paramètres nationaux identifiés. Ne pas présenter cette méthode comme une vérification de toiture ou une répartition spatiale du contreventement par rigidités.
- Voile BA : voile plein rectangulaire à l’ELU, méthode des bandes et second ordre dans l’épaisseur. Les ELS, ouvertures, séisme, feu, certaines dispositions/ancrages et le cisaillement au-delà de VRd,c ne sont pas tous dimensionnés. Les contrôles en attente restent visibles.
- Chaînage : distinguer minima constructifs et traction de robustesse fournie par l’analyse. Ne pas inventer un effort accidentel. Le dessin reste un schéma de principe, pas une justification automatique des nœuds.
- Poutre/Poteau BA et analyses : consulter leurs modèles, moteurs et tests actuels. Ne pas présumer que tous les domaines de l’EC2, la flexion déviée ou une analyse 3D globale sont couverts.
- Éditions : les nouveaux skills de vent et voile décrivent les normes de première génération utilisées par les documents de référence ; les références datées ne sont pas une carte nationale actualisée.

## Vérifications disponibles

```bash
python3 tools/verify-project-skills.py
npm run check
npm test
npm run test:ec2
npm run build
```

Les prérequis de développement et de build natif sont dans le README. Les scripts Python des skills utilisent la bibliothèque standard. Les cas d’auto-test des skills restent à côté de leurs scripts ; leurs dépendances doivent être présentes comme dossiers frères.

Les parcours navigateur utilisent Playwright. Pour une vérification de PDF, `tools/verify-rc-production.mjs` teste le build et la CSP Tauri ; les polices Arial de test se préparent via `tools/test-arial.mjs` et ne sont jamais distribuées dans l’application. Les sorties de tests, binaires, caches et pièces jointes ne sont pas des sources à versionner.

Pour la suite, choisir les vérifications pertinentes. Ne pas exécuter deux processus Playwright simultanés avec le même dossier `test-results` : leurs nettoyages de traces peuvent se gêner. Utiliser un seul lancement avec ses workers ou des sorties isolées.

## Mode économe en données

Répondre en français, avec du texte et des liens. Ne pas réafficher les illustrations de référence, captures, PDF, vidéos ou bureaux distants par défaut. Ne pas redemander les anciens ZIP déjà représentés dans `.agents/skills/`. Les aperçus visuels et démonstrations s’affichent à la demande de l’utilisateur. Une tâche de calcul ou de sauvegarde n’exige pas d’ouvrir une prévisualisation.

Un nouveau chat doit ouvrir ce dépôt et disposer des outils nécessaires. Les aides PDF système, connexions GitHub et outils Cloud sont fournis par Codex, pas par les fichiers de skills ; leur disponibilité se vérifie dans la session. Aucun identifiant, configuration privée ou outil interne de la plateforme n’est copié dans Git.

## Prompt de reprise

```text
Nous continuons CaliSigma Structural sur https://github.com/BaronAdams/faloads, branche main.

Ouvre le dépôt et lis AGENTS.md, README.md, PRODUCT.md, DESIGN.md, docs/reprendre-projet.md et .agents/skills/README.md. Utilise seulement les skills pertinents, dont les versions locales et dépendances sont conservées dans .agents/skills/versions.lock.json. Vérifie leur intégrité avec python3 tools/verify-project-skills.py.

L’application active est en React/Vite, TypeScript, shadcn/ui et Tauri 2. Conserve les polices, les icônes approuvées et les comportements desktop/mobile existants. Respecte les domaines de calcul et les limites documentés, notamment pour le vent, le voile et le chaînage.

Travaille en mode économe : réponses en français, texte et liens ; n’affiche des images, vidéos, PDF ou aperçus interactifs que si je te le demande. Ne recharge pas toutes les illustrations des skills et ne relance pas tous les builds pour une simple question.

Commence par vérifier la branche, les modifications locales et l’état des derniers workflows GitHub. Résume brièvement l’état constaté, puis demande-moi la prochaine tâche sans reprendre d’anciennes opérations au hasard.
```
