# Le Grand Rucher

Jeu d'aventure et de gestion apicole en 3D, en français, à jouer dans le navigateur, sur ordinateur ou téléphone.

**Jouer : https://feezy27.github.io/le-grand-rucher/**

- La partie est enregistrée dans le navigateur utilisé. Elle ne passe pas d'un appareil à l'autre, et vider les données du site l'efface.
- Trois parties par navigateur, dans « Mes parties ».

- **Jouer sur la TV** : ouvrir la même adresse dans le navigateur de la TV (ou un ordinateur branché en HDMI), choisir « Jouer sur la TV », scanner le code avec le téléphone. Il devient la manette, et ses parties se jouent sur la TV puis lui sont rendues.

## Pour les curieux

Modules JavaScript sans étape de construction. Pour lancer le jeu chez soi : `python3 -m http.server`, puis ouvrir http://localhost:8000.

Le rendu 3D utilise [three.js](https://threejs.org) (licence MIT), inclus dans `js/three.module.min.js`.

Mode TV : `js/tv.js` (la TV), `js/manette.js` (le téléphone), `js/liaison.js` (la liaison). Les deux appareils se trouvent par des relais MQTT publics, avec des messages chiffrés par le secret du QR code, puis se parlent en direct (WebRTC) quand c'est possible. `js/ancien.js` et `ancien.css` sont fabriqués pour les navigateurs de TV d'avant 2023. Le QR code vient de [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (licence MIT).
