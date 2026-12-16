import {passage,curtain} from './portal-travel.js?v=6'
import {batch} from './batches.js'
import {forestWalkers} from './forest-walkers.js?v=6';
let visitors;
import {createVisits} from './butterfly-visits.js';
const visits=createVisits();
import {createTeleport} from './teleport.js?v=1';
const teleport=createTeleport();

import {createPlay} from './play.js?v=6';
import {createTreasureSystem} from './treasure.js?v=6';
import * as THREE from './vendor/three.module.js';


import {createProjectSigns} from './project-signs.js?v=fast17';

function createGardenInteractions({renderer,scene,camera,host,panel,animals,terrain,obstacles,groundAt,root}) {
 let time=0,still=0,nextVisit=7+Math.random()*5,visitor=null;
 const lastPosition=camera.position.clone(),lastQuaternion=camera.quaternion.clone();
 const ray=new THREE.Raycaster(),pointer=new THREE.Vector2(),hearts=[],butterflies=[];
 root.traverse(node=>{if(/^Butterfly_\d+$/i.test(node.name))butterflies.push(node)});
 const terrainMeshes=terrain.map(i=>i.mesh),staticMeshes=obstacles.map(i=>i.mesh);
 const heartShape=new THREE.Shape();heartShape.moveTo(0,-.45);heartShape.bezierCurveTo(-.9,.1,-.55,.85,0,.4);heartShape.bezierCurveTo(.55,.85,.9,.1,0,-.45);
 const heartGeometry=new THREE.ShapeGeometry(heartShape),heartMaterial=new THREE.MeshBasicMaterial({color:0xff6595,side:THREE.DoubleSide,transparent:true,depthWrite:false});
 function pet(animal){
  if((animal.petUntil||0)>time)return;
  animal.petUntil=time+2.8;animal.brain.state='idle';animal.brain.wait=3.5;animal.brain.target=null;animal.brain.moving=false;
  const desired=Math.atan2(camera.position.x-animal.node.position.x,camera.position.z-animal.node.position.z);
  animal.petYaw=desired;
  const box=new THREE.Box3().setFromObject(animal.node),top=box.max.y;
  for(let i=0;i<4;i++){
   const material=heartMaterial.clone(),mesh=new THREE.Mesh(heartGeometry,material);mesh.scale.setScalar(.18+Math.random()*.08);
   mesh.position.set(animal.node.position.x+(Math.random()-.5)*.6,top+.18-i*.12,animal.node.position.z);scene.add(mesh);hearts.push({mesh,born:time+i*.12});
  }
 }
 function click(event){
  if((document.body.classList.contains('ocean-active')||document.body.classList.contains('planet-active'))||!document.body.classList.contains('is-exploring')||event.target!==host.querySelector('canvas'))return;
  pointer.set(event.clientX/innerWidth*2-1,-event.clientY/innerHeight*2+1);ray.setFromCamera(pointer,camera);ray.near=0;ray.far=12;
  const animalHits=ray.intersectObjects(animals.map(a=>a.node),true);
  const terrainHits=ray.intersectObjects(terrainMeshes,false),obstacleHits=ray.intersectObjects(staticMeshes,false);
  const animalHit=animalHits[0];
  if(animalHit&&(!obstacleHits[0]||animalHit.distance<obstacleHits[0].distance)&&(!terrainHits[0]||animalHit.distance<terrainHits[0].distance)){
   const animal=animals.find(a=>{for(let n=animalHit.object;n;n=n.parent)if(n===a.node)return true;return false});
   if(animal && animalHit.distance<=4)pet(animal);
  }
 }
 host.addEventListener('click',click);
 function depart(){if(visitor&&visitor.state!=='leaving'){visitor.state='leaving';visitor.elapsed=0;still=0;nextVisit=12+Math.random()*12;}}
 document.addEventListener('portfolio-mode-change',depart);
 function update(dt){
  time+=dt;const exploring=document.body.classList.contains('is-exploring');
  const moved=lastPosition.distanceToSquared(camera.position)>.000001||1-Math.abs(lastQuaternion.dot(camera.quaternion))>.000001;
  lastPosition.copy(camera.position);lastQuaternion.copy(camera.quaternion);
  if(!exploring||moved){still=0;depart();}else still+=dt;
  if(!renderer.xr.isPresenting&&exploring&&!visitor&&still>nextVisit&&butterflies.length){
   const node=butterflies.reduce((a,b)=>a.position.distanceToSquared(camera.position)<b.position.distanceToSquared(camera.position)?a:b);
   const direction=camera.getWorldDirection(new THREE.Vector3());direction.y=0;direction.normalize();
   const target=camera.position.clone().addScaledVector(direction,1.3);target.x+=.45;
   const floor=groundAt(target.x,target.z);
   let clear=false;
   if(floor!==null){ray.set(new THREE.Vector3(target.x,floor+3,target.z),new THREE.Vector3(0,-1,0));ray.near=0;ray.far=2.8;clear=!ray.intersectObjects(staticMeshes,false).length;}
   if(floor!==null&&clear){target.y=floor+.18;visitor={node,position:node.position.clone(),target,state:'approaching',elapsed:0};}
   else{still=0;nextVisit=8;}
  }
  if(visitor){
   const v=visitor;v.elapsed+=dt;
   if(v.state==='approaching'){
    const delta=v.target.clone().sub(v.position),distance=delta.length();v.position.addScaledVector(delta.normalize(),Math.min(distance,dt*5));
    if(distance<.06){v.state='landed';v.elapsed=0;}
   }else if(v.state==='landed'){v.position.copy(v.target);if(v.elapsed>9)depart();}
   else{v.position.lerp(v.node.position,Math.min(1,dt*2));if(v.elapsed>3){visitor=null;}}
   if(visitor){v.node.position.copy(v.position);if(v.state==='landed'){v.node.rotation.set(0,Math.atan2(camera.position.x-v.position.x,camera.position.z-v.position.z),0);v.node.traverse(n=>{if(/_Wing_/.test(n.name)&&!n.isMesh)n.rotation.z=n.name.endsWith('0')?.25:-.25;});}}
  }
  for(let i=hearts.length-1;i>=0;i--){const h=hearts[i],age=time-h.born;h.mesh.visible=age>=0;if(age>=0){h.mesh.position.y+=dt*.55;h.mesh.quaternion.copy(camera.quaternion);h.mesh.material.opacity=Math.max(0,1-age/1.8);}if(age>1.8){scene.remove(h.mesh);h.mesh.material.dispose();hearts.splice(i,1);}}
 }
 return {update,pet,get time(){return time},get visitor(){return visitor},hearts,butterflies};
}

