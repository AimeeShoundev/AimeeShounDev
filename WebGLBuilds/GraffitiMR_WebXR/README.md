# Graffiti MR | Quest 3 room scan test

Use this build to check whether the glowing dots match your walls, floor and furniture. The original rack, 60 paint cans, eraser and grab behaviour are included. This build focuses on scanning. The earlier issues with grabbing, can orientation and spray timing may still be present.

## Put the build on GitHub Pages

1. Unzip the project. Copy everything **inside** GraffitiMR_WebXR into a new test folder in your Pages site. Include the assets and vendor folders. Keep the relative paths intact.
2. Open the new HTTPS URL in Meta Quest Browser. If the launch menu lacks **Preview Scan**, check the folder or refresh the page.
3. Leave **Scan sounds** checked for gentle progress tones. Turn it off before entering for a quiet scan.

## Test on Quest 3

1. Choose **Enter Mixed Reality** and allow the requested spatial data access. Complete a fresh room scan in the Quest system window if it opens.
2. The game asks whether you just rescanned. **Only hold the trigger for one second if you actually completed a new scan of this room.** Release the trigger after confirming.
3. If Quest skipped the scan, squeeze the grip to exit. Run a new scan in the headset's **Space Setup**, finish saving it, then re-enter the game and confirm. If the headset cannot start capture from the browser, use this same manual route. A canceled or failed request keeps the room hidden.
4. Look slowly to both sides, up and down. The dots appear within your head's viewing direction on tracked surfaces. Follow the direction prompt to find areas you missed. The progress number measures the share of eligible surface samples you have viewed. Quest does not expose a percentage for the hardware scan.
5. At **85%**, you can keep looking or pull the trigger once if the dots line up. They fade out and the rack appears in front of you. If the dots are misplaced, exit MR and repeat Space Setup.
6. After the rack appears, press **A or X** to toggle the surface check. Blue shows walls and unlabeled vertical planes. Green shows identified floors, orange shows identified furniture, and purple shows other surfaces. A mesh can include several physical objects. Counts describe geometry reported by the headset.

## Try it on a computer

Open the same hosted page and choose **Preview Scan**. Drag or use the arrow keys to look around the sample room. Restart clears the dots. Finish becomes available at 85%. Exit preview or Escape restores desktop practice. This sample is separate from mixed reality and cannot replace missing Quest geometry.

For a local desktop test, serve the extracted folder on localhost. With Python installed on Windows, open a terminal in the folder and run `py -m http.server 8000`, then visit http://localhost:8000/. Opening index.html directly from File Explorer will block browser modules. Use HTTPS for the headset.

## What the game can verify

- A new immersive session starts with empty app geometry, coverage and MR paint. The game requests room capture once per supported session and waits for your confirmation before displaying room data. WebXR can resolve the request without creating a new layout. Only Quest controls the system scan.
- The game reads tracked planes and optional triangle meshes as WebXR updates them. It does not reconstruct hidden surfaces, guarantee updates when furniture moves, or store a copy of your room. If every surface disappears, the rack locks again.
- If surfaces stay at zero, check spatial data access for the site and browser, complete Space Setup, then re-enter. The session requires local-floor and plane-detection. The game can run without mesh detection.
- The dot effect and sounds run inside the game after Quest's own setup window closes. The system window has its own visuals.
- Three.js 0.170.0 and the JavaScript loaders are included. The controller model loader may fetch device profiles and models from jsDelivr.

## Developer references

- [Meta Quest Browser and room capture](https://developers.meta.com/vr/documentation/web/webxr-mixed-reality/)
- [WebXR plane detection and capture semantics](https://immersive-web.github.io/plane-detection/)
- [WebXR mesh detection](https://immersive-web.github.io/real-world-meshing/)
