# PÉRIHÉLIE

*Un puzzle de mécanique céleste. Tends la fronde, vise, et laisse l’espace-temps faire le reste.*

![Écran titre](captures/titre.png)
![Niveau final](captures/perihelie.png)

Tu lances une comète. Les planètes l’attirent, les étoiles blanches la repoussent, les trous noirs l’avalent si elle passe trop près. Le but : atteindre le portail doré, si possible en ramassant les trois éclats au passage.

## Lancer le jeu

Double-clique sur **`index.html`**. Pas d'installation, pas de serveur, aucune dépendance : c'est du HTML, du CSS et du JavaScript pur, et le son est entièrement synthétisé en direct (WebAudio), sans aucun fichier audio.

## Commandes

| Action | Commande |
|---|---|
| Viser / tirer | glisser **n’importe où** puis relâcher (comme une fronde) |
| Annuler la visée | clic droit ou `Échap` pendant le glisser |
| Accélérer le vol | maintenir `Espace` (ou le bouton `»`) |
| Recommencer | `R` |
| Couper le son | `M` |
| Menu | `Échap` |

Ça marche aussi au doigt sur mobile (en paysage, c'est mieux).

## Les modes

- **Jouer** : 18 niveaux faits main en 3 chapitres. *Premiers pas* (planètes), *Horizons* (trous noirs et répulseurs), *Mécanique céleste* (lunes en orbite et murs d’énergie). Chaque niveau rapporte jusqu’à 3 éclats, et ta progression est sauvegardée.
- **Dérive** : des systèmes générés à l’infini. Chacun est **solvable par construction** : le générateur place des astres au hasard, tire des comètes, puis pose le portail et les éclats *sur* une trajectoire qui a réellement fonctionné. Ton record est sauvegardé.
- **Éditeur** : place tes planètes, trous noirs, répulseurs, murs et lunes. Le bouton **✦ Éclats auto** calcule des milliers de tirs et dispose les éclats sur une trajectoire gagnante. **Partager** copie un lien qui contient tout le niveau, sans serveur.

## Les petites idées dedans

- **Le temps est figé pendant que tu vises.** Les lunes ne bougent que lorsque la comète vole, et quand tu rates, le système rembobine jusqu’à son point de départ. Le jeu est donc entièrement déterministe : un même tir donne toujours le même résultat.
- **La grille d’espace-temps** se creuse autour des masses, se bombe autour des répulseurs, et ondule quand quelque chose explose ou qu’un éclat est ramassé.
- **Des fantômes** : tes trois derniers tirs ratés restent affichés en pointillés pour t’aider à corriger.
- **Indice** : au bout de 6 essais, un bouton te montre le début d’une trajectoire qui marche.
- **Les niveaux sont vérifiés par un solveur.** `tools/build-levels.js` simule environ 63 000 tirs par niveau, vérifie que chacun est faisable, et place les éclats sur une trajectoire « robuste », c'est-à-dire que les tirs voisins marchent aussi, pour que les 3 éclats ne demandent pas une précision au pixel près.

## Structure

```
index.html            page unique
css/style.css         interface (menus, HUD, éditeur)
js/physics.js         moteur déterministe (Euler semi-implicite, 120 Hz, collisions continues), partagé navigateur + Node
js/levels.js          niveaux générés (ne pas éditer à la main)
js/render.js          rendu canvas : nébuleuse, grille, astres, comète, particules
js/audio.js           synthé WebAudio : drone ambiant, tirs, carillons pentatoniques, explosions
js/procgen.js         mode Dérive + placement automatique des éclats
js/editor.js          éditeur et partage par lien
js/game.js            états, entrées, boucle de jeu
tools/levels.src.js   définition source des niveaux
tools/build-levels.js solveur : `node tools/build-levels.js` régénère js/levels.js
```

Pour modifier ou ajouter un niveau : édite `tools/levels.src.js`, puis lance `node tools/build-levels.js`. Le script affiche pour chaque niveau le pourcentage de tirs qui atteignent le portail, ce qui donne une idée de sa difficulté.
