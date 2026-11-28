# Typographie et couleurs des PDF

La police des textes PDF est **Arial** : corps des notes, tableaux, légendes et cartouches. Les polices de l’interface restent inchangées.

Les formules explicitement LaTeX, les grandeurs mathématiques isolées, les lettres grecques et leurs indices sont composés en typographie mathématique native. Un libellé mixte comme « Résistance fck = 25 MPa » reste entièrement en Arial, avec `ck` en indice ; les puissances des unités utilisent un véritable exposant. Si les caractères manquent dans Arial ou si la notation exige une fraction/racine/structure mathématique, toute l’expression passe en LaTeX. Les glyphes ne sont pas remplacés par une translittération.

Les notes incorporent des sous-ensembles des vrais fichiers Arial ; les dessins vectoriels contiennent les contours des mêmes glyphes Arial, dont les métriques sont réservées dans la composition TikZ. Les formules des dessins restent composées par TeX. Les grands contours sont insérés après conversion DVI pour respecter la limite de longueur des lignes du moteur TeX local.

## Arial sur l’appareil

Sur Windows et macOS, l’application lit les quatre variantes Arial installées dans les dossiers système connus. La commande Rust accepte seulement les styles normal, gras, italique et gras italique, jamais un chemin fourni par le client. Les fichiers sont limités à 8 Mo. Linux recherche aussi les installations usuelles de msttcorefonts.

Si la famille n’est pas disponible, notamment dans un navigateur ou sur téléphone, les fenêtres de préparation de note et d’export PDF permettent d’importer ensemble les quatre fichiers Arial `.ttf`/`.otf` depuis une installation dont l’utilisateur dispose des droits. L’import vérifie la famille et les quatre styles, puis les conserve localement dans IndexedDB. Aucun téléversement n’est effectué. L’absence d’Arial affiche une erreur explicite ; aucune autre police n’est présentée comme étant Arial. Les exports DXF et source TeX restent possibles sans cet import.

Arial n’est pas incluse dans les binaires de l’application. Le paquet Microsoft historique vérifié indique : « Copies [...] may not be distributed for profit either on a standalone basis or included as part of your own product. » Sa licence permet la copie intacte pour les usages autorisés ; cette clause ne constitue pas une autorisation de redistribuer les TTF isolés dans CaliSigma. Les fichiers système/importés sont utilisés pour les documents de l’utilisateur. La source `.tex` exportée utilise `fontspec` et nécessite XeLaTeX/LuaLaTeX avec Arial installée.

## Vérification reproductible

Les tests de navigateur ont leur propre cache ignoré `.cache/test-arial/`, jamais copié vers `public/`, `dist/` ou les installateurs :

```sh
ARIAL_FONT_DIR=/chemin/vers/les/quatre/TTF node tools/test-arial.mjs
# Ou, pour un environnement de test autorisé :
node tools/test-arial.mjs --download
npm run test:e2e
node tools/verify-rc-production.mjs
```

La seconde commande conserve le paquet Microsoft original dans ce cache et vérifie son SHA-256 `85297a4d146e9c87ac6f74822734bdee5f4b2a722d7eaa584b7f2cbf76f478f6` avant extraction par libarchive, sans exécuter l’installateur. Source : <https://sourceforge.net/projects/corefonts/files/the%20fonts/final/>. Les traces de test et les artefacts d’application ne contiennent pas ce cache. Seuls les PDF d’exemple et les contours nécessaires à ces documents sont publiés.

Les tests couvrent le choix Arial/LaTeX, les indices/exposants, l’import incomplet puis complet et sa persistance, les couleurs des zones tendues supérieures et inférieures, la continuité des longueurs des barres, le décompte des cadres communs et la pagination des nomenclatures denses. Le test du véritable exécutable Windows vérifie la lecture des quatre polices système par IPC.
