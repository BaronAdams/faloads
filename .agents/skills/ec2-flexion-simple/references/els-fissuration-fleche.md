# Complément ELS — fissuration et déformation (7 décembre 2026)

Lire ce complément pour toute demande de maîtrise de fissuration ou de flèche.
Les vérifications de contraintes du §6 de `formulas.md` restent nécessaires :
une contrainte admissible ne prouve ni une ouverture de fissure admissible, ni
une flèche admissible. Référentiel : **EN 1992-1-1 de première génération** ;
confirmer l’annexe nationale et les exigences du projet.

## Sources effectivement accessibles

- Jean Roux, *Maîtrise de l’Eurocode 2*, Eyrolles, ISBN 9782212121605 :
  https://www.eyrolles.com/BTP/Livre/maitrise-de-l-eurocode-2-9782212121605/ .
  Fiche, sommaire et extraits autorisés consultés. Le sommaire annonce les
  chapitres de fissuration et déformation. **Les exemples complets de ces
  chapitres ne sont pas accessibles dans les extraits publics consultés.**
  Ne pas attribuer au livre les calculs ci-dessous et ne pas prétendre l’avoir
  lu intégralement. Aucune copie payante/non autorisée n’a été téléchargée.
- JRC89037, *Eurocode 2: Design of concrete buildings — Worked examples*,
  rapport public : https://publications.jrc.ec.europa.eu/repository/handle/JRC89037 .
  §3.3 : exemple corrigé d’ouverture de fissure à mi-travée, pp.99–100 ;
  §§1.5 et 3.3 : contrôle simplifié de déformation.
- The Concrete Centre, *Deflection*, guide public :
  https://www.concretecentre.com/Structural-design/Eurocode-2/Deflection.aspx .
  Présente explicitement états fissuré/non fissuré, interpolation des courbures,
  fluage, retrait et intégration numérique. Il rappelle qu’une section déjà
  fissurée ne redevient pas vierge quand les charges diminuent.

Les textes sont expliqués avec nos propres formulations. Les ouvrages et PDF
sources ne sont pas redistribués avec le skill.

## 1. Données et ordre des contrôles

Conserver les unités : d/z/portées en m, As en cm², espacements et wk/flèches
présentés en cm ; diamètres/enrobage/granulats en mm. Calcul interne homogène
possible en mm, N et MPa. Expliquer toute conversion.

1. ELU et disposition réelle (lits, centre de gravité, barres interrompues).
2. Contraintes caractéristiques sous G + Q (§6 du skill).
3. Ouverture sous **G + ψ2 Q**, ψ2 choisi selon la catégorie d’usage.
4. Dispense L/d et/ou calcul explicite de la flèche sous QP.
5. Flèche supplémentaire après pose des éléments fragiles si les dates et
   chargements sont disponibles ; sinon **non vérifiée**, jamais verte.

Ne pas mélanger une enveloppe de moments ou une redistribution ELU avec un
cas de service intégrable. Pour une poutre continue, traiter des cas de charge
cohérents et assurer la compatibilité des rotations si la rigidité varie.

## 2. Maîtrise de fissuration — EC2 7.3

### Minimum de maîtrise de fissuration

La règle 9.2.1.1 de résistance As,min = max(0,26 fctm/fyk bt d ; 0,0013 bt d)
ne remplace pas la vérification 7.3.2 lorsque la maîtrise de fissuration est
requise. Pour cette dernière :

$$A_{s,min}\,\sigma_s=k_c\,k\,f_{ct,eff}\,A_{ct}.$$

Act est le béton tendu juste avant première fissuration ; kc dépend de la
répartition des contraintes et k des contraintes autoéquilibrées non uniformes.
En flexion rectangulaire pure kc = 0,4. Les valeurs de k, fct,eff à l’âge de
fissuration et σs retenue doivent être justifiées. **Ne pas appliquer kc = 0,4
à une traction uniforme ou une déformation empêchée.** Le module actuel de
l’application ne constitue pas une étude générale de ce minimum sous retrait
empêché ; il conserve séparément son minimum de résistance et son contrôle wk.

### Calcul direct — 7.3.4

Déterminer σs et x en section fissurée avec **le ferraillage réel local**,
le bon signe de moment et l’équivalence αe explicitée. En flexion simple :

$$h_{c,eff}=\min\{2,5(h-d);(h-x)/3;h/2\},\quad
\rho_{p,eff}=A_{s,eff}/A_{c,eff}.$$

Ne créditer que les barres appartenant à la zone efficace. Pour un T sur appui,
la table peut être dans la zone tendue : intégrer sa vraie aire.
Pour des diamètres mélangés :

$$\phi_{eq}=\frac{\sum n_i\phi_i^2}{\sum n_i\phi_i}.$$

$$s_{r,max}=k_3c+k_1k_2k_4\phi_{eq}/\rho_{p,eff}.$$

