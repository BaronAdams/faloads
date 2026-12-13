# Références de contrôle

Le fichier `tests/ec2/test_retaining.py` effectue les comparaisons contre les équilibres analytiques et le moteur de flexion utilisé par Poutre BA. Les constantes et les conventions d’acier sont identiques.

L’exemple ADETS §4.5 p.42 applique un coefficient 0,85 à la compression du béton et un abaque. L’adaptateur CaliSigma conserve αcc=1 et son propre calcul µ/α/z. Une comparaison d’acier avec l’exemple doit donc conserver cette différence explicite, ainsi que la surcharge 10 ou 15 kPa effectivement retenue.

Le cas original de démonstration emploie H=3 m, B=3,20 m, un voile de 0,35 m, une semelle de 0,45 m, un patin de 0,80 m et un talon de 2,05 m. γ=18 kN/m³, φ=32°, β=0, qQ=10 kPa, HA12 et cnom=50 mm. Les références de stabilité et de déplacements sont pédagogiques. Le besoin de flexion au pied est 54,339 kN·m/m. Le test vérifie que les sections BA sont absentes si la géotechnique est défavorable et qu’une surcharge croissante augmente l’effort de flexion.

## Vérification exécutable

Les références arithmétiques, équilibres et contrats entre les deux skills sont contrôlés dans `tests/ec2/test_retaining.py`, à la racine du dépôt : `python3 -m unittest discover -s tests/ec2 -p test_retaining.py`. Le cas synthétique du projet est dans `tools/fixtures/retaining-example.json`. Les calculs du site, le contenu des justifications externes et les détails hors domaine ne sont pas remplacés par ces tests.
