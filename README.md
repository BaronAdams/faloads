# CaliSigma Structural — Tauri 2 · React · Rust

Application de calcul de structures en français pour desktop et mobile. Le front-end utilise **React/Vite, TypeScript, shadcn/ui et Lucide** ; Tauri 2 fournit l’application native, les dialogues de fichiers et le stockage local en Rust.

Les **13 icônes de projets validées sont conservées**, exportées directement du peintre Flutter d’origine en variantes claire et sombre. Les textes gardent **DM Sans**, les valeurs **JetBrains Mono**. L’ancien projet est disponible dans [`legacy/flutter`](legacy/flutter), sans être compilé par les nouveaux workflows.

## Fonctionnalités

- Analyse de poutres et de portiques plans : schéma pleine largeur avec zoom/panoramique, paramètres et résultats en panneaux, calcul explicite et diagrammes sur toute la structure.
- Descentes de charges sur poteaux et voiles : surfaces d’influence, niveaux et revêtements, cumuls ELU/ELS, vent simplifié sur voile.
- Bâtiments : niveaux, trames, panneaux, poutres, voiles, poteaux, éléments obliques, regroupement de panneaux et résultats par niveau.
- Dimensionnement Béton Armé : neuf projets — poteau, poutre, voile, chaînage, escalier, dallage, plancher, soutènement et semelle. Le dallage propose une pré-étude des charges et quantités sur terre-plein ; les anciennes études de balcon restent consultables.
- Création avec nom explicite, onboarding animé et premiers pas guidés pour les 14 types de projets.
- Sauvegarde locale, réouverture, duplication, export/import JSON, sauvegarde de l’espace, préréglages de sections et thèmes.

Les méthodes et leurs limites sont précisées dans l’interface et dans [la documentation de migration](docs/tauri-migration.md). Le profil est local ; aucun service de connexion, paiement ou synchronisation distante n’est configuré.

## Reprise dans Codex et skills

Les [16 skills du projet](.agents/skills/README.md) sont versionnés avec leurs scripts, références, licences et empreintes. Le [guide de reprise et son prompt](docs/reprendre-projet.md) permettent de continuer dans un nouveau chat sans recharger cet historique. Vérification locale : `python3 tools/verify-project-skills.py`.

Le [prédimensionnement EC2](docs/predimensionnement-ec2.md) propose les dimensions initiales dans les projets concernés et les descentes de charges. L’option automatique conserve des champs calculés en lecture seule ; décocher permet leur ajustement manuel. Les plans des voiles et du soutènement comportent les détails de maintien et les limites de leurs jonctions.

## Développement

