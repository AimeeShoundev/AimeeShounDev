# Tiny Troops AR

## Local sandbox
Upload the entire folder (index.html, app.js, config.js, simulation.js, style.css and assets) to a NEW GitHub Pages folder, e.g. WebGLBuilds/TinyTroopsAR. Do not overwrite any existing project. Open index.html through HTTPS. For local desktop testing run `python -m http.server 8000` in this folder and visit http://localhost:8000. Internet is required for the pinned Three.js and QR libraries.

Choose green or grey, tap the ground to place, or use Quick battle. Select / move: tap a soldier, then tap ground; rotate, duplicate or delete. Play starts the automated toy battle. Reset restores the starting formation; pressing Reset again clears it. Right drag or two-finger gesture controls the desktop camera.

## AR
On a compatible ARCore Android browser, open the hosted HTTPS page, press Enter AR, scan a flat surface, aim at the surface and press Place. First placement establishes the local battlefield origin. Use the same controls to edit and play. QR displays the current hosted page URL. iOS Safari does not generally support this immersive WebXR workflow; use its desktop-style 3D mode instead. This is markerless AR, not camera-overlay imitation.

## Multiplayer (2–4 players)
Deploy the `server` directory as a NEW Node web service (Render: root directory `server`, build `npm install`, start `npm start`). Alternatively run `cd server && npm install && npm start` locally. Use the new HTTPS server URL in the Multiplayer panel or set SERVER_URL in config.js. Create a room, share its code and server URL, and have friends join. The QR includes the room code but not the server URL; each player needs the server URL configured or entered. Each player gets a team, places at least one unit and presses Play to ready up. The host controls pause, reset and speed. Server maintains the authoritative battle state. Blue and red reuse the green model with tinted materials. Each device anchors independently; same-table physical alignment is not provided. Room state is temporary and disappears when everyone leaves. Prototype, not production-hardened.

## Assets and limitations
The two supplied fight GLBs contain Idle, Walk, Attack and Defeat; those exact clips are used, backup clips ignored. Walk playback is accelerated. The remaining uploads are not necessary and omitted to reduce download size. Model orientation is assumed to face +Z after GLB import; if visually reversed, rotate the model around Y in figure(). No physical obstacle tracking. No real-world multiplayer alignment. Browser/device testing and server deployment still required.

## Mobile AR update
Open the hosted HTTPS URL directly in Chrome on an ARCore-compatible Android device with Google Play Services for AR installed. Tap Enter AR, grant camera permission, scan a flat surface until the ring appears, then press the large Place soldier button. Select Green/Grey to add more soldiers; Move/select lets you aim at a soldier, select it, then aim at a new position and press Place. The first placement anchors the battlefield. Press Battle once both teams are placed. AR controls require WebXR DOM overlay support. iPhone Safari does not provide this immersive WebXR mode; use 3D mode. Device testing is still required.

## Version 3
Replaced the mobile layout with two rows of primary controls. AR requires HTTPS, hit-test and DOM overlay support. Use standalone Chrome on supported Android. AR errors display the browser error name. Live hardware testing is still required.

## V4 shooter unit
Select Shooter from the unit picker before placing. The new static GLB uses procedural waddle/recoil/defeat motion. Red projectiles travel to opposing units and apply damage on arrival. The green model can be placed on other teams with a recolored material. Redeploy the included updated server for multiplayer projectile simulation; the existing server URL can remain unchanged. Physical AR testing is still required.

## V7 impact effects
Red stylized droplets appear on projectile hits, fall under gravity and leave small persistent floor puddles. Reset clears effects. Multiplayer requires deploying the updated server simulation (same URL). Puddles are client-rendered and their exact random shapes may differ between players. Effects are capped for mobile performance.
