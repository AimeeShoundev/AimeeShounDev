MEDICAL LAB VR — WebGL / WebXR walkthrough

FILES
  index.html        App entry point
  main.js           Three.js scene, movement, XR controllers, equipment info
  motion.js         Equipment animation and selectable labels
  vendor/           Three.js 0.180.0 and license
  style.css         Desktop/mobile overlay
  assets/lab.glb    Optimized model with embedded textures

DEPLOY ON GITHUB PAGES
  1. Extract the ZIP. Upload the MedicalLabVR folder (all files and assets)
     to your GitHub Pages repository, e.g. WebGLBuilds/MedicalLabVR/.
  2. Open the folder's index.html through your HTTPS GitHub Pages URL.
  3. On a Meta Quest 3, open the same URL in Meta Quest Browser, wait for
     the model to load, then select ENTER VR. Allow immersive VR access.
  4. The project includes Three.js locally. No engine installation is required.

LOCAL DESKTOP PREVIEW
  Open a terminal in the MedicalLabVR folder and run:
    python -m http.server 8000
  Open http://localhost:8000/ in a modern browser. Do not double-click
  index.html: browser file restrictions may prevent module/model loading.

CONTROLS
  Desktop: WASD or arrows to move, drag to look, click information icons.
  Touch: drag to look; directional buttons to move.
  Quest: left thumbstick to move; right thumbstick for 30-degree snap turn;
    point a controller down at a valid floor location, then pull trigger
    to teleport. Point at an information marker and pull trigger to read.
    Point at the open information panel and pull trigger to dismiss.

NOTES
  Preserves the original lab layout, machinery and existing embedded label
  textures. Adds generated stainless-steel, plastic, epoxy floor, wall,
  wood, fabric and rubber maps and physically based material settings.
  Removes the unrelated default cube, sky sphere, and placement helpers.
  Reduces geometry with vertex clustering, especially repeated cell-culture
  stacks; small details may be simplified. Collision is approximate.
  This is a visual walkthrough, not a functional medical training simulator.
  Original Unreal gameplay/Blueprints and animations were not included
  in the source GLB. Interactive info panels are generic descriptions.

EQUIPMENT DEMO
  Select Equipment to move to a close view on desktop or touch.
  Select a teal label to animate a part. Select again to reverse.
  Load all four containers. Drag each blue latch down or click it to close.
  In VR, hold grip and pull down or inward, or use the trigger. Both
  latches must snap shut before the cart unlocks. Drag up on the cart
  or select Dock cart to roll it to the machine. Reset to start again.
  Lift & turn raises and rotates the rack. After docking, point at each open clamp and press the trigger once to close it.
  Release plug moves a tethered connector. Snap plug returns it.
  Turn toward the incubator and select Open doors to swing both doors.
  Reset restores all poses and the starting view.

WEBXR EQUIPMENT
  In VR the desktop labels disappear. Aim with the blue controller pointer.
  Trigger toggles a part. Hold grip on the cart to slide it along its rail.
  Release early to stop. Contact docks automatically. Hold grip on the connector to move it.
  Release at a green ring to snap, or release elsewhere to return it.
  X on the left controller toggles the remote. Use the right trigger or
  touch a key with the front of the right controller ring. The question
  mark toggles help. Tint switches an alternate colored mesh on and off.
  The red key pauses equipment animation and turns green to resume.
  Haptic feedback depends on browser and hardware support.
  hands.js contains the controller models and remote.
  These independent mechanical demonstrations use scripted constraints.
  No guided procedure or fluid simulation is included. Button assignments
  and timing are approximate. Physical headset testing is pending.

FOUR-BAY CART
  Choose Equipment for the desktop view. Drag a loose stack onto the
  center of an empty bay and release when the stack aligns.
  In VR, aim at a loose stack, hold grip, aim at a bay and release.
  A miss or occupied bay returns the stack. Only the occupied
  bays show containers. Reset clears the cart and returns all four stacks.
  bays.js handles placement. The clip does not establish the controller
  binding or bad-drop behavior, so these are design choices.
