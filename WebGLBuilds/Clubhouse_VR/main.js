import {setup} from './match.js?v=auto-serve-left-menu-1';
let match;const excluded=new Set();
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {VRButton} from 'three/addons/webxr/VRButton.js';
import RAPIER from 'rapier';
import {PROPS} from './props.js';

const status=document.querySelector('#status');
const fail=e=>{console.error(e);status.textContent='Error: '+(e?.message||e);};
window.addEventListener('error',e=>fail(e.error||e.message));
window.addEventListener('unhandledrejection',e=>fail(e.reason));
const scene=new THREE.Scene();scene.background=new THREE.Color('#263e57');
scene.add(new THREE.HemisphereLight(0xffffff,0x4d5c6c,2.2));
const sun=new THREE.DirectionalLight(0xffffff,2);sun.position.set(8,15,6);scene.add(sun);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local-floor');renderer.xr.setFramebufferScaleFactor(.9);
document.body.prepend(renderer.domElement);
const RETURN_WORLD='https://aimeeshoundev.github.io/AimeeShounDev/WebGLBuilds/AimeeShounPortfolio/index.html';
let exiting=false;
async function exitToAlienWorld(){
 if(exiting)return;exiting=true;
 try{const session=renderer.xr.getSession();if(session)await session.end();}catch(e){console.warn('XR session exit:',e);}
 window.location.assign(RETURN_WORLD);
}
document.querySelector('#exit-world').addEventListener('click',exitToAlienWorld);
const rig=new THREE.Group();scene.add(rig);rig.position.set(1.4546,.015,-.834);
const camera=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.045,100);camera.position.set(0,1.6,0);camera.rotation.order='YXZ';rig.add(camera);scene.userData.clubhouseCamera=camera;
// A real 3D exit control, visible inside the headset (DOM overlays are not visible in immersive VR).
const exitPanel=new THREE.Group();scene.add(exitPanel);exitPanel.position.set(1.18,1.72,-5.88);exitPanel.visible=false;
const exitCanvas=document.createElement('canvas');exitCanvas.width=768;exitCanvas.height=180;
const exitCtx=exitCanvas.getContext('2d');
function paintExit(hover=false){exitCtx.clearRect(0,0,768,180);exitCtx.fillStyle=hover?'#287e91':'#153d58';exitCtx.beginPath();exitCtx.roundRect(6,6,756,168,40);exitCtx.fill();exitCtx.lineWidth=9;exitCtx.strokeStyle=hover?'#ffffff':'#7ee9ec';exitCtx.stroke();exitCtx.font='bold 37px system-ui, sans-serif';exitCtx.fillStyle='#ffffff';exitCtx.textAlign='center';exitCtx.textBaseline='middle';exitCtx.fillText('Back to Aimee’s Portfolio',384,91);exitTexture.needsUpdate=true;}
const exitTexture=new THREE.CanvasTexture(exitCanvas);exitTexture.colorSpace=THREE.SRGBColorSpace;
const exitMesh=new THREE.Mesh(new THREE.PlaneGeometry(1.2,.28),new THREE.MeshBasicMaterial({map:exitTexture,transparent:true,depthTest:true,side:THREE.DoubleSide}));exitMesh.renderOrder=2;exitPanel.add(exitMesh);paintExit();
const exitRay=new THREE.Raycaster();let exitHovered=false;
function isExitTarget(target){if(!renderer.xr.isPresenting||!exitPanel.visible)return false;target.updateWorldMatrix(true,false);exitMesh.updateWorldMatrix(true,false);exitRay.set(target.getWorldPosition(new THREE.Vector3()),new THREE.Vector3(0,0,-1).applyQuaternion(target.getWorldQuaternion(new THREE.Quaternion())));exitRay.far=12;return exitRay.intersectObject(exitMesh,false).length>0;}
function updateExitHover(){const hovering=renderer.xr.isPresenting&&holders.some(h=>h.input&&isExitTarget(h.target));if(hovering!==exitHovered){exitHovered=hovering;paintExit(hovering);}}
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);const Q=()=>new THREE.Quaternion();
const clamp=(v,max)=>{if(v.length()>max)v.setLength(max);return v;};
const finite=p=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z);
const FIXED=1/120, EYE=1.6, HALF=.48,RADIUS=.24, CENTER=HALF+RADIUS;
const GROUP_STATIC=0x00010006,GROUP_PROP=0x00020003,GROUP_PLAYER=0x00040001;
const xrHeadPos=V(),xrHeadQuat=Q();
const entities=[], holders=[], keys=new Set();let world,player,playerCollider,character,ready=false,accum=0,lastTime=0,yaw=0,pitch=0,fall=0,turnLatch=false,resetLatch=false,root;
const ray=new THREE.Raycaster();const desktop={held:null,source:null,position:V(),rotation:Q(),lastPos:V(),lastRot:Q(),vel:V(),omega:V(),sampled:false};
function staticBox(min,max,bounce=.12){const a=V(...min),b=V(...max),s=b.clone().sub(a),c=a.clone().add(b).multiplyScalar(.5);if(s.x<=0||s.y<=0||s.z<=0)return;
 const box=world.createCollider(RAPIER.ColliderDesc.cuboid(s.x/2,s.y/2,s.z/2).setTranslation(c.x,c.y,c.z).setCollisionGroups(GROUP_STATIC).setFriction(.85).setRestitution(bounce));if(bounce===.63||min[0]===-1.0178)excluded.add(box.handle);}
