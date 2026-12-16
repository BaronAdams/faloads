---
name: ec2-predimensionnement
metadata:
  version: 1.0.0
description: Proposer des dimensions de départ sourcées pour poteaux, voiles, poutres, dalles pleines, paillasses, semelles et murs en T, dans les études EC2 de première génération.
---

Lire [méthode, sources et limites](references/methode.md). Le moteur pur [preliminary.ts](scripts/preliminary.ts) est importé par l’application ; `src/domain/preliminary-models.ts` adapte ses unités et modèles.

Le prédimensionnement fournit une géométrie initiale, jamais une conformité générale. Distinguer les critères normatifs EC2 et les proportions de guides. Ne pas appliquer les tableaux Husson des **poutres et dalles** aux poteaux. Ne pas mélanger EC2/BAEL ou annexes nationales.

## Procédure

1. Identifier les unités, le système structural, les appuis, les charges et le béton. Refuser valeurs non finies, résistances absentes et cas hors méthode.
2. Poteaux/voiles : appliquer le coffrage en compression conventionnelle avec un taux d’acier de départ déclaré de 1 %, puis le critère λ≤20ABC/√n. Dépendances : `ec2-compression-simple`, `ec2-flexion-composee`, `ec2-voile` pour les calculs complets. Une recommandation ne permet pas d’omettre moments/imperfections/second ordre lors du calcul complet.
3. Poutres/dalles : lire les tableaux des photos retranscrites et leur sens des inégalités strictes. Dépendances conditionnelles `ec2-flexion-simple`, `ec2-poutre-complet`. Pour les paillasses, combiner EC2 §7.4.2 et résistance de flexion avec charges et poids propre actualisés.
4. Semelles : appeler `ec7-semelle` pour la portance des combinaisons, après ajout des poids propres, et proposer les hauteurs par débords. Dépendance `ec2-semelle` pour le calcul ultérieur complet. Aucun prédimensionnement BA automatique sous moment ou effort horizontal.
5. Soutènement : les proportions de la figure ADETS 5.46 concernent le mur console en T. Employer la hauteur **totale semelle comprise**. Appeler ensuite `ec7-soutenement`, puis `ec2-soutenement`. Les autres familles restent en saisie manuelle tant qu’une méthode de départ adaptée n’est pas documentée.
6. Interface : option explicite, désactivée pour les anciennes études ; champs dérivés `readOnly`, données d’entrée toujours modifiables. Toute modification pertinente recalcule ; décocher conserve les dernières dimensions. Une erreur doit rester visible et empêcher l’acceptation/calcul de dimensions devenues inadaptées. Persister l’option et les valeurs avec le modèle. Respecter Annuler/Appliquer et la péremption des résultats.

## Unités et arrondis

Le moteur utilise m, kN et MPa ; les adaptateurs convertissent les sections en cm lorsqu’exigé par l’ancien modèle. Arrondis des poteaux/poutres à 5 cm, voiles/dalles à 1 cm, semelles à 5 cm : conventions de projet, pas exigences universelles EC2. Un arrondi strict est utilisé pour L<k·e et h>L/k, y compris à égalité exacte.

Les hypothèses numériques, les limites et les vérifications finales restent visibles dans l’interface et les notes. La provenance éditoriale et le nom du skill restent dans la documentation de développement.
