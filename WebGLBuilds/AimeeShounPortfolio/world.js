import * as THREE from './vendor/three.module.js';
const host=document.getElementById('portfolioWorld'),status=document.getElementById('worldStatus');
try {
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'low-power'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;host.append(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color('#9ed9ee');scene.fog=new THREE.Fog('#b8e0eb',60,135);
scene.add(new THREE.HemisphereLight(0xe7f8ff,0x555234,2.4));const sun=new THREE.DirectionalLight(0xffe1ac,2.3);sun.position.set(30,50,15);scene.add(sun);
const camera=new THREE.PerspectiveCamera(68,innerWidth/innerHeight,.1,250);camera.rotation.order='YXZ';camera.position.set(7,3,-3);
const keys=new Set(),keyExpiry=new Map(),touchKeys=new Set();let active=true,yaw=0,pitch=-.08,last=performance.now(),ready=false,mixer=null;
const panel=document.getElementById('worldControls');
const terrain=[],obstacles=[],groundCache=new Map(),ray=new THREE.Raycaster(),bounds=new THREE.Box3();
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
 if(gltf.animations.length){mixer=new THREE.AnimationMixer(root);gltf.animations.forEach(clip=>mixer.clipAction(clip).play());}
 let floor=groundAt(7,-3);
 if(floor===null){const center=bounds.getCenter(new THREE.Vector3());camera.position.x=center.x;camera.position.z=center.z;floor=groundAt(center.x,center.z);}
 if(floor===null){const top=terrain[0].box.getCenter(new THREE.Vector3());camera.position.x=top.x;camera.position.z=top.z;floor=groundAt(top.x,top.z);}
 camera.position.y=(floor??bounds.min.y)+1.7;ready=true;
 status.textContent='Hold a key to wander. Release to stop.';
 }catch(error){console.error('Edited world load failed:',error);status.textContent='World did not load. Check that assets/world and vendor files were uploaded.';}
}
loadEditedWorld();
function frame(now){
 requestAnimationFrame(frame);const dt=Math.min((now-last)/1000,.04);last=now;
 if(!document.hidden&&mixer)mixer.update(dt);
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
 camera.rotation.set(pitch,yaw,0);renderer.render(scene,camera);
}
requestAnimationFrame(frame);
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
}catch(error){console.error(error);host.hidden=true;status.textContent='3D background is unavailable on this device.';}
