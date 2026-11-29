WALLTRACE AR
Upload index.html into a new WebGLBuilds/WallTraceAR folder on GitHub Pages. No existing project needs to be replaced. HTTPS and internet access are required (Three.js is loaded from jsDelivr).
Android Chrome + ARCore: upload PNG, start Wall AR, scan a textured vertical wall, tap Place on wall, adjust width (meters), opacity, rotation and position, then Lock & trace. Optional WebXR anchors are used if supported; otherwise the session's local tracking space is used. Tracking can drift. No persistence across sessions.
iPhone Safari: Camera overlay is not world tracked. Keep the phone fixed on a stand and trace while looking at the display. Width is relative to the smaller viewport dimension in preview/camera modes. Drag artwork or use arrows. The app does not physically project light onto the wall.
No image uploads to a server. Camera permissions required. Hardware testing is still needed.
