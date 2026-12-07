# Icônes des en-têtes de projets

## Direction

- Produit : logiciel de calcul de structures pour des utilisateurs de bureau et de mobile.
- Caractère : technique, précis, familier.
- Univers : schémas RDM, béton, barres d’acier, plans et tableaux de résultats.
- Détails : les pictogrammes décrivent l’objet du formulaire et les exports.
- Signature : dessins 2D sur une grille de 24 unités, trait de 1,8, affichés en 18 px.

La passe est limitée aux icônes. Elle suit le skill
[Unslop](https://github.com/heydamir/unslop), de Damir Sokolovsky (@heydamir),
sous licence CC BY 4.0, avec priorité à la demande de dessins métier du projet.
Les polices, les couleurs et les dimensions des en-têtes sont conservées.

## Audit

L’inventaire a été fait dans les composants et dans les en-têtes des treize
projets du catalogue. Le critère est le sens du pictogramme en contexte, et
non son appartenance à une bibliothèque. L’audit est heuristique ; il ne
prétend pas être un test de compréhension auprès d’utilisateurs.

| Destination                              | Avant                                  | Décision et dessin retenu                                                                                |
| ---------------------------------------- | -------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Matériaux BA                             | Couches superposées                    | Béton et barres d’acier ; les couches évoquaient plutôt des calques.                                     |
| Actions BA                               | Flèche vers le bas                     | Plusieurs forces sur une poutre ; évite la confusion avec descendre/télécharger.                         |
| Armatures BA                             | Composants abstraits                   | Cadre fermé avec retours et quatre barres longitudinales en coupe.                                       |
| Méthode d’analyse BA                     | Curseurs de réglage                    | Poutre sur appuis et signe de sommation ; distingue la méthode des paramètres généraux.                  |
| Ajouter une travée BA                    | Plus seul                              | Travée sur appuis avec plus ; le plus générique reste réservé aux menus d’ajout.                         |
| Résultats des analyses, BA et bâtiment   | Document avec graphique                | Tableau de valeurs ; distinct de la note PDF et des diagrammes du dessin.                                |
| Note de calcul, tous les projets         | Document avec flèche de téléchargement | Feuille PDF ; le bouton prépare les chapitres, il ne télécharge pas immédiatement le projet.             |
| Plan de ferraillage BA                   | Compas de dessin                       | Plan avec coupe armée, cotes et cartouche.                                                               |
| Dimensions types                         | Livre ouvert                           | Section carrée avec flèches à double sens en largeur et en hauteur, selon la demande du 7 décembre 2026. |
| Enregistrement terminé, tous les projets | Coche seule                            | Disquette avec coche ; ne ressemble plus au bouton de validation d’un formulaire.                        |
| Ajouter/dupliquer un niveau              | Plus / deux feuilles                   | Plancher avec poteaux et plus / deux planchers copiés.                                                   |
| Monter/descendre le niveau               | Flèches seules                         | Plancher et flèche ; ces actions réordonnent le niveau.                                                  |
| Grille du niveau actif                   | Quatre cases                           | Axes, intersections et ligne de cote ; évoque la trame et les portées.                                   |
| Toiture                                  | Maison                                 | Ferme de toiture avec arbalétriers et entrait ; évite le symbole d’accueil.                              |
| Vérifier les liaisons du bâtiment        | Liste cochée                           | Barres reliées à un nœud et loupe ; ne présente pas le modèle comme déjà validé.                         |
| Ajouter un appui                         | Réseau de points                       | Appui triangulé et ligne de sol.                                                                         |
| Ajouter une charge répartie              | Flèche de tri                          | Flèches de chargement sur une barre.                                                                     |
| Ajouter un moment                        | Flèche circulaire isolée               | Couple appliqué à une barre ; distinct de rétablir/actualiser.                                           |
| Ajouter une barre / un poteau            | Moins / colonnes de mise en page       | Barre entre deux nœuds / poteau sur son pied.                                                            |
| Rotule / tronçon de section              | Point / rectangle isolés               | Articulation entre barres / portion délimitée de poutre.                                                 |
| Travées X/Y du bâtiment                  | Cases génériques                       | Trame et flèche dans la direction d’extension.                                                           |
| Diagramme des rotations                  | Courbe ondulée                         | Section inclinée, arc de rotation et θ ; distinct de la déformée.                                        |

Les engrenages des paramètres, le calculateur, l’œil, le crayon, la corbeille,
le clavier, l’aide, l’export de projet, le retour, le plus des menus et les
flèches annuler/rétablir ont un sens conventionnel clair et sont conservés.
Les profils de section, les symboles M/V/N/déformée, les boutons 2D/3D et les
icônes rouges « max » déjà demandées par l’utilisateur restent en place.

## Couverture

- Analyse de poutres et de portiques : résultats, catalogue et symboles du menu Ajouter ; rotation.
- Bâtiment : résultats, liaisons, niveaux, grille, toiture et menu Ajouter.
- Poutre BA et poteau BA : quatre familles de paramètres, résultats, catalogue, plan et ajout de travée.
- Descente sur poteau/voile : en-tête commun et catalogue.
- Voile BA, escalier, dallage, plancher, soutènement, semelle, anciennes études : actions communes du projet.

Les PNG des projets types et l’icône de l’application ne sont pas modifiés.
Les actions, raccourcis, noms accessibles, placements des tooltips et hauteurs
fixes des rubans sont conservés. Les SVG sont décoratifs pour le lecteur
d’écran : le nom du bouton continue à décrire l’action.

Les nouveaux dessins sont dans `src/components/project-tool-icon.tsx`.
Les captures réelles et la planche de comparaison sont dans
[`header-icons-preview/`](header-icons-preview/).

- [Comparer les 27 dessins avant/après](header-icons-preview/icon-gallery.png).
- Poutre BA : [bureau](header-icons-preview/beam-size-desktop.png), [mobile](header-icons-preview/beam-size-mobile.png).
- Bâtiment : [bureau](header-icons-preview/building-desktop.png), [mobile](header-icons-preview/building-mobile.png).
- [Inventaire des boutons par projet et par plateforme](header-icons-preview/inventory.json).

Ces captures proviennent de l’application React avec le contexte de plateforme
Tauri simulé dans Chromium ; ce ne sont pas des captures des exécutables natifs.
`tools/capture-header-icons.mjs` permet de les reproduire depuis le serveur Vite.
