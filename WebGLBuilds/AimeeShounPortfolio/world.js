import * as THREE from './vendor/three.module.js';
const host=document.getElementById('portfolioWorld'),status=document.getElementById('worldStatus');
try {
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;host.append(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color('#9ed9ee');scene.fog=new THREE.Fog('#b8e0eb',60,135);
scene.add(new THREE.HemisphereLight(0xe7f8ff,0x555234,2.4));const sun=new THREE.DirectionalLight(0xffe1ac,2.3);sun.position.set(30,50,15);scene.add(sun);
const camera=new THREE.PerspectiveCamera(68,innerWidth/innerHeight,.1,150);camera.rotation.order='YXZ';
const geo=new THREE.BoxGeometry(1,1,1),dummy=new THREE.Object3D();let seed=4971;function rnd(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
function height(x,z){if(Math.abs(x)<3)return 1;return Math.max(0,Math.floor(2+Math.sin(x*.13)*1.5+Math.sin(z*.11)*1.4+Math.cos((x+z)*.08)));}
const flowerSites=[];
const groups={grass:[],soil:[],wood:[],leaves:[],stone:[],sand:[],flowers:[]};const trees=[];
for(let x=-48;x<48;x++)for(let z=-48;z<48;z++){
 const h=height(x,z),path=Math.abs(x)<2;
 groups[path?'sand':'grass'].push([x,h-.5,z,1,1,1]);groups.soil.push([x,h-2,z,1,2,1]);
 if(!path&&h>0&&rnd()<.014&&Math.hypot(x,z)>8){const tall=3+Math.floor(rnd()*2);trees.push([x,z]);groups.wood.push([x,h+tall/2,z,.65,tall,.65]);for(let ly=0;ly<3;ly++)for(let dx=-2+ly%2;dx<=2-ly%2;dx++)for(let dz=-2+ly%2;dz<=2-ly%2;dz++)if(Math.abs(dx)+Math.abs(dz)<5-ly)groups.leaves.push([x+dx,h+tall+ly-.5,z+dz,1,1,1]);}
 if(!path&&rnd()<.012)flowerSites.push([x,h,z]);
}
const colors={grass:0x6fa650,soil:0x896542,wood:0x735039,leaves:0x428855,stone:0x8a9292,sand:0xc9b983,flowers:0xefb348};
for(const [kind,blocks]of Object.entries(groups)){if(!blocks.length)continue;const mesh=new THREE.InstancedMesh(geo,new THREE.MeshLambertMaterial({color:colors[kind]}),blocks.length);blocks.forEach((b,i)=>{dummy.position.set(b[0],b[1],b[2]);dummy.scale.set(b[3],b[4],b[5]);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new THREE.Color(colors[kind]).multiplyScalar(.88+rnd()*.24));});scene.add(mesh);}
// Small voxel flowers replace the former orange marker blocks.
const flowerPieces=[],flowerPalette=[0xf39ac4,0xb695ed,0xf8f2dc,0xef6c62,0x7dbdef];
for(const [x,h,z] of flowerSites){
 const color=flowerPalette[Math.floor(rnd()*flowerPalette.length)],top=h+.52;
 flowerPieces.push([x,h+.23,z,.065,.46,.065,0x397a3a]);
 flowerPieces.push([x+.13,h+.18,z,.22,.06,.12,0x4d9747]);
 for(const [dx,dz] of [[.19,0],[-.19,0],[0,.19],[0,-.19]])flowerPieces.push([x+dx,top,z+dz,.23,.12,.23,color]);
 flowerPieces.push([x,top+.025,z,.16,.15,.16,0xf7d568]);
}
const flowerMesh=new THREE.InstancedMesh(geo,new THREE.MeshLambertMaterial({color:0xffffff}),flowerPieces.length);
flowerPieces.forEach((p,i)=>{dummy.position.set(p[0],p[1],p[2]);dummy.scale.set(p[3],p[4],p[5]);dummy.updateMatrix();flowerMesh.setMatrixAt(i,dummy.matrix);flowerMesh.setColorAt(i,new THREE.Color(p[6]));});scene.add(flowerMesh);

// A block-built stone arch frames the main walking path.
const archMat=new THREE.MeshLambertMaterial({color:0x9aaba8});for(const x of [-3,3])for(let y=1;y<7;y++){const b=new THREE.Mesh(geo,archMat);b.position.set(x,y, -15);scene.add(b);}for(let x=-3;x<=3;x++){const b=new THREE.Mesh(geo,archMat);b.position.set(x,7,-15);scene.add(b);}
const cloudMat=new THREE.MeshBasicMaterial({color:0xffffff});for(let i=0;i<18;i++){const c=new THREE.Mesh(new THREE.BoxGeometry(7+rnd()*8,1.5,3+rnd()*4),cloudMat);c.position.set(rnd()*100-50,19+rnd()*8,rnd()*100-50);scene.add(c);}
const keys=new Set(), keyExpiry=new Map(), touchKeys=new Set();let active=true,yaw=0,pitch=-.08,last=performance.now(),targetY=3;camera.position.set(7,height(7,-3)+1.7,-3);targetY=camera.position.y;

// Lightweight animated butterflies: shared wing geometry and varied flight targets.
const butterflyWingShape=new THREE.Shape();
butterflyWingShape.moveTo(0,0);
butterflyWingShape.bezierCurveTo(.18,-.13,.48,-.43,.53,-.19);
butterflyWingShape.bezierCurveTo(.62,.06,.32,.17,.12,.12);
butterflyWingShape.bezierCurveTo(.43,.17,.46,.44,.27,.43);
butterflyWingShape.bezierCurveTo(.10,.46,.03,.20,0,0);
const butterflyWingGeometry=new THREE.ShapeGeometry(butterflyWingShape);
const butterflyBodyGeometry=new THREE.CylinderGeometry(.025,.035,.48,6);
const butterflyBodyMaterial=new THREE.MeshLambertMaterial({color:0x292b26});
const butterflySpotGeometry=new THREE.CircleGeometry(.055,10);
const butterflySpotMaterial=new THREE.MeshBasicMaterial({color:0xfff7db,side:THREE.DoubleSide});
const butterflyColors=[0xf4a746,0x66c6ec,0xe899c6,0xbca0f2,0xffdf76,0xf57c64];
const butterflies=[];
function chooseButterflyTarget(b){
 const angle=rnd()*Math.PI*2, radius=2+rnd()*6;
 const x=THREE.MathUtils.clamp(b.homeX+Math.cos(angle)*radius,-40,40);
 const z=THREE.MathUtils.clamp(b.homeZ+Math.sin(angle)*radius,-40,40);
 b.target.set(x,height(Math.round(x),Math.round(z))+1.5+rnd()*3.5,z);
 b.nextTarget=3+rnd()*6;
}
for(let i=0;i<20;i++){
 const group=new THREE.Group();
 const wingMaterial=new THREE.MeshLambertMaterial({color:butterflyColors[i%butterflyColors.length],side:THREE.DoubleSide});
 const hinges=[];
 for(const side of [-1,1]){
  const hinge=new THREE.Group();
  const wing=new THREE.Mesh(butterflyWingGeometry,wingMaterial);
  wing.rotation.x=-Math.PI/2;wing.scale.x=side;hinge.add(wing);
  for(const [x,z,size] of [[.33,-.14,1],[.22,.27,.7]]){
   const spot=new THREE.Mesh(butterflySpotGeometry,butterflySpotMaterial);
   spot.rotation.x=-Math.PI/2;spot.position.set(side*x,.008,z);spot.scale.setScalar(size);hinge.add(spot);
  }
  group.add(hinge);hinges.push({hinge,side});
 }
 const body=new THREE.Mesh(butterflyBodyGeometry,butterflyBodyMaterial);body.rotation.x=Math.PI/2;group.add(body);
 group.scale.setScalar(.55+rnd()*.4);
 const x=-36+(i%5)*18+(rnd()-.5)*5,z=-33+Math.floor(i/5)*22+(rnd()-.5)*5;
 group.position.set(x,height(Math.round(x),Math.round(z))+2+rnd()*3,z);
 scene.add(group);
 const b={homeX:x,homeZ:z,group,hinges,target:new THREE.Vector3(),nextTarget:0,phase:rnd()*Math.PI*2,speed:1.2+rnd()*1.5,baseY:group.position.y};
 chooseButterflyTarget(b);butterflies.push(b);
}
const butterflyReducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function updateButterflies(dt,time){
 for(const b of butterflies){
  b.nextTarget-=dt;
  if(b.nextTarget<=0||b.group.position.distanceTo(b.target)<1)chooseButterflyTarget(b);
  const direction=b.target.clone().sub(b.group.position),distance=direction.length();
  if(distance>.05){direction.normalize();b.group.position.addScaledVector(direction,Math.min(distance,b.speed*dt*(butterflyReducedMotion?.4:1)));const heading=Math.atan2(direction.x,direction.z);b.group.rotation.y+=Math.atan2(Math.sin(heading-b.group.rotation.y),Math.cos(heading-b.group.rotation.y))*Math.min(dt*3,1);}
  b.group.rotation.z=Math.sin(time*1.4+b.phase)*.12;
  const flap=.25+Math.sin(time*(butterflyReducedMotion?5:16)+b.phase)*.9;
  for(const wing of b.hinges)wing.hinge.rotation.z=wing.side*flap;
 }
}

// Animals load independently so a model error cannot interrupt the world.
const worldAnimals=[];
const animalPonds=[{x:-15,z:17},{x:25,z:-24}];
for(const pond of animalPonds){
 pond.y=0;for(let x=-4;x<=4;x++)for(let z=-4;z<=4;z++)pond.y=Math.max(pond.y,height(pond.x+x,pond.z+z));pond.y+=.14;
 const rim=new THREE.Mesh(new THREE.BoxGeometry(9,.25,8),new THREE.MeshLambertMaterial({color:0x9b9274}));rim.position.set(pond.x,pond.y-.08,pond.z);scene.add(rim);
 const water=new THREE.Mesh(new THREE.BoxGeometry(8,.14,7),new THREE.MeshPhongMaterial({color:0x349fc1,transparent:true,opacity:.7,shininess:75}));water.position.set(pond.x,pond.y+.06,pond.z);scene.add(water);
}
function animalTarget(a){a.timer=3+rnd()*6;if(a.aquatic){const angle=rnd()*Math.PI*2;a.target.set(a.pond.x+Math.cos(angle)*2.5,a.pond.y+.3,a.pond.z+Math.sin(angle)*2);return;}for(let attempt=0;attempt<16;attempt++){const x=THREE.MathUtils.clamp(a.homeX+(rnd()-.5)*14,-41,41),z=THREE.MathUtils.clamp(a.homeZ+(rnd()-.5)*14,-41,41);if(trees.some(t=>Math.hypot(t[0]-x,t[1]-z)<1.5)||animalPonds.some(p=>Math.abs(p.x-x)<5&&Math.abs(p.z-z)<5))continue;a.target.set(x,height(Math.round(x),Math.round(z)),z);return;}a.target.copy(a.group.position);}
function updateWorldAnimals(dt,time){for(const a of worldAnimals){
 if(a.pause>0){a.pause-=dt;if(a.pause<=0)animalTarget(a);a.model.rotation.z=Math.sin(time+a.phase)*.012;continue;}
 a.timer-=dt;
 const dx=a.target.x-a.group.position.x,dz=a.target.z-a.group.position.z,dist=Math.hypot(dx,dz);
 if(a.timer<=0||dist<.5){a.pause=1.5+rnd()*3.5;continue;}
 const yaw=Math.atan2(dx,dz),difference=Math.atan2(Math.sin(yaw-a.group.rotation.y),Math.cos(yaw-a.group.rotation.y));
 const turn=Math.sign(difference)*Math.min(Math.abs(difference),dt*2.8);
 a.group.rotation.y+=turn;
 // Turn first so the model never slides sideways or walks backwards.
 const moving=Math.abs(difference-turn)<.12;
 if(moving){const step=Math.min(dist,a.speed*dt),x=a.group.position.x+dx/dist*step,z=a.group.position.z+dz/dist*step;
 const oldH=height(Math.round(a.group.position.x),Math.round(a.group.position.z)),newH=height(Math.round(x),Math.round(z));
 if(!a.aquatic&&!a.flying&&(Math.abs(newH-oldH)>1||trees.some(t=>Math.hypot(t[0]-x,t[1]-z)<.9))){a.pause=.8+rnd();continue;}
 a.group.position.x=x;a.group.position.z=z;
 }
 const gait=time*a.speed*6+a.phase;let ground=height(Math.round(a.group.position.x),Math.round(a.group.position.z));
 if(a.aquatic)ground=a.pond.y+.23;else if(a.flying)ground+=3+Math.sin(time*.8+a.phase)*.5;
 const bob=a.hopping&&moving?Math.max(0,Math.sin(gait))*.35:Math.abs(Math.sin(gait))*(moving?.045:0);
 a.group.position.y+=(ground+bob-a.group.position.y)*Math.min(dt*10,1);
 a.model.rotation.z=moving?Math.sin(gait)*.055:Math.sin(time+a.phase)*.012;
 a.model.rotation.x=a.aquatic?Math.sin(time*2+a.phase)*.045:0;
}}
async function loadWorldAnimals(){
 try{
 const {GLTFLoader}=await import('./vendor/GLTFLoader.js');
 const gltf=await new GLTFLoader().loadAsync('./assets/world/voxel-animals.glb');gltf.scene.updateMatrixWorld(true);
 const meshes=[];gltf.scene.traverse(n=>{if(n.isMesh)meshes.push(n);});
 const waterNames=/fish|octopus|crab/i;
 for(let i=0;i<meshes.length;i++){
 const source=meshes[i],name=source.name,geometry=source.geometry.clone();geometry.applyMatrix4(source.matrixWorld);geometry.computeBoundingBox();const box=geometry.boundingBox,size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
 geometry.translate(-center.x,-box.min.y,-center.z);
 const aquatic=waterNames.test(name),flying=/bee|owl/i.test(name),hopping=/rabbit|frog/i.test(name);
 const desired=/giraffe/i.test(name)?2.8:/hippo|bear|bull|camel|llama|zebra/i.test(name)?1.6:/mouse|rodent|snail|bee/i.test(name)?.45:1;
 const factor=desired/Math.max(size.y,.01);geometry.scale(factor,factor,factor);
 geometry.rotateY(-Math.PI/2); // Authored animals face +X; align their front with local +Z.
 // The GLB has vertex colors but no authored materials. Use a bright,
 // non-metallic surface so the animals retain their colorful voxel palette.
 // Normalize the GLB's packed RGBA vertex colors into explicit float RGB.
 // An unlit material preserves their colors even when normals are absent.
 const sourceColors=geometry.getAttribute('color');
 const vividColors=new Float32Array(geometry.getAttribute('position').count*3);
 const color=new THREE.Color(),hsl={};
 for(let v=0;v<geometry.getAttribute('position').count;v++){
  if(sourceColors)color.setRGB(sourceColors.getX(v),sourceColors.getY(v),sourceColors.getZ(v));
  else color.setHex(0xe5a35d);
  color.getHSL(hsl);
  if(hsl.l>.045)color.setHSL(hsl.h,Math.min(1,hsl.s*1.12),Math.min(.92,Math.max(.24,hsl.l*1.12+.035)));
  vividColors[v*3]=color.r;vividColors[v*3+1]=color.g;vividColors[v*3+2]=color.b;
 }
 geometry.setAttribute('color',new THREE.Float32BufferAttribute(vividColors,3));
 if(!geometry.getAttribute('normal'))geometry.computeVertexNormals();
 const animalMaterial=new THREE.MeshBasicMaterial({color:0xffffff,vertexColors:true,toneMapped:false});
 const model=new THREE.Mesh(geometry,animalMaterial),group=new THREE.Group();group.add(model);
 // Cover the terrain with separate home areas, including animals near the arrival path.
 let x=-33+(i%6)*13+(rnd()-.5)*4,z=-30+Math.floor(i/6)*13+(rnd()-.5)*4;
 if(i<3){x=[-5,5,-7][i];z=[4,-2,-8][i];}
 const pond=animalPonds[i%animalPonds.length];if(aquatic){x=pond.x+(rnd()-.5)*4;z=pond.z+(rnd()-.5)*3;}
 group.position.set(x,aquatic?pond.y+.23:height(Math.round(x),Math.round(z))+(flying?3:0),z);scene.add(group);
 const a={name,group,model,homeX:x,homeZ:z,aquatic,flying,hopping,pond,target:new THREE.Vector3(),timer:0,pause:rnd()*2,phase:rnd()*7,speed:/snail|turtle/i.test(name)?.18:aquatic?.55:.45+rnd()*.55};animalTarget(a);worldAnimals.push(a);
 }
 }catch(error){console.warn('Animal models could not load. The portfolio world is still available.',error);}
}
loadWorldAnimals();

const panel=document.getElementById('worldControls');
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

function canMove(x,z){return Math.abs(x)<45&&Math.abs(z)<45&&Math.abs(height(Math.round(x),Math.round(z))-height(Math.round(camera.position.x),Math.round(camera.position.z)))<=1&&!trees.some(t=>Math.abs(t[0]-x)<.7&&Math.abs(t[1]-z)<.7);}
function frame(now){requestAnimationFrame(frame);const dt=Math.min((now-last)/1000,.04);last=now;if(!document.hidden){updateButterflies(dt,now/1000);updateWorldAnimals(dt,now/1000);}for(const [key,expiry] of keyExpiry)if(now>expiry){keys.delete(key);keyExpiry.delete(key);}
if(blocked()){stopMovement();renderer.render(scene,camera);return;}
 if(active&&keys.size>0){let forward=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));let side=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));yaw+=(Number(keys.has('KeyQ')||keys.has('ArrowLeft'))-Number(keys.has('KeyE')||keys.has('ArrowRight')))*dt*1.5;const len=Math.hypot(forward,side)||1;forward/=len;side/=len;const dx=(-Math.sin(yaw)*forward+Math.cos(yaw)*side)*dt*4,dz=(-Math.cos(yaw)*forward-Math.sin(yaw)*side)*dt*4;if(canMove(camera.position.x+dx,camera.position.z))camera.position.x+=dx;if(canMove(camera.position.x,camera.position.z+dz))camera.position.z+=dz;targetY=height(Math.round(camera.position.x),Math.round(camera.position.z))+1.7;camera.position.y+=(targetY-camera.position.y)*Math.min(dt*12,1);}
 camera.rotation.set(pitch,yaw,0);renderer.render(scene,camera);
}
requestAnimationFrame(frame);status.textContent='Hold a key to wander. Release to stop.';window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
}catch(error){host.hidden=true;status.textContent='3D background unavailable on this device.';}
