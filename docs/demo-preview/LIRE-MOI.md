# CaliSigma Structural — dossier de démonstration

Ce dossier contient des captures réelles des 13 projets types, en disposition desktop et mobile, ainsi que des notes PDF produites par l'application à partir de données illustratives.

Les captures desktop affichent le layout Tauri et sa barre de menus. Elles ont été réalisées dans Chromium avec le runtime natif simulé ; elles ne constituent pas des captures d'une machine Windows physique. Les installateurs sont construits séparément par GitHub Actions.

## Modules présentés

- Analyse structurale : poutres et portiques plans.
- Descente de charges : poteau isolé, voile isolé et bâtiment complet (plans et vue 3D).
- Dimensionnement EC2 : poteau et poutre en béton armé.
- Pré-études : voile, escalier, dallage, plancher, mur de soutènement et semelle. Ces six modules fournissent des estimations ou des quantités ; ils ne constituent pas des dimensionnements BA complets.

## Notes des poteaux corrigées

En « Démarche complète », la note distingue la compression simple et le dimensionnement sous N–M. Elle détaille les déformations, les contraintes signées des deux nappes, l'intégration du béton comprimé, les équilibres numériques, les aires par face, l'enveloppe des besoins, les minima, la nomenclature et la vérification des barres réelles. La référence pédagogique du cours est distinguée du calcul symétrique réellement utilisé.

Lorsqu'un chapitre BA est recoché, son niveau par défaut reste « Démarche complète ». Le choix explicite « Synthèse » reste disponible et un message indique qu'il exclut les développements du calcul des aciers.

Les exemples PDF comprennent la compression simple circulaire, la flexion composée avec second ordre, le pivot C et les deux méthodes de stabilité. Les sources Typst correspondantes sont fournies ; Arial doit être disponible pour les compiler. Les autres notes concernent chacun des projets du catalogue. Les valeurs des exemples ne représentent pas un bâtiment réel.

## Fichiers

- desktop/ : 13 vues principales et vues complémentaires.
- mobile/ : les mêmes projets à 390 × 844 pixels, avec vues longues pour les formulaires.
- notes/ : notes PDF et sources Typst des exemples BA.
- manifest.json : révision Git, date de capture, inventaire et périmètre de chaque module.

Les téléchargements iOS concernent uniquement le simulateur Intel. Aucun paquet installable sur iPhone n'est fourni.