function staticTri(mesh){mesh.updateWorldMatrix(true,false);const g=mesh.geometry,p=g.getAttribute('position');if(!p)return;const vertices=new Float32Array(p.count*3),v=V();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);vertices.set([v.x,v.y,v.z],i*3);}const ix=g.index?new Uint32Array(g.index.array):Uint32Array.from({length:p.count},(_,i)=>i);if(ix.length>=3)world.createCollider(RAPIER.ColliderDesc.trimesh(vertices,ix).setCollisionGroups(GROUP_STATIC).setFriction(.8).setRestitution(.12));}
function staticNode(name){const obj=root.getObjectByName(name);if(!obj)return;obj.traverse(m=>{if(m.isMesh)staticTri(m);});}
function buildStatic(){
 // Solid slabs and walls from the measured GLB, in metres. Floor is y=0 (not the top of the baseboards).
 staticBox([-2.99,-.35,-6.42],[4.84,0,2.18],.18);
 staticBox([-3.06,-.02,-6.42],[-2.742,2.73,2.18]);staticBox([4.576,-.02,-6.42],[4.90,2.73,2.18]);
 staticBox([-2.99,-.02,-6.45],[4.84,2.73,-6.14]);staticBox([-2.99,-.02,1.988],[4.84,2.73,2.27]);
 staticBox([-2.99,2.715,-6.42],[4.84,3.0,2.18]);
 // Interior partitions, door, original furniture details and rack hooks.
 for(const n of ['House','door','shelf_bp','shelf_bp2','Ping_Pong_Shelf_Bp','TV_Stand_Bp','TV_Bp2','VCR_body','Grand_ma_couch_bp','Grand_ma_couch_bp1','Toilet_Bp','Lamp','Lamp.001'])staticNode(n);
 // Tabletop is blue playing surface at 0.7798 m. Net is independent.
 staticBox([-1.006,.719,-2.6924],[.5183,.7798,.0508],.63);
 staticBox([-1.0178,.7798,-1.348],[.5393,.9326,-1.2919],.12);
 for(const x of [-.981,.513])for(const z of [-2.668,-1.669,-.953,.051])staticBox([x-.034,0,z-.025],[x+.034,.724,z+.025]);
 // Each deck is independent, so tapes can be taken from and put into the open shelving.
 for(const [x0,x1,z0,z1] of [[-1.29,.507,1.675,1.979],[-1.879,-.083,-6.118,-5.813]])for(const y of [1.381,1.694,2.008])staticBox([x0,y-.055,z0],[x1,y,z1]);
 staticBox([.935,.723,1.764],[2.154,.840,1.975]);
 staticBox([-.4885,.476,1.496],[1.1115,.502,1.942]);
 staticBox([-.458,.005,1.523],[1.036,.0486,1.915]);
 staticBox([.060,.2539,1.517],[.5575,.2776,1.921]);
}
const physical={ball:{mass:.003,bounce:.86,friction:.23,ld:.04,ad:.10},paddle:{mass:.17,bounce:.38,friction:.65,ld:.18,ad:.30},tape:{mass:.14,bounce:.15,friction:.72,ld:.25,ad:.40},cup:{mass:.025,bounce:.22,friction:.65,ld:.2,ad:.45},can:{mass:.035,bounce:.25,friction:.65,ld:.2,ad:.4}};
function createProp(wrapper,meta,position){const p=physical[meta.kind];wrapper.position.copy(position);scene.add(wrapper);wrapper.updateMatrixWorld(true);
 const body=world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(position.x,position.y,position.z).setLinearDamping(p.ld).setAngularDamping(p.ad).setCcdEnabled(true));
 const descs=meta.kind==='ball'?[RAPIER.ColliderDesc.ball(.025)]:meta.hulls.map(h=>RAPIER.ColliderDesc.convexHull(new Float32Array(h))).filter(Boolean);
 if(!descs.length)descs.push(RAPIER.ColliderDesc.cuboid(...meta.size.map(s=>Math.max(.006,s/2))));
 for(const d of descs)world.createCollider(d.setMass(p.mass/descs.length).setFriction(p.friction).setRestitution(p.bounce).setCollisionGroups(GROUP_PROP),body);
 const e={wrapper,body,kind:meta.kind,name:meta.name,home:position.clone(),owner:null,halfSize:V(...meta.size).multiplyScalar(.5),radius:V(...meta.size).length()/2};wrapper.userData.entity=e;entities.push(e);return e;
}
function loadProps(){let ballTemplate=null,ballMeta=null;for(const meta of PROPS){const node=root.getObjectByName(meta.name);if(!node){console.warn('Missing prop',meta.name);continue;}
 const original=V(...meta.center),wrapper=new THREE.Group();wrapper.name=meta.name+'_physics';wrapper.position.copy(original);scene.add(wrapper);wrapper.updateMatrixWorld(true);wrapper.attach(node);
 const spawn=meta.kind==='ball'?V(-.48,.815,-.58):original.clone();if(meta.kind==='ball'){ballTemplate=wrapper.clone(true);ballMeta=meta;}
 createProp(wrapper,meta,spawn);
 }
 if(ballTemplate){for(const [i,x] of [1.328,1.553,1.757,1.908].entries()){const clone=ballTemplate.clone(true);createProp(clone,{...ballMeta,name:'Rack_ball_'+(i+2)},V(x,.873,1.861));}}
}
function sync(e){const p=e.body.translation(),q=e.body.rotation();e.wrapper.position.set(p.x,p.y,p.z);e.wrapper.quaternion.set(q.x,q.y,q.z,q.w);}
function resetProp(e){if(e.inactive)return;if(e.frame)e.body.setBodyType(RAPIER.RigidBodyType.Dynamic,true);if(e.owner){e.owner.held=null;e.owner.source=null;}e.owner=null;e.body.setGravityScale(1,true);e.body.setTranslation(e.home,true);e.body.setRotation({x:0,y:0,z:0,w:1},true);e.body.setLinvel(V(),true);e.body.setAngvel(V(),true);sync(e);}
function resetAll(){for(const e of entities)resetProp(e);}
function createPlayer(){player=world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(rig.position.x,rig.position.y+CENTER,rig.position.z));playerCollider=world.createCollider(RAPIER.ColliderDesc.capsule(HALF,RADIUS).setCollisionGroups(GROUP_PLAYER),player);character=world.createCharacterController(.018);character.enableSnapToGround(.18);character.setMaxSlopeClimbAngle(Math.PI/4);}
function angularVelocity(from,to,dt){const delta=to.clone().multiply(from.clone().invert()).normalize();if(delta.w<0){delta.x*=-1;delta.y*=-1;delta.z*=-1;delta.w*=-1;}const l=Math.hypot(delta.x,delta.y,delta.z);if(l<1e-7)return V();return V(delta.x,delta.y,delta.z).multiplyScalar(2*Math.atan2(l,delta.w)/(l*Math.max(dt,.001)));}
function sample(h,p,q,dt){h.position.copy(p);h.rotation.copy(q);if(h.sampled&&dt>0){const velocity=clamp(p.clone().sub(h.lastPos).divideScalar(dt),13);h.vel.lerp(velocity,.65);h.omega.lerp(clamp(angularVelocity(h.lastRot,q,dt),30),.65);}else{h.vel.set(0,0,0);h.omega.set(0,0,0);}h.lastPos.copy(p);h.lastRot.copy(q);h.sampled=true;}
function entityFrom(o){while(o){if(o.userData.entity)return o.userData.entity;o=o.parent;}return null;}
function rayPick(origin,dir,dist){ray.set(origin,dir);ray.far=dist;const hits=ray.intersectObjects(entities.filter(e=>!e.owner&&!e.inactive).map(e=>e.wrapper),true);const hit=hits[0];if(!hit)return null;
 // Reject grabbing through walls or furniture using the static physics ray.
 const wall=world.castRay(new RAPIER.Ray(origin,dir),hit.distance,true,undefined,GROUP_PROP,undefined,undefined,c=>!c.parent()||c.parent().isFixed());
 if(wall&&wall.timeOfImpact!==undefined&&wall.timeOfImpact<hit.distance-.035)return null;
 // Rapier 0.14 uses toi on some builds.
 if(wall&&wall.toi!==undefined&&wall.toi<hit.distance-.035)return null;return entityFrom(hit.object);}
