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

## Étape 2 : scénario et énigmes, en secret — terminée
Branche `story-and-puzzles`.
- [x] **1. Cadre** : dossier `vault/` encodé, contrôles automatiques qui n'affichent que des nombres (`tests/vault.test.ts`)
- [x] **2. Histoire** : début, trois lieux, vraie fin
- [x] **3. Énigmes** : 7, de types différents, trois niveaux d'indices écrits pour chacune
- [x] **4. Carnets** : deux PDF de 11 et 13 pages, sans texte qui déborde
- [x] **5. Testeurs en texte seul** : avec les deux carnets, 7 énigmes sur 7 résolues sans un refus ; avec un seul carnet, 14 échecs voulus sur 14 après 10 essais. Trois tours : une énigme refaite, une autre resserrée. Environ 2,6 millions de jetons

## Étape 3 : jeu complet
- [x] **1. Logique du jeu entier** : enchaînement des énigmes, indices, sauvegarde, passage de la souris, sans affichage (`src/game/campaign.ts`). Un test termine les 7 énigmes
- [x] **2. Écrans communs** : accueil, objectif, indices, reprise, passage de la souris, fin. À voir sur `/?story=demo`, avec un contenu factice → *arrêt : l'utilisateur valide sur l'écran*
- [x] **3. Premier lieu**, en secret : deux énigmes jouables en 3D, un test les résout dans le navigateur, coffre fermé. 60 images/s → *arrêt : bilan sans contenu*
- [x] **4. Deuxième lieu**, en secret : trois énigmes jouables en 3D, un test par lieu les résout dans le navigateur → *arrêt : bilan sans contenu*
- [x] **5. Troisième lieu et fin**, en secret : deux énigmes jouables en 3D, puis la scène de fin. Le jeu se joue maintenant du début à la fin → *arrêt : bilan sans contenu*
- [x] **6. Son** : 11 musiques libres qui se suivent, une ambiance par lieu, 7 bruitages. Validés à l'oreille sur `/sounds.html`
- [x] **7. Testeurs à l'aveugle** : en 3D, sur images seules. À deux, 7 énigmes sur 7 résolues par Codex, puis les lieux 2 et 3 rejoués par Claude sans réponse refusée. Seul avec un carnet, 14 échecs voulus sur 14 après 10 essais (3 par Codex, 11 par Claude). Un fait ambigu, des commandes peu visibles et des détails d'image corrigés → *arrêt : bilan sans contenu*

Les jalons 3 à 5 et 7 se font dans la session secrète.

## Prochaine action
Première partie entre deux humains terminée, à peu près dans les temps prévus, sans aucun indice. Deux retours corrigés : les textes ne cachent plus les zones à cliquer (un test le vérifie), et la fin explique la dernière réponse. Rien de prévu ensuite.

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
| Son : 11 morceaux de piano (Satie, Debussy, Ravel), 39 minutes ; ambiances et effets synthétisés | Œuvres du domaine public, interprétations sous licence libre : interprètes cités à l'écran de fin et dans `CREDITS.md` |
| Un arbitre est seul à ouvrir le navigateur | Les testeurs ne reçoivent que des images et des messages : rien à fouiller |
| Codex enfermé avec `bwrap`, connexion à part dans `XDG_RUNTIME_DIR` | Aucun fichier de l'ordinateur visible ; dossier privé, en mémoire, effacé même après un plantage |
| L'arbitre ignore l'énigme et Codex | Réutilisable à l'étape 3 : la page indique seulement `data-won` et `data-failed-attempts` |
| Un outil bloqué est noté ; seul un outil qui répond annule la partie | Codex essaie parfois ses outils par habitude, sans rien obtenir |
| Des testeurs Claude en plus, lancés sans aucun outil dans un dossier vide | Une autre IA devine autrement, et le quota Codex suffit. Pas de sous-agents : ils peuvent lire le projet |
| Une seule connexion Codex par série, avec une pause entre les parties | Effacée à la fin de la série ou à l'arrêt du programme |
| Mêmes limites pour toutes les parties : 10 refus, 60 tours | L'échec d'un agent seul vient alors du carnet manquant |
| Tout le contenu secret, règles et vérifications comprises, est dans `vault/` | Le code d'une vérification révélerait l'énigme |
| Encodage simple (gzip et base64), sans mot de passe | Il évite de lire par accident ; il ne protège pas |
| `vault/open/` n'existe que pendant la session séparée | Ni commité, ni analysé par le lint : ses erreurs citeraient le contenu |
| Énigmes testées en texte avant la 3D | Corriger un texte coûte moins cher qu'une scène |
| Un joueur seul ne doit pas gagner en devinant une régularité | Vérifié par des testeurs avec un seul carnet |
| À l'étape 3, la session secrète valide l'aspect des lieux avec des testeurs Codex | Des captures dévoileraient une partie du jeu à l'utilisateur |
| Logique du jeu dans un fichier neutre, contenu dans `vault/` | L'utilisateur peut lire et relire le code du jeu sans rien apprendre |
| Une réponse incomplète ne compte pas comme un essai | C'est un oubli, pas une erreur |
| Sauvegarde abîmée ou d'une ancienne version : la partie recommence | Mieux qu'un jeu bloqué |
| Jeu complet sur la page d'accueil, prototype sur `prototype.html`, démonstration sur `?story=demo` | Le jeu se lance sans adresse à retenir ; le prototype reste jouable et testé |
| Écrans séparés du décor (`src/ui/stage.ts`) | Chaque lieu apporte son décor 3D, sans toucher aux écrans |
| Les indices se demandent un par un, dans un panneau | Personne ne lit la solution par accident |
| « Nouvelle partie » demande un second clic | Un clic ne doit pas effacer une heure de jeu |
| `README.md` en anglais, les autres documents en français | Vitrine du dépôt public ; les autres servent au travail |
| Performances : rien au-dessus de 30 images/s | Mesuré vers 52 ; le jeu se jouera dans Brave |

## À surveiller
- **Ombres figées** : calculées une seule fois. Recalculées seulement pendant l'ouverture des portes (60 images/s mesurées en 1920 × 1080).
- **Reflets figés** : photographiés au chargement, ils ne suivront pas l'ouverture du cabinet.
- **Signes sans nom à l'écran** : chacun doit être reconnaissable seul. Couleur de la liqueur écrite au survol.
- **Fauteuil** : il ne doit masquer aucun objet cliquable.
- **Contenu secret** : un `expect` qui échoue affiche les valeurs comparées. Ne tester que des booléens ou des nombres.
- **Durée** : 45 à 60 minutes prévues, à peu près confirmées par une seule partie.
- **Difficulté** : une première équipe a tout résolu sans indice. À confirmer avec d'autres joueurs.
- **Bilan des testeurs** : pour le vrai jeu, `playtest:game` n'affiche que des nombres et encode les remarques.
- **Testeurs sur images fixes** : ils ne voient pas le curseur changer au survol, donc ils jugent mal ce qui est cliquable.
- **Touches des testeurs** : le pilote tient S et L à la fois. La coordination à deux n'est pas testée par les agents.
- **Volumes** : réglés par la mesure, validés à l'oreille sur la page d'écoute. Réglages dans `LEVELS` (`src/audio/sound.ts`).
- **Passage de la souris** : un seul agent tient la souris par partie, donc le passage reste à valider entre humains.
- **Mises au point après les tests** : le message « Pas encore » et deux détails d'image n'ont pas été revus par des testeurs.
