# CLAUDE.md — fork openVaim (open-aim)

Fork personnel de [unkwsr/open-aim](https://github.com/unkwsr/open-aim) (MIT, Electron + three.js).
Remotes : `origin` = fork, `upstream` = dépôt d'origine. Branche de travail : `dev`.

## Règles de travail

- Améliorer l'existant. **Jamais** de refactorisation globale ni de changement d'architecture sans accord explicite.
- Un seul sujet à la fois, avec des changements petits et testables.
- **Toujours proposer un plan avant de modifier quoi que ce soit**, et attendre l'accord.
- Quand c'est possible, garder les valeurs de gameplay (recul, dégâts, vitesses) dans des fichiers de données faciles à ajuster, plutôt que de les enfouir dans le JS minifié.
- Ne pas casser la compatibilité avec les réglages, scénarios, historiques et replays existants
  (localStorage/IndexedDB dans `%APPDATA%\AimTrainer`, clés `aim-*-vN`, `schemaVersion` des scénarios, port 8000).
- Garder un historique git propre (un commit = un sujet, message clair) pour pouvoir proposer des PR à `upstream`.
  Partir de `upstream/main` à jour pour une branche de PR. Ne jamais committer `test-data/`, des backups, des logs ou `app/training-set.json`.

## Commandes

```powershell
cd app
npm install            # Electron télécharge son binaire au premier lancement (CI : node node_modules/electron/install.js)
npm start              # régénère app/training-set.json puis lance main.js (données dans ../test-data, port 8137)
npm run start:worker   # lance comme la version installée (worker-test-main.cjs : jeu dans un Worker, patches au chargement)
npm test               # check des scénarios + tests node:test (scripts/test-*.cjs) — c'est ce que la CI exécute
npm run check          # valide seulement scenarios/*.json
npm run build          # installeur NSIS + portable dans app/dist/
```

`npm start` ne touche pas aux données de l'app installée : hors package, `main.js` force `AIM_PROFILE=test-data/` et `AIM_PORT=8137`.
`docs/architecture.md` dit le contraire, mais il est en retard. `--port=NNNN` ou `AIM_PORT` permettent de changer de port.

## Architecture

```
open-aim/
├─ app/                  Coquille Electron (code lisible, à nous)
│  ├─ main.js            Serveur HTTP local + fenêtre + blocage d'Internet + injection CSS/JS + API locale (Workshop, Creator)
│  ├─ worker-test-main.cjs  Point d'entrée de la version INSTALLÉE (build.extraMetadata.main) : patche BiMsX6Xn.js
│  │                        au chargement (hook fs.readFileSync) puis exécute main.js
│  ├─ preload.js, backups.js, *-ipc.js     Pont IPC, sauvegardes (10 dernières)
│  ├─ *.js / *.css (racine app/)           Scripts UI injectés dans chaque page (lobby-bar, playlist, match-lobby…)
│  ├─ valorant-import*.js                  Import des réglages VALORANT
│  ├─ studio/                              Creator (éditeur 2D + aperçu 3D three.js)
│  ├─ community-workshop.js, community-feed.js  Workshop (UI) ; côté réseau dans main.js (workshopRequest…)
│  └─ site/              Jeu « reconstruit », prioritaire sur base/ (1,3 Go : cartes, skins, bundles patchés, modules locaux)
│     ├─ next/js/ ET _assets/r20261021-1/next/js/   Bundles minifiés du jeu, EN DOUBLE (la page charge _assets/…)
│     ├─ local/          Modules ES ajoutés par le fork (thread du jeu, hitboxes, Raze/Iso/Reyna, Copycat…)
│     └─ aim-maps/       Cartes : .glb + collision/pvs/lights/lightmaps/minimap .json
├─ base/                 Jeu web d'origine (repli si le fichier n'existe pas dans app/site/)
├─ gameplay/*.json       Tables de gameplay lisibles (dégâts, armure, recul, précision en mouvement, mouvement, vitesses de course) → tools/sync-gameplay-data.cjs → BiMsX6Xn.js
├─ scenarios/*.json      Scénarios intégrés → scripts/build-scenarios.mjs → app/training-set.json
├─ scripts/              build-scenarios, build-update-pack, tests (test-*.cjs)
├─ tools/                patch-*.cjs (patches par remplacement de chaîne dans les bundles), import-*, outils Python
└─ docs/                 architecture.md, scenario-format.md, game-files.md, valorant-settings-import.md…
```

**Processus Electron** : `main.js` (process principal) démarre `http://127.0.0.1:<port>`. `resolve()`/`diskPath()` cherchent dans
`app/site/`, puis dans `base/`. `handle()` répond aussi aux routes d'API locales (liste d'entraînements = jeu + `training-set.json`
+ drills du Creator). `createWindow()` ouvre `/aim` et injecte thème + scripts UI.

