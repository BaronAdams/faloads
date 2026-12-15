# Voile avec raidisseurs transversaux

Dans **Voile → Paramètres → Géométrie**, choisir « Un raidisseur » ou « Plusieurs raidisseurs ». Chaque raidisseur est un mur transversal plein et solidaire du voile, de même hauteur. Les champs précisent sa position depuis x = 0, sa longueur participante perpendiculaire, son épaisseur et son développement sur une ou deux faces.

La longueur participante doit être justifiée et ne pas dépasser la longueur physique. Les efforts ELU et les poids propres de l’ensemble se renseignent dans Actions. Par défaut, les moments se rapportent au centre du voile principal et sont transportés au centre G de la section composée. L’option de moments déjà rapportés à G est disponible.

- [Choix illustrés](choix-geometrie.png)
- [Atelier : un raidisseur](voile-un-raidisseur.png)
- [Atelier : trois raidisseurs](voile-trois-raidisseurs.png)
- [Exemple VR-01 — note PDF](note-voile-VR-01.pdf) et [données JSON](voile-VR-01.json)
- [Exemple VR-03 — note PDF](note-voile-VR-03.pdf) et [données JSON](voile-VR-03.json)

Les exemples sont fictifs : voile principal L = 5 m, t = 0,20 m, H = 3,20 m ; C25/30, acier 500 MPa ; NEd = 1 800 kN, M∥ = −180 kN·m, M⊥ = 20 kN·m et VEd = 60 kN. Les poids propres sont déclarés compris dans NEd. VR-01 comporte un raidisseur de 0,90 × 0,25 m développé vers A ; VR-03 ajoute deux raidisseurs de 0,80 × 0,20 m aux extrémités.

La participation résistante et le maintien latéral sont deux justifications distinctes. L’aire et les inerties comprennent les raidisseurs sans compter deux fois les intersections. Un maintien favorable exige les conditions géométriques et la déclaration de sa capacité. Le ferraillage uniforme enveloppe les besoins locaux, avec le second ordre propre à chaque partie.

Les illustrations restent des schémas de principe. La largeur efficace participante, les jonctions, les ancrages, le cisaillement des raidisseurs et l’analyse spatiale du bâtiment ne sont pas justifiés automatiquement. Les notes indiquent ces vérifications complémentaires : elles ne constituent pas des plans d’exécution ni une déclaration de conformité globale.

Les captures proviennent de l’interface React. Les PDF sont exportés par l’application construite, avec le moteur local et la politique de sécurité Tauri ; cette vérification navigateur ne remplace pas un essai sur matériel Windows ou Android.

## Plans de ferraillage

Après calcul, le bouton **Plan de ferraillage** dans l’atelier affiche la planche du voile principal ou celle du raidisseur choisi. La vue reste zoomable et déplaçable. Dans la préparation du PDF, conserver l’étape **Plans de ferraillage** : les planches sont jointes en fin de note après les vérifications.

Les planches A4 paysage partagent le cartouche des autres projets BA. Elles comprennent une élévation cotée, une coupe horizontale complète avec les deux nappes, un détail de l’ordre des couches, les diamètres/espacements calculés par parement et le repérage des rives et jonctions. La position x et l’épaisseur de chaque raidisseur sont indiquées sur sa planche. Les armatures répétitives sont représentées schématiquement ; les espacements inscrits restent ceux du calcul. Les détails J non dimensionnés sont explicitement à justifier.

- [Voile rectangulaire V-01 — note complète](note-voile-V01.pdf) et [plan extrait](plan-voile-V01.pdf)
- [VR-01 — extrait des deux planches](plans-voile-VR-01.pdf)
- [VR-03 — extrait des quatre planches](plans-voile-VR-03.pdf)
- [Vue de la planche du voile avec trois raidisseurs](plan-voile-VR-03.png)

Les extraits conservent la pagination de leur note d’origine. Les notes complètes ci-dessus ont été régénérées avec ces plans ; les nappes proviennent des calculs de chaque exemple, sans reprise des diamètres ou du treillis de l’ouvrage de référence.

Les [exemples en T centré et en U](../voiles-T-et-U/README.md) présentent la grande planche commune BA-VE ajoutée ensuite. Les PDF VR-01/VR-03 de cette page conservent les exports de la révision précédente ; les nouvelles notes avec raidisseurs ajoutent BA-VE en premier, avant les planches locales.