function nearPick(p){let best=null,score=Infinity;for(const e of entities){if(e.owner||e.inactive)continue;const local=e.wrapper.worldToLocal(p.clone());const outside=V(Math.max(0,Math.abs(local.x)-e.halfSize.x),Math.max(0,Math.abs(local.y)-e.halfSize.y),Math.max(0,Math.abs(local.z)-e.halfSize.z));const dist=outside.length();if(dist<.11&&dist<score){score=dist;best=e;}}return best;}
function take(h,e,source,remote=false){if(!e||e.owner||h.held)return;h.held=e;h.source=source;if(e.frame&&(h!==desktop||match?.playing))e.body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased,true);e.owner=h;const bp=e.body.translation(),bq=e.body.rotation();const inv=h.rotation.clone().invert();h.offset=V(bp.x,bp.y,bp.z).sub(h.position).applyQuaternion(inv);if(remote){h.offset.set(0,0,-(e.kind==='paddle'?.18:.13));}h.relRot=inv.multiply(Q().set(bq.x,bq.y,bq.z,bq.w));e.body.setGravityScale(0,true);e.body.setLinvel(V(),true);e.body.setAngvel(V(),true);}
function release(h,throwDesktop=false){const e=h.held;if(!e)return;let vel=V();const actual=e.body.linvel();vel.set(actual.x,actual.y,actual.z);
 if(h===desktop){if(throwDesktop)vel.copy(V(0,0,-1).applyQuaternion(h.rotation).multiplyScalar(8)).y+=1.2;else vel.set(0,0,0);}else{
 // Only transfer hand motion if prop actually followed it, so a blocked hand cannot fire a prop through a wall.
 const p=e.body.translation(),desired=h.offset.clone().applyQuaternion(h.rotation).add(h.position);if(desired.distanceTo(V(p.x,p.y,p.z))<.11)vel.lerp(h.vel.clone().add(h.omega.clone().cross(h.offset.clone().applyQuaternion(h.rotation))),.55);
 }
 if(e.frame)e.body.setBodyType(RAPIER.RigidBodyType.Dynamic,true);e.body.setGravityScale(1,true);e.body.setLinvel(clamp(vel,13),true);h.held=null;h.source=null;e.owner=null;}
