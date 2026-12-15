# Vent EC1, voiles et chaînages EC2

Cette extension ajoute deux skills et remplace le simple prédimensionnement des nouveaux projets Voile par un calcul ELU de voile plein. Chaînage devient un quatorzième projet type ; les treize icônes antérieures et les polices DM Sans / JetBrains Mono restent inchangées.

## Sources et skills

- [ec1-calcul-au-vent](../.agents/skills/ec1-calcul-au-vent/SKILL.md) : article utilisateur de Danielle Clavaud, C3306 v1, mai 2014. EN 1991-1-4 de première génération ; distinction entre valeurs recommandées EN et profil français décrit par cet article.
- [ec2-voile](../.agents/skills/ec2-voile/SKILL.md) : chapitre utilisateur « Les murs en béton », 2013, pages imprimées 209–266. Résistance par bandes, dispositions EC2 §9.6 et chaînages §9.10.

Les PDF originaux ne sont pas redistribués. Les références des pages, empreintes SHA-256 et errata sont conservés dans chaque skill. Les tableaux et figures déterminants ont été contrôlés visuellement. L’exemple de rigidité du chapitre contient une inertie incorrecte et omet le diviseur de fluage de Kc : les tests ne reproduisent pas ces erreurs.

Le skill Voile appelle le moteur de flexion composée existant, inchangé. Les dépendances compression simple, effort tranchant, poutre et vent sont explicitées selon le cas. Les scripts des voiles et chaînages sont copiés à l’identique dans le moteur hors ligne par `npm run prepare:ec2`.

## Vent dans les deux descentes de charges

Les nouveaux projets commencent avec le vent désactivé, plutôt qu’une vitesse de site inventée. L’utilisateur renseigne pays, référence de vb,0 à 50 ans, terrain, directions, orographie, masse volumique, coefficients directionnel/saisonnier, dynamique, pression intérieure et frottement. Le projet Voile isolé demande aussi les dimensions du bâtiment et la part du vent transmise au voile. Cette part provient du contreventement, pas de l’aire tributaire gravitaire.

Le calcul détermine vb, qb, cr, Iv et qp. Il intègre les bandes de hauteur de référence ze et les coefficients de façade D/E ; la corrélation globale n’est pas appliquée aux pressions locales. La pression intérieure se compense dans la résultante globale du bâtiment fermé. Les résultats présentent F par étage, V et M cumulés au pied de chaque étage, dans chaque direction ±X/±Y. Les notes exposent les mêmes paramètres et efforts. Le résumé historique par niveau retient un seul cas cohérent, celui du plus grand moment global en pied, sans fabriquer une enveloppe de niveaux issus de directions différentes.

G/Q verticaux et vent restent distincts. Le coefficient 1,5 présenté pour le vent n’est pas une combinaison automatique de toutes les actions ; les combinaisons compatibles relèvent d’EN 1990. Le module ne répartit pas automatiquement le vent entre porteurs selon leurs rigidités.

Domaine : enveloppe de bâtiment fermée, rectangulaire, prismatique, hauteur ≤200m. Hors domaine simplifié de cs·cd=1, une valeur justifiée est obligatoire. Les pressions de toiture, ouvertures dominantes non justifiées, voisinage, torsion globale et interaction spatiale restent à étudier séparément. Le frottement, lorsqu’il est requis, utilise une distribution équivalente par hauteur avec moment conservateur pris au sommet, identifiée comme telle.

Les anciennes études sans configuration `wind` conservent explicitement leur formule historique jusqu’au reparamétrage. Les nouveaux paramètres n’en changent pas silencieusement les résultats. Une saisie de vent non appliquée bloque la continuation et la validation du formulaire.

## Projet Voile BA

Entrées : L, t, H en m ; liaisons et maintiens de rive ; NEd, M dans le plan, M hors plan et VEd directs, poids propre déjà inclus ; béton/acier ; fluage effectif ; enrobage, tolérance et granulats en mm ; diamètres autorisés.

