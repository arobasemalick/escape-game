# Plan de l'étape 1 : le prototype

Le cahier des charges est dans `SPEC.md`. Ici : où on en est, et pourquoi.

## Jalons
- [x] **0. Base** : projet, lint, hook `Stop`
- [x] **1. Pièce** : style validé
- [x] **2. Énigme et carnets** : règles testées sans affichage, deux PDF validés
- [ ] **3. Jouable** : cadrans, clics, caméra, touches S et L, fin, son, test Playwright → *arrêt : essai de la version connue*
- [ ] **4. Variante cachée** : `npm run trial`, puis `?game=trial` → *arrêt : essai à deux*

## Prochaine action
Dans `src/scene/smoking-room.ts`, remplacer la constante `DECANTERS` par les carafes de `EXAMPLE_GAME`, pour que la 3D affiche le contenu du jeu. Ensuite, dans l'ordre :
1. cinq cadrans sur la plaque de laiton du cabinet, avec les icônes de `src/art/icons.ts` ;
2. trois vues (pièce, carafes, cabinet) et le glissement de caméra, puis les clics ;
3. touches maintenues, textes en HTML, ouverture du cabinet ;
4. son, puis partie complète avec Playwright.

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
| Variante tirée au hasard par un script | Aucune conversation n'en voit le contenu |
| Son : *Gnossiennes* de Satie (Wikimedia Commons, La Pianista), pluie synthétisée | Annoncées domaine public ; à noter dans `CREDITS.md` |
| Performances : rien au-dessus de 30 images/s | Mesuré vers 52 ; le jeu se jouera dans Brave |

## À surveiller
- **Ombres figées** : calculées une seule fois. Dès qu'un objet bouge, remettre `renderer.shadowMap.needsUpdate = true`.
- **Reflets figés** : photographiés au chargement, ils ne suivront pas l'ouverture du cabinet.
- **Signes sans nom à l'écran** : chacun doit être reconnaissable seul. Couleur de la liqueur écrite au survol.
- **Touches** : ignorer la répétition automatique, tout relâcher si la fenêtre perd le focus.
- **Fauteuil** : il ne doit masquer aucun objet cliquable.
- **Variante cachée** : un `expect` qui échoue affiche les valeurs comparées. Ne tester que des booléens ou des nombres.
- **Passage de la souris** : impossible à valider avec une seule pièce.
