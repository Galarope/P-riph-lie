# PÉRIHÉLIE — notes de dev

Session du 17-18/12/2026. Tout est terminé et testé :
- 18 niveaux validés par le solveur (tools/build-levels.js) ET joués de bout en bout dans Chrome headless (playwright-core) : 18/18 terminés à 3 éclats par de vrais tirs souris, 0 erreur console.
- Modes testés : campagne, Dérive (procédurale), Éditeur (+ éclats auto, test), lien partagé, mobile.

Pistes si on veut continuer :
- niveaux supplémentaires (éditer tools/levels.src.js puis `node tools/build-levels.js`)
- classement des temps de vol par niveau, replays
- mode « contre-la-montre » dans la Dérive
