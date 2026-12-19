# Plans de plots de soutènement T/L

Mode Read, extension vectorielle du PDF existant. Gabarit fixé par la demande ; Arial, mathématiques LaTeX et couleurs de couches conservés. Aucun raster livré.

## Direction contract

THESIS : comprendre la cage et les hypothèses sur la première page, retrouver chaque repère et son métré dans une nomenclature pleine largeur sur la seconde.

OWN-WORLD : A4 blanc, cadre noir à 10 mm, cartouche bas pleine largeur, traits béton et aciers existants ; aucune modification de DESIGN.md.

STORY : comprendre les deux faces, les deux nappes de semelle, les ancrages et les hypothèses restant à valider avant exécution.

FIRST VIEWPORT : page 1, 172 mm de dessins et 105 mm de notes à puces rondes noires ; page 2, nomenclature sur 277 mm. Cadre à 10 mm et cartouche 277 × 22 mm sur les deux pages, repères de dessin cerclés, coupe et nœud à échelles isotropes.

FORM : seed: none (pinned). « Le plan complet de ferraillage doit être sur 2 pages », « puce ronde noire », « annotations des repères doivent être entourées d’un cercle ».

FINISH : unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance.

Promesses : cadre fermé sans débordement ; références dessin/nomenclature communes ; longueurs développées et masses cohérentes ; exactement deux planches au même gabarit ; hypothèses et nœuds ouverts explicitement signalés. La revue graphique ne certifie pas les calculs de structure.

## Vérification de finition

Les sept planches et quatre captures de saisie desktop/mobile ont été ouvertes par la revue fraîche. Le finding matériel de croisement des rappels a été corrigé : tri des attaches réelles et éventails derrière un rail commun par côté. Le verdict pass est `ship`, à la portée des corrections scorées ; ce n’est pas une certification structurelle ou une nouvelle revue complète du corps des notes. Les libellés ont aussi été contrôlés par recapture PDF et tracés vectoriels.

Contrôles complémentaires : cadre et bornes des glyphes réels ; pages 297×210 mm ; identité pixel des planches seules et intégrées ; cas T (131 contrôles calculés favorables) et L (124), formes incompatibles et grands murs ; suite TypeScript, 96 tests Python plus références, six parcours desktop/mobile ; exports du paquet construit hors réseau sous CSP Tauri pour les quatre types, suspension et repli sans worker. DESIGN.md et les polices/couleurs de produit restent conservés. Le détecteur natif est absent (sonde 127), sans installation automatique. Aucun raster de produit ajouté.

## Révision demandée : deux pages

Le nouveau contrat utilisateur remplace la pagination précédente : exactement deux A4 paysage, cadre à 10 mm et cartouche bas conservés. Page 1 : dessins de ferraillage à gauche, notes techniques à puces rondes noires à droite. Page 2 : nomenclature pleine largeur, sans répétition du bloc de notes. Les repères de dessin sont cerclés individuellement et restent lisibles ; chaque ligne de tableau présente le nombre de HA et leur diamètre. Espacements nominaux entiers compatibles avec les limites de calcul ; effectifs et masses recalculés si le pas retenu diminue. Longueurs unitaires affichées au centième comme les formes, totaux calculés avant arrondi. Définition du plot et distinction Lmur/Lplot explicites dans la note et les planches. Direction épinglée : « Le plan complet de ferraillage doit être sur 2 pages » ; aucune modification de DESIGN.md.

## Finition de la révision à deux pages

Revue fraîche `ship` sur les quatre captures des PDF réels T/L : page1 dessins et puces noires, page2 nomenclature pleine largeur, repères cerclés, maxima d’espacement entiers et longueurs unitaires au centième. Aucun finding matériel. Cette revue graphique ne certifie pas la structure et ne porte pas sur tout le corps des notes ; la définition du plot dans le corps des deux notes a été contrôlée séparément. Pages A4 297×210 mm et identité pixel des planches seules/intégrées vérifiées. Tests : 307 TypeScript, 16 Python de soutènement, build ; exports du paquet construit hors réseau sous CSP Tauri pour les quatre types, suspension et repli sans worker réussis. DESIGN.md conservé, aucun raster de produit ; détecteur absent (sonde127), sans installation. Le périmètre UI est inchangé.
