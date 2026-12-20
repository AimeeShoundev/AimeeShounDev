Aimee Shoun Portfolio • World exploration update 19

Extract the ZIP and upload the contents of AimeeShounPortfolio2 to your portfolio directory, keeping the assets and vendor subdirectories. Include wildlife.js, terrain-index.js, layout.js and guide.js along with the other scripts. Refresh with Ctrl+Shift+R after deployment.

For local testing, run python -m http.server 8000 inside AimeeShounPortfolio2 and open http://localhost:8000/ in a WebGL browser. External videos and fonts require internet access.

Each world has a single row of three portals. The two other worlds are on the left and in the middle. The right portal returns you to the portfolio.

Each entry board shows the starting point, project signs, activities and portals. The top of the map corresponds to the direction you face on arrival. It shows locations, not obstacles or walkable routes.

Opening a project turns its map dot green. Progress stays in the same browser when local storage is available.

There are seven chests, each with five gems. Select a chest to open it. The Ocean passages are south and southeast of the entrance. The three Alien Planet caves are south, northeast and southwest. The original forest and outdoor planet chests are still available.

Aimee greets you on the trail. Stay nearby or approach again for more dialogue. Each line plays once per page load. Traveling through portals keeps your place. Edit aimee-dialogue.js to change her lines. Watch for hopping frogs and flying macaws.

At Orbit Bubble Club, select blue and fire at an alien. Select red and fire at the bubble to release it. In VR, point the same controller at the second gun and press the trigger to switch.

Red shots make aliens stomp and UFOs wobble. Aim at the pink and violet prism clusters with pale tips. Each drops five shards. Click, tap or point and pull the trigger to collect them after they land. Clusters return 18 seconds after the last shard is collected. Project signs stay intact.

Forest • The portals are beyond the northern trail. The archery and dart range is east of the entrance. Follow the main trail and western clearings for six signs.
Ocean • Six plaques follow the reef around the southern side. The portals are to the north.
Alien Planet • Orbit Bubble Club is northwest. Seven projects wrap around the landscape, with the portals farther north.

To adjust positions, edit layout.js. Each pair is [x, z] in scaled world coordinates. Negative Z is forward at entry. The archery range extends about 22 units in front of its station.

VR performance
The XR framebuffer scale is 0.76, down from 0.85. This reduces the requested pixel count by about 20%. For more detail, set renderer.xr.setFramebufferScaleFactor(.85) in world.js before starting VR. Desktop and mobile resolution adjust automatically to screen size and frame time. The scene renders less often behind the portfolio and menus. Terrain sections use the combined view of both eyes in VR.
All three worlds use indexed terrain and obstacle checks. Keep terrain-index.js and environment.js together with the other updated modules.
