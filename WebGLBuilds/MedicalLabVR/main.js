import {installLighting,bakeFloor} from './lighting.js?v=2';
import {hand} from './hands.js?v=11';
import {labPanel,steps,browserTopics} from './lab-ui.js?v=5';
import {createTeleport} from './teleport.js?v=2';
import {installMotion} from './motion.js?v=23';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const teleport=createTeleport();
let motion,guideText,turnLatch=false,topics;
const $=id=>document.getElementById(id);
const scene=new THREE.Scene(); scene.background=new THREE.Color(0xe9edf2);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5)); renderer.setSize(innerWidth,innerHeight);
renderer.outputColorSpace=THREE.SRGBColorSpace; renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local-floor');renderer.xr.setFramebufferScaleFactor(.85);
$('view').appendChild(renderer.domElement);
const camera=new THREE.PerspectiveCamera(68,innerWidth/innerHeight,.035,100);
const rig=new THREE.Group();scene.add(rig);rig.add(camera);

// Portfolio return sign, placed near the lab's entry door.
const portfolioURL=$('portfolio').href;
let portfolioSign=null;
$('startExperiment').onclick=()=>{
 $('intro').close();
 focusTask();
};
$('replay').onclick=$('restart').onclick=reset;
for(const button of document.querySelectorAll('.portfolio-return'))button.onclick=returnToPortfolio;
const stepRows=steps.map((label,index)=>{
 const row=document.createElement('li');
 row.textContent=(index+1)+'. '+label;
 $('steps').append(row);
 return row;
});
function showChecklist(){
 $('bookTitle').textContent='Experiment Checklist';
 $('instructionsPage').hidden=true;
 $('checklistPage').hidden=false;
 const count=Math.min(motion.step-1,steps.length);
 $('count').textContent='Progress: '+count+' of '+steps.length;
 $('bar').max=steps.length;
 $('bar').value=count;
 $('nextTask').textContent=browserInstruction();
 stepRows.forEach((row,i)=>{
   row.classList.toggle('done',i<count);
   if(i===count)row.setAttribute('aria-current','step');
   else row.removeAttribute('aria-current');
 });
 $('handbook').scrollTop=0;
}
function showTopic(topic){
 $('topicTitle').textContent=topic;
 for(const button of $('topics').children)button.setAttribute('aria-pressed',button.textContent===topic);
 $('cards').replaceChildren();
 for(const [title,description] of topics[topic]){
   const card=document.createElement('article');
   const heading=document.createElement('h4');
   const body=document.createElement('p');
   heading.textContent=title;
   body.textContent=description;
   card.append(heading,body);
   $('cards').append(card);
 }
}
const stations=[],markerGroup=new THREE.Group();
scene.add(markerGroup);
function resizeMarkers(){
 const size=renderer.xr.isPresenting||document.body.dataset.input==='touch' ? .30 : .17;
 for(const marker of stations)marker.scale.set(size,size,1);
}
function setInput(touch){
 const input=touch?'touch':'mouse';
 if(document.body.dataset.input===input)return;
 document.body.dataset.input=input;
 resizeMarkers();
 $('startExperiment').textContent=touch?'▶  Start on touch screen':'▶  Start on desktop';
 topics=browserTopics(touch);
 $('topics').replaceChildren();
 for(const name of Object.keys(topics)){
   const button=document.createElement('button');
   button.textContent=name;
   button.onclick=()=>showTopic(name);
   $('topics').append(button);
 }
 if($('handbook').open&&!$('instructionsPage').hidden)showTopic(Object.keys(topics)[0]);
}
function browserInstruction(){
 const text=selected?(selected.stack?'Select an empty bay to place the stack.':'Select the matching ring to connect the tubing.'):motion.desktopInstruction.replace('\n',' ');
 return document.body.dataset.input==='touch'?text.replaceAll('Click','Tap').replaceAll('click','tap'):text;
}
const coarse=matchMedia('(pointer: coarse)');
setInput(coarse.matches);
coarse.addEventListener('change',()=>setInput(coarse.matches));
window.addEventListener('pointerdown',e=>setInput(e.pointerType==='touch'||e.pointerType==='pen'),true);
$('openChecklist').onclick=()=>{
 showChecklist();
 $('handbook').showModal();
};
$('instructions').onclick=()=>{
 $('bookTitle').textContent='Experiment Instructions';
 $('checklistPage').hidden=true;
 $('instructionsPage').hidden=false;
 showTopic(Object.keys(topics)[0]);
 $('handbook').scrollTop=0;
 $('topics').firstElementChild.focus();
};
$('backToChecklist').onclick=()=>{showChecklist();$('instructions').focus();};
$('resume').onclick=$('closeBook').onclick=()=>$('handbook').close();
function returnToPortfolio(){
 const session=renderer.xr.getSession();
 if(session){session.end().catch(()=>{}).finally(()=>{window.location.href=portfolioURL;});}
 else window.location.href=portfolioURL;
}
function addPortfolioSign(){
 const door=lab.getObjectByName('Door_1')||lab.getObjectByName('Door_2');
 const bounds=door?new THREE.Box3().setFromObject(door):null;
 if(!bounds||bounds.isEmpty())return;
 const pos=new THREE.Vector3(bounds.min.x-.63,1.42,bounds.max.z+.035);
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;
 const ctx=canvas.getContext('2d');ctx.fillStyle='#103b48';ctx.beginPath();ctx.roundRect(8,8,1008,240,34);ctx.fill();
 ctx.strokeStyle='#8cece4';ctx.lineWidth=9;ctx.stroke();ctx.fillStyle='#ffffff';ctx.font='bold 57px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('Back to Aimee’s Portfolio',512,130);
 const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
 portfolioSign=new THREE.Mesh(new THREE.PlaneGeometry(1.08,.27),new THREE.MeshBasicMaterial({map:tex,transparent:true,side:THREE.DoubleSide,depthTest:true}));
 portfolioSign.position.copy(pos);
 scene.add(portfolioSign);
}
let vrDialog=null,vrIntroPending=false,completionShown=false;
function dismissVRDialog(){
 vrDialog?.dispose();
 vrDialog=null;
 markerGroup.visible=showStations;
}
function showVRDialog(kind,xrFrame,station){
 hideInfo();
 teleport.cancel();
 dismissVRDialog();
 markerGroup.visible=false;
 vrDialog=labPanel(scene,canvasTex,kind,station);
 const {mesh}=vrDialog;
 const ref=renderer.xr.getReferenceSpace();
 const pose=xrFrame&&ref?xrFrame.getViewerPose(ref):null;
 const origin=rig.localToWorld(new THREE.Vector3().copy(pose?.transform.position??camera.position));
 const direction=new THREE.Vector3(0,0,-1).applyQuaternion(pose?.transform.orientation??camera.quaternion);
 direction.applyQuaternion(rig.quaternion);
 if(!station)direction.y=0;
 if(direction.lengthSq()<.001)direction.set(0,0,-1).applyQuaternion(rig.quaternion);
 mesh.position.copy(origin).addScaledVector(direction.normalize(),1.45);
 if(!station)mesh.position.y-=.08;
 mesh.lookAt(origin);
 mesh.visible=true;
 mesh.updateMatrixWorld(true);
}
function updateDialogs(xrFrame){
 const vr=renderer.xr.isPresenting;
 if(vr&&vrIntroPending){
   showVRDialog('intro',xrFrame);
   vrIntroPending=false;
 }
 if(motion.step>motion.stepCount&&!completionShown){
   completionShown=true;
   hideInfo();
   if(vr)showVRDialog('complete',xrFrame);
   else{
     $('handbook').close();
     $('success').showModal();
   }
 }
 if(vrDialog)vrDialog.update(motion.step,motion.desktopInstruction);
}
const spawn=new THREE.Vector3(-4.16385,0,-.95005); const spawnYaw=-Math.PI/2;let pitch=0,loaded=false,showStations=true;
function reset(){if(loaded)cancelPointer();dismissVRDialog();$('handbook').close();$('success').close();completionShown=false;teleport.cancel();turnLatch=false;motion?.reset();rig.position.copy(spawn);rig.rotation.set(0,spawnYaw,0);pitch=0;camera.rotation.set(0,0,0);camera.position.set(0,renderer.xr.isPresenting?0:1.65,0);hideInfo();if(loaded&&!renderer.xr.isPresenting)focusTask();}
reset();
const pmrem=new THREE.PMREMGenerator(renderer);const room=new RoomEnvironment();const env=pmrem.fromScene(room,.04);scene.environment=env.texture;room.dispose();pmrem.dispose();
installLighting(scene);
let lab;const shellColliders=[],obstacles=[];

