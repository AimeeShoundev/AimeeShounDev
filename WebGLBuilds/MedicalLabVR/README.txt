MEDICAL LAB VR — WebGL / WebXR walkthrough

FILES
  index.html        App entry point
  main.js           Three.js scene, movement, XR controllers, equipment info
  style.css         Desktop/mobile overlay
  assets/lab.glb    Optimized model with embedded textures

DEPLOY ON GITHUB PAGES
  1. Extract the ZIP. Upload the MedicalLabVR folder (all files and assets)
     to your GitHub Pages repository, e.g. WebGLBuilds/MedicalLabVR/.
  2. Open the folder's index.html through your HTTPS GitHub Pages URL.
  3. On a Meta Quest 3, open the same URL in Meta Quest Browser, wait for
     the model to load, then select ENTER VR. Allow immersive VR access.
  4. Three.js is loaded from a pinned jsDelivr CDN URL; internet access
     is required. No Unreal/Unity installation or build is required.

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
  JavaScript syntax and GLB structure checked; headset behavior and visual
  rendering have not been verified on actual hardware.
