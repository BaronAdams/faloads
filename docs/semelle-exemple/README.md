# Exemple pédagogique de semelle isolée

La [note de calcul](note-semelle-S1.pdf) déroule la géotechnique avant le béton armé. Elle montre la géométrie et la position de la résultante, détaille les substitutions aux ELU et ELS, puis regroupe les armatures et leurs contrôles. Le [plan de ferraillage A4 portrait](plan-ferraillage-SEM-01.pdf) est aussi joint en dernière page de la note.

Le [dossier JSON](semelle-S1.json) permet de reprendre les mêmes données. Les paramètres de sol et les conclusions externes de cet exemple sont pédagogiques. Le plan indique les armatures calculées et les dispositions à confirmer.

Les entrées de l’exemple se trouvent dans `tools/fixtures/foundation-example.json`. Après le build et la préparation des polices Arial de test, `node tools/verify-foundation-production.mjs` reproduit la note depuis l’application.
