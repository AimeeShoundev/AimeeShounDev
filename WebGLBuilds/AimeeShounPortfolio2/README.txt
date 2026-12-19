Aimee Shoun Portfolio • World layout 12

Extract the ZIP and upload the contents of AimeeShounPortfolio2 to your portfolio directory, keeping the assets and vendor subdirectories. Include terrain-index.js, layout.js and guide.js along with the other scripts. Refresh with Ctrl+Shift+R after deployment.

For local testing, run python -m http.server 8000 inside AimeeShounPortfolio2 and open http://localhost:8000/ in a WebGL browser. External videos and fonts require internet access.

Each world has a single row of three portals. The two other worlds are on the left and in the middle. The right portal returns you to the portfolio.

Each entry board shows the starting point, project signs, activities and portals. The top of the map corresponds to the direction you face on arrival. It shows locations, not obstacles or walkable routes.

Forest • The portals are beyond the northern trail. Fireworks are west, archery and darts east. Follow the main trail and western clearings for six signs.
Ocean • Scuba is west of the entrance. Six plaques follow the reef around the southern side. The portals are to the north.
Alien Planet • Orbit Bubble Club is northwest. Seven projects wrap around the landscape, with the portals farther north.

To adjust positions, edit layout.js. Each pair is [x, z] in scaled world coordinates. Negative Z is forward at entry. The archery range extends about 22 units in front of its station.