function driveHeld(h){if(match?.held(h))return;const e=h.held;if(!e)return;const t=h.offset.clone().applyQuaternion(h.rotation).add(h.position),p=e.body.translation(),q=e.body.rotation();const desired=h.rotation.clone().multiply(h.relRot);const cur=Q().set(q.x,q.y,q.z,q.w);const v=t.sub(V(p.x,p.y,p.z)).multiplyScalar(35);e.body.setLinvel(clamp(v,12),true);e.body.setAngvel(clamp(angularVelocity(cur,desired,1/32),30),true);}
function controllerPose(h){return [h.grip.getWorldPosition(V()),h.grip.getWorldQuaternion(Q())];}
function xrGrab(h,source){if(!ready||!renderer.xr.isPresenting||h.held)return;const [p,q]=controllerPose(h);h.position.copy(p);h.rotation.copy(q);const near=nearPick(p);if(near){take(h,near,source);return;}const origin=h.target.getWorldPosition(V()),dir=V(0,0,-1).applyQuaternion(h.target.getWorldQuaternion(Q()));take(h,rayPick(origin,dir,2.5),source,true);}
function createControllers(){for(let i=0;i<2;i++){
 const target=renderer.xr.getController(i),grip=renderer.xr.getControllerGrip(i);rig.add(target,grip);
 const h={target,grip,held:null,source:null,input:null,position:V(),rotation:Q(),lastPos:V(),lastRot:Q(),vel:V(),omega:V(),sampled:false};holders.push(h);
 const shape=new THREE.Mesh(new THREE.CapsuleGeometry(.022,.075,4,8),new THREE.MeshStandardMaterial({color:i===0?0x49b8dc:0xe8ac65,roughness:.65}));shape.rotation.x=Math.PI/2;grip.add(shape);
 const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(),V(0,0,-1)]),new THREE.LineBasicMaterial({color:0xa3e8ff,transparent:true,opacity:.5}));line.scale.z=2.5;target.add(line);h.line=line;
 target.addEventListener('connected',ev=>{h.input=ev.data;h.sampled=false;});target.addEventListener('disconnected',()=>{release(h);h.input=null;h.sampled=false;});
 target.addEventListener('squeezestart',()=>xrGrab(h,'squeeze'));target.addEventListener('squeezeend',()=>{if(h.source==='squeeze')release(h);});target.addEventListener('selectstart',()=>{if(isExitTarget(target)){exitToAlienWorld();return;}if(!match?.select(h))xrGrab(h,'select')});target.addEventListener('selectend',()=>{if(h.source==='select')release(h);});
 }}
