GEM RAIN MR | Quest 3

Extract and upload the contents of GemRainMR to an HTTPS static host, just like SpiderSprayMR. Keep index.html, game.js and gems.glb together. No build step or external CDN required. Open the hosted page in Quest Browser with Touch controllers and allow spatial data access. Use a clear play area and stay within your boundary.

Choose 150, 400 or 800 gems. Start low if performance dips. Choose Enter mixed reality. The optional setup checkbox requests a new room scan on supported browsers. Trigger skips the ten-second sweep. Missing scan data means floor-only physics. Scanned surfaces are approximate and cannot track moving objects reliably.

Hold either Grip near a gem or point at one and hold Grip to bring it to you. Use both controllers independently. Release to drop or throw. Trigger pauses or resumes new drops. A/X toggles scanned surfaces. B/Y clears the pile and starts again. Exit immersive mode for settings. Rain stops at the selected limit.

Desktop preview uses a sample floor. Drag with the mouse and release to throw.
For local preview run python -m http.server in this folder and open http://localhost:8000 on the same computer.

To rebuild from source run npm ci in source then npx esbuild main.js --bundle --minify --outfile=../game.js
