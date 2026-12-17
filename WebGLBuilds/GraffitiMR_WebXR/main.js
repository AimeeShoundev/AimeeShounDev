import { RoomScan } from './room-scan.js';
import { ScanSound } from './scan-hud.js';
import { PreviewRoom } from './preview-room.js';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {XRControllerModelFactory} from 'three/addons/webxr/XRControllerModelFactory.js';
const $=id=>document.getElementById(id); const scene=new THREE.Scene();scene.background=new THREE.Color(0x24222c);
const camera=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.015,80);camera.position.set(0,1.55,2.8);
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.xr.enabled=true;document.body.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xdceeff,0x3b3030,2.0));const light=new THREE.DirectionalLight(0xffffff,2);light.position.set(1,4,3);scene.add(light);
const rackRoot=new THREE.Group();scene.add(rackRoot);let rackModel=null;let cans=[];let selected=null;let brushRadius=.035;let activeColor=0xff3c92;let erasing=false;let sprayClock=0;let xrSession=null;let scan=null, preview=null, starting=false, rackError=false;
const sound=new ScanSound();
const isDesktop=()=>!starting && !xrSession && !preview;
const paintRoot=new THREE.Group();scene.add(paintRoot);const strokes=[];let redoStack=[];let currentStroke=null;
const wallMat=new THREE.MeshStandardMaterial({color:0x66636a,roughness:1,side:THREE.DoubleSide});const floorMat=new THREE.MeshStandardMaterial({color:0x393640,roughness:1,side:THREE.DoubleSide});
const practiceWall=new THREE.Mesh(new THREE.PlaneGeometry(3.5,2.2),wallMat);practiceWall.position.set(0,1.45,-1.5);practiceWall.userData.paintable=true;scene.add(practiceWall);
const practiceFloor=new THREE.Mesh(new THREE.PlaneGeometry(10,10),floorMat);practiceFloor.rotation.x=-Math.PI/2;practiceFloor.userData.paintable=true;scene.add(practiceFloor);
const grid=new THREE.GridHelper(10,20,0x888888,0x555555);grid.position.y=.004;scene.add(grid);

const raycaster=new THREE.Raycaster();raycaster.far=12;const tmpV=new THREE.Vector3(),tmpQ=new THREE.Quaternion(),tmpM=new THREE.Matrix4();
const info=(t)=>{$('status').textContent=t};
function setCan(can){selected=can;erasing=can?.userData.isEraser||false;activeColor=can?.userData.color??0xff3c92;$('readout').textContent=can?(erasing?'ERASER SPRAY':`PAINT ${'#'+activeColor.toString(16).padStart(6,'0')}`)+` · Brush ${Math.round(brushRadius*100)} cm`:'No can selected';}
function buildCanGroups(root){const map=new Map();root.updateMatrixWorld(true);root.traverse(o=>{if(!o.isMesh)return;const match=o.name.match(/^(can_\d\d_\d\d|eraser_can)_/);if(!match)return;const key=match[1];if(!map.has(key))map.set(key,[]);map.get(key).push(o)});for(const [key,meshes] of map){const group=new THREE.Group();group.name=key;root.add(group);const worldPos=new THREE.Vector3();meshes[0].getWorldPosition(worldPos);group.position.copy(root.worldToLocal(worldPos.clone()));group.updateMatrixWorld(true);for(const mesh of meshes){group.attach(mesh)}const body=meshes.find(m=>m.name.endsWith('_body'));let col=0xff3c92;if(body?.material?.color)col=body.material.color.getHex();group.userData={isCan:true,isEraser:key==='eraser_can',color:col,home:group.position.clone(),homeQuaternion:group.quaternion.clone(),homeParent:root};cans.push(group)} }
new GLTFLoader().load('assets/rack.glb',g=>{rackModel=g.scene; // model is Z-up; rotate to Y-up
rackModel.rotation.x=-Math.PI/2;rackRoot.add(rackModel);if(!scan?.ready) rackRoot.position.set(-1.05,0,-1.2);buildCanGroups(rackModel);if(isDesktop())info(`${cans.length} interactive cans ready. Enter MR on Quest 3, or try desktop practice.`);},undefined,e=>{console.error(e);rackError=true;info('Rack failed to load. Serve this folder over HTTPS or localhost.');});
function placeRack(at=null,rot=null){
  const forward=new THREE.Vector3(0,0,-1);
  if(rot) forward.applyQuaternion(rot);
  else camera.getWorldDirection(forward);
  forward.y=0;
  if(forward.lengthSq()<.00001) forward.set(0,0,-1);
  forward.normalize();
  const pos=at||camera.getWorldPosition(new THREE.Vector3());
  rackRoot.position.set(pos.x+forward.x*1.3,pos.y-1.5,pos.z+forward.z*1.3);rackRoot.rotation.y=Math.atan2(-forward.x,-forward.z);}
