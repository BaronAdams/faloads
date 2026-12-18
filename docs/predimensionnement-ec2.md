# Prédimensionnement EC2 et détails des plans

Le prédimensionnement propose une géométrie initiale. Le calcul explicite vérifie ensuite la résistance dans le domaine de chaque projet ; une proposition de section ne constitue pas un verdict de conformité.

## Utilisation

Dans la géométrie de Poteau, Poutre, Voile, Semelle et Mur en T, cocher **Prédimensionner automatiquement**. Pour Escalier et Plancher, l’option est dans les données géométriques de leur pré-étude.

- Les dimensions proposées ont un cadenas, un fond accentué et sont en lecture seule. Les données utilisées par la méthode restent modifiables.
- Modifier une donnée pertinente recalcule immédiatement les dimensions. Appliquer les paramètres conserve le fonctionnement habituel ; Annuler conserve l’étude précédente.
- Décocher conserve les dernières dimensions et autorise leur modification. Le choix est enregistré avec le projet. Les anciennes études restent manuelles.
- Une donnée manquante ou un cas hors méthode est expliqué ; les paramètres ne peuvent pas être acceptés comme une proposition automatique valide.
- Modifier les dimensions ou les actions d’une fondation invalide les confirmations géotechniques concernées. Elles restent à renouveler après vérification du nouveau cas.

## Méthodes et hypothèses

| Élément | Méthode de départ | Données et limites |
| --- | --- | --- |
| Poteau | Coffrage en compression avec 1 % d’acier supposé ; λ ≤ 20ABC/√n | Effort ELU, béton, acier, hauteur et longueurs efficaces ; carré ou cercle. σs=min(fyd ; 400 MPa), γc=1,5. Les moments et le second ordre sont vérifiés au calcul complet. Les éléments trop courts pour le domaine poteau sont exclus. |
| Voile | Même dépistage de compression/élancement par épaisseur, avec enveloppe N+6\|M∥\|/L | Voile plein, L≥4t ; aucun crédit favorable des raidisseurs ou retours dans la proposition initiale. Le calcul complet inclut le moment hors plan et conserve son second ordre. |
| Poutre | h>L/14 en travée isolée ; h>L/18 en rive continue ; h>L/20 en travée intérieure ; b≥max(a ; h/2) | Hauteur uniforme enveloppant toutes les travées ; portées entre axes et largeur des appuis. Arrondi strict à 5 cm. Le hourdis d’une section en T reste à renseigner. |
| Dalle pleine | Lx<25e/30e/35e en une direction ; Lx<30e/30e/35e en deux directions | Respectivement travée isolée/de rive/intermédiaire. Lx est la petite portée et e l’épaisseur totale. Arrondi strict au centimètre. Le fonctionnement dans une/deux directions doit correspondre aux appuis réels. |
| Paillasse | EC2 §7.4.2, expressions 7.16/7.17, et flexion d’une bande de 1 m | Volée isostatique ; portée horizontale, charges permanentes suivant pente hors paillasse, exploitation horizontale. Poids propre de paillasse itéré ; ρ=0,005, HA12 et enrobage 30 mm supposés. Les marches et finitions sont à inclure dans g. |
| Semelle | Portance de toutes les combinaisons ELU/ELS, puis hauteurs utiles liées aux débords | Charge verticale centrée sans effort horizontal ; poids propres et facteurs géotechniques issus du calcul EC7. Débords sensiblement égaux ; d≥débord/2. Tassements, rigidité, cisaillement, poinçonnement et ancrages restent au calcul complet. |
| Mur en T | Figure ADETS 5.46 : B0=0,20+0,45H, majoration de 15 %, semelle H/12 | H inclut la semelle. L’adaptateur résout cette hauteur après arrondi et enveloppe le fruit par un voile constant. Ces proportions dépendent de H ; elles ne remplacent pas les vérifications de pente, charges, glissement et portance. |

Les murs poids, en L et à contreforts gardent leur saisie manuelle : la figure de prédimensionnement vérifiée concerne le mur console en T. Les autres projets sans méthode de départ fournie, notamment le dallage sur terre-plein et le chaînage, conservent leur domaine propre.

Les tableaux de poutres et de dalles proviennent des photos attribuées à **J.-M. Husson** fournies pour cette évolution. Ces photos ne présentent pas de méthode de poteau ; elles ne sont pas utilisées pour en inventer une. Les proportions de guide et les hypothèses de taux d’acier sont distinguées des exigences normatives EC2.

## Recommandations des descentes

Les descentes sur poteau/voile isolé utilisent le même dépistage de compression et d’élancement avec la hauteur de chaque niveau, sous l’hypothèse explicite l₀=H. Le poids propre est déjà inclus dans l’effort cumulé : il n’est pas ajouté une seconde fois.

Dans le bâtiment, le tableau de cumul ajoute le carré de poteau proposé ; le tableau **Sections de départ** propose les poutres, voiles et dalles pleines rectangulaires du niveau courant. Le béton des recommandations est indiqué et enregistré. Sans analyse de continuité spécifique, les poutres et dalles utilisent l’hypothèse isostatique de départ. Les sections déjà saisies pour les poids propres ne sont pas remplacées automatiquement.

Les recommandations figurent aussi dans les notes sélectionnant l’étape correspondante. Une recherche hors du domaine indique **Étude spécifique**.