function desktopPose(dt){const p=camera.getWorldPosition(V()),q=camera.getWorldQuaternion(Q());sample(desktop,p,q,dt);}
function desktopToggle(){if(!ready||renderer.xr.isPresenting)return;if(desktop.held){release(desktop);return;}desktopPose(.016);const e=rayPick(desktop.position,V(0,0,-1).applyQuaternion(desktop.rotation),3.5);if(e){take(desktop,e,'desktop',true);desktop.offset.set(.15,-.15,-.85);}}
function gamepadAxes(h){const a=h?.input?.gamepad?.axes||[];return a.length>=4?[a[2]||0,a[3]||0]:[a[0]||0,a[1]||0];}
function headPose(){return renderer.xr.isPresenting?rig.localToWorld(xrHeadPos.clone()):camera.getWorldPosition(V());}
function headRotation(){return renderer.xr.isPresenting?rig.getWorldQuaternion(Q()).multiply(xrHeadQuat):camera.getWorldQuaternion(Q());}
function turnRig(angle){const head=headPose();rig.rotateY(angle);rig.updateMatrixWorld(true);const moved=headPose();rig.position.x+=head.x-moved.x;rig.position.z+=head.z-moved.z;rig.updateMatrixWorld(true);for(const h of holders)h.sampled=false;}
function moveInput(){let x=0,z=0;if(renderer.xr.isPresenting){const left=holders.find(h=>h.input?.handedness==='left'),right=holders.find(h=>h.input?.handedness==='right');[x,z]=gamepadAxes(left);const [turn]=gamepadAxes(right);if(Math.abs(turn)>.7&&!turnLatch){turnRig(-Math.sign(turn)*Math.PI/6);turnLatch=true;}if(Math.abs(turn)<.3)turnLatch=false;const reset=holders.some(h=>h.input?.gamepad?.buttons?.[5]?.pressed);if(reset&&!resetLatch)resetAll();resetLatch=reset;
 const dir=V(0,0,-1).applyQuaternion(headRotation());dir.y=0;dir.normalize();const side=dir.clone().cross(V(0,1,0));return clamp(side.multiplyScalar(Math.abs(x)>.16?x:0).addScaledVector(dir,Math.abs(z)>.16?-z:0),1).multiplyScalar(1.7);
 }x=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0);z=(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0);return clamp(V(x,0,z),1).applyAxisAngle(V(0,1,0),yaw).multiplyScalar(2.6);}