Prérequis : Node.js 24, Rust stable et [prérequis natifs Tauri](https://v2.tauri.app/start/prerequisites/) de votre système.

```bash
npm ci
npm run dev            # interface dans le navigateur
npm run tauri dev      # application native desktop
npm run tauri build    # bundles desktop de votre système
```

Le navigateur utilise son stockage local ; l’application native utilise un fichier JSON géré par Rust. Les données restent sur l’appareil. Pour Android : JDK 17, SDK/NDK Android et cible Rust `aarch64-linux-android` ; puis `npm run android:init`, `npm run icons` et `npm run tauri android dev`. La commande d’initialisation applique aussi les zones de sécurité de la WebView Android et le nom CaliSigma Structural. Pour iOS, utilisez macOS/Xcode puis `npm run tauri ios init` et `npm run icons`. Générez toujours les icônes après l’initialisation du projet mobile.

Le layout natif desktop dispose d’un atelier distinct du navigateur. Sur desktop, les éditeurs d’analyse s’ouvrent à gauche et les paramètres des projets Poteau, Poutre, Voile, Semelle et Mur de soutènement BA s’ouvrent dans une boîte de dialogue centrée. Sur mobile, ces éditeurs s’ouvrent en bas de l’écran. La création, le guide et les espaces de calcul sont illustrés dans les [aperçus du parcours d’étude](docs/study-experience.md). Les [vues de réactions et de diagrammes](docs/structural-result-views.md) présentent les résultats à jour et leurs annotations.

La création et les modifications sont enregistrées automatiquement. Les [aperçus des projets et notes de calcul PDF configurables](docs/projects-and-calculation-notes.md) présentent la bibliothèque, les validations et le choix des étapes du rapport.

Le projet [Semelle](docs/semelle.md) vérifie la portance, le glissement drainé et, sur demande, le tassement Ménard avant le calcul EC2 sous charge verticale centrée.

Le [Mur de soutènement BA](docs/soutenement.md) propose quatre géométries, la vérification géotechnique préalable, les sections EC2 et une note détaillée. Son domaine statique drainé et les compléments nécessaires, notamment pour les contreforts, sont explicités.

Le [vent EC1, le Voile BA et le Chaînage BA](docs/ec1-walls-and-ties.md) disposent de skills sourcés, de calculs hors ligne et de notes dédiées. Le Voile peut comprendre un ou plusieurs raidisseurs transversaux participants, avec géométrie illustrée, contrôle distinct des maintiens latéraux et plans de ferraillage cotés, dont une [présentation des plaques de répartition en T ou en U](docs/voiles-T-et-U/README.md). Leurs domaines et vérifications complémentaires sont explicités dans les résultats.

## Builds GitHub Actions

Les workflows s’exécutent sur les pull requests, les pushes sur `main`, et manuellement après leur intégration à `main`. Les téléchargements se trouvent dans **Actions → run terminé → Artifacts** et restent disponibles 14 jours.

| Plateforme                           | Artefact                                            | Contenu                                                         |
| ------------------------------------ | --------------------------------------------------- | --------------------------------------------------------------- |
| Windows 10/11 x64                    | `calisigma-tauri-windows`                          | Installateur NSIS, EXE portable et lanceur de compatibilité GPU |
| macOS Intel et Apple Silicon         | `calisigma-tauri-macos-universal`                  | DMG universel, signature ad hoc                                 |
| Linux x64                            | `calisigma-tauri-linux`                            | DEB et AppImage                                                 |
| Android ARM64, Android 7+            | `calisigma-tauri-android-arm64`                    | APK signé installable et information de signature               |
| iOS 16.4+, simulateur Intel ou ARM64 | `calisigma-tauri-ios-simulator-x86_64` / `…-arm64` | Application `.app` pour simulateur Xcode                        |

**Windows :** privilégiez l’installateur `*-setup.exe`, qui vérifie WebView2 et installe son runtime si nécessaire (Internet requis dans ce cas). L’EXE portable exige WebView2 déjà installé. En cas de problème graphique, le lanceur `Lancer-compatibilite.cmd` démarre WebView2 avec `--disable-gpu`. Ce moteur diffère du moteur de rendu Flutter ; le résultat sur une carte NVIDIA particulière doit être confirmé sur la machine concernée. Le workflow ouvre réellement le build Windows, calcule et sauvegarde un projet, puis le relit après redémarrage en mode de compatibilité.

**Signature Android :** sans secrets, chaque run génère une clé de développement temporaire. Pour conserver les mises à jour entre builds et préparer une distribution, définissez `ANDROID_KEY_BASE64`, `ANDROID_STORE_PASSWORD`, `ANDROID_KEY_ALIAS` et `ANDROID_KEY_PASSWORD` dans les secrets Actions. Les APK créés avec des clés temporaires différentes ne peuvent pas se mettre à jour mutuellement.

**Simulateur iOS :** les builds automatiques ciblent un Mac Intel pour éviter la saturation du pool ARM64 de GitHub. Pour un Mac Apple Silicon, lancez manuellement le workflow avec `ios_host = apple-silicon`. Le nom de l’artefact précise son architecture.

**iPhone :** l’artefact actuel est pour le simulateur. Une application installable sur appareil ou distribuée via TestFlight nécessite votre équipe Apple, vos certificats et profils de provisionnement ; ils ne sont pas configurés dans ce dépôt. Les applications Windows ne sont pas signées avec un certificat éditeur et macOS n’est pas notarié.

## Vérification

```bash
npm run build
npm test
npx playwright install --with-deps chromium
npm run test:e2e
cargo fmt --manifest-path src-tauri/Cargo.toml --check
cargo test --manifest-path src-tauri/Cargo.toml --no-default-features --lib --locked
```

Les tests couvrent les références de calcul Dart, les solveurs, les interactions desktop/mobile et le stockage Rust. Le détail de l’architecture, des données et des signatures se trouve dans [`docs/tauri-migration.md`](docs/tauri-migration.md).

Les audits PDF de production (`tools/verify-rc-production.mjs` et `tools/verify-retaining-production.mjs`) nécessitent Poppler (`pdftotext`, `pdfinfo` ; paquet `poppler-utils` sous Debian/Ubuntu). Le workflow installe ce prérequis. Les polices Arial privées de test sont préparées séparément par `node tools/test-arial.mjs --download` et ne sont pas distribuées dans l’application.
