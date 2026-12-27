# Escape game : le manoir

## Objectif
Un escape game de réflexion en 3D, joué à deux sur un seul écran, en local.
Les deux joueurs découvrent le jeu, y compris le développeur : **il ne doit connaître ni les énigmes ni les solutions.**

## Expérience visée
- Enquête dans un manoir mystérieux. Une seule histoire, avec un début et une vraie fin.
- Ton **élégant** : mystère feutré, raffiné, avec une pointe d'ironie. Ni horreur, ni sursauts, ni violence montrée.
- Époque : années 1920, style Art déco. Bois sombre, laiton, velours, lumière chaude, pluie aux fenêtres, piano discret.
- 45 à 60 minutes, 3 lieux, 6 à 8 énigmes.
- Accessible à des joueurs qui n'ont jamais fait d'escape game.
- 3D stylisée : peu d'objets, l'ambiance vient de la lumière et du son.
- Les images de `references/` font foi pour les couleurs, les matières et les motifs, pas pour le réalisme. Elles ne sont pas versionnées.
- Joué sur un PC relié à un grand écran : textes et zones cliquables lisibles de loin.
- Points de vue fixes, avec des mouvements de caméra fluides entre eux.
- Indices progressifs à la demande : orientation, puis méthode, puis solution.
- Sauvegarde automatique de la partie.

## Coopération
- Chaque joueur a son **carnet** : un PDF déjà rempli, téléchargé sur son téléphone avant la partie. Il contient des informations qui n'apparaissent jamais à l'écran. On ne le montre pas, on le décrit à voix haute.
- Les carnets sont lisibles sur un écran de téléphone sans zoomer, et ne changent pas pendant la partie (aucune synchronisation avec le jeu). Le développeur transfère lui-même les PDF sur les téléphones.
- Au moins la moitié des énigmes exigent des informations des **deux** carnets et de l'écran.
- Avec un seul carnet, il reste au moins 1 000 combinaisons à essayer.
- Une ou deux énigmes demandent une action simultanée des deux joueurs au clavier. Chaque joueur maintient une touche. Aucun instant précis à viser, aucun chronomètre.
- La souris change de main à chaque lieu ; le jeu l'annonce.
- Aucune énigme ne repose sur la rapidité ou sur des connaissances extérieures.

## Conception des énigmes
- **L'objectif du moment est toujours clair à l'écran** : les joueurs savent quoi obtenir sans ouvrir leur carnet. Il leur reste à trouver comment.
- **Les carnets donnent des faits à recouper, jamais la marche à suivre.**
- **La solution ne suit jamais un ordre visible à l'écran.**
- **La difficulté est progressive** : la première énigme est facile.

## Hors périmètre
Serveur, carnets imprimés ou interactifs, déploiement, comptes, version mobile, multijoueur en ligne, marche libre, traduction.

## Stack
- TypeScript, Vite, Three.js. TypeScript 6.0, tant que `typescript-eslint` n'accepte pas la version 7.
- HTML/CSS sans framework pour l'inventaire, les textes et les indices
- Vitest pour la logique, Playwright pour une partie complète
- ESLint, avec un hook `Stop` qui lance lint et typage. Le hook `Stop` demande au plus une correction par réponse, puis rend la main.

## Règles d'architecture
- La logique des énigmes ne dépend pas de la 3D : un test peut terminer le jeu sans affichage.
- Les ressources externes (modèles, textures, sons) sont sous licence libre, et leur source est notée.

## Anti-spoiler
- Énigmes, solutions et carnets sont créés dans une session séparée, dont le développeur ne lit que le bilan.
- Ils vivent dans un dossier dédié, encodés pour ne pas être lisibles d'un coup d'œil.
- Rien sur leur contenu dans les réponses, les plans, les commits, les noms de fichiers ou de tests, ni les messages d'erreur.
- Exception : l'énigme d'exemple de l'étape 1 est connue du développeur. Elle ne figure pas dans le jeu final.

## Étapes
1. **Prototype** : une pièce, une énigme d'exemple avec deux mini-carnets. Valide le style, les contrôles et la coopération. Inclut l'action simultanée et le son. Se termine par des agents testeurs à l'aveugle sur l'énigme d'exemple. Les indices, la sauvegarde et le passage de la souris attendent l'étape 3.
2. **Scénario et énigmes**, en secret.
3. **Jeu complet**, puis tests à l'aveugle et corrections.

## Critères de fin
- Un test automatisé termine le jeu du début à la fin.
- Deux agents testeurs, avec un carnet chacun et sans accès au code, terminent le jeu en se parlant. Un seul pilote le jeu.
- Un agent seul, avec un seul carnet et un nombre d'essais limité, reste bloqué sur les énigmes coopératives.
- Lint, typage et tests passent.
