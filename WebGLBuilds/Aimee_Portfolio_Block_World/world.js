import * as THREE from './vendor/three.module.js';
const host=document.getElementById('portfolioWorld'),status=document.getElementById('worldStatus');
try {
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;host.append(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color('#9ed9ee');scene.fog=new THREE.Fog('#b8e0eb',30,90);
scene.add(new THREE.HemisphereLight(0xe7f8ff,0x555234,2.4));const sun=new THREE.DirectionalLight(0xffe1ac,2.3);sun.position.set(30,50,15);scene.add(sun);
const camera=new THREE.PerspectiveCamera(68,innerWidth/innerHeight,.1,150);camera.rotation.order='YXZ';
const geo=new THREE.BoxGeometry(1,1,1),dummy=new THREE.Object3D();let seed=4971;function rnd(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
function height(x,z){if(Math.abs(x)<3)return 1;return Math.max(0,Math.floor(2+Math.sin(x*.13)*1.5+Math.sin(z*.11)*1.4+Math.cos((x+z)*.08)));}
const groups={grass:[],soil:[],wood:[],leaves:[],stone:[],sand:[],flowers:[]};const trees=[];
for(let x=-48;x<48;x++)for(let z=-48;z<48;z++){
 const h=height(x,z),path=Math.abs(x)<2;
 groups[path?'sand':'grass'].push([x,h-.5,z,1,1,1]);groups.soil.push([x,h-2,z,1,2,1]);
 if(!path&&h>0&&rnd()<.014&&Math.hypot(x,z)>8){const tall=3+Math.floor(rnd()*2);trees.push([x,z]);groups.wood.push([x,h+tall/2,z,.65,tall,.65]);for(let ly=0;ly<3;ly++)for(let dx=-2+ly%2;dx<=2-ly%2;dx++)for(let dz=-2+ly%2;dz<=2-ly%2;dz++)if(Math.abs(dx)+Math.abs(dz)<5-ly)groups.leaves.push([x+dx,h+tall+ly-.5,z+dz,1,1,1]);}
 if(!path&&rnd()<.012)groups.flowers.push([x,h+.2,z,.18,.4,.18]);
}
const colors={grass:0x6fa650,soil:0x896542,wood:0x735039,leaves:0x428855,stone:0x8a9292,sand:0xc9b983,flowers:0xefb348};
for(const [kind,blocks]of Object.entries(groups)){if(!blocks.length)continue;const mesh=new THREE.InstancedMesh(geo,new THREE.MeshLambertMaterial({color:colors[kind]}),blocks.length);blocks.forEach((b,i)=>{dummy.position.set(b[0],b[1],b[2]);dummy.scale.set(b[3],b[4],b[5]);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new THREE.Color(colors[kind]).multiplyScalar(.88+rnd()*.24));});scene.add(mesh);}
// A block-built stone arch frames the main walking path.
const archMat=new THREE.MeshLambertMaterial({color:0x9aaba8});for(const x of [-3,3])for(let y=1;y<7;y++){const b=new THREE.Mesh(geo,archMat);b.position.set(x,y, -15);scene.add(b);}for(let x=-3;x<=3;x++){const b=new THREE.Mesh(geo,archMat);b.position.set(x,7,-15);scene.add(b);}
const cloudMat=new THREE.MeshBasicMaterial({color:0xffffff});for(let i=0;i<18;i++){const c=new THREE.Mesh(new THREE.BoxGeometry(7+rnd()*8,1.5,3+rnd()*4),cloudMat);c.position.set(rnd()*100-50,19+rnd()*8,rnd()*100-50);scene.add(c);}
const keys=new Set();let active=true,exploring=false,yaw=0,pitch=-.08,last=performance.now(),targetY=3;camera.position.set(0,3,10);
const panel=document.getElementById('worldControls'),toggle=document.getElementById('worldExplore'),pause=document.getElementById('worldPause');
function typing(e){return e.target.closest?.('input,textarea,select,[contenteditable="true"]')||document.querySelector('dialog[open]');}
function explore(on){exploring=on;document.body.classList.toggle('world-exploring',on);toggle.textContent=on?'Back to portfolio':'Explore world';toggle.setAttribute('aria-pressed',String(on));keys.clear();}
toggle.onclick=()=>explore(!exploring);pause.onclick=()=>{active=!active;keys.clear();pause.textContent=active?'Pause world':'Resume world';pause.setAttribute('aria-pressed',String(!active));};
window.addEventListener('keydown',e=>{if(e.code==='Escape'&&exploring){explore(false);return;}if(typing(e)||!active||e.ctrlKey||e.metaKey||e.altKey)return;if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyQ','KeyE'].includes(e.code)){keys.add(e.code);e.preventDefault();}});
window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>keys.clear());document.addEventListener('visibilitychange',()=>{keys.clear();last=performance.now();});
let drag=null;renderer.domElement.addEventListener('pointerdown',e=>{if(!exploring)return;drag=[e.clientX,e.clientY];renderer.domElement.setPointerCapture(e.pointerId);});renderer.domElement.addEventListener('pointermove',e=>{if(!drag)return;yaw-=(e.clientX-drag[0])*.004;pitch=THREE.MathUtils.clamp(pitch-(e.clientY-drag[1])*.004,-1.1,1.1);drag=[e.clientX,e.clientY];});renderer.domElement.addEventListener('pointerup',()=>drag=null);renderer.domElement.addEventListener('pointercancel',()=>drag=null);
for(const btn of panel.querySelectorAll('[data-world-key]')){const key=btn.dataset.worldKey;btn.onpointerdown=e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);keys.add(key);};for(const evt of ['pointerup','pointercancel','lostpointercapture'])btn.addEventListener(evt,()=>keys.delete(key));}
function canMove(x,z){return Math.abs(x)<45&&Math.abs(z)<45&&Math.abs(height(Math.round(x),Math.round(z))-height(Math.round(camera.position.x),Math.round(camera.position.z)))<=1&&!trees.some(t=>Math.abs(t[0]-x)<.7&&Math.abs(t[1]-z)<.7);}
function frame(now){requestAnimationFrame(frame);const dt=Math.min((now-last)/1000,.04);last=now;if(document.hidden)return;
 if(active&&!document.querySelector('dialog[open]')){let forward=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));let side=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));yaw+=(Number(keys.has('KeyQ'))-Number(keys.has('KeyE')))*dt*1.5;const len=Math.hypot(forward,side)||1;forward/=len;side/=len;const dx=(-Math.sin(yaw)*forward+Math.cos(yaw)*side)*dt*4,dz=(-Math.cos(yaw)*forward-Math.sin(yaw)*side)*dt*4;if(canMove(camera.position.x+dx,camera.position.z))camera.position.x+=dx;if(canMove(camera.position.x,camera.position.z+dz))camera.position.z+=dz;targetY=height(Math.round(camera.position.x),Math.round(camera.position.z))+1.7;camera.position.y+=(targetY-camera.position.y)*Math.min(dt*12,1);}
 camera.rotation.set(pitch,yaw,0);renderer.render(scene,camera);
}
requestAnimationFrame(frame);status.textContent='WASD / arrows: move · Q/E: turn · Explore: drag to look';window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
}catch(error){host.hidden=true;status.textContent='3D background unavailable on this device.';document.getElementById('worldExplore').disabled=true;document.getElementById('worldPause').disabled=true;}
