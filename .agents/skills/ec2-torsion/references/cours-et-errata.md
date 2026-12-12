# Source, lecture critique et corrections

## 1. Document étudié

`Pratique de l'eurocode 2-411-447.pdf`, transmis par l'utilisateur,
37 pages physiques. Le nom du fichier ne correspond pas aux folios du
document : **pages imprimées 393 à 429**. Page PDF n = folio n+392.
Le PDF original n'est pas redistribué dans le skill.

| Pages imprimées | Contenu |
|---|---|
| 393–395 | Torsion de Saint-Venant, flux, équilibre et compatibilité |
| 396–399 | Parois, contours moyens, sections pleines, sections complexes |
| 399–405 | Inclinaison des bielles, résistance, armatures et équilibrage |
| 406–408 | Cumul avec flexion/cisaillement, caissons et faible torsion |
| 409–421 | Application 1 : poutre supportant un auvent |
| 421–429 | Application 2 : tablier courbe en caisson |

Les formules ont été lues dans l'extraction texte puis les pages contenant
des ambiguïtés ont été contrôlées visuellement. Les vérifications de forme
ont été confrontées aux §§6.3 et 9.2.3 de l'EN 1992-1-1:2004.

## 2. Corrections retenues

1. **p.405 et reprise p.419 : borne de l'angle.** Le texte borne parfois
   `tanθ` par [1;2,5] alors que le chapitre pose bien **cotθ∈[1;2,5]**.
   On borne cotθ ; tanθ appartient à [0,4;1].
2. **p.408 : résistance de fissuration TRd,c.** La formule imprimée utilise
   fcd alors que la phrase de définition limite la contrainte tangente à
   fctd. La formule cohérente utilisée est **2 Ak tef fctd**, sans remplacer
   la traction du béton par sa résistance en compression.
3. **p.428 : unités de densité d'aciers.** Les résultats sont en cm²/**m**
   et l'espacement de quatre HA6 par mètre vaut **25 cm**, pas 25 m.
4. **p.428 : quotient numérique.** 9,88 cm² / 9,88 m donne environ
   **1,00 cm²/m**, pas 1,02. Quatre HA6/m fournissent 1,131 cm²/m et
   restent suffisants pour ce seul besoin de torsion.

La racine carrée de la résistance équilibrée **est présente sur le PDF**
p.405 ; c'est l'OCR qui peut la perdre. Ce n'est pas un erratum du livre.
Le périmètre u/8 de l'espacement est bien **extérieur**, distinct de uk ;
la vérification visuelle de l'EC2 §9.2.3(3) confirme cette notation.

## 3. Hypothèses pédagogiques à ne pas rendre invisibles

### 3.1 Axe réel des barres de l'auvent

Le livre prend environ caxe=4 cm et tef=9 cm. Avec les diamètres finalement
dessinés, cnom=30 mm, cadre HA8 et barre HA20, l'axe réel est au moins
**30+8+20/2=48 mm**. Le critère du modèle, tef≥2caxe, demande alors
**9,6 cm**, supérieur aux 9 cm retenus.

Les fixtures reproduisent le modèle idéalisé et signalent explicitement
cette incohérence. Elles ne valident pas le détail dessiné comme plan
d'exécution. Refaire la géométrie et le cumul des aciers avec les diamètres
réels avant de produire un plan validé.

### 3.2 Équilibrage des aciers et cumul

Le livre propose un angle d'environ 41,93° à partir des cadres et de la
totalité des aciers longitudinaux finalement disposés. Une partie de ces
aciers satisfait déjà M ou V. Le skill réserve l'équilibrage aux aciers
**effectivement affectés à la torsion** et exige ensuite les nouveaux
contrôles béton et M/V/T. Il ne crédite pas deux fois les mêmes aciers.

### 3.3 Caisson et efforts externes

Les sollicitations V=1720 kN et T=290 kN·m du tablier sont **données**.
Le rayon de 200 m et la seule coupe ne suffisent pas à les recalculer.
La vérification globale du corrigé ne remplace pas le contrôle **par paroi**
exigé dans la partie théorique p.407. Le noyau ajoute ce contrôle pour deux
âmes identiques recevant chacune V/2.

### 3.4 Arrondis

Le livre arrondit successivement qEd à 29,3, mtEd à 36,66, fcd à 16,7
et fyd à 435. Le noyau conserve les décimales et arrondit seulement la
restitution. Il produit donc |T|max=73,2888 au lieu de 73,32 kN·m.
Les tests distinguent valeurs exactes et valeurs pédagogiques arrondies.

### 3.5 Limites des conclusions

Ni l'ELS de torsion, ni le cumul longitudinal complet, ni les ancrages
réels ne sont validés par un simple rapport d'interaction béton inférieur
à 1. Les cas tests restent des validations du **noyau ELU de torsion**.