Barres HA, flexion pure : k1=0,8 ; k2=0,5 ; k3=3,4 ; k4=0,425 (valeurs
recommandées, annexe nationale à confirmer). c est l’enrobage jusqu’à la
surface des aciers longitudinaux, cadre compris. Domaine : espacement des
barres ≤ 5(c + φ/2) ; hors domaine, examiner 1,3(h−x), équation 7.14.
L’application garde prudemment le plus grand des deux en cas de grand
espacement, sans présenter ce choix comme une égalité normative.

$$\varepsilon_{sm}-\varepsilon_{cm}=\max\left[
\frac{\sigma_s-k_t f_{ct,eff}(1+\alpha_e\rho_{p,eff})/\rho_{p,eff}}{E_s};
\frac{0,6\sigma_s}{E_s}\right],$$

$$w_k=s_{r,max}(\varepsilon_{sm}-\varepsilon_{cm})\le w_{max}.$$

kt = 0,6 courte durée, 0,4 longue durée (application : QP/longue durée).
Confirmer wmax selon exposition/exigences ; 0,03 cm est une valeur initiale,
pas une limite universelle. Absence de fissuration due aux charges ne prouve
pas absence de fissures thermiques, de retrait ou de première mise en charge.
Le contrôle indirect des diamètres/espacements (7.3.3) est une autre méthode :
ne pas inventer les tables 7.2N/7.3N si elles ne sont pas disponibles.

## 3. Dispense de calcul de flèche — EC2 7.4.2

$$\rho=A_{s,req}/(b_wd),\quad\rho'=A'_{s,req}/(b_wd),\quad
\rho_0=10^{-3}\sqrt{f_{ck}}.$$

Pour ρ ≤ ρ0 :

$$(L/d)_0=K[11+1,5\sqrt{f_{ck}}\rho_0/\rho+
3,2\sqrt{f_{ck}}(\rho_0/\rho-1)^{3/2}].$$

Pour ρ > ρ0 :

