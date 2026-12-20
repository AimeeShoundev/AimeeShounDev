Aimee Shoun Portfolio • VR performance update 15

Extract the ZIP and upload the contents of AimeeShounPortfolio2 to your portfolio directory, keeping the assets and vendor subdirectories. Include terrain-index.js, layout.js and guide.js along with the other scripts. Refresh with Ctrl+Shift+R after deployment.

For local testing, run python -m http.server 8000 inside AimeeShounPortfolio2 and open http://localhost:8000/ in a WebGL browser. External videos and fonts require internet access.

Each world has a single row of three portals. The two other worlds are on the left and in the middle. The right portal returns you to the portfolio.

Each entry board shows the starting point, project signs, activities and portals. The top of the map corresponds to the direction you face on arrival. It shows locations, not obstacles or walkable routes.

Forest • The portals are beyond the northern trail. The archery and dart range is east of the entrance. Follow the main trail and western clearings for six signs.
Ocean • Six plaques follow the reef around the southern side. The portals are to the north.
Alien Planet • Orbit Bubble Club is northwest. Seven projects wrap around the landscape, with the portals farther north.

To adjust positions, edit layout.js. Each pair is [x, z] in scaled world coordinates. Negative Z is forward at entry. The archery range extends about 22 units in front of its station.

VR performance
The XR framebuffer scale is 0.76, down from 0.85. This reduces the requested pixel count by about 20%. For more detail, set renderer.xr.setFramebufferScaleFactor(.85) in world.js before starting VR. Desktop canvas resolution is unchanged.
All three worlds use indexed terrain and obstacle checks. Keep terrain-index.js and environment.js together with the other updated modules.
