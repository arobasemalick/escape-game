# Escape game : le manoir

Lire `SPEC.md` (le cahier des charges) et `PLAN.md` (l'avancement) avant de commencer.

## Commandes
- `npm run dev` : jeu sur http://localhost:5173 (`?view=decanters` : carafes, `?view=cabinet` : cabinet, `?perf` : images/s, `?still` : image fixe)
- `npm test`, `npm run lint`, `npm run typecheck`, `npm run build`
- `npm run test:e2e` : parties complètes dans un vrai navigateur (peut tourner à côté de `npm run dev`)
- `npm run screenshots` : captures dans `screenshots/`
- `npm run notebooks` : carnets PDF dans `notebooks/`

## Règles de travail
- Tout le code est en anglais : fichiers, identifiants, commentaires, scripts, tests, commits. Le français est réservé aux textes des joueurs, aux documents et aux échanges.
- Logique de l'énigme : tests d'abord.
- Commiter seulement sur demande.
- **Anti-spoiler** : avec un contenu caché, le test de partie complète ne produit ni capture, ni vidéo, ni trace, ni relevé de page, même en cas d'échec. Les images du cabinet ouvert sont réservées à `EXAMPLE_GAME`.
- Mettre `PLAN.md` à jour à la fin de chaque jalon.
- Terminer par un bilan de 10 lignes maximum : ce qui marche, ce que l'utilisateur doit vérifier, la décision attendue.
- Expliquer en une phrase chaque notion nouvelle : l'utilisateur découvre Three.js, les hooks et le lint.

## Pièges rencontrés
- **TypeScript** : rester en 6.0, `typescript-eslint` refuse la version 7.
- **Imports** : Node exécute `scripts/*.ts` directement, donc garder l'extension `.ts` et éviter `enum`.
- **Mesures et captures** : sans `channel: 'chromium'` et Vulkan, Playwright calcule l'image avec le processeur, et les images/s ne veulent rien dire. Options dans `scripts/screenshots.ts`.
- **`placeAt` écrase la position** : pour décaler un objet déjà placé, le mettre dans un `Group`.
- **Lint et cache** : `npm run lint` peut garder une erreur déjà corrigée dans un autre fichier. Vérifier avec `npx eslint .`.
- **Lumières** : les créer toutes au départ, éteintes si besoin. En ajouter une en cours de jeu fige l'image.
- **Images** : toujours regarder les captures. Lint et tests ne voient pas un objet mal placé.
- **Nommage des tests** : Vitest lance `tests/**/*.test.ts`. Nommer ceux de Playwright `*.spec.ts`.
- **`.idea/` et `references/`** : ne pas les commiter.