function locomote(dir){fall=Math.max(-5,fall-9.81*FIXED);const p=player.translation();let extra=V();if(renderer.xr.isPresenting){const head=headPose();extra.set(head.x-p.x,0,head.z-p.z);clamp(extra,.10);}const wanted=V(dir.x*FIXED+extra.x,fall*FIXED,dir.z*FIXED+extra.z);
 character.computeColliderMovement(playerCollider,wanted,undefined,GROUP_PLAYER);const m=character.computedMovement();player.setNextKinematicTranslation({x:p.x+m.x,y:p.y+m.y,z:p.z+m.z});if(character.computedGrounded()&&fall<0)fall=0;
 rig.position.x+=m.x-extra.x;rig.position.y+=m.y;rig.position.z+=m.z-extra.z;rig.updateMatrixWorld(true);
}
function frame(ms,xrFrame){if(xrFrame&&renderer.xr.isPresenting){const ref=renderer.xr.getReferenceSpace();const pose=ref&&xrFrame.getViewerPose(ref);if(pose){const t=pose.transform;xrHeadPos.set(t.position.x,t.position.y,t.position.z);xrHeadQuat.set(t.orientation.x,t.orientation.y,t.orientation.z,t.orientation.w);}}updateExitHover();const dt=lastTime?Math.min((ms-lastTime)/1000,.05):1/90;lastTime=ms;if(ready){const dir=moveInput();rig.updateMatrixWorld(true);if(renderer.xr.isPresenting){for(const h of holders){if(!h.input)continue;const [p,q]=controllerPose(h);sample(h,p,q,dt);h.line.visible=!h.held;h.line.scale.z=match?.playing?3.7:2.5;}}else desktopPose(dt);
 accum=Math.min(accum+dt,.075);let steps=0;while(accum>=FIXED&&steps++<9){locomote(dir);for(const h of holders){if(h.held){h.grip.getWorldPosition(h.position);h.grip.getWorldQuaternion(h.rotation);driveHeld(h);}}if(desktop.held){camera.getWorldPosition(desktop.position);camera.getWorldQuaternion(desktop.rotation);driveHeld(desktop);}world.step();accum-=FIXED;}
 match.update(dt);for(const e of entities){if(e.inactive||(!e.owner&&e.body.isSleeping()))continue;const p=e.body.translation();if(!finite(p)||p.y<-.20||p.y>3.25||p.x<-3.3||p.x>5.1||p.z<-6.7||p.z>2.5)resetProp(e);else sync(e);}
 }renderer.render(scene,camera);}
