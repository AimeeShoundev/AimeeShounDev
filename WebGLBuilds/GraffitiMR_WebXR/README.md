# Graffiti MR — Quest 3 WebXR prototype

## Launch
1. Upload **all** contents of this folder (including `assets/rack.glb`) to a GitHub Pages HTTPS directory.
2. In **Meta Quest Browser** on Quest 3, open the published `index.html`.
3. Select **ENTER MIXED REALITY** and grant permissions. Passthrough begins after the browser starts an `immersive-ar` session.
4. Grip a can from the rack, aim at a recognized surface, and hold the trigger to spray. Grip again to return it to the rack.
5. Undo/Redo and Clear Paint are available on the webpage overlay (not yet as an in-headset wrist menu).

## Important limitations
- This is a **first playable prototype**, not a finished production game.
- Real-room painting requires WebXR `plane-detection` support and the browser to expose `XRFrame.detectedPlanes`. If no planes are exposed, the prototype cannot automatically paint walls or furniture in passthrough. A desktop practice wall is included for testing.
- Room-mesh detection, reliable furniture semantics, real-object occlusion, persistent anchors, paint saving, haptics, aerosol sound, and hand-tracking interactions are **not implemented**.
- Browser permissions and room setup may be required. The application cannot bypass the browser's Enter MR confirmation.
- Painting uses small world-space decals; heavy painting can affect performance. Eraser hides nearby decals; Undo/Redo operates on each continuous spray stroke.
- Three.js and its XR controller module load from a CDN, so the game needs internet access at runtime.
- Use HTTPS (GitHub Pages) or localhost; opening index.html directly as file:// will not work.

## Controls
- Quest: grip a can to pick up; grip again to return; trigger sprays while holding.
- Desktop: click a can, click/drag on practice wall, mouse wheel changes brush radius.

## Project
`index.html`, `style.css`, `main.js`, `assets/rack.glb`
