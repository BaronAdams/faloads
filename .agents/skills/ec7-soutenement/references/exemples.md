# Références et écarts

## Cerema, tableaux 38–39, p.89

Pour B=3,20 m et V=384,6 kN/m, M=−36,0 kN·m/m, e=−0,093603745 m, ie=0,941497660. Le tableau arrondit e à 0,09 et ie à 0,94. Les seuils sont 1/15 à l’ELU et 1/2 aux ELS. Le test porte sur la vérification du torseur, indépendamment de l’écran incliné qui a fourni ces efforts.

## Cerema, tableau 21, p.55 et tableau 22, p.57

Avec B=3,20 m, les efforts précédents et qnet=897,6 kPa corrigé (tableau 41), Rv,d=1931,630399 kN/m en méthode in situ, γR,d,v=1. Pour V=330,3 kN/m et δa=30°, Rh,d=192,625044 kN/m. Les valeurs sont recalculées sans les arrondis intermédiaires du livre.

## ADETS, tableaux 5.8–5.11, pp.33–42

La combinaison C1 du tableau 5.8 donne H=149,85 et Rh,d=144,69 kN/m. Malgré le commentaire qui accepte le faible écart, la vérification est **défavorable**, 149,85>144,69. Au tableau 5.9, le seuil ELS imprimé 1/15 doit être remplacé par 1/2 selon le Cerema et la NF P94-281. Les coquilles ne sont pas reprises dans le moteur.

Les pressions au pied du voile données p.41 sont 32,09 et 3,45 kPa. Pour H=4,65 m, l’intégration donne 74,60925 kN/m et 115,644338 kN·m/m pour le sol, 16,0425 kN/m et 37,298813 kN·m/m pour q=10 kPa et Kah=0,345. Le tableau emploie ensuite q=15 kPa dans plusieurs lignes, ce qui donne 24,06375 et 55,948219. Il faut distinguer ces deux entrées.

## Cas analytique Coulomb

Pour β=δ=0 et φ=30°, Ka=tan²(45°−φ/2)=1/3. Pour H=3 m, γ=18 kN/m³, poussée=27 kN/m, moment au pied=27 kN·m/m. Une surcharge de 10 kPa ajoute 10 kN/m et 15 kN·m/m. Les tests vérifient aussi l’équilibre exact de la réaction, l’absence de traction et les combinaisons avec Q retiré.

## Vérification exécutable

Les références arithmétiques, équilibres et contrats entre les deux skills sont contrôlés dans `tests/ec2/test_retaining.py`, à la racine du dépôt : `python3 -m unittest discover -s tests/ec2 -p test_retaining.py`. Le cas synthétique du projet est dans `tools/fixtures/retaining-example.json`. Les calculs du site, le contenu des justifications externes et les détails hors domaine ne sont pas remplacés par ces tests.
