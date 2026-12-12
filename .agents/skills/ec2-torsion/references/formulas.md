# Formules — torsion EC2 de première génération

## 1. Conventions et conversion

Références : cours utilisateur, p.393–408 ; EN 1992-1-1 §§6.3, 9.2.3.
Le signe de T suit l'axe longitudinal choisi ; le dimensionnement utilise
les valeurs absolues concomitantes. Les diagrammes gardent leur signe.
En unités kN, m et MPa, 1 MPa = 1000 kN/m², 1 m² = 10⁴ cm².
Ainsi une expression en kN/MPa est multipliée par **10** pour obtenir cm².
Les aires réparties sont en cm²/m. Les sections minimales s'appliquent même
si les sollicitations sont faibles ; les formules restent paramétrées par
l'annexe nationale et ne constituent pas un régime universel de précontrainte.

## 2. Flux et section équivalente — p.394–399

\[
q_T=\tau_i t_i=\frac{T}{2A_k},\qquad
K=\frac{4A_k^2}{\oint ds/t},\qquad
\frac{d\varphi}{dx}=-\frac{T}{GK}.
\]

Pour un rectangle plein b×h avec une épaisseur équivalente uniforme t :

\[
A_k=(b-t)(h-t),\quad u_k=2(b+h-2t),\quad u=2(b+h).
\]

Le cours propose \(2c_{axe}\le t\le A/u\). La distance c est celle à
**l'axe des barres**, pas le seul enrobage. Le texte EC2 §6.3.2 indique
que tef peut être pris égal à A/u sans être inférieur à 2caxe : le noyau
propose deux bases explicites : `ec2_recommended` impose
\(t=\max(A/u,2c_{axe})\), tandis que `course_explicit` reproduit le choix
idéalisé du cours dans sa plage. Une petite section peut avoir 2caxe>A/u :
ce cas n'est pas rejeté par la base EC2 si le contour reste géométriquement
possible. La plage du cours n'est pas présentée comme imposée par la norme.
Documenter le choix et la cohérence avec les armatures réelles.

Pour un caisson rectangulaire :

\[
B_k=b-(t_g+t_d)/2,\quad H_k=h-(t_s+t_i)/2,
\quad A_k=B_kH_k,\quad u_k=2(B_k+H_k).
\]

Vérifier séparément les épaisseurs réelles ; les encorbellements hors contour
ne majorent pas Ak. Pour plusieurs contours équivalents indépendants à G
commun et rotation compatible : \(T_i=T K_i/\sum K_j\). Cette formule ne
résout pas un caisson multicellulaire ayant des parois communes.

## 3. Matériaux et angle — p.399–401

\[
f_{cd}=\alpha_{cc}f_{ck}/\gamma_c,\quad
f_{yd}=f_{ywd}=f_{yk}/\gamma_s,\quad
\nu=0{,}6(1-f_{ck}/250).
\]

Noyau : αcw=1, N=0, cadres à 90°, fck≤50 MPa. Exemple du cours :
αcc=1, γc=1,5, γs=1,15. \(1\le q=\cot\theta\le2{,}5\).
Employer le même q en torsion et cisaillement. Les effets de N, précontrainte
et bornes modifiées en traction nécessitent un traitement complémentaire.

## 4. Bielles de béton et faible torsion — p.400–401, 407–408

\[
T_{Rd,max,i}=2\nu\alpha_{cw}f_{cd}A_k t_i
\frac{q}{1+q^2},\qquad
\frac{|T_{Ed}|}{T_{Rd,max}}+\frac{|V_{Ed}|}{V_{Rd,max}}\le1.
\]

Le second terme prend V **non réduit**. Le minimum des épaisseurs fournit
un contrôle global conservateur, qui ne dispense pas du contrôle par paroi
des caissons de ponts. Pour deux âmes verticales identiques recevant V/2,
vérifier les flux qui s'ajoutent dans une âme et se retranchent dans l'autre :

\[
\eta_{âme,\pm}=\left|\frac{V/2}{V_{Rd,max,âme}}
\pm\frac{T}{T_{Rd,max,âme}}\right|,\qquad
V_{Rd,max,âme}=t_{âme}z\nu f_{cd}/(q+1/q).
\]

Les hourdis n'ont pas ici de cisaillement vertical attribué : ils reçoivent
le flux de torsion. Un autre partage des efforts exige une analyse de paroi.
Le contrôle global est également conservé dans la restitution.

Pour une section pleine proche du rectangle (test simplifié, pas le caisson) :

\[
T_{Rd,c}=2A_kt_{ef}f_{ctd},\quad
\frac{|T|}{T_{Rd,c}}+\frac{|V|}{V_{Rd,c}}\le1.
\]

