# Graffiti MR · Quest 3
## Ten-second start

Extract the ZIP. Upload the contents of GraffitiMR_WebXR to a new GitHub Pages folder. Keep the JavaScript files, assets and vendor directories beside index.html. Open the HTTPS page in Meta Quest Browser with both controllers awake. The launch screen should say **10 seconds**.

1. Leave **Request Quest Space Setup first** unchecked for the short start. Uncheck **Show quiet dots** if you prefer an unobstructed view. The end chime is off by default.
2. Select **Enter Mixed Reality** and grant spatial access. The countdown starts with the first tracked view. You can look at one spot, look around gently, or pull the trigger to skip. There is no coverage target. The dots stay fixed to detected surfaces and fade during the final second.
3. The rack appears in front of you. Point at any color or hold the controller near a can. When cyan rings appear, squeeze the side grip once. The can snaps to your controller and stays there when you release the grip. The rack hides so the wall is clear.
4. Point the nozzle at a surface. The colored ring shows where the spray will land. Hold the index trigger to draw and release to stop. Squeeze grip again to return the can. The eraser sits on the right of the rack and uses the same controls.

## Controller shortcuts

| Control | Action |
| --- | --- |
| Trigger during the countdown | Skip directly to the rack |
| Grip | Pick up or return the selected can |
| Trigger with a can | Spray paint or erase at the ring |
| B or Y | Hide the rack, or show it where you are looking |
| A or X | Toggle the optional room geometry check |

If you feel dizzy, remove the headset and wait until you have fully recovered. If symptoms are severe or persist, seek medical advice before using it again. See [Meta Quest 3 health and safety](https://www.meta.com/pk/legal/quest/health-and-safety-warnings/quest-3/).

## Room data

The ten seconds control the game's visual introduction. Quest controls its own room map. The game clears its local scene at the end of each session and reads the planes and optional meshes Quest supplies. Quest may reuse a previously mapped space. Tracking updates continue after the rack appears without restarting the timer.

- If the room is incorrect, exit MR and run Quest Space Setup when comfortable. The optional launch checkbox asks Quest to open that flow first. If prompted, confirm with the trigger only if you actually updated the room, or squeeze grip to leave.
- If Quest reports no usable geometry, the rack is still available. A missing aim ring means there is no paint target under the nozzle. Check the site's spatial permissions and use A or X to inspect what Quest is reporting. Walls are blue, floors green, furniture orange and other surfaces purple.
- Paint lasts for the current MR session. Closing the session or resetting the tracking origin clears MR paint. Tracking loss suspends spraying.
- For desktop testing, open the hosted page and click **Preview Scan** for a sample room. Click a can on the practice rack and drag on the wall to paint. Use the mouse wheel for brush size. Undo, redo and clear are desktop tools.

## Build notes

The original GLB is unchanged. The loader centers each can around its cylinder, reads its vertex color and orients its label. Each controller holds its own can in WebXR grip space and uses its pointing direction to aim from the nozzle. Batched spray marks follow the reported surface pose. The game includes Three.js 0.170.0 and three-mesh-bvh 0.8.3 with their licenses. Controller models may load from jsDelivr.

Tested using desktop Chromium and simulated WebXR input. Physical Quest 3 alignment and performance still need headset testing.
