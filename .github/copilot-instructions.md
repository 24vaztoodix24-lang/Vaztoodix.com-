# Instructions de dépôt — Vaztoodix RE Studio

Tu travailles sur le dépôt statique **Vaztoodix RE Studio** (pages `.html` : `index.html`, `lua-cheats.html`, `switch.html`, `mods.html`, `outils.html`, `termux.html`, `linux.html`, `ia.html`, `ides.html`, et données `data/mods.json`).

## Règles obligatoires

1. **Miniatures de la Zone Rouge (`lua-cheats.html` + `data/mods.json`)**
   - Lors du chargement de `data/mods.json`, toujours lire `data.videos_zone_rouge` (et `data.playlists_zone_rouge`) pour mettre à jour vignettes, titres et URLs.
   - Pour chaque vidéo, utiliser `thumb` si renseigné (en convertissant `github.com/.../blob/...` en `raw.githubusercontent.com`), sinon extraire l'ID YouTube depuis `url` ou `id` et utiliser `https://i.ytimg.com/vi/<ID>/hqdefault.jpg`.
   - Afficher un `<img>` avec la miniature dans chaque vignette vidéo et ajouter un paramètre anti-cache (`?v=...` ou `?t=...`) lors du rechargement.
   - Garder l'iframe du lecteur vidéo synchronisé avec la vidéo cliquée.

2. **Tailles des cartes (`1x` et `2x`)**
   - Toujours vérifier `item?.largeur_carte === 2 || item?.largeur_carte === "2" || item?.double_carte === true`.
   - Appliquer la classe `.card-wide` (ou `.span-2`) et maintenir dans le CSS :
     - `.card.card-wide { grid-column: span 2; }`
     - `@media (max-width: 600px) { .card.card-wide { grid-column: span 1; } }`
   - Propager `largeur_carte` et `double_carte` dans `buildCardEl()`, `applyBuiltinOverrides()` et `mapModItem()`.

3. **Modifications directes dans les `.html` vs `data/mods.json`**
   - Si une modification est demandée directement dans un fichier `.html` (ex. `CARDS` ou le HTML/JS), l'écrire directement dans ce fichier sans casser la fusion avec `data/mods.json` (sauf demande explicite d'ignorer `mods.json`).
   - Éviter toute casse HTML, guillemet ou apostrophe non échappé dans `innerHTML`, les attributs ou les événements.

4. **Filtrage des ajouts automatiques (`data/mods.json`)**
   - Ne jamais créer d'entrée dans `mods` pour une URL générique ou incomplète sans fichier ni identifiant précis (ex. `https://i.ytimg.com/vi/` seul).
   - Ne pas transformer une simple miniature ou un lien incomplet en mod/outil par défaut sans demande explicite.

5. **Restitution**
   - Toujours lister les fichiers modifiés et résumer brièvement les corrections effectuées.
   - 
