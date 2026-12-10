import * as THREE from './vendor/three.module.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';

const definitions = [
 ['01_single_arrow.glb','Rewind AR','Rewind AR Tape Shelf',1.04,1.24,.37,{x:0.00,y:0.01,z:-0.236,rz:0,ry:Math.PI,italic:false}],
 ['02_hanging.glb','Garden AR','Garden AR',.25,1.25,.23,{x:0.00,y:0.02,z:-0.118,rz:0,ry:Math.PI,italic:false}],
 ['03_arch_double.glb','Grammar Glider','Grammar Glider',1.31,1.22,.37,{x:0.00,y:0.02,z:-0.236,rz:0,ry:Math.PI,italic:false}],
 ['04_tall_directional.glb','Thermo Fisher VR','Thermo Fisher Scientific Nunc Automatic Cell Factory Manipulator',2.52,1.52,.39,{x:0.02,y:0.03,z:-0.236,rz:0,ry:Math.PI,italic:false}],
 ['05_opposing_arrows.glb','Multiplayer Basketball AR','Multiplayer Basketball AR',1.12,1.40,.38,{x:0.00,y:0.02,z:-0.236,rz:0,ry:Math.PI,italic:false}],
 ['06_three_plank.glb','Digestion Expedition','Digestion Expedition',1.13,1.18,.25,{x:0.00,y:0.00,z:-0.236,rz:0,ry:Math.PI,italic:false}],
 ['07_double_post_rectangular.glb','Wedding Planner AR','Wedding Planner AR',1.02,1.38,.25,{x:0.00,y:0.01,z:-0.236,rz:0,ry:Math.PI,italic:false}],
 ['08_double_post_arch.glb','VR Escape Room','World War II Escape Room',1.15,1.40,.35,{x:0.00,y:0.02,z:-0.236,rz:0,ry:Math.PI,italic:false}],
 ['01_single_arrow.glb','Poolscape AR','Poolscape AR',1.04,1.24,.37,{x:0,y:.01,z:-.236,rz:0,ry:Math.PI}],
 ['07_double_post_rectangular.glb','TinyTroops AR','TinyTroops AR',1.02,1.38,.25,{x:0,y:.01,z:-.236,rz:0,ry:Math.PI}]
];

const qrProjects = {"Rewind AR": {"url": "https://aimeeshoundev.github.io/AimeeShounDev/WebGLBuilds/Rewind_AR_Tape_Shelf/index.html", "image": "./assets/signs/qr/rewind_ar_tape_shelf.png"}, "Garden AR": {"url": "https://aimeeshoundev.github.io/AimeeShounDev/WebGLBuilds/GardenAR/index.html", "image": "./assets/signs/qr/gardenar.png"}, "Wedding Planner AR": {"url": "https://aimeeshoundev.github.io/AimeeShounDev/WebGLBuilds/VOWSPACE/index.html", "image": "./assets/signs/qr/vowspace.png"}, "Poolscape AR": {"url": "https://aimeeshoundev.github.io/AimeeShounDev/WebGLBuilds/Poolscape_AR/index.html", "image": "./assets/signs/qr/poolscape_ar.png"}, "TinyTroops AR": {"url": "https://aimeeshoundev.github.io/AimeeShounDev/WebGLBuilds/TinyTroopsAR/index.html", "image": "./assets/signs/qr/tinytroopsar.png"}, "Multiplayer Basketball AR": {"url": "https://aimeeshoundev.github.io/AimeeShounDev/WebGLBuilds/SkyboundWorld_GitHub_Render_Ready/github-pages/index.html", "image": "./assets/signs/qr/skyboundworld_github_render_ready.png"}};

function fitText(ctx, label, maxWidth, startSize, family='Lato') {
 let size = startSize;
 do {
   ctx.font = `700 ${size}px ${family}, Arial, sans-serif`;
   size -= 2;
 } while (ctx.measureText(label).width > maxWidth && size > 28);
 return size;
}

async function ensureFonts(){
 if (document.fonts?.load) {
   try {
     await Promise.all([
       document.fonts.load('700 64px Lato'),
       document.fonts.load('700 64px Lato')
     ]);
   } catch (e) {
     console.warn('Lato font preload failed', e);
   }
 }
}