Les liaisons se choisissent sur quatre figures accessibles au clavier : deux rives, console, trois rives et quatre rives. Les traits bleus désignent les rives maintenues hors du plan ; les hachures indiquent le pied encastré. Sans raidisseur décrit, le domaine reste celui du voile plein rectangulaire et les anciennes études conservent leur calcul.

Le moteur intègre la contrainte linéaire dans le plan sur des bandes et conserve ΣNi=N. La largeur respecte la limite de la méthode par bandes. Il calcule l0, l’élancement, les imperfections et la comparaison non armée du chapitre 12. Le moment minimal est un plancher sur le moment imparfait : les 20mm ne sont pas ajoutés deux fois. Chaque nomenclature est vérifiée en compatibilité des déformations dans l’épaisseur, avec son axe réel et son propre second ordre, par courbure ou rigidité nominale. Une rigidité NB≤NEd n’est pas acceptée.

Les armatures sont symétriques sur les deux faces. La recherche minimise la section réelle parmi les diamètres et espacements admissibles, après contrôle de la place disponible, de l’enrobage de liaison et des minima/maxima. Le minimum horizontal est appliqué par face de manière conservative ; la réduction française nécessitant NRd6 n’est pas inventée. Le dessin identifie les deux directions et les faces A/B sans survol.

Les résultats distinguent aciers calculés, requis avec minima et réels ; stabilité et efforts des bandes ; cisaillement ; contrôles ; vérifications complémentaires. Si VEd dépasse VRd,c, le calcul par bielles-tirants reste à produire et le contrôle est non satisfait. Les épingles obligatoires, notamment hors exemption φ≤16mm/enrobage>2φ ou au-delà de 2%Ac, sont signalées tant que leur implantation et leurs ancrages ne sont pas justifiés. Aucune conformité globale n’est annoncée : ELS, feu, séisme, ouvertures, nœuds et ancrages des attentes ne sont pas dimensionnés par ce modèle.

Les figures « Section rectangulaire », « Un raidisseur » et « Plusieurs raidisseurs » donnent accès à des murs transversaux pleins de même hauteur, solidaires et sans ouverture. Chaque raidisseur possède position, longueur participante perpendiculaire, épaisseur et développement sur une ou deux faces. La longueur efficace participante est justifiée par l’étude et ne dépasse pas la longueur physique ; elle n’est pas déterminée automatiquement. Les poteaux isolés et les treillis de prémur ne sont pas assimilés à ces murs.

La section composée est assemblée sans compter deux fois les intersections. A, G et les inerties permettent une répartition élastique signée sous N et les deux moments. Ceux-ci sont transportés au centre G depuis le centre du voile principal, sauf s’ils sont déjà fournis à G. Les efforts et poids propres de l’ensemble doivent être confirmés après modification. Les bandes du voile et des prolongements sont calculées avec leur propre épaisseur et second ordre ; une disposition uniforme enveloppe les besoins. Ce calcul local ne constitue pas une interaction plastique biaxiale globale ni une analyse de contreventement du bâtiment.

Le maintien latéral est distinct : épaisseur ≥ t/2, longueur participante ≥ H/5, même hauteur, absence d’ouverture et capacité de maintien justifiée. Seuls les raidisseurs qualifiés réduisent les largeurs libres ; la plus grande longueur efficace des panneaux s’applique conservativement au voile principal. Les prolongements gardent l0=H ; en console, l0=2H partout et aucun gain latéral n’est crédité. La réduction 0,85 n’est pas appliquée. Jonctions, ancrages et cisaillement des raidisseurs restent à justifier ; le cisaillement calculé conserve la seule section du voile principal. Ces limites apparaissent dans les résultats et la note.

Une étude ancienne de prédimensionnement est conservée jusqu’à une conversion explicitement appliquée. Les paramètres initiaux du nouveau modèle doivent être vérifiés avant conversion.

