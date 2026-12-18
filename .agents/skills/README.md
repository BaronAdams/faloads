# Skills du projet CaliSigma Structural

Ce dossier conserve les **16 skills métier et design effectivement utilisés pour le projet**, avec leurs références, exemples, scripts et fichiers d’attribution. Il s’agit des dernières versions **locales utilisées et amendées ici**, pas d’une mise à jour automatique depuis Internet. Un nouveau checkout du dépôt les récupère sans dépendre de l’ancien chat.

| Skill | Rôle |
| --- | --- |
| [ec2-predimensionnement](ec2-predimensionnement/SKILL.md) | Dimensions initiales sourcées, règles Husson et réactivité des paramètres |
| [ec7-soutenement](ec7-soutenement/SKILL.md) | Poussées, combinaisons et vérifications géotechniques des murs |
| [ec2-soutenement](ec2-soutenement/SKILL.md) | Voile, patin, talon et enveloppes des contreforts avec la flexion CaliSigma |
| [ec7-semelle](ec7-semelle/SKILL.md) | Portance, glissement drainé et tassement Ménard |
| [ec2-semelle](ec2-semelle/SKILL.md) | Armatures inférieures, cisaillement et poinçonnement |
| [ec1-calcul-au-vent](ec1-calcul-au-vent/SKILL.md) | Exposition EC1, façades, efforts horizontaux par étage |
| [ec2-compression-simple](ec2-compression-simple/SKILL.md) | Compression centrée, armatures et dispositions |
| [ec2-effort-tranchant](ec2-effort-tranchant/SKILL.md) | Cisaillement, bielles, armatures transversales et ancrages |
| [ec2-flexion-composee](ec2-flexion-composee/SKILL.md) | Interaction N/M, élancement, second ordre |
| [ec2-flexion-simple](ec2-flexion-simple/SKILL.md) | Flexion et ELS, complément fissuration/flèche conservé |
| [ec2-poteau-complet](ec2-poteau-complet/SKILL.md) | Orchestration du dimensionnement du poteau |
| [ec2-poutre-complet](ec2-poutre-complet/SKILL.md) | Poutre continue, enveloppes, ancrages et épures |
| [ec2-torsion](ec2-torsion/SKILL.md) | Torsion et contrats d’interaction avec les autres skills |
| [ec2-voile](ec2-voile/SKILL.md) | Voile plein avec raidisseurs transversaux participants, dispositions et chaînages |
| [impeccable](impeccable/SKILL.md) | Conception UI/UX et revue de finition |
| [unslop](unslop/SKILL.md) | Affinement visuel et cohérence d’interface |

## Retrouver la version exacte

[versions.lock.json](versions.lock.json) enregistre l’inventaire, les dépendances, les versions amont connues et les empreintes SHA-256 de tous les fichiers. Pour les skills issus des ZIP utilisateur et sans numéro de version, l’empreinte du contenu identifie le snapshot exact. Les dépendances incluent des appels **conditionnels au niveau de l’agent**, pas uniquement des imports Python.

```bash
python3 tools/verify-project-skills.py
```

La commande se lance à la racine du dépôt, sans réseau. Elle contrôle les empreintes, les dépendances locales et les copies des moteurs présentes dans `public/ec2-engine/skills`. Après une modification volontaire et vérifiée d’un skill :

```bash
python3 tools/verify-project-skills.py --update
python3 tools/verify-project-skills.py
```

Committer ensemble le skill et son manifeste actualisé. Les caches, fichiers `__pycache__`, binaires téléchargés et secrets ne font pas partie du snapshot. Les attributs Git préservent les octets et fins de ligne d’origine, y compris sous Windows ; les formats historiques des fichiers sources tiers ne sont pas réécrits.

## Utilisation dans un nouveau chat

Ouvrir le dépôt dans Codex, lire cet index, puis **seulement les SKILL.md pertinents pour la tâche**. Leur présence dans Git ne garantit pas qu’un service tiers ou qu’un outil système soit installé. Les scripts EC2 Python restent exécutables directement ; certains skills, notamment flexion simple et effort tranchant, sont des méthodes et références sans API Python propre. Ne pas leur inventer une API.

- Les skills Poteau et Voile retrouvent les moteurs de leurs skills frères. Les références relatives sont conservées.
- Les scripts et adaptateurs de l’application restent dans `public/ec2-engine/` ; les archiver ne modifie aucune formule ni la couverture des calculs. Les limites de chaque méthode restent applicables.
- Impeccable est conservé au format Codex : skill **4.9.1**, moteur épinglé **0.1.24**, sources et définitions d’agents incluses. Le lanceur portable vérifie son moteur. Sur une nouvelle machine, son premier appel peut télécharger le binaire correspondant ; une simple lecture de ce dossier ne le télécharge pas. Aucun hook, service ou agent n’est installé automatiquement par ce commit.
- Les scripts Unslop utilisent Playwright lorsqu’ils sont invoqués. Ses illustrations restent des ressources de référence ; ne pas les charger systématiquement.

Les outils fournis par l’environnement Codex (aide PDF système, connecteur GitHub, ordinateur Cloud, génération d’images) ne sont pas des skills métier de ce dépôt. Ils restent dépendants des capacités et connexions du nouveau chat ; copier leurs réglages locaux ou identifiants ne les rendrait pas portables. Pour les PDF de l’application, utiliser les générateurs existants et la [documentation de reprise](../../docs/reprendre-projet.md).

## Provenance et attribution

Les skills EC2 d’origine proviennent des ZIP fournis par l’utilisateur ; les compléments locaux, exemples, errata et limites sont conservés. Les PDF et ouvrages complets ne sont pas redistribués.

- **Impeccable** — Paul Bakaus, [pbakaus/impeccable](https://github.com/pbakaus/impeccable), snapshot `2b86d9c07b97d4bed7de23583e1bd1e58dd2baae`, licence Apache-2.0. [Licence](impeccable/LICENSE), [notices](impeccable/NOTICE.md) et [provenance](impeccable/INSTALLATION.json) incluses.
- **Unslop** — Damir Sokolovsky (@heydamir), [heydamir/unslop](https://github.com/heydamir/unslop), snapshot `97daa3eb365670ea3f87ed85356cbfcee18105a5`, licence CC-BY-4.0. [Licence](unslop/LICENSE), [citation](unslop/CITATION.cff) et [provenance](unslop/INSTALLATION.json) incluses. Le contenu local installé est conservé sans modification.
