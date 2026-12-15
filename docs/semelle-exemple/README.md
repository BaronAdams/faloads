# Semelle S2 sur sables et limons

S2 est un cas pédagogique original. La semelle mesure 2,70 × 2,25 × 0,46 m et reçoit une charge verticale centrée de 1 080 kN à l’ELU. Les actions caractéristiques sont G = 400 kN et Q = 360 kN, avec ψ₂ = 0,5 ; les combinaisons sont calculées automatiquement. Le sondage PM-S2, ses quatre couches et ses résultats d’essais sont fictifs. Les paramètres équivalents de portance et de tassement sont renseignés séparément.

- [Note de calcul complète](note-semelle-S2.pdf)
- [Extrait de la note avec sondage, portance et ancrages](extrait-calcul-semelle-S2.pdf)
- [Plan de ferraillage A4 paysage](plan-ferraillage-S2.pdf)
- [Projet JSON](semelle-S2.json)
- [Démonstration Tauri sous Linux, du voile V2 à la semelle S2](demo-voile-semelle-linux.mp4)

La note est produite depuis l’application avec la démarche complète. L’extrait conserve la numérotation des pages sélectionnées. Le plan séparé reprend la planche à son échelle d’origine. En sens B, l’ancrage droit est insuffisant et le calcul vérifie les crochets à 90° aux deux extrémités. En sens L, le calcul retient des barres droites. Les données d’entrée se trouvent dans `tools/fixtures/foundation-example.json`. Après le build et la préparation des polices Arial de test, `node tools/verify-foundation-production.mjs` reproduit la note.

La [note S1](note-semelle-S1.pdf) et son [dossier JSON](semelle-S1.json) restent disponibles comme archives.

La note actuelle présente chaque paramètre avec sa valeur et son unité, les formules des combinaisons G/Q puis la vérification géotechnique complète avant le Béton Armé. Les justifications externes restent fictives et déclaratives pour cet exemple. La vidéo liée ci-dessus conserve l’interface de sa version d’origine ; elle n’est pas une capture de cette révision.