const data=[
 {title:'Cell culture manipulator',text:'A large apparatus for handling stacked cell-culture vessels. Explore its pump, connectors, clamps and control components.',pos:[-.63,1.80,-1.04]},
 {title:'Incubator',text:'An enclosed laboratory unit designed to maintain controlled conditions for cell culture. Inspect the cabinet, doors and control panel.',pos:[-3.25,1.92,2.13]},
 {title:'Cold storage',text:'Temperature-controlled storage units for laboratory materials. Look for the cabinet displays and stainless-steel housings.',pos:[-5.03,1.65,4.0]},
 {title:'Laboratory workbench',text:'The preparation area includes a long work surface, stools and nearby laboratory supplies.',pos:[2.12,1.62,1.50]},
];
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
function woodTexture(){const t=canvasTex(1024,1024,(g,w,h)=>{g.fillStyle='#70492b';g.fillRect(0,0,w,h);for(let i=0;i<12;i++){const x=i*w/12;g.fillStyle=i%2?'#6c4528':'#7b5230';g.fillRect(x,0,w/12+2,h);g.strokeStyle='rgba(35,18,7,.34)';g.lineWidth=2;g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();for(let j=0;j<28;j++){const y=(j+.5)*h/28+(Math.sin((i*19+j)*.8)*7);g.strokeStyle='rgba(255,255,255,.03)';g.beginPath();g.moveTo(x+6,y);g.bezierCurveTo(x+w/36,y-6,x+w/18,y+6,x+w/12-6,y);g.stroke();}}g.strokeStyle='rgba(25,12,4,.2)';g.lineWidth=3;for(let j=1;j<30;j++){const y=j*h/30;g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}});t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2.4,2.4);return t;}
const palette={wall:0x89b6c2,ceiling:0xdbe4e8,frame:0x243544,cabinet:0x314759,darkMetal:0x23262d,steel:0xb5bfc9,plastic:0xe7e8ea,glass:0xcfe1ed,red:0xd8252a,darkRed:0x8a1218,pink:0xf28a95,blue:0x3251dd,yellow:0xd8bb3e,green:0x4ba061,orange:0xf1842d};
const woodMap=woodTexture();
const styleMats={
 wall:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88}),
 doors:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.58,metalness:.12}),
 worktop:new THREE.MeshStandardMaterial({color:0xe0e4e1,roughness:.44}),
 pulls:new THREE.MeshStandardMaterial({color:0x1e303e,roughness:.37,metalness:.45}),
 locker:new THREE.MeshStandardMaterial({color:0x45697d,roughness:.55,metalness:.12}),
 ceiling:new THREE.MeshStandardMaterial({color:palette.ceiling,roughness:.95,metalness:0}),
 floor:new THREE.MeshStandardMaterial({map:woodMap,color:0xffffff,roughness:.72,metalness:.03}),
 frame:new THREE.MeshStandardMaterial({color:palette.frame,roughness:.5,metalness:.32}),
 cabinet:new THREE.MeshStandardMaterial({color:palette.cabinet,roughness:.44,metalness:.24}),
 darkMetal:new THREE.MeshStandardMaterial({color:palette.darkMetal,roughness:.36,metalness:.68}),
 steel:new THREE.MeshStandardMaterial({color:palette.steel,roughness:.24,metalness:.93}),
 plastic:new THREE.MeshStandardMaterial({color:palette.plastic,roughness:.54,metalness:.08}),
 glass:new THREE.MeshStandardMaterial({color:palette.glass,roughness:.22,transparent:true,opacity:.22,depthWrite:false}),
 red:new THREE.MeshStandardMaterial({color:palette.red,roughness:.38,metalness:.28}),
 darkRed:new THREE.MeshStandardMaterial({color:palette.darkRed,roughness:.42,metalness:.22}),
 pink:new THREE.MeshStandardMaterial({color:palette.pink,roughness:.5,metalness:.08}),
 blue:new THREE.MeshStandardMaterial({color:palette.blue,roughness:.35,metalness:.22}),
 yellow:new THREE.MeshStandardMaterial({color:palette.yellow,roughness:.45,metalness:.12}),
 green:new THREE.MeshStandardMaterial({color:palette.green,roughness:.45,metalness:.12}),
 orange:new THREE.MeshStandardMaterial({color:palette.orange,roughness:.45,metalness:.12})
};
function looksPink(matName){return /Opaque_Red_Liquid|M_LiquidX_Master(3|8|9)|Liquid_Container/i.test(matName);}
function styledMaterial(meshName, mat){const name=mat?.name||'';
 if(meshName==='Floor1'||name==='M_Wood_Oak')return styleMats.floor;
 if(name==='MI_Locker_Color')return styleMats.locker;
 if(meshName==='Ceiling1'||name==='MI_Ceiling')return styleMats.ceiling;
 if(meshName==='Windows'||name==='M_Glass')return styleMats.glass;
 if(meshName==='Window_Frames')return styleMats.frame;
 if(/^Door_/i.test(meshName)||name==='MI_Door')return styleMats.frame;
 if(name==='MI_Lab_Desk_Top'||meshName==='Office_Desk_1')return styleMats.worktop;
 if(meshName==='Office_Desk')return styleMats.locker;
 if(meshName==='Lab_Desk_1')return styleMats.pulls;
 if(name==='MI_Exterior_Window_Frames')return styleMats.frame;
 if(name==='MI_Stainless_Steel_Window_Frames')return /Window|Control_Panel|Locker|Metal_Shelf/i.test(meshName)?styleMats.darkMetal:styleMats.steel;
 if(name==='MI_Black_Plastic')return /Monitor|Office_Chair|Lab_Desk|Control_Panel|Locker|Anti_Fatigue_Mat|Sticky_Mat/i.test(meshName)?styleMats.cabinet:styleMats.darkMetal;
 if(name==='MI_Brushed_Stainless_Steel'||name==='M_Metal_Burnished_Steel')return styleMats.steel;
 if(name==='MI_Incubator_Plastic'||name==='MI_Manipulator_White'||name==='MI_White_Plastic'||name==='MI_Shiny_White'||name==='M_White')return styleMats.plastic;
 if(name==='MI_Primary_Red'||name==='MI_Manipulator_Red')return styleMats.red;
 if(name==='M_Dark_Red')return styleMats.darkRed;
 if(name==='MI_Primary_Blue')return styleMats.blue;
 if(name==='MI_Manipulator_Yellow')return styleMats.yellow;
 if(name==='MI_Manipulator_Green')return styleMats.green;
 if(name==='MI_Manipulator_Orange')return styleMats.orange;
 if(name==='MI_Liquid_Container'&&/^(Tube_Connector_1_1|StaticMesh(02[4-7]|102[5-7]|2001))$/.test(meshName))return styleMats.plastic;
 if(looksPink(name)||/Liquid_Waste|White_StaticMesh20|StaticMesh\.00[123]|Cell_Factory_Stack/i.test(meshName))return styleMats.pink;
 return mat;
}
function tintSurfaces(mesh,wall){
 const positions=mesh.geometry.attributes.position;
 const colors=new THREE.BufferAttribute(new Float32Array(positions.count*3),3);
 const p=new THREE.Vector3(),color=new THREE.Color();
 const accent=new THREE.Color(0x427f8d);
 const cabinet=new THREE.Color(0x294355),drawer=new THREE.Color(0x497f98);
 const upperDrawer=new THREE.Color(0x70a2b6);
 for(let i=0;i<positions.count;i++){
   p.fromBufferAttribute(positions,i).applyMatrix4(mesh.matrixWorld);
   if(wall){
     color.set(mesh.name==='Divider_Wall'?accent:palette.wall);
     // Darker at the floor and under the ceiling, brighter at window height.
     color.multiplyScalar(.68+.32*Math.sin(Math.PI*THREE.MathUtils.clamp(p.y/2.9,0,1)));
   }else{
     // The doors and drawer fronts share the cabinet mesh in the export.
     color.copy(p.x<2.705&&p.y>.15?(p.y>.78?upperDrawer:drawer):cabinet);
     if(p.y<.17||p.y>.98)color.multiplyScalar(.58);
   }
   colors.setXYZ(i,color.r,color.g,color.b);
 }
 mesh.geometry.setAttribute('color',colors);
 mesh.material=wall?styleMats.wall:styleMats.doors;
}
function applyReferenceLook(){
 lab.updateMatrixWorld(true);
 bakeFloor(lab,woodMap);
 lab.traverse(o=>{
   if(!o.isMesh)return;
   if(o.name==='SM_SkySphere')o.visible=false;
   if(/^Walls_\d+$/.test(o.name)||o.name==='Divider_Wall')tintSurfaces(o,true);
   else if(o.name==='Lab_Desk')tintSurfaces(o,false);
   else if(Array.isArray(o.material))o.material=o.material.map(m=>styledMaterial(o.name,m));
   else o.material=styledMaterial(o.name,o.material);
 });
}
function markerTexture(i){return canvasTex(256,256,(g,w,h)=>{g.clearRect(0,0,w,h);g.beginPath();g.arc(128,128,91,0,Math.PI*2);g.fillStyle='#103944';g.fill();g.lineWidth=10;g.strokeStyle='#8be9df';g.stroke();g.fillStyle='#f5ffff';g.font='bold 94px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('i',128,126);});}
const sharedMarker=markerTexture();
for(const s of data){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:sharedMarker,transparent:true,depthWrite:false,depthTest:true}));sp.position.set(...s.pos);sp.userData.station=s;markerGroup.add(sp);stations.push(sp);}
resizeMarkers();
function openInfo(s){
 if(renderer.xr.isPresenting){
   showVRDialog('station',renderer.xr.getFrame(),s);
   return;
 }
 markerGroup.visible=false;
 $('infoTitle').textContent=s.title;
 $('infoText').textContent=s.text;
 $('info').hidden=false;
}
function hideInfo(){
 $('info').hidden=true;
 markerGroup.visible=showStations&&!vrDialog;
}
$('close').onclick=hideInfo;$('stations').onclick=()=>{showStations=!showStations;$('stations').textContent='Stations: '+(showStations?'on':'off');hideInfo();};$('reset').onclick=reset;
function addBox(obj){const b=new THREE.Box3().setFromObject(obj);if(b.isEmpty()||b.min.y>1.15||b.max.y<.25)return;const size=b.getSize(new THREE.Vector3());if(size.x<.1||size.z<.1||size.x>9||size.z>9)return;obstacles.push(b);}
function installColliders(){lab.updateMatrixWorld(true);lab.traverse(o=>{if(o.isMesh&&/^(Walls|Divider[ _]Wall|Door_1|Door_2|Airlock_Door|Windows)(_|\.|$)/i.test(o.name))shellColliders.push(o);});
 // Parent/root names in this GLB are mostly Unreal actor names. Mesh names identify the major furniture.
 lab.traverse(o=>{if(o.isMesh&&/^(Cold_Storage|Office_Desk|Lab_Desk|Metal_Shelf|Locker|Stainless_Steel_Bench|Stainless_Steel_Sink|Hallway_Coffee_Table|Incubator_Body|Manipulator_body|Cart_Housing)(_|\.|$)/i.test(o.name))addBox(o);});
 // Some imported meshes are children of multi-material groups and may have different generated names.
 for(const name of ['Walls','Divider Wall','Divider_Wall','Door_1','Door_2','Windows']){const root=lab.getObjectByName(name);root?.traverse(o=>{if(o.isMesh&&!shellColliders.includes(o))shellColliders.push(o);});}
 // Known machine footprints supplement the automatic bounding boxes.
 for(const a of [[-.31,-1.85,1.49,.27],[-4.15,2.45,-2.32,3.63],[-6.46,2.52,-5.23,5.2],[2.64,-2.17,3.42,5.16]])obstacles.push(new THREE.Box3(new THREE.Vector3(a[0],0,a[1]),new THREE.Vector3(a[2],2,a[3])));
 console.log('Lab collision geometry',shellColliders.length,'solid boxes',obstacles.length);
}
const loader=new GLTFLoader();loader.load('./assets/lab.glb',gltf=>{lab=gltf.scene;lab.position.y=-.629534;scene.add(lab);lab.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});applyReferenceLook();installColliders();motion=installMotion(lab,scene,canvasTex,obstacles);addPortfolioSign();loaded=true;if(!renderer.xr.isPresenting)$('intro').showModal();$('progress').style.width='100%';$('loadtext').textContent='Loading lab model… 100%';$('loading').hidden=true;},e=>{if(e.total>0){const pct=Math.min(100,Math.floor(e.loaded/e.total*100));$('progress').style.width=pct+'%';$('loadtext').textContent='Loading lab model… '+pct+'%';}else $('loadtext').textContent='Loading lab model… '+(e.loaded/1e6).toFixed(1)+' MB';},e=>{console.error(e);$('loadtext').textContent='Unable to load the lab. Use a local web server or deploy this folder to HTTPS, and check that assets/lab.glb exists.';});
// A browser with WebXR can still be used with a mouse or touch screen.
if(navigator.xr){
 navigator.xr.isSessionSupported('immersive-vr').then(supported=>{
   if(!supported)return;
   const button=document.createElement('button');
   button.textContent='Enter VR';
   $('vrmount').appendChild(button);
   $('enterVR').hidden=false;
   button.onclick=$('enterVR').onclick=async()=>{
     try{
       const session=await navigator.xr.requestSession('immersive-vr',{
         optionalFeatures:['local-floor','bounded-floor','layers']
       });
       await renderer.xr.setSession(session);
     }catch(error){
       console.warn('Unable to start VR',error);
       $('xrstatus').textContent='Unable to start VR. Check your headset connection.';
       if($('intro').open)$('enterVR').textContent='Retry VR';
     }
   };
 }).catch(error=>console.warn('VR support check failed',error));
}
renderer.xr.addEventListener('sessionstart',()=>{resizeMarkers();cancelPointer();vrIntroPending=true;$('intro').close();hideInfo();camera.position.set(0,0,0);camera.rotation.set(0,0,0);rig.position.copy(spawn);rig.rotation.y=spawnYaw;keys.clear();});
renderer.xr.addEventListener('sessionend',()=>{resizeMarkers();vrIntroPending=false;reset();});
const keys=new Set();window.addEventListener('keydown',e=>{if(!renderer.xr.isPresenting&&loaded&&!document.querySelector('dialog[open]')&&!e.repeat){if(e.code==='KeyF')focusTask();if(e.code==='KeyC')$('openChecklist').click();}if(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();keys.add(e.code);}if(e.code==='Escape'){hideInfo();cancelPointer();}});window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>keys.clear());
for(const b of document.querySelectorAll('[data-key]')){b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.key);});for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>keys.delete(b.dataset.key));}
const ray=new THREE.Raycaster();const moveRay=new THREE.Raycaster();const v=new THREE.Vector3();const radius=.18;
function valid(x,z){if(x< -6.23||x>6.23||z< -7.75||z>7.75)return false;return !obstacles.some(b=>x>b.min.x-radius&&x<b.max.x+radius&&z>b.min.z-radius&&z<b.max.z+radius);}
function crossesWall(x,z,nx,nz,padding=radius){const dx=nx-x,dz=nz-z,len=Math.hypot(dx,dz);if(len<1e-6)return false;const dir=new THREE.Vector3(dx/len,0,dz/len);for(const offset of [-padding,0,padding])for(const y of [.55,1.22]){moveRay.set(new THREE.Vector3(x-dir.z*offset,y,z+dir.x*offset),dir);moveRay.far=len+padding;if(moveRay.intersectObjects(shellColliders,false).length)return true;}return false;}
function step(dx,dz,offset){
 if(!loaded)return;
 const x=rig.position.x+(offset?.x??0),z=rig.position.z+(offset?.z??0);
 const nextX=valid(x+dx,z)&&!crossesWall(x,z,x+dx,z)?x+dx:x;
 rig.position.x+=nextX-x;
 if(valid(nextX,z+dz)&&!crossesWall(nextX,z,nextX,z+dz))rig.position.z+=dz;
}
function stackRay(e){
 const b=canvas.getBoundingClientRect();
 ray.setFromCamera(new THREE.Vector2(2*(e.clientX-b.left)/b.width-1,1-2*(e.clientY-b.top)/b.height),camera);
 return ray.ray;
}
const canvas=renderer.domElement;
let drag=null,selected=null;
function pointerHit(e){
 camera.updateWorldMatrix(true,false);
 stackRay(e);
 const pixels=e.pointerType==='touch'?25:8;
 return motion.pointerHit(ray,pixels*2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))/canvas.clientHeight);
}
function cancelPointer(){
 const action=drag||selected;
 action?.tube?.(null,true,true);
 action?.latch?.(0,true,true);
 action?.door?.(0,true,true);
 if(action?.stack)motion.bays.end(true);
 drag=selected=null;
}
canvas.addEventListener('pointerdown',e=>{
 if(!loaded||renderer.xr.isPresenting||drag||e.button!==0)return;
 canvas.setPointerCapture(e.pointerId);
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,dist:0};
 if(selected){
   Object.assign(drag,selected,{placing:true});
   selected=null;
   return;
 }
 const hit=pointerHit(e);
 drag.door=motion.startDoor(hit,ray.ray);
 drag.tube=motion.startTube(hit,ray.ray);
 drag.stack=motion.bays.begin(hit?.object);
 drag.latch=motion.startLatch(hit);
 drag.push=motion.startPush(hit);
 drag.action=hit;
});
function movePointer(e,end){
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 drag.dist=Math.max(drag.dist,Math.hypot(dx,dy));
 if(drag.door)drag.door(dx/(canvas.clientWidth*.22),end);
 else if(drag.latch)drag.latch(dy/(canvas.clientHeight*.16),end);
 else if(drag.push)drag.push(-dy/(canvas.clientHeight*.22),end,dx/(canvas.clientWidth*.22));
 else if(drag.tube||drag.stack){
   if(!drag.placing&&drag.dist<7){
     if(end)selected={stack:drag.stack,tube:drag.tube};
     return;
   }
   const pointer=stackRay(e);
   if(drag.tube)drag.tube(pointer,end);
   else{
     motion.bays.move(pointer,e.pointerType==='touch' ? .18 : .145);
     if(end)motion.bays.end();
   }
 }else if(!end&&drag.dist>=7){
   drag.x=e.clientX;
   drag.y=e.clientY;
   rig.rotation.y-=dx*.003;
   pitch=THREE.MathUtils.clamp(pitch-dy*.003,-1.3,1.3);
   camera.rotation.x=pitch;
 }else if(end&&drag.dist<7){
   const hit=pointerHit(e);
   if(hit?.object===drag.action?.object&&hit)hit.activate?.();
   else if(!hit&&portfolioSign&&ray.intersectObject(portfolioSign,false).length)returnToPortfolio();
   else if(!hit&&markerGroup.visible){
     const station=ray.intersectObjects(stations,false)[0];
     if(station)openInfo(station.object.userData.station);
   }
 }
}
canvas.addEventListener('pointermove',e=>{
 if(renderer.xr.isPresenting||!loaded)return;
 if(drag?.id===e.pointerId)movePointer(e,false);
 else if(!drag&&e.pointerType==='mouse')canvas.toggleAttribute('data-target',!!pointerHit(e));
});
canvas.addEventListener('pointerup',e=>{
 if(drag?.id!==e.pointerId)return;
 movePointer(e,true);
 drag=null;
});
canvas.addEventListener('pointercancel',e=>{if(drag?.id===e.pointerId)cancelPointer();});
window.addEventListener('blur',cancelPointer);
// VR controllers and left-stick teleport marker.
const controllers=[];
function aim(c){const origin=c.getWorldPosition(new THREE.Vector3()),dir=new THREE.Vector3(0,0,-1).applyQuaternion(c.getWorldQuaternion(new THREE.Quaternion())).normalize();ray.set(origin,dir);ray.camera=renderer.xr.getCamera();ray.far=12;
 if(vrDialog)return vrDialog.hit(ray);
 const menuHit=motion?.menu.hit(ray);
 if(menuHit)return menuHit;
 if(portfolioSign){const h=ray.intersectObject(portfolioSign,false)[0];if(h)return {kind:'portfolio',dist:h.distance};}
 const grip=controllers.find(r=>r.c===c)?.grip;
 const action=motion?.hit(ray,grip?.visible?grip:undefined);if(action)return action;
 if(markerGroup.visible){const h=ray.intersectObjects(stations,false)[0];if(h)return {kind:'station',dist:h.distance,station:h.object.userData.station};}
}
for(let i=0;i<2;i++){
 const c=renderer.xr.getController(i);
 rig.add(c);
 const geom=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3(0,0,-1)]);
 const line=new THREE.Line(geom,new THREE.LineBasicMaterial({color:0x8fe6de,transparent:true,opacity:.8}));
 line.scale.z=3;line.visible=false;c.add(line);
 const rec={...hand(rig,renderer.xr.getControllerGrip(i),c),c,line,source:null,connected:false};
 controllers.push(rec);
 c.addEventListener('connected',e=>{rec.source=e.data;rec.connected=true;line.visible=true;});
 c.addEventListener('disconnected',()=>{
   rec.connected=false;
   motion?.release(rec);
   rec.source=null;rec.hover=null;rec.dragInput=null;line.visible=false;
 });
 function release(input){
   if(rec.dragInput!==input)return;
   motion?.release(rec);
   rec.dragInput=null;
 }
 c.addEventListener('squeezestart',()=>{
   if(vrDialog)return;
   if(teleport.active){teleport.cancel();return;}
   if(!rec.drag&&motion?.grab(rec,aim(c)))rec.dragInput='grip';
 });
 c.addEventListener('squeezeend',()=>release('grip'));
 c.addEventListener('selectstart',()=>{
   if(!loaded||rec.drag||teleport.active)return;
   const a=aim(c);
   if(!a)return;
   if(a.kind==='motion'){
     if(motion.grab(rec,a,true))rec.dragInput='trigger';
     else a.activate?.();
     rec.source?.gamepad?.hapticActuators?.[0]?.pulse(.42,45);
   }else if(a.kind==='portfolio')returnToPortfolio();
   else if(a.kind==='dismiss')dismissVRDialog();
   else if(a.kind==='instructions')showVRDialog('instructions',renderer.xr.getFrame());
   else if(a.kind==='replay')reset();
   else if(vrDialog)vrDialog.select(a.kind);
   else if(a.kind==='station')openInfo(a.station);
 });
 c.addEventListener('selectend',()=>release('trigger'));
}