function makeLettering(label, boardW, boardH, placement){
 const c = document.createElement('canvas');
 c.width = 1024;
 c.height = 320;
 const ctx = c.getContext('2d');
 ctx.clearRect(0,0,c.width,c.height);
 const lines = label === 'Multiplayer Basketball AR' ? ['Multiplayer','Basketball AR'] : [label];
 const size = Math.min(...lines.map(line => fitText(ctx,line,910,lines.length>1?126:148))); 
 ctx.textAlign = 'center';
 ctx.textBaseline = 'middle';
 ctx.save();
 ctx.translate(512, 160);
 
 ctx.font = `700 ${size}px Lato, Arial, sans-serif`;
 ctx.lineJoin = 'round';
 ctx.miterLimit = 2;
 ctx.strokeStyle = 'rgba(78, 43, 20, 0.9)';
 ctx.lineWidth = 10;
 lines.forEach((line,i)=>ctx.strokeText(line,0,(i-(lines.length-1)/2)*size*1.02,900));
 ctx.fillStyle = '#f7ebc9';
 ctx.shadowColor = 'rgba(0,0,0,0.22)';
 ctx.shadowBlur = 5;
 ctx.shadowOffsetY = 2;
 lines.forEach((line,i)=>ctx.fillText(line,0,(i-(lines.length-1)/2)*size*1.02,900));
 ctx.restore();
 const tex = new THREE.CanvasTexture(c);
 tex.colorSpace = THREE.SRGBColorSpace;
 tex.needsUpdate = true;
 const mat = new THREE.MeshBasicMaterial({map:tex, transparent:true, depthWrite:false, side:THREE.DoubleSide});
 const lettering = new THREE.Mesh(new THREE.PlaneGeometry(boardW, boardH), mat);
 lettering.position.set(placement?.x || 0, placement?.y || 0, placement?.z || -0.236);
 lettering.rotation.y = placement?.ry ?? Math.PI;
 lettering.rotation.z = 0;
 return lettering;
}

