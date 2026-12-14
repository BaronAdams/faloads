# Démonstration Desktop — mur en T et semelle isolée

[Lire ou télécharger la vidéo MP4](mur-semelle-desktop.mp4) — 4 min 15 s, environ 2,5 Mo, sans son.

Capture réelle de CaliSigma Structural sous Linux (Tauri 2), à partir de `main` au commit `598faaf7b6ce2ebe391634042b31287f426eccde`. Les projets sont créés et calculés dans l’interface native. Les saisies sont accélérées ×2 et la lecture des résultats ×1,25 ; les légendes indiquent la vitesse. Le dernier dessin est conservé quelques secondes pour faciliter sa lecture.

## Parcours

- **00:00 — Mur en T renversé** : création, géométrie, terrain en pente, surcharges, justifications du site, calcul géotechnique puis Béton Armé. Lecture des inégalités, besoin d’une bêche, armatures du voile et modèle mécanique complet.
- **01:56 — Semelle isolée** : création, dimensions, efforts ELU/ELS, résistance du sol, tassement pressiométrique Ménard, béton et armatures. Lecture des résultats, ancrages et dessin des nappes.

## Données de démonstration

Toutes les données et les justifications externes sont fictives. Aucun site réel n’est représenté. Les justifications externes saisies dans les champs sont explicitement identifiées comme telles ; leur saisie ne constitue pas un calcul de stabilité générale, de rotations ou de tassements différentiels.

Le mur en T mesure 3 m de hauteur, avec une base de 3,20 m et une semelle de 0,45 m. Le terrain est incliné à 7°, son poids volumique vaut 18 kN/m³, son angle de frottement 32° et le frottement de base 28°. La résistance nette corrigée retenue vaut 600 kPa. Les surcharges permanentes et variables valent respectivement 2 et 10 kPa. Les contrôles calculés passent ; la bêche n’est pas nécessaire au seul titre du glissement pour ces données.

La semelle mesure 2,40 × 2,20 × 0,50 m, sous un poteau de 0,35 × 0,35 m. Les efforts verticaux ELU, ELS caractéristique et ELS quasi-permanent valent respectivement 900, 650 et 500 kN. La base est à 1 m ; qnet = 600 kPa et q₀ = 18 kPa. Les paramètres de tassement sont Ec = 12 MPa, Ed = 15 MPa, α = 0,5 et la contrainte effective initiale 18 kPa. Le tassement calculé est de 2,641 mm pour une limite de démonstration de 15 mm. Le béton est C25/30, l’acier B500, l’enrobage 50 mm et le diamètre HA 12 mm. Les nappes retenues comportent 12 HA12 et 13 HA12 ; l’ancrage droit suffit dans les deux sens.

Le fichier final est encodé en H.264, 1180 × 916 pixels, 15 images/s, avec deux chapitres. Le décodage intégral et les écrans de résultats ont été vérifiés.
