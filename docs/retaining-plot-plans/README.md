# Plots types de murs en T et en L

Ces exemples synthétiques illustrent les planches A4 paysage et les notes complètes de l’application. Ils ne correspondent à aucun site réel.

| Ouvrage | Plans seuls | Note de calcul complète | Données |
| --- | --- | --- | --- |
| Mur en T | [PDF](mur-t-plans.pdf) | [PDF](mur-t-note.pdf) | [JSON](mur-t-model.json) |
| Mur en L | [PDF](mur-l-plans.pdf) | [PDF](mur-l-note.pdf) | [JSON](mur-l-model.json) |

La vérification géotechnique précède le dimensionnement Béton Armé. Le plot illustré mesure 6,00 m, pour une longueur totale de mur de 12 m. Les résultats BA enveloppent les combinaisons ; aucune réduction favorable des besoins n’est prise pour les arrêts des barres.

Les feuilles ont un cadre à 10 mm, un cartouche 277×22 mm, une colonne graphique de 172 mm et une colonne de notes/nomenclature de 105 mm. Chaque repère possède sa forme à l’axe, ses dimensions, son effectif par plot, ses longueurs et sa masse nominale. Le plan complet comporte exactement deux pages : dessins et notes techniques à puces rondes noires, puis nomenclature pleine largeur. Tous les repères de dessin sont cerclés individuellement. Les échelles indiquées pour la coupe et le nœud sont isotropes ; les formes de façonnage et les plans réduits sont sans échelle.

Les enrobages du voile et de la semelle sont saisis séparément et pris en compte dans la résistance et dans le dessin. Les épingles 135° réservent leur diamètre avant le calcul de la hauteur utile. Les ancrages de préparation sont évalués à fyd sans réduction favorable ; les horizontales et nappes supérieures prennent une adhérence minorée. Les attentes, coudes et recouvrements sont compris dans les longueurs et masses. Les épingles, cavaliers et filants ont des repères distincts ; le fil de ligature et les chutes ne sont pas compris dans les masses de HA.

**Les plans restent non libérés pour exécution.** La poussée au vide du nœud, la pression sous les coudes, le confinement des recouvrements, le cisaillement de reprise, la durabilité, le drainage et le découpage des joints nécessitent une justification propre au projet. Le contrôle du mandrin minimum ou de la place disponible ne constitue pas cette justification. Une forme incompatible est explicitement signalée. Les cadres exigés par un taux d’acier élevé restent à compléter et rendent le métré des maintiens partiel.

Les hypothèses automatiques (plot limité à 6 m, stock de barres de 12 m, XC2 et enrobage de 50 mm si absent) sont des hypothèses de préparation à valider, **pas des prescriptions universelles de l’Eurocode ni une garantie d’adéquation au site**. Aucun visa BPE n’est créé automatiquement. Le modèle actuel n’a pas de géométrie de bêche/barbacane/chaînage pour les plots T/L : aucun de ces détails n’est inventé.

Reproduction : `npm run dev`, puis `RETAINING_PLAN_OUTPUT=/chemin/audit node tools/verify-retaining-plot-plans.mjs`. Cette commande utilise les polices Arial du cache de test privé, absentes du paquet distribué. Le moteur de dessin reste Arial/LaTeX. Pour la vérification du paquet hors réseau sous CSP Tauri : `RETAINING_DESKTOP_ONLY=1 node tools/verify-retaining-production.mjs` après le build.


Le mur de 12 m est illustré avec un plot type de 6 m (deux tronçons égaux, hypothèse de phasage à valider). La note définit le plot et précise que le métré ne couvre que ce tronçon. Les espacements de nomenclature sont des maxima entiers, généralement multiples de 5 cm, qui ne dépassent pas la limite issue du calcul ; les effectifs et masses sont recalculés après ce choix. La colonne Nomenclature donne le nombre de pièces et leur diamètre HA. Longueurs unitaires et formes sont affichées au centième ; les totaux sont calculés avant arrondi.