Cela permet le ferraillage minimal, pas l'absence d'armatures. Le script
prend fctm=0,3 fck^(2/3), fctk,0.05=0,7fctm, αct=1, fctd=fctk,0.05/γc
pour ce contrôle indicatif. Toute autre AN doit être traitée explicitement.
Voir la correction **fctd et non fcd** dans `cours-et-errata.md`.

## 5. Cadres et acier longitudinal — p.401–407

\[
\left(\frac{A_{sw}}s\right)_{T,paroi}
=\frac{|T|}{2A_kf_{ywd}\cot\theta},\qquad
A_{sl,T}=\frac{|T|u_k\cot\theta}{2A_kf_{yd}}.
\]

Asl,T est le **total périphérique**, à répartir proportionnellement aux
longueurs des parois puis à combiner avec M. Asw/s est celui des **brins
actifs dans une paroi**, pas la somme des deux brins verticaux d'un cadre
extérieur. Pour le plein : cisaillement total partagé entre deux parois
verticales, puis addition de la torsion dans chacune. Pour le petit cadre
de paroi du caisson du cours : deux brins participent dans une même paroi.

\[
a_{requis,i}=\max(a_{V,i}+a_{T,i},a_{min,i}),\qquad
a_{min,i}=\frac{0{,}08\sqrt{f_{ck}}}{f_{yk}}t_i,\qquad
s\le\frac{n_{actif,i}\pi\phi_t^2/4}{a_{requis,i}}.
\]

La formule de minimum est exprimée en SI ; convertir correctement en cm²/m.
Les minima globaux du skill de cisaillement restent à contrôler.
Pour les deux parois verticales recevant V, le script impose aussi la moitié
du minimum global de cisaillement (largeur b pour le plein, somme des
épaisseurs d'âmes pour le caisson), sans additionner arbitrairement deux minima.

\[
s_{max}=\min(0{,}75d,\;u/8,\;b,\;h).
\]

**u est le périmètre extérieur**, distinct de uk ; vérifié dans EC2
§9.2.3(3). Au moins une barre à chaque angle ; écartement des autres barres
sur le périmètre intérieur des cadres ≤350 mm. Fermeture et ancrage des
cadres, longueurs de recouvrement et ancrages des barres sont obligatoires.

En présence de flexion : ajouter la traction de torsion sur les faces
tendues ; ne réduire une compression qu'avec un équilibre signé explicite.
La nomenclature réelle doit distinguer aire disponible, aire engagée par M,
aire engagée par T et éventuelles exigences ELS. Ne pas ajouter naïvement
deux aires totales si la répartition des faces est inconnue.

## 6. Équilibrage informatif — p.405, 419

Avec les armatures **affectées à T seul** :

\[
\cot\theta=\sqrt{\frac{A_{sl,T}f_{yd}}
{(A_{sw,T}/s)u_kf_{ywd}}},\qquad
T_{équilibré}=2A_k\sqrt{\left(\frac{A_{sw,T}}s f_{ywd}\right)
\left(\frac{A_{sl,T}}{u_k}f_{yd}\right)}.
\]

Contrôler cotθ dans [1;2,5] puis reprendre bielles et cumul V/T à cet angle.
Le radical est présent sur le PDF ; l'OCR seul peut le perdre.

## 7. Analyse guidée de l'auvent — p.409–413

Projection libre l, épaisseur racine hr, rive he, largeur de poutre b,
hauteur h, masse volumique γ, charge d'exploitation surfacique q :

\[
G_1=\gamma h_e l,\;e_1=l/2+b/2;\qquad
G_2=\gamma(h_r-h_e)l/2,\;e_2=l/3+b/2;\qquad
G_3=\gamma bh,\;e_3=0.
\]

\[
Q_l=q(l+b),\quad e_Q=l/2,\quad
q_{Ed}=\gamma_G\sum G_i+\gamma_Q Q_l,\quad
m_{t,Ed}=\gamma_G\sum G_ie_i+\gamma_Q Q_le_Q.
\]

Pour les deux blocages torsionnels et GJ constant :
\(T(x)=m_t(L/2-x)\). En flexion, pour les deux encastrements sous charge
uniforme : Mappui=−qL²/12, Mmilieu=qL²/24, |Vappui|=qL/2.
Un seul blocage torsionnel A donne T(x)=mt(L−x) ; un seul B donne −mt·x.
Deux extrémités libres avec un couple net non nul ne permettent pas
l'équilibre de ce modèle. Ces cas ne décrivent pas les appuis en flexion.
