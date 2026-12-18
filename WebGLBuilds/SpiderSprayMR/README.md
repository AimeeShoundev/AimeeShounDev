# Spider Survival MR · v10

## Run on Quest 3

1. Extract the entire ZIP. Upload the contents to a new folder on an HTTPS static host such as GitHub Pages. Keep `index.html`, the scripts, `assets` and `vendor` together. No build step or CDN is needed.
2. Open the hosted link in Quest Browser and choose **Enter mixed reality**. Allow room access. The browser must support immersive AR, local floor and plane detection. Mesh detection is optional.
3. Look around comfortably during the 10-second scan or tap Trigger to skip the effect. You can stay still. The game keeps updating surfaces during play.
4. Hold Grip near a tool or point at it and squeeze. Away from the stand, right Grip defaults to the gun and left Grip defaults to spray. Hold Trigger to fire or spray. Release Grip to return the tool.

| Control | Action |
| --- | --- |
| Thumbstick on the hand holding the gun | Flick down or up once per 2° adjustment. Return to center between adjustments. |
| Gun angle in the launch menu | Set a pitch offset of up to 25° either way. Reset restores level. The browser saves this setting when storage is available. |
| A or X | Show or hide the outlines and counts of detected surfaces. |
| B or Y | Bring the stand in front of you or restart after a Survival defeat. |

**Endless** is the default. Health refills at zero and the spiders keep coming. **Survival** ends at zero health. Neither mode has a time limit. The only countdown is for the initial scan. There is no wave sign.

## Gameplay

- The first group starts with 16 spiders and builds to 36. New groups arrive every 18 seconds, or after 2.2 seconds if the current group has finished spawning and you clear the room. Survivors carry over. The limit is 320 living spiders plus up to 45 settled bodies.
- The grip controls position. The controller's pointing ray controls orientation. The gun model is aligned by the handle and barrel, and the aim dot and shot follow the muzzle. The gun and spray have no free-grab or drop physics.
- The walk and run cycles advance with actual distance traveled. Eight pairs of leg bones alternate support and swing. Black spiders fold their legs, roll or tumble off surfaces under gravity and settle on their backs. Ceiling spiders already face down and tumble into the same resting pose.
- Spider models use two levels of detail and shared animation textures. The game computes the custom gait and curl at startup. For these poses, preview the running game. The extra motion is applied in code.
- To tune the swarm, edit RULES in `infestation.js`. The gait is in `gait.js`. The controller offsets and grip logic are in `weapons.js`.

## Room alignment

The game uses the planes and meshes supplied by WebXR. It filters small pose changes, asks for a second sample after large jumps, and holds a missing surface for up to 190 ms. Spider positions are stored in each surface's local coordinates and checked against its polygon or mesh. The game pauses spawning if room data is unavailable.

Press A or X to inspect the room. If a boundary is consistently wrong, update the room in Quest Space Setup, check room permissions, and reopen the game. The scan effect cannot repair a missing or inaccurate system room model. During a fall the game checks the detected floor beneath the spider, then nearby floor edges or a low horizontal surface when available. The local floor at zero is the last fallback. Real-world objects can only occlude gameplay where room data is available.

## Desktop practice and checks

Choose **Play on desktop** for a separate test room. Left-click or hold to attack. Use 1 for the gun and 2 for spray. Right-drag or use the arrow keys to look around. Choose **Planes** to inspect the sample surfaces. Escape returns to the menu.

For a local desktop run, serve the extracted directory with `python -m http.server 8000` and open `http://localhost:8000` on that computer. Opening the HTML file directly may block modules. Use HTTPS for headset deployment.

The game was checked in Chromium with WebGL, simulated XR poses and a sample room. Physical Quest 3 alignment, room permissions and frame rate at full density still need headset testing.

Three.js and three-mesh-bvh are bundled with their license files in `vendor`.
