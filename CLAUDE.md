# Escape game : le manoir

Lire `SPEC.md` (le cahier des charges) et `PLAN.md` (l'avancement) avant de commencer.

## Commandes
- `npm run dev` : le vrai jeu sur http://localhost:5173. Ne pas l'ouvrir hors de la session séparée avant d'avoir joué.
- Prototype : http://localhost:5173/prototype.html (`?view=decanters` : carafes, `?view=cabinet` : cabinet, `?perf` : images/s, `?still` : image fixe)
- Écrans du jeu, sans spoiler : http://localhost:5173/?story=demo
- Sons : http://localhost:5173/sounds.html (écoute, sans spoiler). Volumes : `LEVELS` dans `src/audio/sound.ts`, musiques dans `src/audio/music.ts`.
- `npm test`, `npm run lint`, `npm run typecheck`, `npm run build`
- `npm run test:e2e` : parties complètes dans un vrai navigateur (peut tourner à côté de `npm run dev`)
- `npm run screenshots` : captures dans `screenshots/`
- `npm run notebooks` : carnets PDF de l'exemple dans `notebooks/` (`-- game` : ceux du vrai jeu, à ne pas ouvrir avant de jouer)

- `npm run playtest -- proof` : preuve que les testeurs Codex ne lisent pas le projet (`npm run dev` doit tourner)
- `npm run playtest -- control pause duo solo-butler solo-glassmaker` : parties à l'aveugle avec une seule connexion, bilans dans `playtests/`
- `npm run playtest:text` : énigmes secrètes testées par Codex, en texte seul. Une connexion, puis des tours à écrire dans le fichier annoncé. N'affiche que des nombres.
- `npm run playtest:game` : le vrai jeu en 3D, joué à l'aveugle par Codex. Même principe : une connexion, puis des tours (`duo:2`, `solo:5:1`, `stop`). `-- claude duo:2 solo:5:1` : mêmes parties par Claude, sans connexion à faire. N'affiche que des nombres ; échanges et remarques sont encodés dans `playtests/*.enc`.
- `npm run vault -- open`, `save`, `close` : contenu secret, réservé à la session séparée. Toujours finir par `close`.

## Règles de travail
- Tout le code est en anglais : fichiers, identifiants, commentaires, scripts, tests, commits. Le français est réservé aux textes des joueurs, aux documents et aux échanges.
- Logique de l'énigme : tests d'abord.
- Commiter seulement sur demande.
- Mettre `PLAN.md` à jour à la fin de chaque jalon.
- Terminer par un bilan de 10 lignes maximum : ce qui marche, ce que l'utilisateur doit vérifier, la décision attendue.
- Expliquer en une phrase chaque notion nouvelle : l'utilisateur découvre Three.js, les hooks et le lint.

## Anti-spoiler
L'utilisateur va jouer : il ne doit connaître ni les énigmes, ni les solutions, ni les carnets.
- Énigmes, solutions et carnets sont créés dans une session séparée. L'utilisateur n'en lit que le bilan.
- Ils vivent dans `vault/`, encodés pour ne pas être lisibles d'un coup d'œil.
- Rien sur leur contenu dans les réponses, les questions, les plans, les commits, les noms de fichiers ou de tests, ni les messages d'erreur.
- Hors de la session séparée, ne pas ouvrir ni décoder ce dossier. Si un contenu apparaît par accident, ne pas le répéter.
- Tests : ni capture, ni vidéo, ni trace, ni relevé de page, même en cas d'échec. Seulement des booléens ou des nombres dans `expect`.
- Les images du cabinet ouvert sont réservées à `EXAMPLE_GAME`.
- `playtests/**/*.enc` : parties du vrai jeu, à ne décoder que dans la session séparée.
- `playtests/*-spoilers.json` contient la solution : ne pas l'ouvrir ni le citer pour une vraie énigme.
- Exception : l'énigme d'exemple (`EXAMPLE_GAME`) est connue de l'utilisateur et ne figure pas dans le jeu final.

## Pièges rencontrés
- **TypeScript** : rester en 6.0, `typescript-eslint` refuse la version 7.
- **Imports** : Node exécute `scripts/*.ts` directement, donc garder l'extension `.ts` et éviter `enum`.
- **Mesures et captures** : sans `channel: 'chromium'` et Vulkan, Playwright calcule l'image avec le processeur, et les images/s ne veulent rien dire. Options dans `scripts/screenshots.ts`.
- **`placeAt` écrase la position** : pour décaler un objet déjà placé, le mettre dans un `Group`.
- **Lint et cache** : `npm run lint` peut garder une erreur déjà corrigée dans un autre fichier. Vérifier avec `npx eslint .`.
- **Lumières** : les créer toutes au départ, éteintes si besoin. En ajouter une en cours de jeu fige l'image.
- **Images** : toujours regarder les captures. Lint et tests ne voient pas un objet mal placé.
- **Nommage des tests** : Vitest lance `tests/**/*.test.ts`. Nommer ceux de Playwright `*.spec.ts`.
- **Codex cache des outils** : terminal désactivé, il garde un `exec` JavaScript, déclaré dans `input` et non dans `tools`. Il ne démarre pas, car `codex-code-mode-host` n'est pas dans la boîte. À revérifier avec `proof` après une mise à jour de Codex.
- **Fichiers secrets dans Vite** : `scripts/vault-plugin.ts` les décode en mémoire. Vérifier les tests coffre fermé : ouvert, le jeu lit `vault/open/`.
- **`.idea/` et `references/`** : ne pas les commiter.
