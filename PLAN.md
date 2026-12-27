# Plan de l'étape 1 : le prototype

Le cahier des charges est dans `SPEC.md`. Ici : où on en est, et pourquoi.

## Jalons
- [x] **0. Base** : projet, lint, hook `Stop`
- [x] **1. Pièce** : style validé
- [x] **2. Énigme et carnets** : règles testées sans affichage, deux PDF validés
- [x] **3. Jouable**
  - [x] Partie A : contenu du jeu affiché en 3D, cabinet creux avec portes, cadrans, trois vues, caméra, clics → *arrêt : essai des cadrans, des clics et de la caméra*
  - [x] Partie B : touches S et L, textes, ouverture et fin, son, test Playwright → *arrêt : essai de la version connue*
- [ ] **4. Testeurs à l'aveugle** : des agents Codex jouent l'énigme d'exemple, sans accès au dépôt ni au code servi par le navigateur
  - [ ] Deux agents, un carnet chacun, qui se parlent ; un seul pilote le jeu → ils doivent réussir
  - [ ] Un agent seul, un seul carnet, essais limités → il doit échouer
  - [ ] Bilan sans solution : réussite, durée, blocages, ambiguïtés → *arrêt : lecture du bilan*

## Prochaine action
Valider le plan du jalon 4 avant de le coder.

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
| Cadran : moitié droite = signe suivant, moitié gauche = précédent | Pas de bouton de plus sur la plaque ; une flèche apparaît au survol |
| Le cadran pivote comme une pièce | Un seul grand signe visible, lisible de loin |
| Raccourci de capture `?still&open` refusé hors de `EXAMPLE_GAME` | Il montre la solution sans jouer |
| Une victoire ouvre le cabinet quel que soit le contenu | Vérifié par un test avec un contenu factice (`tests/fixtures/other-game.ts`) |
| Contenu joué choisi dans `src/game/selected.ts` | Les tests remplacent ce fichier |
| « Rejouer » recharge la page | Le moyen le plus sûr de tout remettre à zéro |
| Ni variante cachée ni essai à deux pour l'exemple | Des agents testeurs à l'aveugle les remplacent (jalon 4) |
| Objectif affiché en permanence en haut de l'écran | On doit savoir quoi obtenir sans ouvrir un carnet |
| Son : *Gnossienne nº 1* de Satie par La Pianista ; pluie et effets synthétisés | Œuvre du domaine public, interprétation sous CC BY-SA 3.0 : auteur cité à l'écran de fin et dans `CREDITS.md` |
| Performances : rien au-dessus de 30 images/s | Mesuré vers 52 ; le jeu se jouera dans Brave |

## À surveiller
- **Ombres figées** : calculées une seule fois. Recalculées seulement pendant l'ouverture des portes (60 images/s mesurées en 1920 × 1080).
- **Reflets figés** : photographiés au chargement, ils ne suivront pas l'ouverture du cabinet.
- **Signes sans nom à l'écran** : chacun doit être reconnaissable seul. Couleur de la liqueur écrite au survol.
- **Fauteuil** : il ne doit masquer aucun objet cliquable.
- **Contenu secret (étape 3)** : un `expect` qui échoue affiche les valeurs comparées. Ne tester que des booléens ou des nombres.
- **Volumes** : réglés par la mesure, à valider à l'oreille. Réglages dans `LEVELS` (`src/audio/sound.ts`).
- **Une seule musique** : 3 min 38 en boucle, trop court pour une partie de 45 à 60 minutes.
- **Passage de la souris** : impossible à valider avec une seule pièce.