function seat(){
 const vr=renderer.xr.isPresenting;
 if(vr){
  const facing=V(0,0,-1).applyQuaternion(xrHeadQuat);
  rig.rotation.y=Math.atan2(facing.x,-facing.z);
 }else{yaw=0;pitch=-.29;camera.rotation.set(pitch,0,0)}
 rig.updateMatrixWorld(true);const eye=headPose();
 rig.position.x+=-.24385-eye.x;rig.position.z+=.885-eye.z;
 rig.updateMatrixWorld(true);player.setTranslation({x:-.24385,y:CENTER+.018,z:.885},true);
 for(const h of holders)h.sampled=false;
}
renderer.xr.addEventListener('sessionstart',()=>{release(desktop);document.body.classList.add('in-vr');exitPanel.visible=true;rig.rotation.set(0,0,0);xrHeadPos.set(0,0,0);xrHeadQuat.identity();camera.position.set(0,0,0);camera.rotation.set(0,0,0);camera.updateMatrixWorld(true);for(const h of holders)h.sampled=false;});
renderer.xr.addEventListener('sessionend',()=>{document.body.classList.remove('in-vr');exitPanel.visible=false;for(const h of holders)release(h);yaw=rig.rotation.y;rig.rotation.set(0,0,0);camera.position.set(0,EYE,0);camera.rotation.set(0,yaw,0);});
let pointer=false,lastX=0,lastY=0,downX=0,downY=0;renderer.domElement.addEventListener('pointerdown',e=>{if(renderer.xr.isPresenting||match?.click(e))return;pointer=true;lastX=downX=e.clientX;lastY=downY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);});renderer.domElement.addEventListener('pointermove',e=>{if(match?.playing&&desktop.held?.frame)match.cursor(e);if(!pointer||renderer.xr.isPresenting)return;yaw-=(e.clientX-lastX)*.003;pitch=THREE.MathUtils.clamp(pitch-(e.clientY-lastY)*.003,-1.35,1.35);camera.rotation.set(pitch,yaw,0);lastX=e.clientX;lastY=e.clientY;});renderer.domElement.addEventListener('pointerup',e=>{if(!pointer)return;pointer=false;if(Math.hypot(e.clientX-downX,e.clientY-downY)<8)desktopToggle();});renderer.domElement.addEventListener('pointercancel',()=>pointer=false);
window.addEventListener('keydown',e=>{if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyE','KeyF','KeyR'].includes(e.code))e.preventDefault();keys.add(e.code);if(e.repeat)return;if(e.code==='KeyE')desktopToggle();if(e.code==='KeyF')release(desktop,true);if(e.code==='KeyR')resetAll();});window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>keys.clear());document.querySelectorAll('[data-key]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.key);});for(const t of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(t,()=>keys.delete(b.dataset.key));});document.querySelector('#grab').onclick=desktopToggle;document.querySelector('#throw').onclick=()=>release(desktop,true);document.querySelector('#reset').onclick=resetAll;
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
try{await RAPIER.init();world=new RAPIER.World({x:0,y:-9.81,z:0});world.timestep=FIXED;const ip=world.integrationParameters;if('maxCcdSubsteps' in world)world.maxCcdSubsteps=4;else if(ip&&'maxCcdSubsteps' in ip)ip.maxCcdSubsteps=4;if('numSolverIterations' in world)world.numSolverIterations=8;else if(ip&&'numSolverIterations' in ip)ip.numSolverIterations=8;
 status.textContent='Loading original clubhouse…';const [avatar,gltf]=await Promise.all([new GLTFLoader().loadAsync('./assets/player.glb'),new GLTFLoader().loadAsync('./assets/clubhouse.glb',e=>{if(e.total)status.textContent=`Loading clubhouse ${Math.round(100*e.loaded/e.total)}%`;})]);root=gltf.scene;scene.add(root);root.updateMatrixWorld(true);root.traverse(o=>{if(/^(UCX_|RecastNavMesh)/i.test(o.name))o.visible=false;});buildStatic();loadProps();createPlayer();createControllers();match=setup({scene,model:avatar.scene,holders,desktop,entities,renderer,world,RAPIER,seat,take,release,excluded});ready=true;document.querySelector('#reset').disabled=false;document.body.appendChild(VRButton.createButton(renderer));renderer.setAnimationLoop(frame);
}catch(e){fail(e);}
