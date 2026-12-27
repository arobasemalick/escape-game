# Plan de l'étape 1 : le prototype

Le cahier des charges est dans `SPEC.md`. Ici : où on en est, et pourquoi.

## Jalons
- [x] **0. Base** : projet, lint, hook `Stop`
- [x] **1. Pièce** : style validé
- [x] **2. Énigme et carnets** : règles testées sans affichage, deux PDF validés
- [ ] **3. Jouable**
  - [x] Partie A : contenu du jeu affiché en 3D, cabinet creux avec portes, cadrans, trois vues, caméra, clics → *arrêt : essai des cadrans, des clics et de la caméra*
  - [ ] Partie B : touches S et L, textes, ouverture et fin, son, test Playwright → *arrêt : essai de la version connue*
- [ ] **4. Variante cachée** : `npm run trial`, puis `?game=trial` → *arrêt : essai à deux*

## Prochaine action
Partie B : il reste le son, en vérifiant d'abord la licence du piano.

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
| Contenu joué choisi dans `src/game/selected.ts` | Les tests remplacent ce fichier ; le jalon 4 y branchera la variante |
| « Rejouer » recharge la page | Le moyen le plus sûr de tout remettre à zéro |
| Variante tirée au hasard par un script | Aucune conversation n'en voit le contenu |
| Son : *Gnossiennes* de Satie (Wikimedia Commons, La Pianista), pluie synthétisée | Annoncées domaine public ; à noter dans `CREDITS.md` |
| Performances : rien au-dessus de 30 images/s | Mesuré vers 52 ; le jeu se jouera dans Brave |

## À surveiller
- **Ombres figées** : calculées une seule fois. Recalculées seulement pendant l'ouverture des portes (60 images/s mesurées en 1920 × 1080).
- **Reflets figés** : photographiés au chargement, ils ne suivront pas l'ouverture du cabinet.
- **Signes sans nom à l'écran** : chacun doit être reconnaissable seul. Couleur de la liqueur écrite au survol.
- **Fauteuil** : il ne doit masquer aucun objet cliquable.
- **Variante cachée** : un `expect` qui échoue affiche les valeurs comparées. Ne tester que des booléens ou des nombres.
- **Passage de la souris** : impossible à valider avec une seule pièce.