$('recenter').onclick=()=>{ if(isDesktop()) placeRack(); };
function paintables(){return xrSession?(scan?.ready ? scan.field.targets() : []):[practiceWall,practiceFloor]}
function pickPaint(ray){const hits=raycaster.intersectObjects(paintables(),false);return hits.find(h=>h.object.userData.paintable)}
function startStroke(){if(!selected)return;currentStroke=[];strokes.push(currentStroke);redoStack=[];}
function endStroke(){if(currentStroke&&currentStroke.length===0)strokes.pop();currentStroke=null;}
function stamp(hit){if(!selected)return;const n=hit.face?.normal?.clone()||new THREE.Vector3(0,0,1);n.transformDirection(hit.object.matrixWorld).normalize();const dot=new THREE.Mesh(new THREE.CircleGeometry(brushRadius,14),new THREE.MeshBasicMaterial({color:activeColor,transparent:true,opacity:.6,depthWrite:false,side:THREE.DoubleSide}));dot.position.copy(hit.point).addScaledVector(n,.003);dot.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),n);dot.userData.isPaint=true;
if(erasing){const nearby=[];paintRoot.children.forEach(o=>{if(o.position.distanceTo(hit.point)<brushRadius*2.1)nearby.push(o)});if(!currentStroke)startStroke();for(const obj of nearby){if(obj.visible){obj.visible=false;currentStroke.push({object:obj,action:'erase'})}}dot.geometry.dispose();dot.material.dispose();}else{if(!currentStroke)startStroke();paintRoot.add(dot);currentStroke.push({object:dot,action:'paint'});}}
function undo(){endStroke();const stroke=strokes.pop();if(!stroke)return;for(const op of stroke)op.object.visible=op.action==='erase';redoStack.push(stroke)}
function redo(){const stroke=redoStack.pop();if(!stroke)return;for(const op of stroke)op.object.visible=op.action==='paint';strokes.push(stroke)}
$('undo').onclick=undo;$('redo').onclick=redo;$('clear').onclick=()=>{if(confirm('Remove all virtual paint?')){paintRoot.clear();strokes.length=0;redoStack.length=0;currentStroke=null;}};
const pointer=new THREE.Vector2();let mouseDown=false;function mouseRay(e){pointer.set(e.clientX/innerWidth*2-1,-e.clientY/innerHeight*2+1);raycaster.setFromCamera(pointer,camera)}
renderer.domElement.addEventListener('pointerdown',e=>{if(!isDesktop())return;mouseRay(e);const hit=raycaster.intersectObjects(cans,true).find(h=>{let p=h.object;while(p&&!p.userData.isCan)p=p.parent;return !!p});if(hit){let o=hit.object;while(o&&!o.userData.isCan)o=o.parent;setCan(o);return;}mouseDown=true;startStroke();const wall=pickPaint();if(wall)stamp(wall)});
renderer.domElement.addEventListener('pointermove',e=>{if(!mouseDown||!isDesktop())return;mouseRay(e);const hit=pickPaint();if(hit)stamp(hit)});window.addEventListener('pointerup',()=>{mouseDown=false;endStroke()});window.addEventListener('wheel',e=>{if(!isDesktop())return;brushRadius=THREE.MathUtils.clamp(brushRadius+(e.deltaY>0?-.005:.005),.008,.14);if(selected)setCan(selected)},{passive:true});
const controllerModelFactory=new XRControllerModelFactory();const controllers=[];
for(let i=0;i<2;i++){const ctrl=renderer.xr.getController(i);scene.add(ctrl);const grip=renderer.xr.getControllerGrip(i);grip.add(controllerModelFactory.createControllerModel(grip));scene.add(grip);const beam=new THREE.Mesh(new THREE.CylinderGeometry(.002,.002,1,6),new THREE.MeshBasicMaterial({color:0x00eaff,transparent:true,opacity:.65}));beam.rotation.x=-Math.PI/2;beam.position.z=-.5;ctrl.add(beam);const orb=new THREE.Mesh(new THREE.SphereGeometry(.012,8,8),new THREE.MeshBasicMaterial({color:0xffb42c}));orb.position.z=-1;ctrl.add(orb);const state={ctrl,grip,beam,orb,held:null,trigger:false,wasGrip:false,wasMenu:false};controllers.push(state);
  ctrl.addEventListener('selectstart',()=>{
    if(!scan?.ready){scan?.press(state);return;}
    state.trigger=true;startStroke();
  });
  ctrl.addEventListener('selectend',()=>{scan?.release(state);state.trigger=false;endStroke();});
  ctrl.addEventListener('disconnected',()=>{scan?.release(state);state.trigger=false;});
  ctrl.addEventListener('squeezestart',()=>{
    if(scan?.ready)toggleGrip(state);
    else scan?.grip();
  });
}
function rayFromController(state){state.ctrl.getWorldPosition(tmpV);state.ctrl.getWorldQuaternion(tmpQ);raycaster.set(tmpV,new THREE.Vector3(0,0,-1).applyQuaternion(tmpQ));}
function toggleGrip(state){if(state.held){const c=state.held;state.ctrl.remove(c);c.userData.homeParent.add(c);c.position.copy(c.userData.home);c.quaternion.copy(c.userData.homeQuaternion);state.held=null;return;}rayFromController(state);const hits=raycaster.intersectObjects(cans,true);if(!hits.length)return;let obj=hits[0].object;while(obj&&!obj.userData.isCan)obj=obj.parent;if(!obj)return;const other=controllers.find(c=>c.held===obj);if(other)other.held=null;state.ctrl.attach(obj);obj.position.set(0,-.06,-.15);obj.rotation.set(-Math.PI/2,0,0);state.held=obj;setCan(obj);}
function sprayFrom(state){if(!state.held)return;rayFromController(state);const hit=pickPaint();if(hit)stamp(hit)}

