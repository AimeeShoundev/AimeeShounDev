Configurator Studio V2 — prototype
Upload this folder separately to an HTTPS static host. Open index.html. Internet access is required for CDN dependencies. For local testing use python -m http.server 8000 in this folder.
Choose a library piece, move its ghost with mouse/touch or arrows, rotate, then Place. Select placed pieces from the list. Save design exports JSON including uploaded GLB data. Customer package exports JSON; publish alongside index.html and app.js, then use ?design=customer-design.json&customer=1. Customer mode is a UI mode, not authentication.
Snapping and overlap checks use world axis-aligned bounding boxes; irregular and rotated objects may have false positives. Built-in pieces are simple block placeholders. AR exports the assembled GLB into a model-viewer dialog; WebXR and Quick Look support varies, and device testing is required. No accounts, payments, backend, or verified WCAG compliance. Existing deployments are untouched.

Updated workflow: click or tap the scene to place a valid preview. Click a placed object to select it; arrows, rotation, scale and color apply immediately when valid. Move selected starts a repositioning preview; click the scene to confirm. Empty-space click deselects.

Full viewport layout: desktop panels scroll independently; mobile workspace scrolls between canvas and controls.

Responsive update: at widths up to 1000px, use Pieces, Edit or Full view tabs. Landscape uses side-by-side layout. Desktop retains three panels.