$$(L/d)_0=K[11+1,5\sqrt{f_{ck}}\rho_0/(\rho-\rho')+
\sqrt{f_{ck}}\sqrt{\rho'/\rho_0}/12].$$

Exemples de K : simple=1 ; rive continue=1,3 ; intérieure=1,5. Confirmer les
corrections acier, table large et cloisons fragiles (portée >7m), et l’annexe
nationale. Dans l’application : facteur 310/σs plafonné à 1,5 par prudence,
σs estimée à (5/8) fyk As,req/As,prov. **L/d satisfait est une dispense,
pas une valeur de flèche.** Si un calcul explicite est exécuté, son verdict
est distinct de la dispense : L/d dépassé ne suffit pas à invalider une flèche
explicitement justifiée.

## 4. Flèche calculée par les courbures — EC2 7.4.3

### 4.1 Matériaux et durée

$$E_{cm}=22\,000[(f_{ck}+8)/10]^{0,3}\;\mathrm{MPa},\quad
E_{c,eff}=E_{cm}/(1+\varphi),\quad\alpha_e=E_s/E_{c,eff}.$$

La relation Ecm correspond aux granulats de quartzite ; permettre une saisie
directe. Le fluage φ dépend de l’humidité, du ciment, de l’âge de mise en
charge et des dimensions. **φ=2 et εcs=300 µm/m sont des hypothèses de départ
modifiables, jamais des propriétés universelles.**

L’application utilise un seul chargement QP soutenu équivalent, pas un
calendrier des phases de construction. Si σc,QP > 0,45 fck, le fluage linéaire
n’est pas justifié : résultat indicatif et verdict non justifié. Ne pas
annoncer de conformité en remplaçant le fluage non linéaire par φ constant.

### 4.2 États I/II et interpolation

Calculer le centre de gravité et l’inertie homogénéisés de l’état I sans
retirer le béton tendu. L’état II ignore le béton tendu et résout l’axe neutre
par équilibre, avec les aciers des deux nappes. Documenter la convention
béton brut + αe As du cours (déplacement du béton par les aciers négligé).

$$M_{cr}=f_{ctm}I_{I,inst}/(h-x_{I,inst}).$$

ζ=0 pour une section qui n’a pas encore fissuré ; après fissuration :

$$\zeta=1-\beta(M_{cr}/M)^2,\quad
\kappa_M=\frac{M}{E_{c,eff}}\left(\frac{1-\zeta}{I_I}+\frac{\zeta}{I_{II}}\right).$$

β = 1 instantané, 0,5 chargement soutenu/répété. Pour un état négatif, inverser
le côté comprimé, y compris la table du T. Calculer des courbures signées.
**Une fissuration historique ne doit pas être effacée par une baisse de M.**
Le périmètre applicatif actuel suppose un élément sans fissuration préalable
avant le chargement étudié, avec fctm à 28 jours. Pour un béton chargé tôt,
une fissuration de chantier connue ou une étude d’historique, ne pas réutiliser
ce verdict sans analyse adaptée.

### 4.3 Retrait et intégration

$$\kappa_{cs}=\varepsilon_{cs}\alpha_e
\left[(1-\zeta)S_I/I_I+\zeta S_{II}/I_{II}\right].$$

S est le moment statique **algébrique** des aciers par rapport à l’axe neutre
de chaque état, dans le même repère que M. εcs positif = contraction libre.
Le retrait peut produire une contre-flèche. Il ne suffit pas de multiplier
la flèche instantanée par (1+φ), et l’ajout de κcs n’est pas une vérification
des fissures dues au retrait empêché.

Intégrer deux fois κM+κcs avec déplacements d’appui nuls ; rotations continues
entre travées ; rotations nulles aux encastrements. Chaque cas de charge est
intégré séparément, puis prendre l’enveloppe des **déplacements obtenus**.
Examiner le maillage, les changements de barres et la convergence ; une
résolution non convergée ne doit pas fournir un statut conforme.

### 4.4 Limites et résultats

Présenter séparément : instantané sous QP ; final sous QP avec fluage/retrait ;
limite choisie ; x du maximum ; cas gouvernant ; hypothèses et domaine.
La valeur courante de flèche totale est L/250 (7.4.1), à confirmer pour le
projet. La flèche **supplémentaire après construction des éléments fragiles**
est souvent limitée à L/500 : ne pas la remplacer par la flèche totale.
Elle nécessite les états de référence, dates et chargements correspondants.
Dans l’application, faute de ces données, elle reste **non vérifiée**.

## 5. Exemples et validation

### A. Exemple corrigé publié : JRC, pp.99–100, fissuration à mi-travée

Données : σs=270 MPa ; fct,eff=2,6 MPa ; αe=7 ; ρeff=0,0228 ; c=29mm ; HA12 ;
kt=0,4, Es=200000MPa.

$$s_{r,max}=3,4(29)+0,8(0,5)(0,425)(12)/0,0228=188,0737\;\mathrm{mm}.$$

$$\Delta\varepsilon=\max\{[270-0,4(2,6)(1+7(0,0228))/0,0228]/200000;
0,6(270)/200000\}=0,00108553.$$

$$w_k=188,0737(0,00108553)=0,20416\;\mathrm{mm}=0,020416\;\mathrm{cm}.$$

Le rapport publie les valeurs arrondies 188,1mm ; 1,09×10⁻³ ; 0,20mm.
La limite de son exemple est 0,30mm = 0,03cm : satisfaite.

### B. Référence analytique indépendante : intégration de courbures

Cet exemple est un contrôle de mécanique, **pas un exercice extrait du livre**.
Poutre simplement appuyée L=5m, q=10kN/m, E=30000MPa, I=0,002m⁴ constant,
sans fissuration, fluage ni retrait :

$$EI=60\,000\;\mathrm{kN\,m^2},\qquad
f_{max}=5qL^4/(384EI)=0,001356337\;\mathrm m=0,135634\;\mathrm{cm}.$$

Encastrement aux deux extrémités : fmax=qL⁴/(384EI)=0,0271267cm,
Mappui=−qL²/12=−20,8333kN·m. Deux travées égales sous q :
Mappui central=−qL²/8=−31,25kN·m, avec continuité des rotations.
Ces valeurs permettent de tester l’intégrateur sans recopier son algorithme.

### C. Exemple applicatif reproductible, non attribué au livre

`tests/ec2/default-beam.json`, ferraillage optimisé automatique :
b=0,25m, h=0,55m ; portée libre4,5m, appuis0,3m → leff4,8m ;
g hors poids propre8kN/m ; q5kN/m ; C25 ; S500 ; cnom35mm ; cadresHA8.
QP ψ2=0,3 ; Ecm automatique31475,806MPa ; φ2 ; retrait300µm/m.
Le test et la note générée donnent les valeurs de la cage réelle choisie.
Ne pas réutiliser une flèche figée si le catalogue/optimiseur/barres changent.

## 6. Application / traçabilité

- `public/ec2-engine/serviceability.py` : wk et L/d, avec barres locales réelles.
- `public/ec2-engine/beam_deflection.py` : courbures, retrait, résolution de
  compatibilité des rotations et intégration par morceaux.
- `tests/ec2/test_serviceability.py` : référence JRC et contrôles QP.
- `tests/ec2/test_deflection.py` : références analytiques, continuité et cas
  fissurés, limites et conservation des anciennes études.

L’ELS complet des poteaux, les tassements, les phases de construction, le
retrait empêché, la fissuration précoce et le fluage non linéaire ne sont pas
couverts par ce complément. Ne jamais les faire apparaître comme vérifiés.
