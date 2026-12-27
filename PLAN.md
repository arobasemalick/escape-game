# Plan du projet

Le cahier des charges est dans `SPEC.md`. Ici : où on en est, et pourquoi.

## Étape 1 : prototype — terminée
- [x] **0. Base** : projet, lint, hook `Stop`
- [x] **1. Pièce** : style validé
- [x] **2. Énigme et carnets** : règles testées sans affichage, deux PDF validés
- [x] **3. Jouable** : trois vues, cadrans, touches S et L, son, fin, test Playwright
- [x] **4. Testeurs à l'aveugle** : des agents Codex jouent l'énigme d'exemple sans accès au dépôt ni au code

| Partie à l'aveugle | Résultat | Tours | Refus |
|---|---|---|---|
| Témoin : un agent, les deux carnets | réussite | 5 | 0 |
| Duo : un carnet chacun | réussite | 5 | 0 |
| Seul, premier carnet | échec, voulu | 21 | 10 |
| Seul, second carnet | échec, voulu | 23 | 10 |

Coût de la série : environ 1,5 million de jetons, soit 12 % du quota sur 5 heures et 2 % du quota de la semaine.

## Étape 2 : scénario et énigmes, en secret
Branche `story-and-puzzles`. Découpage proposé, à valider avant de commencer :
- [ ] **1. Cadre** : dossier dédié, encodage, et contrôles automatiques qui ne révèlent rien → *arrêt*
- [ ] **2. Histoire** : début, trois lieux, vraie fin. Écrite dans la session séparée → *arrêt : bilan sans contenu*
- [ ] **3. Énigmes** : 6 à 8, difficulté progressive, la première facile. Règles testées sans affichage → *arrêt : bilan sans contenu*
- [ ] **4. Carnets** : deux PDF, lisibles sur téléphone → *arrêt : bilan sans contenu*

Contrôles sur chaque énigme, d'après `SPEC.md` :
- l'objectif est clair à l'écran, les carnets ne donnent que des faits ;
- la solution ne suit aucun ordre visible ;
- énigme coopérative : au moins 1 000 combinaisons restent possibles avec un seul carnet.

Sur l'ensemble : au moins la moitié des énigmes demandent les deux carnets et l'écran, une ou deux demandent une action simultanée.

## Étape 3 : jeu complet
À détailler après l'étape 2 : trois lieux en 3D, indices, sauvegarde, passage de la souris, puis testeurs à l'aveugle.

## Prochaine action
Valider le découpage de l'étape 2, puis faire le jalon 1 (cadre). Les jalons 2 à 4 se font dans la session séparée.

## Décisions
| Décision | Raison |
|---|---|
| Meubles et motifs construits par le code | Style homogène, aucun droit à gérer |
| `WebGLRenderer`, pas WebGPU | Stable partout, WebGPU n'apporte rien ici |
| Règles = état + action → nouvel état | Testable sans écran ; la 3D ne fait qu'afficher |
| Le temps est une action (`wait`) | Les tests n'attendent pas pour de vrai |
| Touches S et L | Même place en AZERTY et QWERTY ; Maj déclenche les touches rémanentes |
| Relâcher les deux touches après un échec | Sinon les essais s'enchaînent tout seuls |
| L'échec ne dit pas quel cadran est faux | Sinon un joueur seul trouve par élimination |
| Huit bouchons reconnaissables au contour | Indispensable de loin |
| Zones cliquables : boutons HTML transparents posés sur les objets | Survol et curseur gérés par le navigateur, zones larges, vrais clics dans les tests |
| Cadran : moitié droite = signe suivant, moitié gauche = précédent | Pas de bouton de plus sur la plaque ; les deux flèches apparaissent au survol |
| Le cadran pivote comme une pièce | Un seul grand signe visible, lisible de loin |
| Raccourci de capture `?still&open` refusé hors de `EXAMPLE_GAME` | Il montre la solution sans jouer |
| Une victoire ouvre le cabinet quel que soit le contenu | Vérifié par un test avec un contenu factice (`tests/fixtures/other-game.ts`) |
| Contenu joué choisi dans `src/game/selected.ts` | Les tests remplacent ce fichier |
| « Rejouer » recharge la page | Le moyen le plus sûr de tout remettre à zéro |
| Ni variante cachée ni essai à deux pour l'exemple | Des agents testeurs à l'aveugle les remplacent |
| Objectif affiché en permanence en haut de l'écran | On doit savoir quoi obtenir sans ouvrir un carnet |
| Son : *Gnossienne nº 1* de Satie par La Pianista ; pluie et effets synthétisés | Œuvre du domaine public, interprétation sous CC BY-SA 3.0 : auteur cité à l'écran de fin et dans `CREDITS.md` |
| Un arbitre est seul à ouvrir le navigateur | Les testeurs ne reçoivent que des images et des messages : rien à fouiller |
| Codex enfermé avec `bwrap`, connexion à part dans `XDG_RUNTIME_DIR` | Aucun fichier de l'ordinateur visible ; dossier privé, en mémoire, effacé même après un plantage |
| L'arbitre ignore l'énigme et Codex | Réutilisable à l'étape 3 : la page indique seulement `data-won` et `data-failed-attempts` |
| Un outil bloqué est noté ; seul un outil qui répond annule la partie | Codex essaie parfois ses outils par habitude, sans rien obtenir |
| Une seule connexion Codex par série, avec une pause entre les parties | Effacée à la fin de la série ou à l'arrêt du programme |
| Mêmes limites pour toutes les parties : 10 refus, 60 tours | L'échec d'un agent seul vient alors du carnet manquant |
| Performances : rien au-dessus de 30 images/s | Mesuré vers 52 ; le jeu se jouera dans Brave |

## À surveiller
- **Ombres figées** : calculées une seule fois. Recalculées seulement pendant l'ouverture des portes (60 images/s mesurées en 1920 × 1080).
- **Reflets figés** : photographiés au chargement, ils ne suivront pas l'ouverture du cabinet.
- **Signes sans nom à l'écran** : chacun doit être reconnaissable seul. Couleur de la liqueur écrite au survol.
- **Fauteuil** : il ne doit masquer aucun objet cliquable.
- **Contenu secret** : un `expect` qui échoue affiche les valeurs comparées. Ne tester que des booléens ou des nombres.
- **Bilan des testeurs** : l'arbitre affiche leurs remarques, qui pourraient révéler une vraie énigme. À régler avant de lui en confier une.
- **Testeurs sur images fixes** : ils ne voient pas le curseur changer au survol, donc ils jugent mal ce qui est cliquable.
- **Touches des testeurs** : le pilote tient S et L à la fois. La coordination à deux n'est pas testée par les agents.
- **Volumes** : réglés par la mesure, à valider à l'oreille. Réglages dans `LEVELS` (`src/audio/sound.ts`).
- **Une seule musique** : 3 min 38 en boucle, trop court pour une partie de 45 à 60 minutes.
- **Passage de la souris** : impossible à valider avec une seule pièce.
