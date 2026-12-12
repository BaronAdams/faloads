# ec2-torsion

Skill autonome de torsion des poutres en béton armé, fondé sur le chapitre
fourni par l'utilisateur de *Pratique de l'Eurocode 2*.

Point d'entrée : [SKILL.md](SKILL.md). Les références détaillent les
formules, pages du cours, corrections, exemples et contrats de dépendance.

Installation locale effectuée dans `.agents/skills/ec2-torsion` du dépôt.
Le ZIP contient ce même dossier et peut être extrait dans le répertoire
de skills d'une autre installation. Les dépendances ne sont pas recopiées :
conserver `ec2-effort-tranchant` et `ec2-flexion-simple` à côté ;
`ec2-poutre-complet` intervient pour l'analyse/les ancrages ;
`ec2-flexion-composee` est conditionnel à un N non nul, non pris en charge
par le noyau torsion actuel.

Python 3.10+ et bibliothèque standard uniquement :

```bash
python3 scripts/selftest.py
python3 scripts/torsion_ec2.py examples/auvent-loads.json --mode auvent
python3 scripts/torsion_ec2.py examples/auvent-design.json --output auvent.json
python3 scripts/torsion_ec2.py examples/bridge-box-design.json
```

Validation : **21 tests** incluant les deux applications du cours, le cumul
par paroi, les signes, les unités et les entrées invalides.
Le résultat est un contrôle ELU de torsion partiel, jamais une validation
globale automatique du ferraillage ou des ELS. Voir `pending_checks`.

La version actuelle de l'application CaliSigma Structural et les autres
skills n'ont pas été modifiés. Les propositions d'interface sont séparées.