// Local, autonomous wandering: no service, network requests, or fixed travel loop.
function createRoamer({x, z, yaw = 0, radius = 12, speed = .7, visitor=false, canStep, random = Math.random}) {
  const home = {x, z};
  const r = {x, z, yaw, state: 'idle', wait: .5 + random() * 5, target: null, moving: false};
  function rest() { r.state = 'idle'; r.wait = 1.5 + random() * 6; r.target = null; r.moving = false; }
  function choose() {
    // Choose short, reachable destinations, biased back toward the home area.
    for (let i = 0; i < 24; i++) {
      const angle = random() * Math.PI * 2, length = 1.5 + random() * (visitor?8:5);
      const target = {x: r.x + Math.sin(angle) * length, z: r.z + Math.cos(angle) * length};
      if (Math.hypot(target.x - home.x, target.z - home.z) > radius) continue;
      let valid = true, previous = {x: r.x, z: r.z};
      const steps = Math.ceil(length / .25);
      for (let k = 1; k <= steps; k++) {
        const next = {x: r.x + (target.x - r.x) * k / steps, z: r.z + (target.z - r.z) * k / steps};
        if (!canStep(previous.x, previous.z, next.x, next.z)) {valid = false; break;}
        previous = next;
      }
      if (valid) {r.target = target; r.state = 'walk'; return;}
    }
    rest();
  }
  r.update = dt => {
    dt = Math.max(0, Math.min(dt, .05)); r.moving = false;
    if (r.state === 'idle') {r.wait -= dt; if(visitor)r.yaw+=Math.sin(r.wait*1.7)*dt*.37; if (r.wait <= 0) choose(); return r;}
    const dx = r.target.x - r.x, dz = r.target.z - r.z, distance = Math.hypot(dx, dz);
    if (distance < .12) {rest(); return r;}
    const desired = Math.atan2(dx, dz);
    const error = Math.atan2(Math.sin(desired - r.yaw), Math.cos(desired - r.yaw));
    r.yaw += Math.max(-dt * 2.4, Math.min(dt * 2.4, error));
    // Turn before walking; animals never slide sideways or walk backwards.
    if (Math.abs(error) > .12) return r;
    const step = Math.min(distance, speed * dt);
    const x = r.x + dx / distance * step, z = r.z + dz / distance * step;
    if(visitor)r.check=(r.check||0)-dt;
    if ((!visitor||r.check<=0)&&!canStep(r.x, r.z, x, z)) {rest(); return r;}
    if(visitor&&r.check<=0)r.check=.12;
    r.x = x; r.z = z; r.moving = true;
    return r;
  };
  return r;
}

