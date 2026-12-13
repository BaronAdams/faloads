---
name: ec1-calcul-au-vent
description: Calculer et expliquer le vent horizontal EC1 sur des bâtiments rectangulaires fermés, avec profils de terrain explicites, pressions locales et efforts par étage ; contrôler le domaine de validité.
---

# Calcul au vent — EC1

Utiliser pour une descente de charges sur voile ou bâtiment lorsqu’il faut définir l’action du vent. Source principale : Danielle Clavaud, *Actions du vent sur les bâtiments selon l’Eurocode 1 – Partie 1-4*, C3306 v1, mai 2014, PDF utilisateur de 44 pages. Base EN 1991-1-4 de première génération. Ce skill ne certifie pas les éditions ou annexes nationales postérieures.

## Entrée et décisions indispensables

1. Pays, annexe nationale, source et valeur de vb,0, période de retour, dimensions x/y, hauteur totale et niveaux, directions ±X/±Y. Ne jamais choisir une région française à partir de la seule langue de l’utilisateur.
2. Terrain par direction et profil : EN recommandé (0, I, II, III, IV) ou profil français de l’article (0, II, IIIa, IIIb, IV). Ne pas mélanger les zmin, z0 et kl des deux profils.
3. cdir, cseason, orographie co, masse volumique de l’air. Toute réduction de cdir/cseason doit être justifiée. La carte de 2014 n’est pas une carte actuelle embarquée. co saisi est une donnée à justifier ; l’orographie complexe n’est pas calculée automatiquement.
4. cs·cd : 1 uniquement dans les domaines du §6.2, sinon valeur issue d’une étude dynamique et référence. L’hypothèse « charpente avec cloisons » ne découle pas automatiquement de la présence de voiles.
5. Ouvertures : bâtiment fermé sans face dominante → enveloppe cpi = +0,2 / −0,3. Une valeur manuelle exige sa justification ; une face ouverte/dominante, un auvent ou un mur isolé n’est pas assimilé à une façade fermée.
6. Part du vent transmise au voile : donnée de l’analyse de contreventement, pas rapport des aires tributaires gravitaires.

Lire [méthode et unités](references/methode.md) et [traçabilité](references/source.md). Le script [vent_ec1.py](scripts/vent_ec1.py) fournit les pressions de référence portables ; l’application calcule en plus les zones de référence et intégrations par étage dans `src/domain/wind.ts`, avec tests de parité.

## Résultats à séparer

- qb, qp(z), ze, cr, Iv et coefficients réellement utilisés.
- Pression **locale** nette we−wi ; pas de réduction de corrélation globale sur une fixation locale.
- Résultante **globale** D/E, efforts par étage, V et M cumulés en pied de chaque étage ; pas d’ajout de cpi à une résultante fermée dans laquelle les pressions intérieures se compensent.
- G/Q verticaux restent séparés ; le vent ne devient pas un effort normal de poteau sans analyse de contreventement.
- Cas de vent opposés sont distincts ; les tableaux d’intensités positives représentent leurs valeurs absolues, pas une somme simultanée.

Pour le dimensionnement BA du voile, appeler `ec2-voile` après avoir obtenu les couples N/M/V de chaque combinaison. Ne pas additionner les maxima de cas incompatibles. Aucun autre skill n’est nécessaire au calcul aérodynamique de base.

## Limites bloquantes

Hauteur > 200 m, bâtiment non prismatique, face dominante non caractérisée, dynamique hors domaine sans coefficient justifié : ne pas produire un résultat annoncé comme complet. Les pressions normales de toiture, effets de voisinage, torsion globale et distribution des efforts entre porteurs exigent une étude complémentaire. Les anciennes études sans configuration EC1 conservent leur méthode historique avec son nom explicite jusqu’à reparamétrage.

Exécution portable : `python3 scripts/vent_ec1.py --vb0 22 --height 10 --terrain IIIb --profile fr-2014`. Tests : `python3 -m unittest discover -s tests` depuis le répertoire du skill.