**Thread du jeu** : `app/site/local/threaded-game-bridge.mjs` (`createThreadedGame`) transfère le canvas (OffscreenCanvas) à un
Worker `app/site/local/worker-game-entry.mjs`. Ce Worker exécute la simulation et le rendu three.js avec un faux DOM
(`worker-game-dom.mjs`). La souris passe par un `SharedArrayBuffer` en anneau (`shared-mouse-v1`).

**Boucle / simulation** : déterministe, à ticks fixes, avec RNG à graine (`mh()` dans `BiMsX6Xn.js`). Le cœur du tick est dans
`app/site/_assets/r20261021-1/next/js/CnrSARj_.js` : construction du round `nf(A,g)`, tirs, dégâts, événements `enemyShot`, etc.
Les données d'armes, le mouvement et les comportements des bots sont dans `BiMsX6Xn.js` (1,2 Mo, ~5000 lignes minifiées).

## Carte du gameplay (noms minifiés : à revérifier après chaque mise à jour upstream)

| Sujet | Où |
| --- | --- |
| Table des armes | `BiMsX6Xn.js` : `Mr = {vandal:{label, baseRunSpeedMetersPerSecond, stability, hasAdsPose, canFire}, …}` ; `Ug(id)` → `Fg[id]` (stats) |
| Recul et dispersion (sans lunette) | `hN` (`pN(id)`), pour toutes les armes : `rate`, `adsRate`, `error` (dispersion), `pitch`/`yaw` (recul), `recovery`, en courbes Unreal `[x, v, interp, arrive, leave]` où x = nombre de balles ; `state:[7 multiplicateurs]` (index 3 = accroupi), `adsMult`/`adsAdd`, `yawDir` (changement de côté), `cam` (part du recul suivie par la caméra). Évaluation `yn(curve,x)`, état `qg()` |
| Recul et dispersion en lunette | `dN` (`gN(id)`), lue seulement si `zoomed` (`vN()` : `zoomed ? gN : pN`) ; seulement Operator, Marshal, Outlaw, Tour de Force. Le mode `game2` (`hM`, le défaut passé par la page : `eU as tl` dans `OkAdunfX.js`) active `dN` en plus de `hN` (`game`, `AM`) |
| Anciennes courbes « stability » | `Lg` (vandal), `gx` (classic), `mx` (sheriff)… → `Fg` / `Ug(id)`. **Ne pilotent plus le recul du joueur** (la validation `dM` n'accepte que `game`/`game2`) ; seuls `magazineSize`, `reloadSeconds` et `ads.levels` servent encore. Ne pas les modifier pour changer le recul |
| Précision en mouvement | `oM` (`fM(id)`) : `move` = 7 courbes par état (x = fraction de la vitesse max ; Vandal : 0 sous 0,275, marche 3°, course 6°, saut 10°, accroupi 0,8°), `land`, `decay` |
| Visée → direction | `CnrSARj_.js` : `CC(A)` (yaw+recoilYaw, pitch+recoilPitch) |
| Dégâts | `BiMsX6Xn.js` : `gf = {vandal:[{startMeters,endMeters,head,body,legs}], …}`, `D5(arme, zone, distance)` (importé comme `_g`) |
| Hitboxes | `BiMsX6Xn.js` : `wA = [{zone:"legs"|"body"|"head", bone, kind:capsule|sphere|box, radius, length}]` ; `app/site/local/native-hitbox-attachments.mjs` ; `presented-hitboxes.mjs` (tir résolu sur la frame AFFICHÉE, ≤250 ms) ; aperçu : `app/studio/hitbox-preview.*` |
| Armure des bots | `rules.botArmor` (`light`/`heavy`) : patch `bot-armor-v1` (`tools/patch-bot-armor.cjs`), les 3 chemins de dégâts des bots dans `CnrSARj_.js` passent par la fonction d'armure du joueur (`M5`, importée comme `n8`). Choix « Bot armor » du lobby : `app/drill-tweaks.js` (100 PV + armure, `sceneHash` suffixé `-a<armure>`) |
| Tête / headshot-only | `CnrSARj_.js` : `V.part==="head"`, patch `headshot-only-v1` (`A.rules.headshotOnly`) |
| Mouvement joueur | `BiMsX6Xn.js` : `nn = {base:{accel, friction, frictionMin, braking, maxSpeed}, state:[7 multiplicateurs], jump, tag}` (= `gameplay/movement.json`), vitesse `ga()`, `qa()`. **`ac` est l'ancien modèle** : seuls `ac.capsule` (et `ac.eye`) servent encore, ne pas modifier `ac.base`/`states`/`jump` pour changer le mouvement |
| Contre-strafe | joueur : émerge de `ac` (friction/braking) + `oM` (erreur en fonction de la vitesse) ; bots : `counterStrafe` dans `RN` (strafe) / `wN()`. Coach : `app/counter-strafe.js` (note Early/Good/Slow par tir via `window.__aimShot`, bilan quand la partie arrive dans `al-workshop-runs-v1`, option `es-counter-strafe`), drill `scenarios/counter-strafe.json` |
| Sensibilité | `BiMsX6Xn.js` : `e_=.07`, `BM = n => n*e_*PI/180` (0,07°/count comme VALORANT) ; zoom : `zoomSensitivity {ads, scoped}` |
| Volumes | `OkAdunfX.js` : classe audio `qp`, tout son passe par `ensure(bus)` → 7 bus (patch `volume-buses-v1`, `tools/patch-volume-buses.cjs`, sur `volume-mix-v1`) : weapons, enemies, steps, kills, hits, abilities, ui, sous le gain `master` (Master volume). Curseurs : `app/volume-mix.js`, clé `aim-volume-mix-v1` (un bus jamais réglé reprend l'ancien niveau Game, ou Kills pour kills/hits). Niveau des sons de skins égalisé au décodage : `app/sound-levels.js` + `app/site/aim-audio/levels.json` (`tools/measure-sound-levels.cjs`) |
| Import VALORANT | `app/valorant-import.js` (parseur pur, `MouseSensitivity`, `…ADS`, `…Zoomed`, crosshair, binds), `valorant-import-ui.js`, `valorant-import-ipc.js` ; tests `scripts/test-valorant-import.cjs` ; doc `docs/valorant-settings-import.md` |
| Cartes | `BiMsX6Xn.js` : `Hv(mapId)` (cache + chargement glb), `lU()` ; fichiers `app/site/aim-maps/<id>.*` ; découpage/culling `local/map-sections.mjs`, `map-section-visibility.mjs` |
| Bots | `BiMsX6Xn.js` : `ub = {replay, strafe:RN, sway:DN, jump, path, cross, shooter:MN, respawn, blink, decay}`, `pA()` init, `q8()` update ; rangs `app/enemy-rank*.js` |
| Scénarios | `scenarios/*.json` (`item` + `scene.doc` en JSON string, `schemaVersion: 2`), voir `docs/scenario-format.md` |
| Creator | `app/studio/` (`studio.js` UI, `drill.js` layout → drill jouable, `view3d.js`, `map-data.js`), `app/studio-store.js` (sauvegarde), `app/studio-launch.js` |
| Workshop | `app/community-workshop.js` (UI) ; `main.js` : `workshopRequest()`, `downloadDrill()`, `finishWorkshopLogin()` (Discord, ports 8000/8137 seulement) ; serveur Cloudflare Worker externe |

## Modifier une valeur de gameplay

Dégâts, armure, recul, recul en lunette, précision en mouvement, mouvement du joueur et vitesses de course : modifier `gameplay/*.json` (voir `gameplay/README.md`),
puis `node tools/sync-gameplay-data.cjs`. Ne pas modifier ces tables directement dans `BiMsX6Xn.js` : `scripts/test-gameplay-data.cjs`
fait échouer `npm test` si un JSON et le bundle divergent. Après une mise à jour upstream : `--extract`. Pour la table des armes `Mr`,
qui contient aussi du code, l'outil ne réécrit que le champ `baseRunSpeedMetersPerSecond`.

## Fidélité déjà vérifiée (wiki VALORANT Fandom, décembre 2026)

- **Dégâts** (`gf`) : les 19 armes correspondent (le wiki arrondit les décimales). Couteau 50/75 de face, 100/150 de dos. Bucky en tir
  secondaire avant 7,5 m : 40/20/15. Armure du joueur légère/régénérante/lourde conforme. Bots : 150 PV fixes par défaut, ce qui revient à
  100 PV + armure lourde ; le choix « Bot armor » du lobby donne 100 PV + vraie armure (sans/légère/lourde). Le Warden n'existe pas dans VALORANT.
- **Cadence** (`hN.rate`, `adsRate`, `dN`) : 19/19 conformes.
- **Dispersion et pénalités en mouvement** : conformes pour Vandal, Phantom, Sheriff, Guardian (valeurs d'après le patch 9.10).
  Écarts minimes : dispersion max du Guardian 1,6 contre 1,58, Operator sans lunette 5,25 contre 5 (non corrigés, faute de seconde source).
- **Mouvement** : vitesses de course par arme (`Mr[id].baseRunSpeedMetersPerSecond` : 6,75 couteau, 5,7375 pistolets/SMG, 5,4 fusils,
  5,13 Odin/Ares/Operator, 5,0625 Bucky/Judge) et seuil de précision parfaite à 27,5 % de la vitesse de course : conformes.
  Arrêt simulé (`nn.base`, 128 ticks/s, Vandal) : précis après ≈102 ms en relâchant, ≈86 ms en contre-strafe (pas de référence publiée).
- **Non vérifiable avec le wiki** : temps d'accélération/freinage, forme des sprays (courbes `pitch`/`yaw`), perte de dégâts à travers les murs, portée des plombs au-delà de 50 m.

Le wiki bloque les requêtes automatiques (WebFetch) : il faut le lire page par page dans le navigateur intégré.

## Pièges connus

- Le gameplay est du **JS minifié tiers patché en place**. Les patches sont marqués `/* nom-vN (date) */` et appliqués par
  `tools/patch-*.cjs` (remplacement de chaîne + `assert` sur le nombre d'occurrences). Il faut garder cette convention.
- Chaque bundle existe **en double** (`app/site/next/js/` et `app/site/_assets/r20261021-1/next/js/`). Seule la copie `_assets/…` est
  exécutée. Un patch doit viser les deux copies : `scripts/test-bundle-copies.cjs` fait échouer `npm test` si elles divergent.
  Les listes de préchargement Vite pointent vers `_assets/…` (`tools/patch-preload-paths.cjs`). Ne pas les remettre en `/next/js/`,
  sinon une seconde copie inutile est téléchargée et compilée à chaque chargement.
- La version installée passe par `worker-test-main.cjs`, qui applique des patches supplémentaires au chargement. `npm start` ne les applique pas.
  Il faut tester les changements de gameplay avec `npm start` ET `npm run start:worker`. `scripts/test-worker-patches.cjs` vérifie
  dans `npm test` que chaque ancre de ces patches est toujours trouvée : si une modification de bundle le fait échouer, il faut adapter
  l'ancre dans `worker-test-main.cjs`, dans le même commit.
- Une seule copie par profil peut tourner (`requestSingleInstanceLock`) : si une instance tourne déjà, un second lancement s'arrête
  sans message. Il faut fermer l'ancienne fenêtre avant de relancer.
- Les noms minifiés (`Lg`, `gf`, `D5`…) changent à chaque rebuild upstream : il faut chercher par contenu (`vandal:[{startMeters`) plutôt que par nom.