const host=document.getElementById('portfolioWorld'),status=document.getElementById('worldStatus');
try {
const crossed=passage(),shade=curtain(),headPoint=new THREE.Vector3(),roomOffset=new THREE.Vector3()
let enteringGate=false
function testPassage(eye){
 if(!gateways.has(currentWorld))return;const valid=!enteringGate&&!switching&&!exitPending&&!vrProjects.active&&performance.now()>=portalCooldown&&document.body.classList.contains('is-exploring')&&!document.querySelector('dialog[open]')
 const destination=crossed(valid?eye:null,gateways.get(currentWorld))
 if(destination)activateGateway(destination)
}
function trackHead(pose){
 const p=pose?.transform.position
 if(!p)return
 roomOffset.set(p.x,0,p.z).applyQuaternion(rig.quaternion)
 headPoint.set(p.x,p.y,p.z).applyQuaternion(rig.quaternion).add(rig.position)
 testPassage(headPoint)
}
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'low-power'});
renderer.setPixelRatio(Math.min(devicePixelRatio,matchMedia('(pointer:coarse)').matches?1.2:1.5));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;host.append(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color('#9ed9ee');scene.fog=new THREE.Fog('#b8e0eb',60,135);
scene.add(new THREE.HemisphereLight(0xe7f8ff,0x555234,2.4));const sun=new THREE.DirectionalLight(0xffe1ac,2.3);sun.position.set(30,50,15);scene.add(sun);
const camera=new THREE.PerspectiveCamera(68,innerWidth/innerHeight,.1,250);camera.rotation.order='YXZ';camera.position.set(7,3,-3);
const keys=new Set(),keyExpiry=new Map(),touchKeys=new Set();let active=true,yaw=0,pitch=-.08,last=performance.now(),ready=false,mixer=null,garden=null,projectSigns=null;
const panel=document.getElementById('worldControls');
let ocean=null,planet=null,currentWorld='forest';
const shardRay=new THREE.Raycaster(),shardMouse=new THREE.Vector2();
function shardHit(e){
 if(currentWorld!=='planet'||renderer.xr.isPresenting||!document.body.classList.contains('is-exploring')||document.querySelector('dialog[open]'))return;
 const b=renderer.domElement.getBoundingClientRect();
 shardMouse.set((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2);
 shardRay.setFromCamera(shardMouse,camera);shardRay.far=12;
 const h=planet.crystals.pick(shardRay);
 if(!h)return;
 shardRay.far=h.distance;
 if(shardRay.intersectObjects(planet.markers.map(m=>m.hit),false).length||treasure.selectRay(shardRay,true))return;
 return h;
}
renderer.domElement.addEventListener('click',e=>{
 const h=shardHit(e);if(!h)return;
 e.stopImmediatePropagation();h.action();
},true);
const fireworksRay=new THREE.Raycaster()
const dive={active:false,vertical:0,strafe:0,keys:new Set(),camera,
 relocate(x,y,z,angle){stopMovement();yaw=angle;pitch=-.12;camera.position.set(x,y+1.7,z);camera.rotation.set(pitch,yaw,0,'YXZ');if(renderer.xr.isPresenting)syncRig()}}
let returning=null
 function restoreView(target){
 returning=target==null||renderer.xr.isPresenting||pitch>=target?null:{from:pitch,target,elapsed:0}
 }
 function updateReturn(dt){
 if(!returning)return
 if(renderer.xr.isPresenting||keys.has('KeyQ')||keys.has('KeyE')||keys.has('ArrowLeft')||keys.has('ArrowRight')){returning=null;return}
 const t=Math.min(1,(returning.elapsed+=dt)/.4)
 pitch=returning.from+(returning.target-returning.from)*t*t*(3-2*t)
 if(t===1)returning=null
 }
 const play=createPlay({renderer,camera,dive,restoreView,
 turn:(x,y)=>{returning=null;yaw+=x;pitch=THREE.MathUtils.clamp(pitch+y,-1.56,1.56);camera.rotation.set(pitch,yaw,0,'YXZ')},
 crystalHit:(p,d,len,w)=>planet?.crystals.strike(p,d,len,w),
 trace:(p,d,len)=>{
 fireworksRay.set(p,d);fireworksRay.far=len
 const candidates=[]
 for(const {mesh,box} of fireSurfaces){
 if(box.distanceToPoint(p)>len+.08||!fireworksRay.ray.intersectsBox(box))continue
 candidates.push(mesh)
 }
 for(const s of projectSigns?.signs||[])candidates.push(s.hit)
 for(const gate of gateways.get('forest')||[])candidates.push(gate.userData.disk)
 return fireworksRay.intersectObjects(candidates,false)[0]
 },world:()=>currentWorld,
 blocked:()=>document.hidden||!document.body.classList.contains('is-exploring')||document.querySelector('dialog[open]')||vrProjects.active,
 protectedHit:r=>{
 const list=currentWorld==='forest'?projectSigns?.signs:currentWorld==='ocean'?ocean.markers:planet.markers;
 const items=[...(list||[]).map(m=>m.hit),...(gateways.get(currentWorld)||[]).map(g=>g.userData.disk)];
 return Math.min(r.intersectObjects(items,false)[0]?.distance??Infinity,treasure.selectRay(r,true)?.distance??Infinity,currentWorld==='planet'?planet.crystals.pick(r)?.distance??Infinity:Infinity)
 }});

play.origin=id=>id==='forest'?new THREE.Vector3(7,0,-3):new THREE.Vector3();
play.aliens=id=>id==='planet'?planet.aliens:[];
play.avoid=id=>[...(id==='planet'?[{x:-1.65,z:-4}]:[]),...(id==='ocean'?[{x:-16,z:0},{x:-13.6,z:0}]:id==='forest'?[{x:-21,z:-16},{x:36,z:3},{x:5,z:-4,home:true},{x:12,z:-4.75,home:true}]:[]),...(id==='planet'?planet.landingSpots.map(([x,z])=>({x,z})):[]),...(navigationHubs.get(id)?.slots||[]),navigationHubs.get(id)?.board].filter(Boolean);
const treasure=createTreasureSystem({play,canvas:renderer.domElement,camera,getWorld:()=>currentWorld});
const switcher=document.createElement("div");switcher.className="world-picker";switcher.innerHTML='<button type="button" data-world="forest" aria-pressed="true">🌳 Forest</button><button type="button" data-world="ocean" aria-pressed="false">🐠 Ocean</button><button type="button" data-world="planet" aria-pressed="false">🪐 Alien Planet 💎</button>';panel.prepend(switcher);
function applyWorldState(next){
  returning=null;play.reset();pitch=-.08;currentWorld=next;window.portfolioDiscovery.setWorld(next);window.portfolioMusic?.setWorld(next);
  document.body.classList.toggle("ocean-active",next==="ocean");
  document.body.classList.toggle("planet-active",next==="planet");
  if(next==="forest")status.textContent="Walk around the forest and click wooden signs to view projects.";
  else if(next==="ocean")status.textContent="Walk the ocean floor · Click or tap labeled rocks to explore projects.";
  else status.textContent="Explore the alien planet · Click crystal plaques to view projects.";
}
let switching=false;
const trip=document.createElement('div');trip.id='worldTrip';trip.hidden=true;trip.setAttribute('role','status');document.body.append(trip);
function travelNotice(name){
 trip.textContent='Traveling to '+({forest:'Forest',ocean:'Ocean',planet:'Alien Planet'})[name]+'…';
 const session=renderer.xr.getSession();
 if(!session){trip.hidden=false;return ()=>trip.hidden=true}
 const c=document.createElement('canvas');c.width=512;c.height=84;
 const ctx=c.getContext('2d');ctx.fillStyle='#143856';ctx.fillRect(0,0,512,84);ctx.fillStyle='white';ctx.font='bold 29px sans-serif';ctx.textAlign='center';ctx.fillText(trip.textContent,256,53);
 const map=new THREE.CanvasTexture(c),badge=new THREE.Sprite(new THREE.SpriteMaterial({map,depthTest:false}));
 badge.scale.set(1,.164,1);badge.renderOrder=9999;const cam=renderer.xr.getCamera();cam.getWorldDirection(badge.position).multiplyScalar(2).add(cam.getWorldPosition(new THREE.Vector3()));activeScene().add(badge);
 return ()=>{badge.removeFromParent();badge.material.dispose();map.dispose()}
}
switcher.addEventListener("click",async e=>{const b=e.target.closest("[data-world]");if(!b||!ready)return;const next=b.dataset.world;if(next===currentWorld||switching)return;stopMovement();returning=null;
 switching=true;crossed(null);const hide=travelNotice(next);let timer;
 try{
 const clock=renderer.xr.getSession()||window;
 const init=async()=>{
 const module=next==='ocean'&&!ocean?import('./ocean.js?v=6'):next==='planet'&&!planet?import('./planet.js?v=6'):null;
 await new Promise(r=>clock.requestAnimationFrame(()=>clock.requestAnimationFrame(r)));
 return module
 };
 const mod=await Promise.race([init(),new Promise((_,fail)=>timer=setTimeout(()=>fail(Error('World timed out')),18000))]);
 if(next==='ocean')ocean??=mod.createOcean();
 if(next==='planet')planet??=mod.createPlanet();
 
  if(dive.active)dive.exit();
  const arrival=play.origin(next),height=next==='forest'?groundAt:next==='ocean'?ocean.floor:planet.floor
  camera.position.set(arrival.x,height(arrival.x,arrival.z)+1.7,arrival.z)
  if(!renderer.xr.isPresenting)yaw=0
  if(next!=='forest'&&!document.body.classList.contains("is-exploring"))document.getElementById("exploreToggle")?.click();
  applyWorldState(next);ensureGateways();
  if(next!=='forest'){const w=next==='ocean'?ocean:planet;treasure.add(next,w.scene,w.floor,(x,z)=>w.canMove(x,z)&&!w.markers.some(m=>Math.hypot(x-m.g.position.x,z-m.g.position.z)<3),[[5,0],[-5,0],[0,5]]);}
  for(const btn of switcher.querySelectorAll("button"))btn.setAttribute("aria-pressed",String(btn===b));
 if(renderer.xr.isPresenting){
 syncRig();rig.position.sub(roomOffset);rig.updateMatrixWorld(true)
 }
 ensureGateways();
 }catch(e){console.error('World transition',e);status.textContent='Could not open world. Try the portal again.'}
 finally{clearTimeout(timer);switching=false;hide();if(enteringGate)endPassage()}
});
const markerMenu=document.createElement('select');markerMenu.className='marker-menu';markerMenu.setAttribute('aria-label','Choose a project');panel.append(markerMenu);let menuWorld=null,menuCount=-1;
function updateMarkerMenu(){const entries=currentWorld==='ocean'?ocean?.markers:currentWorld==='forest'?projectSigns?.signs:planet?.markers;const count=entries?.length||0;const mode=currentWorld;if(menuWorld===mode&&menuCount===count)return;menuWorld=mode;menuCount=count;markerMenu.hidden=false;markerMenu.replaceChildren(new Option('Choose a project…',''));entries?.forEach((m,i)=>markerMenu.append(new Option(m.label||m.title,String(i))));}
applyWorldState('forest');
markerMenu.addEventListener('change',()=>{if(markerMenu.value==='')return;const i=Number(markerMenu.value);markerMenu.value='';if(currentWorld==='ocean')openRock(ocean?.markers[i]);else if(currentWorld==='forest')projectSigns?.open(projectSigns.signs[i]);else openRock(planet?.markers[i]);});
const rockButton=document.createElement('button');rockButton.type='button';rockButton.className='ocean-project-button';rockButton.hidden=true;panel.append(rockButton);
function openRock(rock){if(!rock||currentWorld==='forest'||document.querySelector('dialog[open]'))return;stopMovement();if(!window.openPortfolioSignProject?.(rock.title,rock.url))status.textContent='Could not open project. Please try again.';else window.portfolioDiscovery.discover(rock.title);}
rockButton.addEventListener('click',()=>openRock((currentWorld==='planet'?planet:ocean)?.nearby(camera)));
// Capture ocean interaction before the forest listeners can handle the canvas event.
function oceanPick(e){if(currentWorld==='forest'||document.querySelector('dialog[open]')||e.target!==renderer.domElement)return null;return (currentWorld==='planet'?planet:ocean)?.pick(e,camera,renderer.domElement);}
// One click event for mouse and touch; never intercept dialog controls.
renderer.domElement.addEventListener('click',e=>{const rock=oceanPick(e);if(!rock)return;e.stopImmediatePropagation();openRock(rock);},true);
renderer.domElement.addEventListener('pointermove',e=>{if(currentWorld!=='forest')renderer.domElement.style.cursor=(shardHit(e)||oceanPick(e))?'pointer':'';});
window.addEventListener('keydown',e=>{if(currentWorld!=='forest'&&e.code==='KeyF'&&!e.repeat&&!document.querySelector('dialog[open]')){const rock=(currentWorld==='planet'?planet:ocean)?.nearby(camera);if(rock){e.preventDefault();openRock(rock);}}});

const fireSurfaces=[],animals=[],terrain=[],obstacles=[],groundCache=new Map(),ray=new THREE.Raycaster(),bounds=new THREE.Box3();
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
const onField=(x,z)=>x>26&&x<46&&z>-23&&z<5;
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
  if(onField(node.position.x,node.position.z)){
    node.position.z=7+animals.length%3;
    const y=groundAt(node.position.x,node.position.z);
    if(y!=null){node.position.y+=y-floor;animal.homeFloor=y;animal.baseY=node.position.y;}
  }
  const canStep=(fx,fz,x,z)=>{
   if(onField(x,z))return false;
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
const stage=(n,label)=>window.forestLoad.set(n,label);
const allowPaint=()=>new Promise(resolve=>requestAnimationFrame(resolve));
async function readForest(response){
 const size=Number(response.headers.get('content-length'));
 if(!response.body?.getReader||!size)return new Uint8Array(await response.arrayBuffer());
 const reader=response.body.getReader(),chunks=[];let used=0,last=0;
 while(true){
   const {done,value}=await reader.read();if(done)break;
   chunks.push(value);used+=value.length;
   const n=Math.min(60,8+Math.floor(52*used/size));
   if(n>last){stage(n,'Downloading the forest');last=n;}
 }
 const packed=new Uint8Array(used);let offset=0;
 for(const chunk of chunks){packed.set(chunk,offset);offset+=chunk.length;}
 return packed;
}
async function loadEditedWorld(){
 stage(8,'Downloading the forest');
 status.textContent='Loading your edited world…';
 try{
 const [{GLTFLoader},response]=await Promise.all([import('./vendor/GLTFLoader.js'),fetch('./assets/world/mincraftworld.glb.gz')]);
 if(!response.ok)throw Error('World file could not be downloaded ('+response.status+')');
 const packed=await readForest(response);
 stage(62,'Unpacking the landscape');await allowPaint();
 const raw=packed[0]===0x67&&packed[1]===0x6c?packed:window.DecompressionStream?new Uint8Array(await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()):(await import('./vendor/fflate.module.js')).gunzipSync(packed);
 stage(72,'Building the 3D world');await allowPaint();
 const gltf=await new GLTFLoader().parseAsync(raw.byteOffset===0&&raw.byteLength===raw.buffer.byteLength?raw.buffer:raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'');
 const root=gltf.scene;root.name='Edited_Portfolio_World';root.updateMatrixWorld(true);
 const allStatic=[];
 root.traverse(node=>{
  if(node.isLight||node.isCamera)node.visible=false;
  if(!node.isMesh)return;
  if(!node.material?.isMeshBasicMaterial&&!node.geometry.getAttribute('normal'))node.geometry.computeVertexNormals();
  let animated=false;for(let parent=node;parent;parent=parent.parent)if(/^(Animal_|Butterfly_)/i.test(parent.name)){animated=true;break;}
  if(animated)return;
  const box=new THREE.Box3().setFromObject(node),item={mesh:node,box};allStatic.push(item);
  if(/grass|sand|soil|terrain|ground|floor/i.test(node.name))terrain.push(item);
  else if(!/cloud/i.test(node.name)&&box.min.y<12)obstacles.push(item);
 });
 if(!terrain.length)terrain.push(...allStatic.filter(item=>item.box.min.y<6));
 if(!terrain.length)throw Error('No walkable terrain found in this model');
 fireSurfaces.push(...terrain,...obstacles);terrain.forEach(item=>bounds.union(item.box));scene.add(root);root.updateMatrixWorld(true);
 stage(84,'Preparing animals and paths');await allowPaint();
 initAnimals(root);batch(scene,allStatic.map(x=>x.mesh).filter(o=>!o.children.length&&!/grass|sand|soil|terrain|ground|floor/i.test(o.name)));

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
 garden=createGardenInteractions({renderer,scene,camera,host,panel,animals,terrain,obstacles,groundAt,root});
 status.textContent='Walk around the forest and click wooden signs to view projects.';
 stage(96,'Almost ready to explore!');
 renderer.render(scene,camera);
 stage(100,'Ready');
 // Fetch only the two tiny portal modules when idle. Constructors and assets wait for travel.
 if(!navigator.connection?.saveData&&window.requestIdleCallback)requestIdleCallback(()=>{
 for(const url of ['./ocean.js?v=6','./planet.js?v=6']){
 const link=document.createElement('link');link.rel='modulepreload';link.href=url;link.fetchPriority='low';document.head.append(link)
 }
 });
 requestAnimationFrame(()=>{
  const localObstacles=obstacles.filter(({box:b,mesh})=>!mesh.name.includes("Flowers_")&&b.max.x>-7&&b.min.x<24&&b.max.z>-17&&b.min.z<8)
 const clearTrail=(x,z,h)=>{
 if(x<bounds.min.x+.6||x>bounds.max.x-.6||z<bounds.min.z+.6||z>bounds.max.z-.6||x>29&&x<43&&z<6&&z>-25)return false
 for(const {box:b} of localObstacles)if(b.max.y>h+.24&&b.min.y<h+1.9&&x>b.min.x-.42&&x<b.max.x+.42&&z>b.min.z-.42&&z<b.max.z+.42)return false
 if(projectSigns?.signs.some(m=>Math.hypot(x-m.p.x,z-m.p.z)<1.55))return false
 if(play.fx('forest')?.spots.some(p=>Math.hypot(x-p.x,z-p.z)<p.size+.55))return false
 const chest=treasure.chest('forest')?.position
 return !(chest&&Math.hypot(x-chest.x,z-chest.z)<1.5)&&!play.avoid('forest').some(p=>!p.home&&Math.hypot(x-p.x,z-p.z)<2)
 }
 visitors=forestWalkers(scene,groundAt,createRoamer,camera,clearTrail);visitors.ready.catch(e=>console.error("Forest walkers",e));
 createProjectSigns({scene,camera,host,panel,groundAt,obstacles,stopMovement}).then(result=>{projectSigns=result;window.portfolioSigns=result.signs.map(s=>({title:s.title,x:s.p.x,z:s.p.z}));}).catch(error=>console.error('Sign integration:',error)).finally(()=>{treasure.add('forest',scene,groundAt,(x,z)=>!obstacles.some(o=>x>o.box.min.x-.6&&x<o.box.max.x+.6&&z>o.box.min.z-.6&&z<o.box.max.z+.6)&&!(projectSigns?.signs||[]).some(m=>Math.hypot(x-m.p.x,z-m.p.z)<3),[[7,-3],[5,-5],[10,-3]]);});
 });
 }catch(error){stage(-1,'The forest could not load. Check your connection and retry.');console.error('Edited world load failed:',error);status.textContent='World did not load. Check that assets/world and vendor files were uploaded.';}
}
// Immersive WebXR locomotion and controller interactions.
renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local-floor');renderer.xr.setFramebufferScaleFactor(.85);
const rig=new THREE.Group(), vrCamera=new THREE.PerspectiveCamera(68,1,.1,250);rig.add(vrCamera);
const controllers=[], vrRay=new THREE.Raycaster();let turnLatch=false, enteringVR=false;
let vrProjects={active:false,close(){}};async function prepareVR(){if(vrProjects.open)return;const {createVRProjects}=await import('./vr-projects.js?v=6');vrProjects=createVRProjects({launchMedicalLab:async()=>{const session=renderer.xr.getSession();if(session)await session.end();window.location.assign('https://aimeeshoundev.github.io/AimeeShounDev/WebGLBuilds/MedicalLabVR/index.html');},launchClubhouse:async()=>{const session=renderer.xr.getSession();if(session)await session.end();window.location.assign('https://aimeeshoundev.github.io/AimeeShounDev/WebGLBuilds/Clubhouse_VR/index.html');}});}
const activeScene=()=>currentWorld==='forest'?scene:currentWorld==='ocean'?ocean.scene:planet.scene;
const vrButton=document.getElementById('enterVR');
let vrSupported=false;
async function refreshVRSupport(){
 try{vrSupported=!!navigator.xr && await navigator.xr.isSessionSupported('immersive-vr');}catch(e){vrSupported=false;console.warn('WebXR availability:',e);}
 vrButton.hidden=!vrSupported||renderer.xr.isPresenting;
 vrButton.disabled=!vrSupported;
}
refreshVRSupport();navigator.xr?.addEventListener('devicechange',refreshVRSupport);window.addEventListener('pageshow',refreshVRSupport);
vrButton.onclick=async()=>{if(enteringVR||renderer.xr.getSession())return;let session;enteringVR=true;vrButton.disabled=true;try{if(!ready)throw new Error('Please wait for the world to load.');session=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor','bounded-floor']});if(!document.body.classList.contains('is-exploring'))document.getElementById('exploreToggle')?.click();await prepareVR();await renderer.xr.setSession(session);if(session.supportedFrameRates?.includes(72)&&session.frameRate<72)session.updateTargetFrameRate(72).catch(()=>{});}catch(e){if(session)try{await session.end();}catch{}console.error(e);alert('Unable to enter VR: '+e.message);}finally{enteringVR=false;vrButton.disabled=false;vrButton.hidden=!vrSupported||renderer.xr.isPresenting;}};
// Destination gateways are scene objects, not separate XR sessions.
const gateways=new Map();const gatewayFailures=new Set();let exitPending=false,portalCooldown=0;
const portalNames={forest:'Forest World',ocean:'Underwater World',planet:'Alien World',exit:'Return to Desktop'};
const portalColors={forest:0x55ef9b,ocean:0x28caff,planet:0xb17aff,exit:0xffae45};
function ensureGateways(){
 if(gatewayFailures.has(currentWorld))return;
 try{buildGateways();}catch(error){gatewayFailures.add(currentWorld);console.error("Portal initialization failed; world remains playable:",error);}
}
function buildGateways(){
 if(gateways.has(currentWorld)||!ready)return;
 const id=currentWorld,sc=activeScene(),floor=id==='forest'?groundAt:id==='ocean'?ocean.floor:planet.floor;
 const hub=findNavigationHub(id);if(!hub)return;
 const targets=['forest','ocean','planet'].filter(k=>k!==id).concat('exit'),list=[];
 for(let i=0;i<3;i++){
  const target=targets[i],color=portalColors[target],chosen=hub.slots[i];
  const g=new THREE.Group();g.position.set(chosen.x,chosen.y+.18,chosen.z);g.rotation.y=hub.heading;g.userData.destination=target;
  const ring=new THREE.Mesh(new THREE.TorusGeometry(1,.085,12,64),new THREE.MeshBasicMaterial({color}));ring.scale.set(1,1.48,1);ring.position.y=1.6;g.add(ring);
  const cv=document.createElement('canvas');cv.width=256;cv.height=256;const ctx=cv.getContext('2d');const grad=ctx.createRadialGradient(128,128,12,128,128,128);grad.addColorStop(0,'#02040d');grad.addColorStop(.67,'#07101c');grad.addColorStop(.86,'#'+color.toString(16).padStart(6,'0'));grad.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,256,256);
  const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;const disk=new THREE.Mesh(new THREE.PlaneGeometry(2.3,3.4),new THREE.MeshBasicMaterial({map:tex,transparent:true,side:THREE.DoubleSide,depthWrite:false}));disk.position.y=1.6;g.add(disk);
  const label=document.createElement('canvas');label.width=768;label.height=192;const c=label.getContext('2d');c.fillStyle='#101d30';c.beginPath();c.roundRect(7,7,754,178,40);c.fill();c.strokeStyle='#'+color.toString(16).padStart(6,'0');c.lineWidth=12;c.stroke();c.textAlign='center';c.fillStyle='white';c.font='bold 52px Arial';c.fillText(portalNames[target],384,80);c.font='30px Arial';c.fillText('Aim and select • or click',384,140);const lt=new THREE.CanvasTexture(label);lt.colorSpace=THREE.SRGBColorSpace;const sign=new THREE.Sprite(new THREE.SpriteMaterial({map:lt,transparent:true,depthWrite:false}));sign.scale.set(3.5,.875,1);sign.position.y=3.55;g.add(sign);g.userData.ring=ring;g.userData.disk=disk;sc.add(g);list.push(g);
 }
 gateways.set(id,list);

}
function returnToPortfolio(){
 if(currentWorld==='forest'){
 camera.position.set(7,groundAt(7,-3)+1.7,-3);yaw=0;pitch=-.08;camera.rotation.set(pitch,yaw,0,'YXZ')
 }
 if(currentWorld!=='forest')switcher.querySelector('[data-world="forest"]')?.click();if(document.body.classList.contains('is-exploring'))document.getElementById('exploreToggle')?.click();window.scrollTo(0,0);}
function endPassage(){
 shade.fade(activeScene(),0,210);enteringGate=false;crossed(null);portalCooldown=performance.now()+950
}
async function activateGateway(target){
 if(enteringGate||switching||exitPending||performance.now()<portalCooldown)return
 enteringGate=true;crossed(null);stopMovement();vrProjects.close();play.reset()
 const pos=renderer.xr.isPresenting?headPoint:camera.position
 play.fx(currentWorld)?.sound(pos,'portal')
 shade.fade(activeScene(),1,145)
 await new Promise(resolve=>setTimeout(resolve,155))
 if(target==='exit'){
 const session=renderer.xr.getSession()
 if(session){exitPending=true;try{await session.end()}catch(e){exitPending=false;console.error('Portal exit',e)}}
 else returnToPortfolio()
 if(!switching)endPassage()
 return
 }
 if(document.body.classList.contains('is-exploring'))switcher.querySelector('[data-world="'+target+'"]')?.click()
 if(!switching)endPassage()
}
function pickGateway(r){const list=gateways.get(currentWorld)||[];const hit=r.intersectObjects(list.map(g=>g.userData.disk),false)[0];if(!hit)return false;activateGateway(hit.object.parent.userData.destination);return true;}
renderer.domElement.addEventListener('click',e=>{if(renderer.xr.isPresenting||!document.body.classList.contains('is-exploring')||document.querySelector('dialog[open]'))return;const b=renderer.domElement.getBoundingClientRect();const r=new THREE.Raycaster();r.setFromCamera(new THREE.Vector2((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1),camera);if(pickGateway(r))e.stopImmediatePropagation();},true);
function syncRig(){visits.reset();teleport.cancel();activeScene().add(rig);rig.position.set(camera.position.x,camera.position.y-1.7,camera.position.z);rig.rotation.y=yaw;rig.updateMatrixWorld(true);}
renderer.xr.addEventListener('sessionstart',()=>{crossed(null);roomOffset.set(0,0,0);returning=null;window.portfolioMusic?.setImmersive(true);syncRig();stopMovement();turnLatch=false;vrButton.hidden=true;});
renderer.xr.addEventListener('sessionend',()=>{crossed(null);visits.reset();teleport.cancel();window.portfolioMusic?.setImmersive(false);vrProjects.close();rig.removeFromParent();enteringVR=false;vrButton.disabled=false;vrButton.hidden=!vrSupported;last=performance.now();if(exitPending){exitPending=false;returnToPortfolio();}refreshVRSupport();});
function aimController(c){
 c.updateWorldMatrix(true,false);
 vrRay.ray.origin.setFromMatrixPosition(c.matrixWorld);
 vrRay.ray.direction.set(0,0,-1).transformDirection(c.matrixWorld);
 vrRay.far=12;
}
function worldTarget(includePlay=true){
 let best=null;
 function consider(hit,action){
   if(hit && (!best||hit.distance<best.distance))best={distance:hit.distance,action};
 }
 if(!exitPending && performance.now()>=portalCooldown){
   for(const gate of gateways.get(currentWorld)||[]){
     consider(vrRay.intersectObject(gate.userData.disk,false)[0],()=>activateGateway(gate.userData.destination));
   }
 }
 const entries=currentWorld==='forest'?projectSigns?.signs:currentWorld==='ocean'?ocean?.markers:planet?.markers;
 for(const m of entries||[]){
   consider(vrRay.intersectObject(m.hit,false)[0],()=>{
     vrProjects.open(m.title||m.label,m.url,activeScene(),renderer.xr.getCamera());
     window.portfolioDiscovery?.discover(m.title||m.label);
   });
 }
 if(currentWorld==='planet'){
   const crystal=planet.crystals.pick(vrRay);
   if(crystal&&(!best||crystal.distance<best.distance))best={distance:crystal.distance,action:crystal.action,crystal:true};
 }
 consider(treasure.selectRay(vrRay,true),()=>treasure.selectRay(vrRay));
 if(currentWorld==='forest'&&garden){
   vrRay.far=4;
   for(const animal of animals){
     const hit=vrRay.intersectObject(animal.node,true)[0];
     if(hit&&hit.distance<4)consider(hit,()=>garden.pet(animal));
   }
   vrRay.far=12;
 }
 if(includePlay){const h=play.hit(vrRay);if(h&&(!best||h.distance<best.distance)){play.hover(h);best={distance:h.distance}}}
 return best;
}
function updatePointers(){
 let hover=null;
 for(const c of controllers){
   const {popupBeam:beam,popupDot:dot,connected}=c.userData;
   beam.visible=dot.visible=false;
   if(!connected||!c.visible)continue;
   aimController(c);
   const menu=vrProjects.active;
   const result=menu?vrProjects.point(vrRay,false):null;
   const hit=menu?result?.hit:worldTarget();
   if(menu&&(!hover||result?.button))hover=c;
   if(!hit)continue;
   const length=hit.distance;
   beam.scale.set(1,1,length);
   dot.position.set(0,0,-length);
   dot.scale.setScalar(Math.max(.009,length*.006));
   beam.visible=dot.visible=true;
 }
 if(hover){aimController(hover);vrProjects.point(vrRay);}
}
for(let i=0;i<2;i++){
 const c=renderer.xr.getController(i);rig.add(c);controllers.push(c);
 const material=color=>new THREE.MeshBasicMaterial({color,transparent:true,depthWrite:false,depthTest:false,toneMapped:false,fog:false});
 const beam=new THREE.Mesh(new THREE.CylinderGeometry(.0025,.0025,1,8).rotateX(Math.PI/2).translate(0,0,-.5),material(0x28ff50));
 const dot=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),material(0xffffff));
 beam.renderOrder=10002;dot.renderOrder=10003;
 beam.visible=dot.visible=false;
 c.add(beam,dot);c.userData.popupBeam=beam;c.userData.popupDot=dot;
 c.addEventListener('connected',e=>{c.userData.source=e.data;c.userData.connected=true;});
 c.addEventListener('disconnected',()=>{c.userData.source=null;c.userData.connected=false;beam.visible=dot.visible=false;});
 const grip=renderer.xr.getControllerGrip(i);rig.add(grip);c.userData.perch=grip;const handle=new THREE.Mesh(new THREE.BoxGeometry(.045,.045,.12),new THREE.MeshBasicMaterial({color:0x334455}));grip.add(handle);
 c.addEventListener('selectstart',()=>{
   c.userData.playing=false;
   if(teleport.active||!renderer.xr.isPresenting||vrProjects.active)return;
   aimController(c);c.userData.playing=play.down(c,vrRay,worldTarget(false));
 });
 c.addEventListener('selectend',()=>{aimController(c);play.release(c,vrRay.ray)});
 c.addEventListener('select',()=>{
   if(c.userData.playing)return;
   if(teleport.active||!renderer.xr.isPresenting||!c.visible)return;
   aimController(c);
   if(vrProjects.active){vrProjects.select(vrRay);return;}
   worldTarget(false)?.action?.();
 });
 c.addEventListener('squeezestart',()=>{
 c.userData.cancelJump=teleport.active
 if(teleport.active){teleport.cancel();return}
 if(vrProjects.active||!renderer.xr.isPresenting)return
 aimController(c);play.grip(c,vrRay,worldTarget(false))
 })
 c.addEventListener('squeezeend',()=>play.ungrip(c));
 c.addEventListener('squeeze',()=>{if(c.userData.cancelJump){c.userData.cancelJump=false;return;}if(!renderer.xr.isPresenting)return;if(vrProjects.active){vrProjects.close();return;}});}
function vrFrame(dt,xrFrame){if(enteringGate||switching){renderer.render(activeScene(),vrCamera);return}
 if(currentWorld==='forest'&&!vrProjects.active&&!teleport.active)visits.update(dt,scene,controllers,garden?.butterflies);
 else visits.reset();
 if(vrProjects.active){teleport.cancel();vrProjects.update();updatePointers();renderer.render(activeScene(),vrCamera);return;}
 const session=renderer.xr.getSession();let x=0,z=0,t=0;for(const source of session.inputSources){const a=source.gamepad?.axes;if(!a||a.length<2)continue;const sx=a.length>=4?a[2]:a[0],sy=a.length>=4?a[3]:a[1];if(source.handedness==='right'){x=Math.abs(sx)>.18?sx:0;z=Math.abs(sy)>.18?sy:0;}else if(source.handedness==='left')t=sx;}
// Use the current WebXR viewer pose in tracking space, then apply the rig's yaw exactly once.
const ref=renderer.xr.getReferenceSpace();
const pose=xrFrame && ref ? xrFrame.getViewerPose(ref) : null;
const left=controllers.find(c=>c.userData.source?.handedness==='left');
const axes=left?.userData.source?.gamepad?.axes;
const axis=axes?.[axes.length>=4?3:1];
const area=currentWorld==='forest'?null:currentWorld==='ocean'?ocean:planet;
const terrainHeight=area?area.floor:groundAt;
const walkable=area?area.canMove:canMove;
if(!dive.active&&teleport.frame(left,axis,activeScene(),rig,pose,terrainHeight,walkable)){
 for(const c of controllers)c.userData.popupBeam.visible=c.userData.popupDot.visible=false;
 camera.position.copy(rig.position);camera.position.y+=1.7;
 renderer.render(activeScene(),vrCamera);return;
}
if(Math.abs(t)>.7&&!turnLatch){yaw-=Math.sign(t)*Math.PI/6;rig.rotation.y=yaw;turnLatch=true;}if(Math.abs(t)<.3)turnLatch=false;
const q=pose?.transform.orientation;
const dir=new THREE.Vector3(0,0,-1);
if(q)dir.applyQuaternion(new THREE.Quaternion(q.x,q.y,q.z,q.w));
dir.y=0;
if(dir.lengthSq()<.0001)dir.set(0,0,-1);
dir.normalize().applyAxisAngle(new THREE.Vector3(0,1,0),rig.rotation.y);
const right=new THREE.Vector3(-dir.z,0,dir.x);
const delta=dir.clone().multiplyScalar(-z).addScaledVector(right,x);
if(delta.lengthSq()>1)delta.normalize();
delta.multiplyScalar(dt*(dive.active?1.75:2.5));
 if(dive.active){
 const exit=left?.userData.source?.gamepad?.buttons?.[4]?.pressed
 if(exit&&!dive.exitHeld)dive.exit()
 dive.exitHeld=exit
 if(dive.active)dive.swim(rig.position,Math.abs(axis)>.22?-axis:0,dt,0)
 }
const move=currentWorld==='forest'?canMove:currentWorld==='ocean'?ocean.canMove:planet.canMove;const floor=currentWorld==='forest'?groundAt:currentWorld==='ocean'?ocean.floor:planet.floor;if(move(rig.position.x+delta.x,rig.position.z)){rig.position.x+=delta.x;camera.position.x=rig.position.x;}if(move(rig.position.x,rig.position.z+delta.z)){rig.position.z+=delta.z;camera.position.z=rig.position.z;}const y=floor(rig.position.x,rig.position.z);if(y!=null)rig.position.y=dive.active?Math.max(y,rig.position.y):y;camera.position.copy(rig.position);camera.position.y+=1.7;camera.rotation.set(0,yaw,0);trackHead(pose);if(currentWorld==='forest'){garden?.update(dt);projectSigns?.update();}updatePointers();renderer.render(activeScene(),vrCamera);}
loadEditedWorld();

const instructionBoards=new Map(),navigationHubs=new Map();
function findNavigationHub(id){
 if(navigationHubs.has(id))return navigationHubs.get(id);
 if(id==='forest'&&!projectSigns)return null;
 if(id==='forest'){const hub={"heading": 1.5707963267948966, "slots": [{"x": -8.5, "z": -22.6, "y": 0}, {"x": -8.5, "z": -26.6, "y": 0}, {"x": -8.5, "z": -30.6, "y": 0}], "board": {"x": -8.5, "z": -18.4, "y": 0, "heading": 1.5707963267948966}, "score": 27.450877465420426};navigationHubs.set(id,hub);return hub;}
 // These corridors are reserved before scattering scenery, independent of the random seed.
 const sea=id==='ocean',floor=sea?ocean.floor:planet.floor,heading=sea?0:-Math.PI/2
 const site=u=>{
 const x=sea?u-.32:12,z=sea?-5.25:5+u
 return {x,z,y:floor(x,z),heading}
 }
 const hub={heading,board:site(-6),slots:[-2,2,6].map(site)}
 navigationHubs.set(id,hub);return hub
}
function ensureInstructionBoard(){
 const id=currentWorld;if(!ready||instructionBoards.has(id))return;
 const hub=findNavigationHub(id);if(!hub)return;
 const sc=activeScene(),best=hub.board;
 const g=new THREE.Group();g.name='Physical_VR_Instruction_Board_'+id;g.position.set(best.x,best.y+.05,best.z);g.rotation.y=best.heading;
 const wood=new THREE.MeshStandardMaterial({color:0x754627,roughness:.9});
 function box(w,h,d,x,y,z,mat=wood){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);g.add(m);return m;}
 for(const x of [-1.48,1.48])box(.18,2.7,.23,x,1.35,-.20);
 box(3.45,2.04,.18,0,1.85,0);
 const tex=new THREE.TextureLoader().load('./assets/signs/VR_Instruction_Texture.png?v=20',undefined,undefined,e=>console.error('Instruction PNG failed',e));tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 const face=new THREE.Mesh(new THREE.PlaneGeometry(3.2,1.8),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide,toneMapped:false,fog:false}));face.position.set(0,1.85,.15);g.add(face);
 sc.add(g);instructionBoards.set(id,g);console.info('Physical instruction board',id,best);
}