function axes(src){
 const a=src?.gamepad?.axes;
 if(!a||a.length<2)return [0,0];
 // XR Standard reserves the first pair for a touchpad. Some controllers
 // report the stick there even when they expose a second, idle pair.
 if(a.length>=4&&Math.hypot(a[2],a[3])>.18)return [a[2],a[3]];
 return [a[0],a[1]];
}
function dead(x){return Math.abs(x)<.18?0:x;}
function updateVR(dt,xrFrame){
 const left=controllers.find(r=>r.source?.handedness==='left');
 const right=controllers.find(r=>r.source?.handedness==='right');
 const sources=Array.from(renderer.xr.getSession()?.inputSources??[]);
 const leftInput=sources.find(s=>s.handedness==='left'&&s.gamepad)??left?.source;
 const rightInput=sources.find(s=>s.handedness==='right'&&s.gamepad)??right?.source;
 const [turn,aimAxis]=axes(leftInput);
 const [strafe,walk]=axes(rightInput);
 const ref=renderer.xr.getReferenceSpace();
 const frame=xrFrame??renderer.xr.getFrame();
 const pose=frame&&ref?frame.getViewerPose(ref):null;
 // The camera is a child of the rig, so its transform is also in tracking space.
 const head=pose?.transform.position??camera.position;
 const facing=pose?.transform.orientation??camera.quaternion;
 const offset=new THREE.Vector3(head.x,0,head.z).applyQuaternion(rig.quaternion);
 const origin=rig.position.clone().add(offset);
 const clear=(x,z)=>valid(x,z)&&!crossesWall(origin.x,origin.z,x,z);
 const pad=leftInput?.gamepad;
 const stickPressed=pad?.buttons[pad.axes.length>=4?3:2]?.pressed;
 const pointer=left?.c.visible?left.c:left?.grip;

 if(!vrDialog&&!controllers.some(r=>r.drag)&&teleport.frame(pointer,stickPressed?-1:aimAxis,scene,rig,offset,clear)){
   for(const rec of controllers){
     rec.hover=null;
     rec.line.visible=rec.dot.visible=false;
   }
   return;
 }
 if(!vrDialog&&Math.abs(turn)>.7&&!turnLatch){
   const angle=-Math.sign(turn)*Math.PI/6;
   rig.rotation.y+=angle;
   // Keep the player's head at the pivot when standing off-center.
   offset.applyAxisAngle(new THREE.Vector3(0,1,0),angle);
   rig.position.copy(origin).sub(offset);
   turnLatch=true;
 }
 if(Math.abs(turn)<.3)turnLatch=false;
 const dir=new THREE.Vector3(0,0,-1).applyQuaternion(facing);
 dir.y=0;
 if(dir.lengthSq()<.0001)dir.set(0,0,-1);
 dir.normalize().applyQuaternion(rig.quaternion);
 const side=new THREE.Vector3(-dir.z,0,dir.x);
 const delta=dir.multiplyScalar(-dead(walk)).addScaledVector(side,dead(strafe));
 delta.clampLength(0,1).multiplyScalar(dt*2.5);
 if(!vrDialog)step(delta.x,delta.z,offset);

 for(const rec of controllers){
   if(!rec.connected)continue;
   const a=rec.drag?null:aim(rec.c);
   rec.hover=a?.object;
   if(rec.source?.handedness==='right'){
     (vrDialog??motion.menu).hover(a?.kind);
   }
   rec.dot.visible=!!a&&a.dist>0;
   rec.dot.position.z=-(a?.dist||1);
   rec.dot.scale.setScalar(Math.max(.36,a?.dist||1));
   rec.line.visible=!rec.drag;
   rec.line.material.depthTest=!(vrDialog||a?.kind==='instructions'||a?.kind==='portfolio');
   rec.line.renderOrder=109;
   rec.line.scale.z=a?Math.min(a.dist,10):3;
   rec.line.material.color.set(a?0x178cff:0xc1e5eb);
 }
}

