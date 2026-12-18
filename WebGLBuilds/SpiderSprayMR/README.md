# Spider Survival MR · v11

## Run on Quest 3

1. Extract the entire ZIP. Replace the whole build, including the vendor folder. Upload the contents to a new folder on an HTTPS static host such as GitHub Pages. Keep `index.html`, the scripts, `assets` and `vendor` together. No build step or CDN is needed.
2. Open the hosted link in Quest Browser. You should see the **Request Quest Space Setup first** checkbox. Leave it off for the normal start and choose **Enter mixed reality**. Allow room access. The browser must support immersive AR, local floor and plane detection. Mesh detection is optional.
3. Watch the live plane and mesh counts during the 10-second scan or tap Trigger to skip the effect. You can stay still. The game keeps updating surfaces during play.
4. Hold Grip near a tool or point at it and squeeze. Away from the stand, right Grip defaults to the gun and left Grip defaults to spray. Hold Trigger to fire or spray. Release Grip to return the tool.

| Control | Action |
| --- | --- |
| Thumbstick on the hand holding the gun | Flick down or up once per 2° adjustment. Return to center between adjustments. |
| Gun angle in the launch menu | Set a pitch offset of up to 25° either way. Reset restores level. The browser saves this setting when storage is available. |
| A or X | Show or hide the outlines and counts of detected surfaces. |
| B or Y | Recall the stand or restart after a Survival defeat. When waiting for room data, exit to the menu. |

**Endless** is the default. Health refills at zero and the spiders keep coming. **Survival** ends at zero health. Neither mode has a time limit. The only countdown is for the initial scan. There is no wave sign.

## Gameplay

- The first group starts with 16 spiders and builds to 36. New groups arrive every 18 seconds, or after 2.2 seconds if the current group has finished spawning and you clear the room. Survivors carry over. The limit is 320 living spiders plus up to 45 settled bodies.
- The grip controls position. The controller's pointing ray controls orientation. The gun model is aligned by the handle and barrel, and the aim dot and shot follow the muzzle. The gun and spray have no free-grab or drop physics.
- The walk and run cycles advance with actual distance traveled. Eight pairs of leg bones alternate support and swing. Black spiders fold their legs, roll or tumble off surfaces under gravity and settle on their backs. Ceiling spiders already face down and tumble into the same resting pose.
- Spider models use two levels of detail and shared animation textures. The game computes the custom gait and curl at startup. For these poses, preview the running game. The extra motion is applied in code.
- To tune the swarm, edit RULES in `infestation.js`. The gait is in `gait.js`. The controller offsets and grip logic are in `weapons.js`.

## Check room alignment

Press **A or X** during play. Compare the colored outlines to the room. Walls appear blue, floors green and furniture orange. Purple includes ceilings and other surfaces. Press the button again to hide the outlines. Labels and counts depend on data supplied by the headset.

- **No surfaces** — Allow spatial access for the hosted site. If the counts stay at zero after the scan, press B or Y to leave. Check **Request Quest Space Setup first** on the launch screen and enter MR again. If the browser cannot launch setup, use the headset's own Space Setup and reopen the game. The trigger also lets you continue with the saved room if the in-app request fails.
- **Boundaries are in the wrong places** — Update the room in Quest Space Setup, including the floor, walls, ceiling and relevant furniture. The ten-second introduction displays the headset's room data. It cannot independently measure or repair an incorrect room map.
- **Tracking drops out** — The game checks for new room data every tracked frame. A missing viewer pose hides gameplay. With a viewer pose and no usable room geometry, the tool stand stays available and spawning and firing pause. Play resumes when surfaces return. The desktop room is never substituted in MR.

## Tracking implementation

The three scanner files `room-scan.js`, `surface-field.js` and `scan-hud.js` are unchanged copies from the supplied GraffitiMR project. The game requests immersive AR, local floor and plane detection, with optional mesh detection. It reads each current pose and polygon directly, including valid poses flagged as estimated by WebXR. It does not run the extra v10 smoothing or rejection filters.

The game stores spider contacts in local surface coordinates. The same tracked geometry drives the scan, movement, floor checks and aim. GraffitiMR's `findSurface` function prefers a plane when a mesh overlaps it by up to 3 cm. A closer object beyond that tolerance wins. During play, labelled furniture can occlude spiders. Falling spiders check the detected floor, nearby floor edges and available low surfaces, with the local floor at zero as the last fallback.

The WebXR manager in the bundled Three.js has two small guards for temporary viewer-pose and plane-access exceptions. Keep this copy when uploading. The game can retry on later frames without storing a room map.

## Desktop practice and checks

Choose **Play on desktop** for a separate test room. Left-click or hold to attack. Use 1 for the gun and 2 for spray. Right-drag or use the arrow keys to look around. Choose **Planes** to inspect the sample surfaces. Escape returns to the menu.

For a local desktop run, serve the extracted directory with `python -m http.server 8000` and open `http://localhost:8000` on that computer. Opening the HTML file directly may block modules. Use HTTPS for headset deployment.

Chromium checks used WebGL and simulated stereo XR frames. They covered delayed and missing surfaces, changing polygons, an angled wall with a cutout, room resets, overlapping planes and meshes, setup recovery and falling spiders. Physical Quest 3 alignment, room permissions and frame rate at full density still need headset testing.

Three.js and three-mesh-bvh are bundled with their license files in `vendor`.
