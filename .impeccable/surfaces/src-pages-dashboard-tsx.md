# Catalogue compact de l’accueil

Mode : Operate. Raffinement de l’accueil CaliSigma existant ; mêmes polices,
navigation, recherche, filtres, création et reprise des études.

## Direction contract

THESIS : choisir rapidement parmi les quatorze types grâce à trois grilles compactes,
regroupées par Analyse structurale, Descente de charges et Dimensionnement Béton Armé.
Les descriptions passent dans une fiche au survol plutôt que dans de grands blocs.

OWN-WORLD : surfaces et bordures existantes, DM Sans et JetBrains Mono. Les formes
des icônes approuvées restent exactes ; seul le matériau béton change de teinte,
sans changer les charges et armatures. Deux types d’analyse conservent le bleu.

STORY : rechercher ou filtrer, reconnaître l’ouvrage, lire ses possibilités au
survol ou au focus, cliquer pour nommer son étude. Les études récentes suivent.

FIRST VIEWPORT : titre et actions en tête, recherche et filtres, trois sections
successives avec une capacité de six cartes sur grand desktop et cinq sur desktop
plus étroit. Chaque rangée, même incomplète ou filtrée, commence à gauche et garde
les mêmes largeurs de cartes. Icône de 56 px et nom
lisible. Une fiche flottante présente nom, famille et périmètre ; sur tactile,
la description reste dans la carte. Deux colonnes sur petit téléphone.

FORM : seed: none (pinned). « de petites cartes suffisent », « au moins 5 ou 6
cartes de projets types » et « le survol […] affiche […] le nom de l’ouvrage
et ce que le projet permettra de faire ». Transition courte de surface et fiche.
Complément explicite : « les projets types de même catégorie doivent être regroupés
entre eux » et « à chaque section les projets types commencent toujours au left
(flex-start) du container de la section ».

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Promesses observables

- Quatorze choix et filtres/recherche existants ; cinq ou six colonnes desktop.
- Trois sections, dans l’ordre Analyse / Charges / Béton Armé ; chaque rangée part
  de la gauche, sans centrage, répartition entre espaces ou carte étirée seule.
- Fiche hors du flux et sans découpe ; focus clavier, Échap et survol du contenu.
- Descriptions accessibles sans survol sur tactile ; aucune étape ajoutée au clic.
- Formes, transparence, charges et armatures préservées dans les deux thèmes.
- Capture réelle de l’accueil avec une fiche ouverte, revue desktop/mobile.

## Validation finale

Build React/TypeScript réussi ; douze parcours desktop/mobile distincts réussis,
contrôlant les catégories 2/3/9, l’ordre, le départ à gauche des rangées incomplètes
et des résultats filtrés, le survol vers la fiche, Échap, le focus, Enter,
le tap et les largeurs de 320 à 1440 px. Six configurations de production sous
CSP Tauri et réseau externe bloqué : deux thèmes, cinq/six colonnes, tactile et
runtime desktop simulé. Chaque départ de rangée est mesuré à 0 px du bord gauche
de sa grille. Aucun débordement ni erreur JavaScript constaté.

Nouvelle revue indépendante Impeccable après regroupement : **ship**, cinq sections
complètes, aucun correctif
matériel. Détecteur indisponible (moteur absent, aucune installation) ; plancher
contrôlé manuellement. Plafond comparé au système CaliSigma existant dans
DESIGN.md, conservé sans réécriture. Les PNG sources gardent leurs empreintes ;
la capture documentaire possède sa provenance, sans nouveau visuel de produit.
