# Détail et métré des plots T/L

Le moteur de résistance reste `scripts/retaining_rc.py`, avec la flexion, l'ELS et le cisaillement communs. La préparation du plan est dans `src/domain/retaining/plot-detailing.ts` ; le gabarit dans `plot-plan.ts`. Les poids/contreforts gardent leur plan antérieur.

## Conventions conservatrices

EN 1992-1-1:2004 §§8.3–8.7, tableau 8.1N, figure 8.5. Le détail utilise σsd=fyd, α1…α5=1, sans crédit de forme/confinement. fctd=0,7×0,3fck^(2/3)/1,5 ; fbd=2,25η1fctd (φ≤32 mm). η1=1 pour les verticales, 0,7 pour les horizontales et nappes supérieures à défaut de séquence de bétonnage prouvant une bonne adhérence. lbd=max(φσsd/(4fbd),10φ,100 mm), arrondi au cm supérieur. Pour 100 % de recouvrements à la même section, α6=1,5 et l0=max(1,5lb,rqd,15φ,200 mm), arrondi au cm supérieur. Cette convention enveloppe le minimum 0,3α6lb,rqd, sans réduction favorable. Les contrôles locaux des §8.7.2/8.7.4 (écartement, confinement et armatures de recouvrement) restent requis.

Deux repères de verticales, deux d'attentes en L, deux d'horizontales intérieures, un d'épingles 135°. Chaque nappe de chaque débord existant reçoit un repère transverse et un longitudinal. Des U de rive sont métré séparément. Les ligatures de fil ne sont pas des HA et sont exclues de la masse d'acier de structure. Les formes sont définies à l'axe ; mandrin minimum 4φ pour φ≤16, 7φ au-delà. La longueur d'un coude est analytique, rθ, avec retranchement des tangentes ; le dessin échantillonne ce même cercle. Les queues droites des épingles sont ≥max(5φ,50 mm) après tangence. Les aciers horizontaux du voile sont intérieurs aux verticales.

Les aciers supérieurs du talon traversent l'épaisseur du voile et dépassent le nu aval de lbd ou sont coudés vers le bas. Les inférieurs du patin dépassent le nu amont de lbd. On ne rabote jamais une longueur demandée pour la faire tenir : la forme incompatible est signalée. La pression du béton sous le coude (éq.8.1) et la poussée au vide du nœud ne sont pas déclarées vérifiées par le seul respect du mandrin minimum.

## Quantités

N=ceil((L−2a)/emax)+1 ; pas réel=(L−2a)/(N−1), une position si longueur libre nulle. L est la longueur **du plot**, pas celle du mur entier. Un filant trop long est divisé en n=max(1,ceil((Lfilant−l0)/(Lstock−l0))) tronçons égaux, de longueur (Lfilant+(n−1)l0)/n. Les recouvrements supplémentaires sont comptés, leurs emplacements et le confinement restent à valider ; aucun arrêt décalé n'est inventé. Masses nominales kg/m : 6=.222, 8=.395, 10=.617, 12=.888, 14=1.208, 16=1.578, 20=2.466, 25=3.853, 32=6.313. Masse=nombre×longueur développée×masse linéique, sans chutes ni fil de ligature.

Les hypothèses absentes sont signalées : plot min(6 m,Lmur), stock 12 m, exposition XC2, enrobage de calcul 50 mm si absent. **Ni le découpage des plots ni XC2 ni 50 mm ne sont des prescriptions universelles de l'EC2 ou une garantie de prudence pour tous les sites.** Vérifier agressivité, gel/chlorures, support et durée d'utilisation. Les enrobages nominaux voile/semelle sont distincts et sont transmis aux sections de calcul correspondantes avant la réserve des épingles. Les anciennes études conservent leur enrobage commun en repli. Ne jamais utiliser un enrobage graphique différent de celui du calcul.

Pas de bêche, barbacane, chaînage ou joint fictif : leur géométrie n'existe pas dans le modèle T/L actuel. Une référence géotechnique déclarée ne remplace pas le dossier de site ni une validation du plan d'exécution. Le titre/phase/visa saisis n'autorisent pas automatiquement une mention BPE.

## Contrôles

`plot-plan.test.ts` : valeurs indépendantes d'adhérence, arcs exacts, extension au-delà des faces opposées, masses, folios, cohérence des repères, taille du cadre, grands murs, formes impossibles et suspension géotechnique. `tools/verify-retaining-plot-plans.mjs` : export PDF réel Arial/LaTeX, T/L. Inspecter les rendus des planches et du PDF complet, y compris le pied intégré au cartouche.


## Présentation en deux pages et espacements entiers

Le contrat courant impose exactement deux planches : dessins et notes à puces rondes noires, puis nomenclature pleine largeur. Les annotations des repères sont cerclées individuellement, y compris les couples de nappes. La colonne « Nomenclature » porte le nombre de pièces HA et le diamètre (ex. 28 HA12), à côté de leur zone et rôle ; « Nb/plot » reste explicite. Les longueurs unitaires sont affichées au centième de mètre, comme les formes cotées ; totaux et masses utilisent les longueurs développées avant arrondi, avec cette convention indiquée en pied de tableau.

Le pas nominal est un maximum entier en cm, arrondi vers le bas à un multiple de 5 cm si compatible avec l’espacement libre minimal ; sinon à un cm entier compatible. Aucun pas n’est arrondi vers le haut au-delà de la limite issue du calcul. Recalculer N et les positions exactes à partir du pas retenu, puis les quantités et masses. Contrôler l’espacement libre réellement obtenu ; si aucun pas entier n’est admissible, demander de revoir diamètre ou géométrie plutôt que produire une cote fausse. Le taux réel des verticales après choix du pas signale les besoins de cadres au-delà de 2 % et un dépassement de 4 %. Les contraintes de site et nœuds restent hors validation automatique.

La définition du plot (tronçon de voile et semelle correspondante), Lmur et Lplot figurent dans la note et les notes de plan. Les masses sont celles du seul plot. Le plan de joints, la continuité des armatures et le traitement des tronçons restants sont des données du projet ; la longueur du plot n’est pas une valeur prescrite par l’Eurocode.