// Each immersive session owns its geometry and transient paint. Preserve the
// practice drawing separately so it can never appear over passthrough.
let desktop=null;
function lockRack() {
  endStroke();
  for(const s of controllers){
    if(s.held) toggleGrip(s);
    s.beam.visible=s.orb.visible=false;
    s.trigger=false;
  }
  rackRoot.visible=false; paintRoot.visible=false;
}
function saveDesktop() {
  mouseDown=false; endStroke();
  desktop={position:camera.position.clone(),rot:camera.quaternion.clone(),
    rack:rackRoot.position.clone(),rackRot:rackRoot.quaternion.clone(),selected,
    marks:[...paintRoot.children],strokes:strokes.splice(0),redo:redoStack};
  paintRoot.clear(); redoStack=[]; setCan(null);
  lockRack(); practiceWall.visible=practiceFloor.visible=grid.visible=false;
}
function restoreDesktop(message) {
  lockRack();
  scan?.dispose(); scan=null;
  preview?.dispose(); preview=null;
  for(const mark of paintRoot.children){ mark.geometry.dispose(); mark.material.dispose(); }
  paintRoot.clear(); strokes.length=0; redoStack=[];
  if(desktop) {
    for(const mark of desktop.marks) paintRoot.add(mark);
    for(const s of desktop.strokes) strokes.push(s);
    redoStack=desktop.redo; setCan(desktop.selected);
    camera.position.copy(desktop.position); camera.quaternion.copy(desktop.rot);
    rackRoot.position.copy(desktop.rack); rackRoot.quaternion.copy(desktop.rackRot);
    desktop=null;
  }
  scene.background=new THREE.Color(0x24222c);
  renderer.setClearColor(0x000000,0);
  practiceFloor.visible=practiceWall.visible=grid.visible=true;
  rackRoot.visible=paintRoot.visible=true;
  document.body.classList.remove('xr','previewing');
  $('enter').disabled=false; $('preview').disabled=false;
  camera.fov=72; camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
  renderer.setSize(innerWidth,innerHeight);
  info(rackError?'Cannot load assets/rack.glb. Check the uploaded folder.':message);
}
function revealRack(head,rot) {
  placeRack(head,rot);
  rackRoot.visible=paintRoot.visible=true;
  for(const s of controllers) { s.trigger=false; s.beam.visible=s.orb.visible=true; }
}
function endSession(session,msg) {
  if(xrSession!==session) return;
  xrSession=null;
  restoreDesktop(msg);
}
async function enterMR() {
  if(!isDesktop()) return;
  if(!isSecureContext || !navigator.xr?.requestSession) {
    info('Open this page over HTTPS in Meta Quest Browser. You can preview the scan here.');return;
  }
  starting=true;
  $('enter').disabled=$('preview').disabled=true;
  sound.arm($('sound').checked);
  info('Allow mixed reality and spatial data access on your Quest.');
  let active=null;
  try {
    // Keep requestSession directly in the click handler for transient user activation.
    active=await navigator.xr.requestSession('immersive-ar',{
      requiredFeatures:['local-floor','plane-detection'],
      optionalFeatures:['mesh-detection','anchors','hit-test','hand-tracking']
    });
    xrSession=active;
    saveDesktop(); scene.background=null; renderer.setClearColor(0x000000,0);
    document.body.classList.add('xr');
    active.addEventListener('end',()=>{
      // Let Three restore the page framebuffer first.
      queueMicrotask(()=>endSession(active,'Room cleared. Rescan in Quest Space Setup before confirming a new room.'));
    },{once:true});
    renderer.xr.setReferenceSpaceType('local-floor');
    await renderer.xr.setSession(active);
    if(active!==xrSession) return;
    scan=new RoomScan({scene,session:active,ref:renderer.xr.getReferenceSpace(),sound,
      onLock:lockRack,onReady:revealRack,notify:info,
      onLeave:()=>{active.end().catch(()=>info('Exit mixed reality using the Quest menu.'));}});
    // Fire once per immersive session, including when the OS has a stored layout.
    void scan.requestFreshRoom();
  } catch(error) {
    if(active) {
      try{ await active.end(); }catch{}
      if(xrSession===active) endSession(active,'Session closed.');
    }
    const how=error.name==='NotSupportedError' ?
      'This browser needs immersive AR, local floor and plane detection. Use Quest Browser on HTTPS.' :
      'Check spatial data permissions and Quest Space Setup, then try again.';
    info('Cannot start MR ('+error.name+'). '+how);
  } finally {
    starting=false;
    if(!xrSession) $('enter').disabled=$('preview').disabled=false;
  }
}
function startPreview() {
  if(!isDesktop()) return;
  sound.arm($('sound').checked);
  saveDesktop();
  document.body.classList.add('previewing');
  preview=new PreviewRoom(scene,renderer.domElement);
  $('finish').disabled=true;
  scan=new RoomScan({scene,sound,onLock:lockRack,notify:info,
    onReady:()=>restoreDesktop('Preview complete. Enter mixed reality on your Quest to scan your own room.'),
    onLeave:()=>restoreDesktop('Closed the sample room.')});
}
$('preview').onclick=startPreview;
$('finish').onclick=()=>{ if(preview) scan.press('preview'); };
$('stopPreview').onclick=()=>{ if(preview) restoreDesktop('Closed the sample room.'); };
$('restart').onclick=()=>{ if(preview) { scan.restartSweep(); sound.arm($('sound').checked); } };
window.addEventListener('keydown',e=>{
  if(!preview) return;
  if(e.key==='Escape') $('stopPreview').click();
  if(e.key==='Enter' && document.activeElement===document.body) scan.press('preview');
});
$('enter').onclick=enterMR;
$('demo').onclick=()=>{if(isDesktop())info('Desktop practice: click a can on the rack, then drag on the wall to paint.');};

let last=0;
renderer.setAnimationLoop((t,frame)=>{
  if(preview) {
    const pose=preview.pose(camera,t);
    const pixels=renderer.domElement.height*camera.projectionMatrix.elements[5]*.5;
    scan.tick(t,preview.frame,pose,pixels,camera.aspect);
    if(preview && $('finish').disabled===scan.canFinish) {
      $('finish').disabled=!scan.canFinish;
    }
  } else if(xrSession && frame && scan) {
    let pose=null;
    try { pose=frame.getViewerPose(scan.ref); } catch {}
    const eye=renderer.xr.getCamera().cameras[0];
    const pixels=eye?.viewport?.w && pose?.views[0] ?
      eye.viewport.w*pose.views[0].projectionMatrix[5]*.5 : 900;
    scan.tick(t,frame,pose,pixels);
    // Hide world-space content while the viewer pose is lost or Quest is in front.
    rackRoot.visible=paintRoot.visible=!!scan.ready;
    if(scan.ready) {
      for(const s of controllers){if(s.trigger&&s.held&&t-last>20){sprayFrom(s)}}
    }
  }
  last=t;renderer.render(scene,camera);
});
window.addEventListener('resize',()=>{
  if(xrSession) return;
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);
});