export async function createProjectSigns({scene,camera,host,panel,groundAt,obstacles,stopMovement}) {
 const ray=new THREE.Raycaster(), pointer=new THREE.Vector2(), loader=new GLTFLoader(), signs=[];
 const start=camera.position.clone(); const canvas=host.querySelector('canvas');
 const ui=document.createElement('div');ui.className='project-sign-tools';
 const hint=document.createElement('span');hint.setAttribute('role','status');hint.textContent='Walk up to a wooden sign and click or tap it to view a project.';
 const button=document.createElement('button');button.type='button';button.hidden=true;ui.append(hint,button);panel.append(ui);
 let nearest=null;
 const horizontal=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 function clear(x,z,y,r=.9){const meshes=obstacles.filter(o=>o.box.max.y>y+.25&&o.box.min.y<y+3&&x>o.box.min.x-r&&x<o.box.max.x+r&&z>o.box.min.z-r&&z<o.box.max.z+r).map(o=>o.mesh);for(const dx of [-r,0,r])for(const dz of [-r,0,r]){const floor=groundAt(x+dx,z+dz);if(floor===null||Math.abs(floor-y)>.65)return false;ray.set(new THREE.Vector3(x+dx,y+3,z+dz),new THREE.Vector3(0,-1,0));ray.near=0;ray.far=2.7;if(ray.intersectObjects(meshes,false).length)return false;}return true;}
 function walkable(a,b){const y=groundAt(b.x,b.z);if(y===null||Math.abs(y-a.y)>.75)return false;const d=new THREE.Vector3(b.x-a.x,0,b.z-a.z),len=d.length();for(const h of [.65,1.35]){ray.set(new THREE.Vector3(a.x,a.y+h,a.z),d.clone().normalize());ray.near=0;ray.far=len+.25;const meshes=obstacles.filter(o=>b.x>o.box.min.x-2&&b.x<o.box.max.x+2&&b.z>o.box.min.z-2&&b.z<o.box.max.z+2).map(o=>o.mesh);if(ray.intersectObjects(meshes,false).length)return false;}return true;}
 const queue=[{x:start.x,z:start.z,y:groundAt(start.x,start.z)}], seen=new Set(['0,0']), candidates=[];const step=1.5;
 for(let i=0;i<queue.length&&i<950;i++){const p=queue[i];const distance=horizontal(p,start);if(distance>=4&&distance<=23&&clear(p.x,p.z,p.y))candidates.push(p);if(distance>24)continue;for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=p.x+dx*step,z=p.z+dz*step,key=Math.round((x-start.x)/step)+','+Math.round((z-start.z)/step);if(seen.has(key))continue;const b={x,z};if(!walkable(p,b))continue;seen.add(key);b.y=groundAt(x,z);queue.push(b);}}
 const locations=[];
 for(let i=0;i<definitions.length;i++){const angle=i*2*Math.PI/definitions.length;const target={x:start.x+Math.sin(angle)*(i===0?6:12+(i%3)*2),z:start.z-Math.cos(angle)*(i===0?6:12+(i%3)*2)};let pool=candidates.filter(p=>locations.every(q=>!q||horizontal(p,q)>4));if(!pool.length)pool=candidates.filter(p=>locations.every(q=>!q||horizontal(p,q)>2.5));pool.sort((a,b)=>horizontal(a,target)-horizontal(b,target));locations.push(pool[0]||null);}
 await ensureFonts();
 await Promise.all(definitions.map(async(def,i)=>{const p=locations[i];if(!p)return;const [file,label,title,boardY,boardW,boardH,placement]=def;try{const gltf=await loader.loadAsync('./assets/signs/'+file);const group=new THREE.Group();group.name='ProjectSign_'+label;const model=gltf.scene;model.rotation.x=-Math.PI/2;group.add(model);const scale=[.78,.72,.86,.57,.76,.82,.91,.83,.68,.75][i]??.8;group.scale.setScalar(scale);const offset=i===1?1.1:0;model.position.y=offset;group.position.set(p.x,p.y,p.z);group.rotation.y=Math.atan2(p.x-start.x,p.z-start.z);scene.add(group);
 if(i===1){const post=new THREE.Mesh(new THREE.CylinderGeometry(.07,.09,2.15,7),new THREE.MeshStandardMaterial({color:0x795033}));post.position.set(-.94,1.075,0);group.add(post);const bar=new THREE.Mesh(new THREE.BoxGeometry(1.08,.09,.12),post.material);bar.position.set(-.48,2.12,0);group.add(bar);}
 const lettering=makeLettering(label, boardW, boardH, { ...placement, y:(placement?.y||0)+boardY+offset });
 group.add(lettering);
 group.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(group);const height=box.max.y-p.y;const hit=new THREE.Mesh(new THREE.BoxGeometry(Math.max(.55,box.max.x-box.min.x),height+.16,Math.max(.4,box.max.z-box.min.z)),new THREE.MeshBasicMaterial({visible:false}));hit.position.set(p.x,p.y+(height+.16)/2,p.z);scene.add(hit);signs.push({group,hit,label,title,p});
 }catch(e){console.error('Project sign failed',file,e);}}));
 function showQR(s){
 const info=qrProjects[s.label];
 let dialog=document.getElementById('forestQRDialog');
 if(!dialog){dialog=document.createElement('dialog');dialog.id='forestQRDialog';dialog.className='forest-qr-dialog';document.body.append(dialog);}
 dialog.replaceChildren();
 const close=document.createElement('button');close.type='button';close.className='qr-close';close.textContent='×';close.setAttribute('aria-label','Close QR code');close.onclick=()=>dialog.close();
 const heading=document.createElement('h2');heading.textContent=s.label;heading.id='forestQRTitle';dialog.setAttribute('aria-labelledby',heading.id);
 const caption=document.createElement('p');caption.textContent='Scan with your phone camera to open the AR experience.';
 const img=document.createElement('img');img.src=info.image;img.alt='QR code for '+s.label;img.width=300;img.height=300;
 const launch=document.createElement('a');launch.href=info.url;launch.target='_blank';launch.rel='noopener noreferrer';launch.className='qr-launch';launch.textContent='Launch desktop experience';launch.onclick=e=>{e.preventDefault();dialog.close();window.openPortfolioDesktop?.(info.url,s.title);};
 const details=document.createElement('button');details.type='button';details.className='qr-details';details.textContent='View project details';details.onclick=()=>{dialog.close();requestAnimationFrame(()=>{try{if(!window.openPortfolioSignProject?.(s.title,info.url))throw new Error('Project details unavailable');}catch(error){console.error(error);dialog.showModal();caption.textContent='Project details could not open. You can still launch the experience above.';}});};
 dialog.append(close,heading,caption,img,launch,details);dialog.showModal();
 }
 function open(s){if(!s||document.querySelector('dialog[open]'))return;stopMovement();if(qrProjects[s.label]) showQR(s);else window.openPortfolioSignProject?.(s.title);}
 function pick(e){if(document.body.classList.contains('ocean-active')||!document.body.classList.contains('is-exploring')||e.target!==canvas)return null;const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);ray.near=0;ray.far=35;const hits=ray.intersectObjects(signs.map(s=>s.hit),false);if(!hits.length)return null;const wall=ray.intersectObjects(obstacles.map(o=>o.mesh),false)[0];if(wall&&wall.distance<hits[0].distance)return null;return signs.find(s=>s.hit===hits[0].object);}
 host.addEventListener('click',e=>{const s=pick(e);if(!s)return;e.stopImmediatePropagation();if(horizontal(camera.position,s.p)<=5)open(s);else hint.textContent='Walk closer to '+s.label+' to explore.';},true);
 host.addEventListener('pointermove',e=>{if(!document.body.classList.contains('ocean-active'))canvas.style.cursor=pick(e)?'pointer':'';});
 button.addEventListener('click',()=>open(nearest));window.addEventListener('keydown',e=>{if(!document.body.classList.contains('ocean-active')&&e.code==='KeyF'&&document.body.classList.contains('is-exploring')&&nearest&&!document.querySelector('dialog[open]')){e.preventDefault();open(nearest);}});
 function update(){nearest=null;let best=5;for(const s of signs){const d=horizontal(camera.position,s.p);if(d<best){best=d;nearest=s;}}button.hidden=!nearest;button.textContent=nearest?'View '+nearest.label+' · F':'';hint.textContent=nearest?'Click or tap the wooden sign to view the project, or press F.':`Walk up to any wooden sign and click or tap it to view my work or launch AR.`;}
 return {update,signs};
}
