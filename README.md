# Power-

Bot RPG Telegram en français : 50 superpouvoirs, un calendrier au format
jour/mois/année et un monde de 500 zones générées sur un globe procédural.
Les déplacements et utilisations réussies de pouvoirs font avancer la date
d'un jour.

Le menu permet d'utiliser son pouvoir sur un PNJ du secteur. Depuis la fiche
d'un PNJ, on peut engager une conversation, tenter de le convaincre ou lancer
un combat au tour par tour avec son pouvoir équipé.

Le bouton « Carte du globe » ouvre un globe 3D rotatif avec les 500 zones.
Pour l'ouvrir dans Telegram et voyager vers les zones voisines, configure
`WEBAPP_URL` avec l'origine HTTPS publique qui sert l'application. Sur Render,
l'application utilise automatiquement `RENDER_EXTERNAL_URL`.

Lancer les tests avec `npm test`, puis le bot avec `npm start` après avoir
défini `BOT_TOKEN`.

Déploiement Render : créer un Blueprint depuis ce dépôt et appliquer
`render.yaml`, puis saisir `BOT_TOKEN` dans les variables d'environnement.
Le plan gratuit peut mettre le service en veille après une période d'inactivité,
ce qui peut interrompre temporairement le bot Telegram.