CLUBHOUSE VR | SPHINX TABLE TENNIS

V8 adds a controller menu laser with a small glowing endpoint sphere. It
appears only while a connected controller is aimed at the actual scoreboard.
Gold hover, turquoise confirmation, subtle menu tones (when audio is unlocked)
and optional controller vibration give live feedback. The desktop controls
also highlight and depress. Holding a paddle does not prevent menu pointing.

Warm ambient light, amber floor-lamp pools, a soft court spotlight and a
subtle turquoise accent create a relaxed lounge atmosphere with no shadow
maps or post-processing. Both independently animated Sphinx characters and
all existing gameplay remain.

IMPORTANT: Upload EVERY extracted file, including main-v8.js, match-v8.js,
menu-pointer-v8.js, sphinx-panel-v8.js, lighting-v8.js and spectator-v7.js.
Open sphinx-v8.html directly to bypass an older cached index page.
The board and desktop HUD show V8.
The shared V4 model includes the crown, eyes, face and wings in the base body geometry.
Turn, nod and wing movement are additive. The default pose remains complete.
Upload all files together. The scoreboard shows SPHINX / TABLE TENNIS before a match.

Deployment
Extract the entire ZIP and put its contents together in a GitHub Pages folder.
Open index.html over HTTPS. Do not double-click the HTML file. Three.js 0.168
and Rapier 0.14 load from jsDelivr, so internet access is required.
Keep both GLBs in assets/. Open verify.html on the same server to run the
physics and rules checks without a headset.

Quest
Enter VR. Aim at Start Match or Practice Mode on the scoreboard and press
the trigger. Starting or restarting places you at the near end. Use the
grip to pick up the paddle on the table or point and hold grip to grab it.
Keep holding grip. The rival waits until a paddle is held. Turn your wrist
to square the rubber face to the ball. Return after one bounce.
On your serve, press trigger when prompted. The ball tosses automatically
above your end line near your paddle's horizontal position. Strike as it
descends so it bounces once on each half. Keep the paddle clear of the toss.
Use the free controller to point at the board. Restart resets the current
mode. Leave restores the loose balls and room play. Left stick walks, right
stick turns, B/Y resets loose props. Stay inside your physical play boundary.

Desktop
Start Match or Practice Mode places you at the table and equips a paddle.
Move the pointer across the game view for lateral position and height.
Click to swing just before contact. Click once when prompted to serve.
WASD / arrows move, E grabs or releases, F throws, R resets. After leaving,
drag to look around and use the original object interactions.

Rules and controls
The rival serves first. Service switches after two points, then every point
at 10-all. First to 11 with a two-point lead wins. A net serve that otherwise
lands correctly is replayed. The rally number counts strikes including
service. Practice has no points and the rival always starts the next rally.
One reusable ball runs at 240 Hz with adaptive spatial subdivisions. The
opponent plans a moving paddle contact, not a forced ball trajectory.

Validation and scope
The gold sphinx replaces the previous character in both modes. Her GLB
has adjusted skin weights for the forelegs and paws. The animation code
uses her breathing clip, procedural head tracking and two-joint paw poses.
The original Clubhouse environment and gameplay logic are unchanged.
The simulation checks cover game scoring, lets, repeated calls, fast impacts,
400 serves, and 1,200 sample incoming trajectories. They do not exercise
WebXR, the Rapier runtime or rendering. Local model checks used Three.js
r160 without textures. No physical headset or GPU frame rate was tested.
Very short, wide or fast balls can beat the rival. Rubber and net responses
are approximations. The match ball uses simplified court contacts and ray
checks against static scenery. Loose props are separate from the match
simulation. Tracked paddles can overlap scenery. The rules cover normal
singles rallies and automatic tosses, without full tournament officiating
such as free-hand, concealment or service posture faults.
V8 local verification: all four board button rays, endpoint position, hover
and confirmation colors, off-menu hiding, and actual match/practice/restart/
leave transitions passed with the original Sphinx model in a local Three.js
test. The original rules/physics verification still passed all 400 serves and
424/429 legal returns. Physical headset feedback and Quest frame rate have
not been tested; haptic availability and audio unlock depend on the device.