function updateDesktop(dt){
 const forward=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
 const side=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
 const turn=Number(keys.has('KeyQ')||keys.has('ArrowLeft'))-Number(keys.has('KeyE')||keys.has('ArrowRight'));
 rig.rotation.y+=turn*dt*1.5;
 if(forward||side){
   const d=new THREE.Vector3(side,0,-forward).normalize().applyQuaternion(rig.quaternion).multiplyScalar(dt*4);
   step(d.x,d.z);
 }
}
let last=performance.now();renderer.setAnimationLoop((now,xrFrame)=>{const dt=Math.min((now-last)/1000,.05);last=now;if(loaded){
 const guide=$('guide');
 guide.hidden=renderer.xr.isPresenting;
 if(!guide.hidden&&guideText!==browserInstruction()){
   guideText=browserInstruction();
   $('stepNumber').textContent=motion.step<=motion.stepCount?'Step '+motion.step+' of '+motion.stepCount:'Complete';
   $('instruction').textContent=guideText;
   $('taskProgress').max=motion.stepCount;
   $('taskProgress').value=motion.step-1;
 }
 updateDialogs(xrFrame);
 if(renderer.xr.isPresenting)updateVR(dt,xrFrame);
 else if(!$('intro').open&&!$('success').open&&!$('handbook').open)updateDesktop(dt);
 const vr=renderer.xr.isPresenting;
 if(!vrDialog&&!$('handbook').open)motion.update(dt,vr,controllers,vr?camera.getWorldPosition(new THREE.Vector3()):null);
 if(vrDialog)motion.menu.mesh.visible=false;
 if(!vr&&!$('intro').open&&!$('handbook').open&&motion.step<=motion.stepCount&&framedTask!==motion.viewKey&&!drag)focusTask();
 }renderer.render(scene,camera);});
