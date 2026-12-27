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
Attendre l'accord sur la partie A. Ensuite, dans l'ordre :
1. touches maintenues (`src/ui/hold-keys.ts`), actives seulement devant le cabinet ;
2. accueil avec un bouton « Entrer » (le navigateur bloque le son avant le premier clic), témoins des touches, échec, fin ;
3. ouverture : appeler `cabinet.open()` quand `state.phase` vaut `open` ;
4. son, en vérifiant d'abord la licence du piano ;
5. partie complète avec Playwright, sans capture, ni vidéo, ni trace, ni relevé de page.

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
| `?open` refusé hors de `EXAMPLE_GAME` | Le cabinet ouvert montre les liqueurs dans l'ordre de la solution |
| Variante tirée au hasard par un script | Aucune conversation n'en voit le contenu |
| Son : *Gnossiennes* de Satie (Wikimedia Commons, La Pianista), pluie synthétisée | Annoncées domaine public ; à noter dans `CREDITS.md` |
| Performances : rien au-dessus de 30 images/s | Mesuré vers 52 ; le jeu se jouera dans Brave |

## À surveiller
- **Ombres figées** : calculées une seule fois. Recalculées seulement pendant l'ouverture des portes. Mesurer les images/s à ce moment-là.
- **Reflets figés** : photographiés au chargement, ils ne suivront pas l'ouverture du cabinet.
- **Signes sans nom à l'écran** : chacun doit être reconnaissable seul. Couleur de la liqueur écrite au survol.
- **Touches** : ignorer la répétition automatique, tout relâcher si la fenêtre perd le focus.
- **Fauteuil** : il ne doit masquer aucun objet cliquable.
- **Variante cachée** : un `expect` qui échoue affiche les valeurs comparées. Ne tester que des booléens ou des nombres.
- **Passage de la souris** : impossible à valider avec une seule pièce.