let dragLook=null;
renderer.domElement.addEventListener('pointerdown',e=>{if(!renderer.xr.isPresenting&&!play.fx(currentWorld)?.kit.current&&document.body.classList.contains('is-exploring'))dragLook=[e.clientY,pitch]});
window.addEventListener('pointermove',e=>{if(dragLook&&e.buttons)returning=null;if(dragLook&&e.buttons)pitch=THREE.MathUtils.clamp(dragLook[1]+(e.clientY-dragLook[0])*.004,-1.15,1.45)});
for(const evt of ['pointerup','pointercancel','blur'])window.addEventListener(evt,()=>dragLook=null);
let samples=0,slow=0;function frame(now,xrFrame){
 const dt=Math.min((now-last)/1000,.04);last=now;if(!ready||document.hidden)return;shade.tick();
 if(!renderer.xr.isPresenting&&document.body.classList.contains('is-exploring')){
   samples++;slow+=dt>.024?1:0;
   if(samples>=150){if(slow>55&&renderer.getPixelRatio()>1)renderer.setPixelRatio(Math.max(1,renderer.getPixelRatio()-.25));samples=slow=0}
 }
 if(ready&&(currentWorld!=='forest'||projectSigns)){try{ensureGateways();for(const g of gateways.get(currentWorld)||[]){const pulse=1+.045*Math.sin(now*.004);g.userData.ring.scale.set(pulse,1.48*pulse,1);}}catch(error){gatewayFailures.add(currentWorld);gateways.delete(currentWorld);console.error("Portal animation:",error);}}
 if(ready){try{ensureInstructionBoard();}catch(e){console.error('Instruction board:',e);}}
 if(!document.hidden&&currentWorld==='ocean')ocean.update(dt,camera);if(!document.hidden&&currentWorld==='planet')planet?.update(dt,camera);play.update(dt);treasure.update(dt);updateMarkerMenu();const nearbyRock=currentWorld!=='forest'&&document.body.classList.contains("is-exploring")?(currentWorld==='planet'?planet:ocean)?.nearby(camera):null;rockButton.hidden=!nearbyRock;if(nearbyRock)rockButton.textContent="View "+nearbyRock.title+" · F";
 if(!document.hidden&&currentWorld==='forest'){if(mixer)mixer.update(dt);if(ready){updateAnimals(dt);visitors?.update(dt,document.body.classList.contains('is-exploring')&&!vrProjects.active&&!document.querySelector('dialog[open]'))}}
 for(const [key,expiry]of keyExpiry)if(now>expiry){keys.delete(key);keyExpiry.delete(key);}
 if(renderer.xr.isPresenting){vrFrame(dt,xrFrame);return;}
 if(blocked()||switching||enteringGate){crossed(null);stopMovement();renderer.render(currentWorld==='ocean'?ocean.scene:currentWorld==='planet'?planet.scene:scene,camera);return;}
 if(dive.active)dive.swim(camera.position,dive.vertical+Number(dive.keys.has('Space'))-Number(dive.keys.has('ShiftLeft')||dive.keys.has('ShiftRight')),dt,1.7)
 if(ready&&active&&(keys.size>0||dive.strafe)){
  let forward=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
  let side=dive.strafe+Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
  yaw+=(Number(keys.has('KeyQ')||keys.has('ArrowLeft'))-Number(keys.has('KeyE')||keys.has('ArrowRight')))*dt*1.5;
  const len=Math.hypot(forward,side)||1;forward/=len;side/=len;
  const speed=dive.active?2.25:4
 const dx=(-Math.sin(yaw)*forward+Math.cos(yaw)*side)*dt*speed,dz=(-Math.cos(yaw)*forward-Math.sin(yaw)*side)*dt*speed;
  const canMoveFn=currentWorld==='ocean'?ocean.canMove:currentWorld==='planet'?planet.canMove:canMove;
  if(canMoveFn(camera.position.x+dx,camera.position.z))camera.position.x+=dx;
  if(canMoveFn(camera.position.x,camera.position.z+dz))camera.position.z+=dz;
  const activeFloor=currentWorld==='ocean'?ocean.floor(camera.position.x,camera.position.z):currentWorld==='planet'?planet.floor(camera.position.x,camera.position.z):groundAt(camera.position.x,camera.position.z);if(dive.active)camera.position.y=Math.max(camera.position.y,activeFloor+1.7);else if(activeFloor!==null)camera.position.y+=(activeFloor+1.7-camera.position.y)*Math.min(dt*12,1);
 }
 testPassage(camera.position);updateReturn(dt);camera.rotation.set(pitch,yaw,0,'YXZ');if(currentWorld==='forest'&&garden&&!document.hidden)garden.update(dt);if(currentWorld==='forest'&&projectSigns)projectSigns.update();renderer.render(currentWorld==='ocean'?ocean.scene:currentWorld==='planet'?planet.scene:scene,camera);
}
renderer.setAnimationLoop(frame);
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
}catch(error){console.error(error);window.forestLoad.set(-1,'3D graphics are unavailable. Try a WebGL-enabled browser.');host.hidden=true;status.textContent='3D background is unavailable on this device.';}

