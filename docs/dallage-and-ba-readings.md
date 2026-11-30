# Dallage et lecture des diagrammes BA

Le catalogue propose désormais **Dallage** à la place de Balcon, avec une icône de coupe sur sol, treillis et charges descendantes (`10D`, variantes claire/sombre, dessin vectoriel original). Les projets Balcon existants conservent leur type, leurs calculs et leur export : ils ne sont ni supprimés, ni convertis en dallage.

Le nouveau projet est une **pré-étude de dallage sur terre-plein** : géométrie, volume, poids propre, G/Q uniformes, combinaisons et comparaison avec une épaisseur nominale minimale. Il ne justifie pas la flexion sur support déformable, le sol, les joints, le poinçonnement ou le ferraillage. Une charge ponctuelle reste une donnée séparée à étudier ; elle n'est pas répartie artificiellement sur la surface. Ces limites figurent dans l'interface et la note PDF.

Repères de minimum nominal : 12 cm en maison individuelle, 13 cm pour les autres locaux à charges modérées, 15 cm pour les usages industriels ou une charge répartie > 10 kN/m² ou ponctuelle > 10 kN. Voir NF DTU 13.3 (2021) et le [Guide Dallages CIMbéton 2024](https://www.infociments.fr/sites/default/files/articles/pdf/CIM%20Be%CC%81ton_Guide%20dallage%202024_09%20VF%2BBD_6.pdf). Ce filtrage ne suffit pas à choisir l'épaisseur du projet.

Les diagrammes Poutre BA reprennent les enveloppes calculées, avec lecture simultanée des bornes maximale et minimale. L'abscisse correspond à la longueur efficace de la travée employée dans l'analyse ; les valeurs positives sont dessinées vers le haut.

Poteau BA expose N, My et Mz par combinaison. My/Mz sont les profils du **premier ordre** renvoyés par `moment_profile` du skill d'origine. N est explicitement le **N de dimensionnement au pied, constant sur la hauteur**, comme dans le moteur du skill : il ne prétend pas représenter N(z) exact. Les vérifications du second ordre restent dans les résultats. La hauteur z part du pied, et l'ordonnée locale positive est à gauche de l'axe vertical.

Le trait blanc de projection et la lecture des valeurs réutilisent le composant des analyses structurales : survol à la souris, saisie d'une position puis Entrée, contrôle de plage ; sur mobile, bouton « Lire une position ». Une modification des données masque les valeurs périmées jusqu'au prochain calcul.
