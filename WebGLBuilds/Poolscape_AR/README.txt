POOLSCAPE AR — CUSTOM POOL DESIGNER

READY TO UPLOAD
Upload index.html, style.css and app.js together into your hosting folder.
No build or server is needed. Keep these files together.
Open the HTTPS address of index.html to use the designer.
Your existing GitHub Pages hosting and folder addresses can be used unchanged.

PHONE AND QR CODE
Open on phone generates a QR code using the current hosted page address and your current design. Upload first; a local file or localhost address cannot be opened from another phone.
Android: use Chrome on a device supporting WebXR AR and allow camera access.
iPhone/iPad: use Safari, tap View in your space, then Launch Apple AR.
AR requires HTTPS. Physical placement needs testing on your actual device.
Pool AR aligns to detected ground. Apple AR uses a flattened below-grade preview; real grass and soil are not excavated.
Dimensions are approximate conceptual visualizations, not construction plans.

DESIGN CONTROLS
Choose Rectangle, Oval, Freeform or L-shaped; set length, width and depth in feet. Pick water and coping finishes; toggle steps and a sun shelf.
Save design stores it in this browser. The QR/link transfers the selected design.
3D view supports orbit and zoom when WebGL is enabled. A simplified preview is available when WebGL is unavailable.
An internet connection loads the optional web fonts; the app falls back to system fonts if unavailable.

EDITABLE SOURCE
source/app-src.js contains the unminified application source.
index.html and style.css can be edited directly.
To rebuild app.js after modifying source/app-src.js:
  npm install
  npm run build
The prebuilt app.js is included; these commands are optional.

NEW: Optional diving board, slide, waterfall, hot tub, independent patio sides, patio width/color, chair quantity, side, offset, rotation and cushion color. All are included in saved/QR designs and 3D AR. Features are conceptual; check placement and construction requirements separately. The simplified non-WebGL preview does not show all new accessories.

RECESSED POOL UPDATE
Concrete and coping top: Y=0. Water: Y=-0.12 m (3D and Android WebXR). Basin floor follows selected depth. Apple Quick Look uses a nearly flat water proxy at Y=0.003 m to prevent automatic lifting; it cannot show true below-ground geometry reliably. AR is a visual overlay and cannot remove real terrain.
