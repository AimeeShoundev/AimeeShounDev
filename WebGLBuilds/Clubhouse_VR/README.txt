CLUBHOUSE VR — WebXR + Rapier physics
====================================

DEPLOY
Extract the ZIP. Upload index.html, main.js, props.js, style.css and assets/
into your existing GitHub Pages clubhouse folder, replacing old files.
Keep the folder URL unchanged. Open index.html over HTTPS in Meta Quest
Browser, allow immersive VR, and select Enter VR. Use a secure web server,
not file://. The pinned Three.js and Rapier CDN imports require internet.

QUEST 3 / TOUCH CONTROLLERS
- Hold grip OR trigger to pick up a nearby item; aim the controller ray
  at an item to pick it up from farther away. Release the same button to drop.
- Swing a grabbed paddle to hit a ball. Move your hand and release to throw.
- Left thumbstick: movement. Right thumbstick: 30-degree snap turning.
- B or Y: reset all props to their starting positions.
- Use the headset's normal exit-VR control to leave immersive mode.
- Both controllers can hold separate objects simultaneously.

DESKTOP / MOBILE FALLBACK
- WASD / arrows or onscreen buttons: movement. Drag to look.
- E or click: grab/drop. F or onscreen Throw: throw. R: reset props.

PHYSICS
- Original clubhouse GLB is preserved byte-for-byte; no texture changes.
- 45 tapes/cases, 6 paddles, 2 cups, 2 cans, 5 balls = 60 objects.
- The original visible ball was exported outside the room; it is moved to
  the table. Four duplicates of its original visible mesh restore the balls
  at the four original rack collision-proxy positions, slightly raised to
  rest on the shelf. Collision proxy meshes are hidden.
- Individual convex hulls, compound paddle blade/handle hulls, sphere balls;
  different masses, friction, damping, and restitution by object type.
- 120 Hz fixed physics timestep, continuous collision detection, capped
  held-object/throw velocity, and solid floor, table, net and shelf slabs.
- Solid room perimeter (including window/door openings for containment),
  ceiling, original interior wall mesh and furniture collider details.
- Grabbed bodies stay dynamic and retain collision response; they are not
  teleported through surfaces. An out-of-bounds safety reset is included.
- Character capsule collision supports joystick walking; physically moving
  beyond your real-world play boundary is not safe. Use Quest boundary.
- The instruction board is a visual guide only.

VALIDATION / LIMITATIONS
- Original GLB geometry and prop node names were inspected programmatically.
- JS module syntax checked with Node; archive integrity checked.
- CDN assets could not be fetched from the build environment. No live browser
  physics simulation or physical headset test was possible. Test immersive
  entry, both controller grips, paddle strikes, throws at each wall, and
  dropped props on each table and shelf on your Quest before publishing.
- Single-player sandbox; no multiplayer or score tracking.