window.addEventListener('resize',()=>{if(renderer.xr.isPresenting)return;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);if(loaded&&!drag)focusTask();});

let framedTask;
$('equipment').onclick=focusTask;
function focusTask(){
 if(!loaded||renderer.xr.isPresenting||motion.step>motion.stepCount)return;
 hideInfo();
 framedTask=motion.viewKey;
 const target=motion.focus();
 const incubator=motion.step>=13&&motion.step<=19;
 const close=motion.step===16||motion.step===17;
 const offset=incubator?new THREE.Vector3(0,0,close?-.55:-1.85):new THREE.Vector3(motion.step===1?-1.65:-1.3,0,.12);
 const travel=motion.step===12||motion.step===20;
 if(travel){
   offset.set(-3.85,.7,-2.65);
   if(camera.aspect<.85)offset.set(-3.85,.85,.58);
 }
 if(motion.step===14||motion.step===19)offset.set(-1.1,0,-1.75);
 if(motion.step>=25)offset.set(-2.1,0,.56);
 if(motion.step===26)offset.set(-.93,0,.25);
 if(motion.step===28)offset.set(-.85,0,-.22);
 if([5,10,21,24].includes(motion.step))offset.set(-.83,0,-.23);
 if(motion.viewKey==='docking')offset.set(-1.55,0,.05);
 if(motion.step===7)offset.set(-1.1,0,.1);
 if(motion.step===8)offset.set(-.94,0,.18);
 if(motion.step===27)offset.set(-1.25,0,.27);
 if(motion.step===15)offset.set(-1.15,0,-1.68);
 if(motion.step===1)offset.set(-1.82,0,.16);
 if(camera.aspect<.85&&!travel){
   offset.multiplyScalar(Math.min(1.8,.85/camera.aspect));
   if(motion.step===1)target.z+=.16;
 }
 rig.position.copy(target).add(offset).setY(offset.y);
 offset.y=0;
 rig.rotation.y=Math.atan2(offset.x,offset.z);
 camera.rotation.x=pitch=Math.atan2(target.y-rig.position.y-camera.position.y,offset.length());
 camera.updateMatrixWorld(true);
}
