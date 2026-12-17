import * as THREE from 'three';
import {RoomScan} from './room-scan.js';
import {ScanSound} from './scan-hud.js';
import {PreviewRoom} from './preview-room.js';
import {PaintRack} from './rack.js';
import {PaintBook,findSurface} from './paint.js';
import {SprayHands} from './hands.js';

const $=id=>document.getElementById(id);
const info=text=>$('status').textContent=text;
const scene=new THREE.Scene();
const background=new THREE.Color(0x211f2f);
scene.background=background;
const camera=new THREE.PerspectiveCamera(68,innerWidth/innerHeight,.015,80);
camera.position.set(0,1.48,2.8);
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
renderer.setSize(innerWidth,innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.xr.enabled=true;
renderer.setClearColor(0,0);
document.body.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xf7f9ff,0xc3c6ea,2.25));
const light=new THREE.DirectionalLight(0xfff6e9,1.65);
light.position.set(-1.1,3,4);scene.add(light);

const desktop=new THREE.Group();
scene.add(desktop);
const practiceWall=new THREE.Mesh(new THREE.PlaneGeometry(4.6,2.62),
  new THREE.MeshStandardMaterial({color:0x66677a,side:THREE.DoubleSide}));
practiceWall.position.set(.15,1.37,-1.65);
const practiceFloor=new THREE.Mesh(new THREE.PlaneGeometry(12,12),
  new THREE.MeshStandardMaterial({color:0x343344,side:THREE.DoubleSide}));
practiceFloor.rotation.x=-Math.PI/2;
practiceWall.userData.paintable=practiceFloor.userData.paintable=true;
const grid=new THREE.GridHelper(12,24,0x76769b,0x45475f);grid.position.y=.003;
desktop.add(practiceWall,practiceFloor,grid);
const practicePaint=new PaintBook(desktop);
const rack=new PaintRack(scene);
const sound=new ScanSound();
const state={
  scan:null,book:null,radius:.038,
  showRack() {
    if(!this.scan?.ready || !session) return;
    rack.place(this.scan.head,this.scan.rot);
    rack.root.visible=true;
  },
  picked(can) {info(can.userData.isEraser?'Eraser ready':'Hold the trigger to spray. Grip to return the can.');}
};
const hands=new SprayHands(scene,renderer,rack,state);
let session=null,preview=null,starting=false,selected=null,saved=null,rackError=false;
const isDesktop=()=>!session && !preview && !starting;
const pointer=new THREE.Vector2(), mouseRay=new THREE.Raycaster();
let mouseDown=false;