## Plans des voiles et du soutènement

Les plans reprennent les nappes calculées et ajoutent :

- U aux rives libres et en tête, avec longueur de retour de départ ; un détail qui ne loge pas reste signalé.
- Épingles quand la dispense EC2 §9.6.4 ne s’applique pas : maillage proposé ≥4/m².
- Cadres et maintien des barres dans les zones où As,v>0,02Ac, avec pas réduit suivant §9.5.3.
- Ligatures d’assemblage aux croisements ; aucune résistance structurelle n’est attribuée au fil de ligature.
- VJ aux jonctions, comme repère de principe dont les efforts, le diamètre et les ancrages restent à justifier.

Les planches **BA-VE / BA-V01** et **MS-01** présentent des plaques longitudinales schématiques avec doubles flèches, effectifs et espacements réels par face. Les raidisseurs identiques partagent une plaque et les autres sont distingués. Le soutènement comporte un profil transversal proportionnel et deux plans de la semelle entière, nappes inférieure/supérieure et bande des attentes A1/A2. Les U, épingles, cadres et ligatures sont intégrés aux dessins de l’ouvrage. Lorsqu’un maintien transversal est requis, son diamètre est réservé sous l’enrobage et les sections sont recalculées avec le nouvel axe des barres principales. Le contrôle d’encombrement du soutènement inclut sa tête. Ces dispositions ne constituent pas un calcul d’armatures de cisaillement ni une validation des jonctions.

La note du voile commence par une géométrie orthogonale annotée : vue en plan, élévation, L/H/t, faces, axes et repères des raidisseurs. Les positions et dimensions des raidisseurs sont détaillées dans le tableau associé.

Exemples mis à jour : [voile en T et voile en U](voiles-T-et-U/README.md), [note du soutènement MS-01](soutenement-exemple/note-mur-MS01.pdf).

## Sources et reproduction

Le [skill versionné](../.agents/skills/ec2-predimensionnement/SKILL.md) et sa [méthode](../.agents/skills/ec2-predimensionnement/references/methode.md) conservent les liens ADETS/Concrete Centre, la transcription des photos, les unités et les hypothèses d’arrondi. Son moteur TypeScript est importé directement par l’application. Les moteurs modifiés des skills Voile et Soutènement restent synchronisés avec leurs copies embarquées.

```bash
python3 tools/verify-project-skills.py
npm test
npm run test:ec2
npm run build
npm run test:e2e -- e2e/preliminary.spec.ts
node tools/verify-preliminary-production.mjs
```

Les audits de production utilisent Chromium et les polices privées de test déjà décrits dans le README. Ils n’effectuent aucune requête externe depuis l’application sous test. Les captures ne sont pas affichées automatiquement.

## Validation de cette évolution

279 tests TypeScript et 94 tests Python, avec les références indépendantes, ont réussi. Les 56 contrôles ciblés ont été rejoués après la correction d’arrondi en centimètres. Les 30 scénarios desktop/mobile concernés sont validés ; trois ont réussi lors d’une reprise séquentielle après dépassement de délai pendant les exports concurrents.

Les audits du build ont vérifié les deux notes T/U et les quatre géométries de soutènement hors réseau sous CSP Tauri. Les exemples PDF réunissent les trois vues et les maintiens sur une seule planche par ouvrage : neuf pages pour T, dix pour U et dix-huit pour MS-01. Le texte extrait ne contient aucun caractère de remplacement. La revue visuelle a porté sur les formulaires clairs/sombres, les états manuel/erreur et les pages PDF de géométrie/ferraillage/détails. Elle ne constitue pas une validation de résistance des jonctions ou d’exécution.

Révision des plans complets : une seule planche paysage par ouvrage, sans page autonome de formes. Contrôles : 287 tests TypeScript, huit scénarios desktop/mobile ciblant voiles et soutènements, intégrité des 16 skills / 195 fichiers. Les générateurs partagent les cages physiques entre les vues et affichent les armatures de maintien dans l’ensemble. La relecture graphique a résolu les cinq points de composition identifiés ; elle ne valide pas les nœuds ni les ancrages.

## Plaques de répartition des armatures

La présentation courante remplace les longues projections par des plaques cotées sans échelle : doubles flèches, nombres de barres et pas réel, altitudes repérées. Les raidisseurs identiques partagent une plaque avec multiplicité ; les autres sont distingués. Le soutènement garde son profil transversal proportionnel et deux plans complets de semelle, aciers inférieurs/supérieurs et bande d’attentes A1/A2, sans plan global du voile. Les effectifs sont calculés sur la longueur physique, sans recouvrement commercial ajouté ; leur répétition aux altitudes ne les multiplie pas. Les autres limites de calcul restent identiques.

Les plaques sont désormais moyennes, avec la double flèche H verticale dans une bande de cotation séparée. Les altitudes « z = … m » sont réservées au voile de soutènement ; les voiles BA et raidisseurs sont cotés V/H sans altitudes. Les cotes d’espacement usuelles sont des maxima compatibles (≤) vérifiés contre le pas réel, la limite du calcul et le même effectif. À défaut, le pas réel est arrondi au dixième de cm (≈). Les calculs conservent la précision d’origine ; les tableaux de résultats affichent aussi au plus une décimale pour les pas.
