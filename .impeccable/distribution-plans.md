# Plaques de répartition — voiles et soutènements

Mode : Read. Monde établi et cartouches conservés. Travail vectoriel code-led, composition fixée par la demande utilisateur, sans comp ni nouveau système visuel.

Demande : supprimer le plan global du voile de soutènement ; représenter sa longueur par une plaque schématique avec doubles flèches, effectifs et espacements aux altitudes z. Deux plans de toute la semelle montrent séparément ses nappes inférieure/supérieure et les attentes. Les voiles BA et raidisseurs emploient ces plaques ; les dispositions identiques sont regroupées, les autres distinguées.

Contrat : longueurs physiques pour les quantités, représentation bornée en taille / nombre de symboles. Les cotes réelles et les quantités par face / élément restent explicites. Les repères répétés ne s’additionnent pas. Le profil de soutènement reste proportionnel ; la coupe de voile sert au repérage des parties. DM Sans dans l’atelier, Arial / LaTeX dans le PDF, couleurs de couches et cartouche existants. Ancrages, jonctions, recouvrements et débit restent à justifier.

Vérification prévue : exemples T/U, raidisseurs identiques et distincts, voile dense, les quatre types de soutènement et cas avec épingles, mur 1000 m. Revue fraîche Impeccable requise sur les captures vectorielles et rendus PDF réels. Aucun raster de produit nouveau, aucun changement de DESIGN.md. Le moteur Impeccable étant absent, aucun téléchargement n’est lancé ; contexte et craft-floor lus directement.

## Direction contract

THESIS : donner les quantités réelles par flèches sur des plaques de taille fixe, indépendamment de la longueur physique.

OWN-WORLD : feuille A4 blanche, cartouche et couches rouge/bleu/noir existants, Arial dans les PDF et DM Sans dans l’atelier ; cotes et unités conservées.

STORY : repérer les directions V/H, les quantités et les espacements ; lire les altitudes seulement pour le soutènement, distinguer les deux nappes/attentes et les raidisseurs groupés ou différents.

FIRST VIEWPORT : plaques moyennes en haut, avec V horizontal et H vertical dans une bande de cotation séparée ; profil transversal du soutènement à droite et deux nappes de semelle en bas. Pour les voiles : plaques principale et de raidisseurs sans z, coupe de repérage en bas, feuille propre pour les dispositions différentes.

FORM : seed: none (pinned). « une longue plaque, pas forcément à l’échelle […] doubles flèches […] nombre total de barres […] aciers inférieurs […] supérieurs […] bande […] attentes […] si les raidisseurs ont le même ferraillage un plan […] suffira ».

FINISH : unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance.

Promesses observables : (1) taille de représentation bornée jusqu’à 1000 m ; (2) quantités/espacements issus des dimensions réelles, repères répétés non cumulatifs ; (3) deux nappes complètes et attentes distinctes ; (4) regroupement des seuls raidisseurs identiques et dessin des autres ; (5) annotations lisibles, sans chevauchement, dans l’atelier et le PDF réel. DESIGN.md reste conservé, aucun raster de produit ajouté.

## Revue et vérifications

La première revue a été interrompue par une limite de l’outil. Une revue complète fraîche l’a remplacée après correction du repère VJ qui croisait un espacement. Disposition `ship` sur les onze captures et les onze PDF réels, dont le cas 1000 m. Les cinq promesses sont observées ; DESIGN.md et les couches/polices sont conservés, aucun raster de produit ajouté. Les 292 tests TypeScript passent ; les huit parcours desktop/mobile sont validés, avec reprise des deux scénarios dont la donnée devait distinguer le troisième raidisseur. Les notes T/U/MS-01 sont exportées hors réseau sous CSP Tauri. La revue est graphique, sans certification des nœuds/ancrages/débit.

Les dernières pages des notes complètes T (9/9), U (10/10) et MS-01 (18/18) ont été inspectées en complément : présentation maintenue, cartouches et pieds sans chevauchement, disposition `ship` à cette portée.

## Révision des flèches et des espacements

La nouvelle demande remplace les altitudes des voiles BA par une cotation unique V/H ; les altitudes au format « z = … m » restent réservées au voile du soutènement. Chaque plaque moyenne porte une double flèche H verticale, dans une bande distincte des aciers et des textes, et une flèche V horizontale. Les effectifs et positions calculés sont conservés. Un pas usuel compatible est indiqué comme maximum (≤), sans dépasser la limite calculée ni modifier N. Sinon le pas réel est affiché arrondi au dixième de cm (≈). Les tableaux et résultats suivent la même précision pour les espacements.

Le contrat de direction est conservé avec ces corrections : FIRST VIEWPORT emploie des plaques moyennes ; STORY ne présente z que pour le soutènement ; FORM reste seed: none (pinned), « doubles flèches dans le sens perpendiculaire des aciers horizontaux […] une moyenne suffit […] altitude z […] uniquement […] voile du mur de soutènement […] au trop à un chiffre après la virgule ». La revue graphique précédente ne vaut pas pour cette révision ; une revue fraîche des rendus PDF est requise.

La revue fraîche de cette révision a rendu `ship` après ouverture des onze captures vectorielles et onze PDF réels. Flèches H perpendiculaires à deux pointes, plaques moyennes, absence de z BA et z/unité du soutènement validés graphiquement, aucun correctif matériel. Les 296 tests TypeScript passent, dont compatibilité des maxima usuels, conservation des effectifs et précision des espacements. Le modèle, les calculs et leurs contrôles gardent les valeurs non arrondies. DESIGN.md et polices/couches héritées conservés, aucun raster de produit ajouté.

Les huit parcours desktop/mobile passent. Les dernières pages des notes complètes T (9/9), U (10/10), MS-01 (18/18) ont été relues : disposition `ship` maintenue pour les flèches H, altitudes, cotes ≤/≈, deux nappes/attentes, cartouches et pieds de note.
