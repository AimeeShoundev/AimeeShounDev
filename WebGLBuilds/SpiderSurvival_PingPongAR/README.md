# Spider Survival • Ping Pong Defense
Separate Quest 3 AR prototype based on Spider Survival v11.

## Launch
Extract this folder into a new GitHub Pages directory such as WebGLBuilds/SpiderPong. Keep index.html, the JavaScript files, assets and vendor together. Open the directory's HTTPS URL in Quest Browser. Use tracked controllers and allow spatial access. Clear your swing area and stay within your boundary.

Choose Enter mixed reality. Look around during the ten-second scan. Use A or X to inspect tracked surfaces. If walls are missing, exit and try Request Quest Space Setup first. Only detected geometry can reflect balls. This build has no simulated fallback room in AR.

## Play
The paddle starts on the right if available. Squeeze the other controller's grip to switch. An orange ring warns of a serve. Block or swing at the orange ball. A return turns mint and kills any spider it contacts, including after a bounce. Paddle angle and speed affect the return. Aim assist favors spiders near the reflected path. Physics uses reduced gravity and enlarged balls for readability.

Survival ends after ten body hits. B or Y restarts after a loss. Endless refills health. Check the paddle for wave, kills and health.

## Desktop
Use Play on desktop at the hosted link, or run python -m http.server 8000 in the extracted directory and open http://localhost:8000. Move the mouse to block. Right-drag or use arrow keys to look around. Desktop has stronger aim assistance. Escape returns to the menu.

## Testing
Simulated direct returns and wall rebounds passed. Browser visuals, controller alignment, passthrough and actual room tracking still need device testing.
