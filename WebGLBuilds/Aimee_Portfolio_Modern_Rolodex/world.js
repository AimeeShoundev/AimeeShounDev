import * as THREE from './vendor/three.module.js';
import {createGardenInteractions} from './garden-interactions.js?v=garden-1';
import {createRoamer} from './animal-roaming.js?v=random-roaming-1';
const host=document.getElementById('portfolioWorld'),status=document.getElementById('worldStatus');
try {
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'low-power'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;host.append(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color('#9ed9ee');scene.fog=new THREE.Fog('#b8e0eb',60,135);
scene.add(new THREE.HemisphereLight(0xe7f8ff,0x555234,2.4));const sun=new THREE.DirectionalLight(0xffe1ac,2.3);sun.position.set(30,50,15);scene.add(sun);
const camera=new THREE.PerspectiveCamera(68,innerWidth/innerHeight,.1,250);camera.rotation.order='YXZ';camera.position.set(7,3,-3);
const keys=new Set(),keyExpiry=new Map(),touchKeys=new Set();let active=true,yaw=0,pitch=-.08,last=performance.now(),ready=false,mixer=null,garden=null;
const panel=document.getElementById('worldControls');
const animals=[],terrain=[],obstacles=[],groundCache=new Map(),ray=new THREE.Raycaster(),bounds=new THREE.Box3();
const down=new THREE.Vector3(0,-1,0),origin=new THREE.Vector3();
function typing(e){return e.target.closest?.('input,textarea,select,[contenteditable="true"],[role="tab"]');}

const movementCodes=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyQ','KeyE'];
function stopMovement(){keys.clear();keyExpiry.clear();touchKeys.clear();}
function blocked(){return document.hidden||!document.hasFocus()||Boolean(document.querySelector('dialog[open]'))||document.activeElement?.matches('input,textarea,select,[contenteditable="true"],iframe');}
window.addEventListener('keydown',e=>{
 if(e.code==='Escape'){stopMovement();return;}
 if(typing(e)||blocked()||e.ctrlKey||e.metaKey||e.altKey){stopMovement();return;}
 if(movementCodes.includes(e.code)){
  keys.add(e.code);keyExpiry.set(e.code,performance.now()+(e.repeat?350:900));e.preventDefault();
 }
},true);
window.addEventListener('keyup',e=>{keys.delete(e.code);keyExpiry.delete(e.code);},true);
window.addEventListener('blur',stopMovement);
document.addEventListener('portfolio-mode-change',stopMovement);
window.addEventListener('pagehide',stopMovement);
document.addEventListener('visibilitychange',()=>{stopMovement();last=performance.now();});
document.addEventListener('focusin',stopMovement,true);
document.addEventListener('pointerdown',e=>{if(!e.target.closest('[data-world-key]'))stopMovement();},true);
for(const event of ['pointerup','pointercancel','touchend','touchcancel'])window.addEventListener(event,()=>{for(const key of touchKeys)keys.delete(key);touchKeys.clear();},true);
new MutationObserver(()=>{if(document.querySelector('dialog[open]'))stopMovement();}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
for(const btn of panel.querySelectorAll('[data-world-key]')){
 const key=btn.dataset.worldKey;
 btn.addEventListener('pointerdown',e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);keys.add(key);touchKeys.add(key);});
 for(const evt of ['pointerup','pointercancel','lostpointercapture'])btn.addEventListener(evt,()=>{keys.delete(key);touchKeys.delete(key);});
}


function groundAt(x,z){
 const key=Math.round(x*4)+','+Math.round(z*4);if(groundCache.has(key))return groundCache.get(key);
 const nearby=terrain.filter(item=>x>=item.box.min.x-.1&&x<=item.box.max.x+.1&&z>=item.box.min.z-.1&&z<=item.box.max.z+.1).map(item=>item.mesh);
 ray.set(origin.set(x,bounds.max.y+10,z),down);ray.near=0;ray.far=bounds.max.y-bounds.min.y+30;
 const hits=ray.intersectObjects(nearby,false),value=hits.length?hits[0].point.y:null;
 if(groundCache.size>8000)groundCache.clear();groundCache.set(key,value);return value;
}
function canMove(x,z){
 if(!ready||x<bounds.min.x+.5||x>bounds.max.x-.5||z<bounds.min.z+.5||z>bounds.max.z-.5)return false;
 const floor=groundAt(x,z),current=groundAt(camera.position.x,camera.position.z);
 if(floor===null||current===null||Math.abs(floor-current)>1.05)return false;
 const dx=x-camera.position.x,dz=z-camera.position.z,len=Math.hypot(dx,dz);if(len<.0001)return true;
 const direction=new THREE.Vector3(dx/len,0,dz/len),nearby=obstacles.filter(item=>x>item.box.min.x-.5&&x<item.box.max.x+.5&&z>item.box.min.z-.5&&z<item.box.max.z+.5).map(item=>item.mesh);
 for(const level of [.65,1.35]){ray.set(origin.set(camera.position.x,current+level,camera.position.z),direction);ray.near=0;ray.far=len+.3;if(ray.intersectObjects(nearby,false).length)return false;}
 return true;
}
// Keep edited model placement/materials; replace only animal travel animation.
function initAnimals(root){
 const nodes=[];
 root.traverse(node=>{if(/^Animal_\d+_(?!.*_Body$)/i.test(node.name)&&!node.isMesh)nodes.push(node);});
 for(const node of nodes){
  // Root-parent coordinates are used consistently by the imported world.
  const box=new THREE.Box3().setFromObject(node),size=box.getSize(new THREE.Vector3());
  const floor=groundAt(node.position.x,node.position.z);
  if(floor===null)continue;
  const flying=/Owl|Bee/i.test(node.name),aquatic=/Fish|Octopus|Crab/i.test(node.name);
  const clearance=Math.max(.18,Math.min(.65,Math.min(size.x,size.z)*.28));
  const animal={node,baseY:node.position.y,homeFloor:floor,flying,aquatic,
   radius:clearance,height:Math.max(.35,Math.min(size.y*.55,1.6)),
   offset:node.position.y-box.min.y,phase:Math.random()*Math.PI*2};
  const canStep=(fx,fz,x,z)=>{
   if(x<bounds.min.x+1||x>bounds.max.x-1||z<bounds.min.z+1||z>bounds.max.z-1)return false;
   const next=groundAt(x,z),previous=groundAt(fx,fz);
   if(next===null||previous===null)return false;
   if(!flying&&Math.abs(next-previous)>.3)return false;
   if(aquatic&&Math.abs(next-animal.homeFloor)>.15)return false;
   for(const other of animals){
    if(other===animal||other.flying!==flying)continue;
    const separation=clearance+other.radius+.2;
    const d=Math.hypot(x-other.node.position.x,z-other.node.position.z);
    // Allow initially overlapping animals to separate.
    if(d<separation&&d<Math.hypot(fx-other.node.position.x,fz-other.node.position.z))return false;
   }
   const dx=x-fx,dz=z-fz,len=Math.hypot(dx,dz);if(len<.00001)return true;
   const direction=new THREE.Vector3(dx/len,0,dz/len);
   const y=flying?Math.max(animal.baseY,next+1.8):next+animal.height;
   const nearby=obstacles.filter(item=>x>item.box.min.x-clearance&&x<item.box.max.x+clearance&&z>item.box.min.z-clearance&&z<item.box.max.z+clearance&&y>=item.box.min.y&&y<=item.box.max.y).map(item=>item.mesh);
   // Three probes give bodies clearance around trunks and rocks.
   for(const side of [-clearance,0,clearance]){
    ray.set(origin.set(fx+direction.z*side,y,fz-direction.x*side),direction);ray.near=0;ray.far=len+clearance;
    if(ray.intersectObjects(nearby,false).length)return false;
   }
   return true;
  };
  animal.brain=createRoamer({x:node.position.x,z:node.position.z,yaw:node.rotation.y,
   radius:aquatic?2.2:flying?9:10+Math.random()*6,
   speed:/Snail|Turtle/i.test(node.name)?.22:flying?1.1:.45+Math.random()*.45,canStep});
  animals.push(animal);
 }
}
function updateAnimals(dt){
 for(const animal of animals){
  const petting=garden&&(animal.petUntil||0)>garden.time;
  const r=petting?animal.brain:animal.brain.update(dt),node=animal.node;
  if(petting){r.moving=false;const delta=Math.atan2(Math.sin(animal.petYaw-r.yaw),Math.cos(animal.petYaw-r.yaw));r.yaw+=Math.max(-dt*3,Math.min(dt*3,delta));}
  node.position.x=r.x;node.position.z=r.z;node.rotation.y=r.yaw;
  const floor=groundAt(r.x,r.z);
  if(floor!==null){
   const target=animal.flying?Math.max(animal.baseY,floor+1.8):animal.aquatic?animal.baseY:floor+animal.offset;
   node.position.y+=(target-node.position.y)*Math.min(dt*10,1);
  }
  // The imported animals have merged bodies, so use a subtle walk sway.
  // It settles to rest during idle; butterflies retain their original wing clips.
  if(r.moving)animal.phase+=dt*7;
  node.rotation.z+=( (r.moving?Math.sin(animal.phase)*.025:0)-node.rotation.z)*Math.min(dt*12,1);
 }
}
async function loadEditedWorld(){
 status.textContent='Loading your edited world…';
 try{
 const [{GLTFLoader},{gunzipSync},response]=await Promise.all([import('./vendor/GLTFLoader.js'),import('./vendor/fflate.module.js'),fetch('./assets/world/mincraftworld.glb.gz')]);
 if(!response.ok)throw Error('World file could not be downloaded ('+response.status+')');
 const packed=new Uint8Array(await response.arrayBuffer());
 const raw=packed[0]===0x67&&packed[1]===0x6c?packed:gunzipSync(packed);
 const gltf=await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'');
 const root=gltf.scene;root.name='Edited_Portfolio_World';root.updateMatrixWorld(true);
 const allStatic=[];
 root.traverse(node=>{
  if(node.isLight||node.isCamera)node.visible=false;
  if(!node.isMesh)return;
  if(!node.geometry.getAttribute('normal'))node.geometry.computeVertexNormals();
  let animated=false;for(let parent=node;parent;parent=parent.parent)if(/^(Animal_|Butterfly_)/i.test(parent.name)){animated=true;break;}
  if(animated)return;
  const box=new THREE.Box3().setFromObject(node),item={mesh:node,box};allStatic.push(item);
  if(/grass|sand|soil|terrain|ground|floor/i.test(node.name))terrain.push(item);
  else if(!/cloud/i.test(node.name)&&box.min.y<12)obstacles.push(item);
 });
 if(!terrain.length)terrain.push(...allStatic.filter(item=>item.box.min.y<6));
 if(!terrain.length)throw Error('No walkable terrain found in this model');
 terrain.forEach(item=>bounds.union(item.box));scene.add(root);root.updateMatrixWorld(true);
 initAnimals(root);
 if(gltf.animations.length){
  mixer=new THREE.AnimationMixer(root);
  gltf.animations.forEach(clip=>{
   const tracks=clip.tracks.filter(track=>!/^Animal_/i.test(track.name));
   if(tracks.length)mixer.clipAction(new THREE.AnimationClip(clip.name,clip.duration,tracks)).play();
  });
 }
 let floor=groundAt(7,-3);
 if(floor===null){const center=bounds.getCenter(new THREE.Vector3());camera.position.x=center.x;camera.position.z=center.z;floor=groundAt(center.x,center.z);}
 if(floor===null){const top=terrain[0].box.getCenter(new THREE.Vector3());camera.position.x=top.x;camera.position.z=top.z;floor=groundAt(top.x,top.z);}
 camera.position.y=(floor??bounds.min.y)+1.7;ready=true;
 garden=createGardenInteractions({scene,camera,host,panel,animals,terrain,obstacles,groundAt,root});
 status.textContent='Hold a key to wander. Release to stop.';
 }catch(error){console.error('Edited world load failed:',error);status.textContent='World did not load. Check that assets/world and vendor files were uploaded.';}
}
loadEditedWorld();
function frame(now){
 requestAnimationFrame(frame);const dt=Math.min((now-last)/1000,.04);last=now;
 if(!document.hidden){if(mixer)mixer.update(dt);if(ready)updateAnimals(dt);}
 for(const [key,expiry]of keyExpiry)if(now>expiry){keys.delete(key);keyExpiry.delete(key);}
 if(blocked()){stopMovement();renderer.render(scene,camera);return;}
 if(ready&&active&&keys.size>0){
  let forward=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
  let side=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
  yaw+=(Number(keys.has('KeyQ')||keys.has('ArrowLeft'))-Number(keys.has('KeyE')||keys.has('ArrowRight')))*dt*1.5;
  const len=Math.hypot(forward,side)||1;forward/=len;side/=len;
  const dx=(-Math.sin(yaw)*forward+Math.cos(yaw)*side)*dt*4,dz=(-Math.cos(yaw)*forward-Math.sin(yaw)*side)*dt*4;
  if(canMove(camera.position.x+dx,camera.position.z))camera.position.x+=dx;
  if(canMove(camera.position.x,camera.position.z+dz))camera.position.z+=dz;
  const floor=groundAt(camera.position.x,camera.position.z);if(floor!==null)camera.position.y+=(floor+1.7-camera.position.y)*Math.min(dt*12,1);
 }
 camera.rotation.set(pitch,yaw,0);scene.updateMatrixWorld(true);if(garden&&!document.hidden)garden.update(dt);renderer.render(scene,camera);
}
requestAnimationFrame(frame);
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
}catch(error){console.error(error);host.hidden=true;status.textContent='3D background is unavailable on this device.';}