## Projet Chaînage BA

Choisir le rôle : CH/CV, renforts RH/RV/RH1, attentes AT, liaisons AV/AH ou tirant de robustesse calculé. Les minima des figures 4.40–4.41 et les minima par mètre sont distingués. Le tirant calculé exige un effort de traction ; aucun effort accidentel n’est inventé.

As requise = max(minimum constructif, NEd/fyd), avec γS=1,15 conservé. La nomenclature réelle respecte l’enrobage et les espacements. La continuité est une confirmation utilisateur, pas une analyse automatique des nœuds. L’ancrage droit donné est indicatif et sans réduction favorable ; nœuds, recouvrements, flexion et cisaillement d’un chaînage porteur restent à justifier. La coupe respecte b/h et le nombre de barres calculées.

## Interface et notes

Ruban fixe, dessins zoomables et déplaçables, paramètres en Dialog centré sur desktop / en bas sur mobile, résultats à droite / en bas, boutons Appliquer et Annuler. Chaque modification appliquée périme les résultats et retire le ferraillage calculé du dessin jusqu’au recalcul. Les paramètres sont enregistrés automatiquement par l’infrastructure de projet existante.

Notes PDF et sources Typst : étapes sélectionnables, synthèse ou démarche complète, numérotation des sous-parties, expressions LaTeX, texte Arial, footer horodaté et paginé. La note du voile détaille aussi les capacités N/M des bandes et les paramètres du second ordre. Les notes de Voile joignent des planches A4 paysage avec cartouche : élévation, coupe horizontale de toute la section, détail agrandi des couches V/H, diamètres et espacements par parement. Une planche est produite pour le voile principal et pour chaque raidisseur. Le bouton « Plan de ferraillage » et le sélecteur de planches les affichent aussi dans l’atelier ; toute modification appliquée retire le plan tant que le calcul n’est pas actualisé. Le style de la coupe reprend l’organisation de l’exemple ADETS p.266, avec les nappes HA calculées, sans reprendre son treillis ST20 ou ses renforts de rive. Les rives, ligatures, jonctions, ancrages et recouvrements non dimensionnés sont repérés comme détails à justifier. Ces planches ne constituent pas une validation d’exécution. Le Chaînage conserve son schéma annoté de cage.

## Validation et design

- Régressions numériques : exemple EC1 du cours (~0,418kPa), parité Python/TypeScript, intégration ze, indépendance du bilan global vis-à-vis de cpi, cumul V/M, effet de vb², limites et modes historiques.
- Voile : comparaison non armée corrigée, conservation de N, équilibre/résistance avec aciers réels, fluage, cas de traction, surcharges et géométries refusées ; chaînage : minima, traction et continuité.
- Parcours Chromium aux formats desktop/mobile avec runtime Tauri simulé : confirmation, annulation, péremption, persistance, saisie EC1 et calculs, notes PDF et proportions des coupes. Cela ne remplace pas un essai sur matériel Windows/Android.
- Vérification de production sous la CSP Tauri : moteur WASM et PDF pour Poteau, Poutre, Voile et Chaînage.

Extension de la grammaire existante, sans modification de PRODUCT.md, DESIGN.md ni des tokens globaux. La revue Impeccable indépendante a demandé une coupe de chaînage proportionnée et calculée ainsi que l’identification visible des deux nappes ; les preuves correspondantes restent dans `.impeccable/review/wind-walls/`. Le détecteur a été exécuté une fois : aucun constat principal, deux avis sur les tailles 15px/11px, conservées dans la continuité des écrans existants. La dérive de configuration Impeccable préexistante n’est pas réparée dans cette extension.

La revue de corrections a conclu `ship` : WW-F01 et WW-F02 résolus. Cette décision porte sur ces deux corrections, pas sur une nouvelle certification de l’ensemble de l’application.
