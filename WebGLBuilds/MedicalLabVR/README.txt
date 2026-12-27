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
  Select Start experiment to begin. The portfolio button in the header,
  the left-hand VR checklist, and the sign by the entry door return to
  Aimee's Portfolio. The completion screen offers the same return button.
  Desktop: WASD to walk and strafe. Q/E or left/right arrows to turn.
    Up/down arrows walk forward/back. Drag to look.
  Touch: drag to look. Use the arrows to walk and turn.
  Quest: the right stick moves in any direction relative to where you
    look. Flick the left stick sideways to turn 30 degrees. Push it
    forward or hold it down to aim the arc with the left controller.
    Release over a cyan ring to teleport.
    A red ring marks a blocked destination. Squeeze grip to cancel.
    Point at an information marker and pull trigger to read.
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

CELL FACTORY HANDBOOK
  The left controller shows the current instruction and adds a checkmark
  for each finished step. Press X to show or hide the handbook.
  On desktop or touch, Equipment centers the camera on the current task.
  Reset restores the equipment and clears the checklist.

  1. Grip each loose stack, aim at an empty bay and release. A missed or
     occupied bay returns the stack. On desktop, drag the stack to the bay.
  2. Both latches have blue outlines. Hover, hold trigger and pull down.
  3. Hold trigger over the cart and push toward the manipulator.
  4. Pull the trigger on each of the four blue clamps to open them.
     Once all four are open, hold trigger or grip on the blue end of the
     pump hose. Drag it to the ring above the clamps and release when the
     ring turns green. On desktop, drag the connector to the ring.
  5. Push the blue button down with the controller tip or aim at it
     and pull the trigger to lock the stacks.
  6. Wait for the rack to lift and turn.
  7. Drag the white main tube and red supply together on the left.
     Release when the rings turn green. You can also tap either end.
  8. Press the blue button on the left pump with the controller tip or
     point at the pump and pull the trigger. The liquid travels through
     the tubing before entering the bottom stack.
  9. When the filled stack's clamp turns blue, hover over it or aim at it
     and pull the trigger. Each closure starts the next fill, bottom to top.
 10. Press the same blue button to unlock the stacks.
 11. Wait for the rack to lower.
 12. Hold trigger or grip over the cart and pull it back to the first white
     circle. Tap trigger on the cart to roll it there automatically.
 13. Drag the cart to the second white circle in front of the incubator.
 14. Open the left door.
 15. Hold trigger or grip and slide the whole cart sideways into the
     incubator. The frame, wheels and stacks enter together.
 16. Close the left door.
 17. Use the up and down buttons to set 33°C, then press ON.
 18. Wait for the 10-second demonstration timer to finish.
 19. Open the left door again.
 20. Pull the entire cart out to the white circle.
 21. Drag the cart back to the manipulator.
 22. Press the blue lock button on the right stand.
 23. Wait for the rack to rise and turn.
 24. Drag the pump hose to the ring on the raised rack and release.
 25. Press the adjacent SHAKE button on the right stand.
 26. Wait for the 33-second rocking and turning cycle to finish.
 27. The liquid drains from the top stack down into the waste tank.
 28. The hose disconnects and the rack lowers automatically.
 29. Pull the empty cart away from the manipulator or tap the trigger
     on the cart to roll it out. Removing the cart finishes the demo.

  Use the trigger to select highlighted equipment. For cart or stack
  transfers, hold trigger or grip and move toward the destination.
  Release to stop and grab again to continue. On desktop, drag the cart
  to the second circle and then sideways through the open door.

  The fill and equipment animations use scripted timing. The starting
  temperature is 30°C. Physical headset testing is pending.