function desktopRack() {
  const portrait=camera.aspect<1;
  rack.root.scale.setScalar(portrait?Math.max(.36,camera.aspect*.94):1);
  rack.root.position.set(portrait?-.13:-1.14,portrait ? .18 : .006,portrait ? .16 : -.15);
  rack.root.rotation.set(0,0,0); rack.root.updateMatrixWorld(true);
}
desktopRack();
rack.load().then(()=>{
  if(isDesktop()) info('60 colors and an eraser ready. Choose a can or enter mixed reality.');
}).catch(e=>{
  console.error(e); rackError=true;info('Check that assets/rack.glb was uploaded with the project.');
});
function choose(can) {
  selected=can;
  rack.clearHighlights();
  if(!can) { $('readout').textContent='Choose a can';return; }
  can.userData.highlight.visible=true;
  $('readout').textContent=(can.userData.isEraser?'ERASER':'#'+can.userData.color.toString(16).padStart(6,'0').toUpperCase())+
    '  ·  Brush '+Math.round(state.radius*1000)+' mm';
}
function aimMouse(e) {
  const r=renderer.domElement.getBoundingClientRect();
  pointer.set(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height);
  mouseRay.setFromCamera(pointer,camera);
}
function desktopDraw() {
  const hit=findSurface(mouseRay,[practiceWall,practiceFloor]);
  practicePaint.stroke('mouse',selected,hit,state.radius);
}
const canvas=renderer.domElement;
canvas.addEventListener('pointerdown',e=>{
  if(!isDesktop() || e.button!==0) return;
  aimMouse(e);
  const choice=rack.pick(mouseRay.ray,null,true);
  if(choice) { choose(choice.can); return; }
  if(!selected) {info('Select a can on the rack first.');return;}
  canvas.setPointerCapture(e.pointerId);
  mouseDown=true;desktopDraw();
});
canvas.addEventListener('pointermove',e=>{
  if(!isDesktop()) return;
  aimMouse(e);
  if(mouseDown) desktopDraw();
  else {
    const choice=rack.pick(mouseRay.ray,null,true);
    rack.clearHighlights();
    if(selected) selected.userData.highlight.visible=true;
    if(choice) choice.can.userData.highlight.visible=true;
    canvas.style.cursor=choice?'pointer':selected?'crosshair':'default';
  }
});
function mouseUp() { mouseDown=false; practicePaint.end('mouse'); }
for(const key of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(key,mouseUp);
window.addEventListener('wheel',e=>{
  if(!isDesktop()) return;
  state.radius=THREE.MathUtils.clamp(state.radius+(e.deltaY>0?-.005:.005),.009,.13);
  choose(selected);
},{passive:true});
$('undo').onclick=()=>practicePaint.undo();
$('redo').onclick=()=>practicePaint.redo();
$('clear').onclick=()=>{if(confirm('Remove all desktop paint?')) practicePaint.clear();};
$('recenter').onclick=()=>{if(isDesktop()) desktopRack();};
$('demo').onclick=()=>{
  if(isDesktop()) info('Click a color, then drag on the wall. Scroll to resize your brush.');
};

function saveDesktop() {
  mouseUp(); canvas.style.cursor='';
  saved={position:camera.position.clone(),rot:camera.quaternion.clone(),
    p:rack.root.position.clone(),q:rack.root.quaternion.clone(),scale:rack.root.scale.clone(),
    radius:state.radius,selected};
  desktop.visible=false; hands.lock(); state.radius=.038;
}
function restoreDesktop(message) {
  hands.lock();
  state.scan?.dispose(); state.scan=null;
  state.book?.dispose(); state.book=null;
  preview?.dispose(); preview=null;
  if(saved) {
    camera.position.copy(saved.position); camera.quaternion.copy(saved.rot);
    rack.root.position.copy(saved.p); rack.root.quaternion.copy(saved.q); rack.root.scale.copy(saved.scale);
    state.radius=saved.radius; choose(saved.selected); saved=null;
  }
  scene.background=background;
  renderer.setClearColor(0,0);
  rack.instructions.visible=false;
  desktop.visible=rack.root.visible=true;
  document.body.classList.remove('xr','previewing');
  $('enter').disabled=$('preview').disabled=false;
  camera.fov=68; camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
  renderer.setSize(innerWidth,innerHeight);
  info(rackError?'Check assets/rack.glb in your upload.':message);
}
function endSession(active) {
  if(session!==active) return;
  session=null;
  restoreDesktop('Mixed reality closed. The game has cleared the room and its paint.');
}
async function enterMR() {
  if(!isDesktop()) return;
  if(!isSecureContext || !navigator.xr?.requestSession) {
    info('Open this HTTPS site in Quest Browser, or try Preview Scan here.');return;
  }
  starting=true;
  $('enter').disabled=$('preview').disabled=true;
  sound.arm($('sound').checked);
  info('Allow mixed reality and spatial data access on your Quest.');
  let active=null;
  try {
    active=await navigator.xr.requestSession('immersive-ar',{
      requiredFeatures:['local-floor','plane-detection'],
      optionalFeatures:['mesh-detection']
    });
    session=active;
    saveDesktop(); scene.background=null; renderer.setClearColor(0,0);
    document.body.classList.add('xr');
    active.addEventListener('end',()=>queueMicrotask(()=>endSession(active)),{once:true});
    renderer.xr.setReferenceSpaceType('local-floor');
    await renderer.xr.setSession(active);
    if(active!==session) return;
    const ref=renderer.xr.getReferenceSpace();
    state.book=new PaintBook(scene);
    state.scan=new RoomScan({scene,session:active,ref,sound,dots:$('dots').checked,
      onLock:()=>hands.lock(),onReady:()=>state.showRack(),notify:info,
      onReset:()=>{hands.pause();state.book?.clear();},
      onLeave:()=>active.end().catch(()=>info('Exit MR in the Quest menu.'))});
    if($('setup').checked) void state.scan.requestFreshRoom();
  } catch(error) {
    if(active) {
      try { await active.end(); } catch {}
      endSession(active);
    }
    const how=error.name==='NotSupportedError'?
      'Use Quest Browser with plane detection on HTTPS.':'Check Quest spatial permissions and Space Setup.';
    info('Cannot start MR ('+error.name+'). '+how);
  } finally {
    starting=false;
    if(!session) $('enter').disabled=$('preview').disabled=false;
  }
}
function startPreview() {
  if(!isDesktop()) return;
  sound.arm($('sound').checked);
  saveDesktop(); document.body.classList.add('previewing');
  preview=new PreviewRoom(scene,canvas);
  state.scan=new RoomScan({scene,sound,dots:$('dots').checked,onLock:()=>hands.lock(),notify:info,
    onReady:()=>restoreDesktop('Preview complete. Select a color to practice painting.'),
    onLeave:()=>restoreDesktop('Closed the sample room.')});
}
$('preview').onclick=startPreview;
$('finish').onclick=()=>{if(preview) state.scan.press();};
$('stopPreview').onclick=()=>{if(preview) restoreDesktop('Closed the sample room.');};
$('restart').onclick=()=>{if(preview) state.scan.restartSweep();};
window.addEventListener('keydown',e=>{
  if(preview && e.key==='Escape') $('stopPreview').click();
});
$('enter').onclick=enterMR;
renderer.setAnimationLoop((t,frame)=>{
  const scan=state.scan;
  if(preview) {
    const pose=preview.pose(camera,t);
    const pixels=renderer.domElement.height*camera.projectionMatrix.elements[5]*.5;
    scan.tick(t,preview.frame,pose,pixels,camera.aspect);
  } else if(session && frame && scan) {
    let pose=null;
    try { pose=frame.getViewerPose(scan.ref); } catch {}
    const eye=renderer.xr.getCamera().cameras[0];
    const pixels=eye?.viewport?.w && pose?.views[0] ?
      eye.viewport.w*pose.views[0].projectionMatrix[5]*.5 : 900;
    scan.tick(t,frame,pose,pixels);
    state.book.group.visible=!!scan.ready;
    if(scan.ready) {
      state.book.sync(scan.field);
      hands.tick(t,frame);
    } else hands.pause();
  }
  renderer.render(scene,camera);
});
window.addEventListener('resize',()=>{
  if(session) return;
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);
  if(!preview) desktopRack();
});
