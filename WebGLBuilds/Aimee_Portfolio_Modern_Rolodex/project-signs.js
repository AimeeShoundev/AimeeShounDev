import * as THREE from './vendor/three.module.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';

const definitions = [
 ['01_single_arrow.glb','Rewind AR','Rewind AR Tape Shelf','AR EXPERIENCE',1.04,1.24,.37,{x:0.00,y:0.01,z:-0.246,ry:Math.PI}],
 ['02_hanging.glb','Garden AR','Garden AR','AR EXPERIENCE',.25,1.25,.23,{x:0.00,y:0.02,z:-0.128,ry:Math.PI}],
 ['03_arch_double.glb','Grammar Glider','Grammar Glider','GAME-BASED ELA',1.31,1.22,.37,{x:0.00,y:0.02,z:-0.246,ry:Math.PI}],
 ['04_tall_directional.glb','Thermo Fisher VR','Thermo Fisher Scientific Nunc Automatic Cell Factory Manipulator','VR TRAINING',2.52,1.52,.39,{x:0.02,y:0.03,z:-0.246,ry:Math.PI}],
 ['05_opposing_arrows.glb','Multiplayer Basketball AR','Multiplayer Basketball AR','AR EXPERIENCE',1.12,1.40,.38,{x:0.00,y:0.02,z:-0.246,ry:Math.PI}],
 ['06_three_plank.glb','Digestion Expedition','Digestion Expedition','SCIENCE EXPERIENCE',1.13,1.18,.25,{x:0.00,y:0.00,z:-0.246,ry:Math.PI}],
 ['07_double_post_rectangular.glb','Wedding Planner AR','Wedding Planner AR','AR EXPERIENCE',1.02,1.38,.25,{x:0.00,y:0.01,z:-0.246,ry:Math.PI}],
 ['08_double_post_arch.glb','VR Escape Room','World War II Escape Room','WEBGL ESCAPE ROOM',1.15,1.40,.35,{x:0.00,y:0.02,z:-0.246,ry:Math.PI}],
 ['01_single_arrow.glb','Poolscape AR','Poolscape AR','AR EXPERIENCE',1.04,1.24,.37,{x:0,y:.01,z:-.246,ry:Math.PI}],
 ['07_double_post_rectangular.glb','TinyTroops AR','TinyTroops AR','AR GAME',1.02,1.38,.25,{x:0,y:.01,z:-.246,ry:Math.PI}]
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

function roundedRect(ctx,x,y,w,h,r){
 ctx.beginPath();
 ctx.moveTo(x+r,y);
 ctx.arcTo(x+w,y,x+w,y+h,r);
 ctx.arcTo(x+w,y+h,x,y+h,r);
 ctx.arcTo(x,y+h,x,y,r);
 ctx.arcTo(x,y,x+w,y,r);
 ctx.closePath();
}


function splitSignLabel(label){
 const presets = {
   'Wedding Planner AR': ['Wedding','Planner AR'],
   'Multiplayer Basketball AR': ['Multiplayer','Basketball AR'],
   'Digestion Expedition': ['Digestion','Expedition'],
   'Grammar Glider': ['Grammar','Glider'],
   'Poolscape AR': ['Poolscape','AR'],
   'TinyTroops AR': ['TinyTroops','AR'],
   'VR Escape Room': ['VR Escape','Room'],
   'Thermo Fisher VR': ['Thermo Fisher','VR']
 };
 if (presets[label]) return presets[label];
 const words = label.trim().split(/\s+/);
 if (words.length <= 1) return [label];
 if (label.length <= 12) return [label];
 let best = [label], bestScore = Infinity;
 for (let i=1;i<words.length;i++){
   const left = words.slice(0,i).join(' ');
   const right = words.slice(i).join(' ');
   const score = Math.abs(left.length-right.length) + (left.length>16?4:0) + (right.length>16?4:0);
   if (score < bestScore){ bestScore=score; best=[left,right]; }
 }
 return best;
}

function makeLettering(label, category, boardW, boardH, placement){
 const c = document.createElement('canvas');
 c.width = 960;
 c.height = 460;
 const ctx = c.getContext('2d');
 ctx.clearRect(0,0,c.width,c.height);
 const padX=88, padY=32, radius=42;
 const panel={x:padX,y:padY,w:c.width-padX*2,h:c.height-padY*2};
 roundedRect(ctx,panel.x,panel.y,panel.w,panel.h,radius);
 const gradient=ctx.createLinearGradient(0,panel.y,0,panel.y+panel.h);
 gradient.addColorStop(0,'#26332a');
 gradient.addColorStop(1,'#1b231d');
 ctx.fillStyle=gradient;
 ctx.fill();
 ctx.lineWidth=8;
 ctx.strokeStyle='#d8bf7a';
 ctx.stroke();
 ctx.lineWidth=2;
 ctx.strokeStyle='rgba(255,245,214,0.35)';
 roundedRect(ctx,panel.x+10,panel.y+10,panel.w-20,panel.h-20,32);
 ctx.stroke();

 ctx.fillStyle='#d8bf7a';
 ctx.font='700 28px Lato, Arial, sans-serif';
 ctx.textAlign='center';
 ctx.textBaseline='middle';
 ctx.fillText(category, c.width/2, 84, panel.w-80);
 ctx.strokeStyle='rgba(216,191,122,0.45)';
 ctx.lineWidth=2;
 ctx.beginPath(); ctx.moveTo(200,110); ctx.lineTo(c.width-200,110); ctx.stroke();

 const lines = splitSignLabel(label);
 const maxWidth = 620;
 let size = lines.length > 1 ? 82 : 92;
 do {
   ctx.font = `700 ${size}px Lato, Arial, sans-serif`;
   size -= 2;
 } while(lines.some(line=>ctx.measureText(line).width>maxWidth) && size>34);

 ctx.fillStyle='#fbf3de';
 ctx.shadowColor='rgba(0,0,0,0.26)';
 ctx.shadowBlur=6;
 ctx.shadowOffsetY=3;
 const centerY = lines.length>1 ? 212 : 202;
 const lineGap = Math.round(size*0.98);
 lines.forEach((line,i)=>ctx.fillText(line,c.width/2, centerY + (i-(lines.length-1)/2)*lineGap, panel.w-70));

 ctx.shadowColor='transparent';
 ctx.font='600 22px Lato, Arial, sans-serif';
 ctx.fillStyle='rgba(251,243,222,0.8)';
 ctx.fillText('CLICK TO OPEN PROJECT', c.width/2, 356, panel.w-90);

 const tex = new THREE.CanvasTexture(c);
 tex.colorSpace = THREE.SRGBColorSpace;
 tex.needsUpdate = true;
 const mat = new THREE.MeshBasicMaterial({map:tex, transparent:true, depthWrite:false, side:THREE.DoubleSide, color:0xffffff});
 const plaqueWidth = Math.max(boardW*0.72, 0.82);
 const plaqueHeight = Math.max(boardH*1.46, 0.34);
 const lettering = new THREE.Mesh(new THREE.PlaneGeometry(plaqueWidth, plaqueHeight), mat);
 lettering.position.set(placement?.x || 0, placement?.y || 0, placement?.z || -0.246);
 lettering.rotation.y = placement?.ry ?? Math.PI;
 lettering.userData.defaultScale = new THREE.Vector3(1,1,1);
 lettering.userData.material = mat;
 return lettering;
}

export async function createProjectSigns({scene,camera,host,panel,groundAt,obstacles,stopMovement}) {
 const ray=new THREE.Raycaster(), pointer=new THREE.Vector2(), loader=new GLTFLoader(), signs=[];
 const start=camera.position.clone(); const canvas=host.querySelector('canvas');
 const ui=document.createElement('div');ui.className='project-sign-tools';
 const hint=document.createElement('span');hint.setAttribute('role','status');hint.textContent='Follow the project trail. Walk up to a wooden sign and click or tap it to view a project.';
 const button=document.createElement('button');button.type='button';button.hidden=true;ui.append(hint,button);panel.append(ui);
 let nearest=null;
 const horizontal=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 function clear(x,z,y,r=.9){const meshes=obstacles.filter(o=>o.box.max.y>y+.25&&o.box.min.y<y+3&&x>o.box.min.x-r&&x<o.box.max.x+r&&z>o.box.min.z-r&&z<o.box.max.z+r).map(o=>o.mesh);for(const dx of [-r,0,r])for(const dz of [-r,0,r]){const floor=groundAt(x+dx,z+dz);if(floor===null||Math.abs(floor-y)>.65)return false;ray.set(new THREE.Vector3(x+dx,y+3,z+dz),new THREE.Vector3(0,-1,0));ray.near=0;ray.far=2.7;if(ray.intersectObjects(meshes,false).length)return false;}return true;}
 function walkable(a,b){const y=groundAt(b.x,b.z);if(y===null||Math.abs(y-a.y)>.75)return false;const d=new THREE.Vector3(b.x-a.x,0,b.z-a.z),len=d.length();for(const h of [.65,1.35]){ray.set(new THREE.Vector3(a.x,a.y+h,a.z),d.clone().normalize());ray.near=0;ray.far=len+.25;const meshes=obstacles.filter(o=>b.x>o.box.min.x-2&&b.x<o.box.max.x+2&&b.z>o.box.min.z-2&&b.z<o.box.max.z+2).map(o=>o.mesh);if(ray.intersectObjects(meshes,false).length)return false;}return true;}
 const queue=[{x:start.x,z:start.z,y:groundAt(start.x,start.z)}], seen=new Set(['0,0']), candidates=[];const step=1.5;
 for(let i=0;i<queue.length&&i<950;i++){const p=queue[i];const distance=horizontal(p,start);if(distance>=4&&distance<=23&&clear(p.x,p.z,p.y))candidates.push(p);if(distance>24)continue;for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=p.x+dx*step,z=p.z+dz*step,key=Math.round((x-start.x)/step)+','+Math.round((z-start.z)/step);if(seen.has(key))continue;const b={x,z};if(!walkable(p,b))continue;seen.add(key);b.y=groundAt(x,z);queue.push(b);}}
 const curatedTargets={
  'Rewind AR': {x:-9,z:-7},
  'Garden AR': {x:-4.5,z:-7},
  'Wedding Planner AR': {x:0,z:-7},
  'Poolscape AR': {x:4.5,z:-7},
  'TinyTroops AR': {x:9,z:-7},
  'Multiplayer Basketball AR': {x:-9,z:-13},
  'Grammar Glider': {x:-4.5,z:-13},
  'Digestion Expedition': {x:0,z:-13},
  'Thermo Fisher VR': {x:4.5,z:-13},
  'VR Escape Room': {x:9,z:-13}
 };
 const locations=[];
 const used=new Set();
 const pointKey=point=>`${point.x.toFixed(2)},${point.z.toFixed(2)}`;
 for(let i=0;i<definitions.length;i++){
   const signLabel = definitions[i][1];
   const offset=curatedTargets[signLabel]||{x:0,z:-10-i*2};
   const target={x:start.x+offset.x,z:start.z+offset.z};
   let pool=candidates.filter(point=>!used.has(pointKey(point))&&locations.every(other=>!other||horizontal(point,other)>3.5));
   if(!pool.length)pool=candidates.filter(point=>!used.has(pointKey(point))&&locations.every(other=>!other||horizontal(point,other)>2.5));
   if(!pool.length)pool=candidates.filter(point=>!used.has(pointKey(point)));
   pool.sort((a,b)=>horizontal(a,target)-horizontal(b,target));
   const picked=pool[0]||null;
   if(picked)used.add(pointKey(picked));
   locations.push(picked);
 }
 await ensureFonts();
 await Promise.all(definitions.map(async(def,i)=>{const p=locations[i];if(!p)return;const [file,label,title,category,boardY,boardW,boardH,placement]=def;try{const gltf=await loader.loadAsync('./assets/signs/'+file);const group=new THREE.Group();group.name='ProjectSign_'+label;const model=gltf.scene;model.rotation.x=-Math.PI/2;model.traverse(o=>{if(!o.isMesh)return;const mats=Array.isArray(o.material)?o.material:[o.material];for(const m of mats){if(m?.color){m.color.multiply(new THREE.Color(0.78,0.72,0.66));}if('roughness' in m)m.roughness=Math.min(1,(m.roughness??0.8)*1.05);if('metalness' in m)m.metalness=Math.max(0,m.metalness??0);}});group.add(model);const scale=[.78,.72,.86,.57,.76,.82,.91,.83,.68,.75][i]??.8;group.scale.setScalar(scale);const offset=i===1?1.1:0;model.position.y=offset;group.position.set(p.x,p.y,p.z);const faceTarget=new THREE.Vector3(start.x,p.y,start.z+1.5);group.lookAt(faceTarget);group.rotation.x=0;group.rotation.z=0;scene.add(group);
 if(i===1){const post=new THREE.Mesh(new THREE.CylinderGeometry(.07,.09,2.15,7),new THREE.MeshStandardMaterial({color:0x795033}));post.position.set(-.94,1.075,0);group.add(post);const bar=new THREE.Mesh(new THREE.BoxGeometry(1.08,.09,.12),post.material);bar.position.set(-.48,2.12,0);group.add(bar);}
 const lettering=makeLettering(label, category, boardW, boardH, { ...placement, y:(placement?.y||0)+boardY+offset });
 group.add(lettering);
 group.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(group);const height=box.max.y-p.y;const hit=new THREE.Mesh(new THREE.BoxGeometry(Math.max(.75,box.max.x-box.min.x+.25),height+.3,Math.max(.65,box.max.z-box.min.z+.25)),new THREE.MeshBasicMaterial({visible:false}));hit.position.copy(box.getCenter(new THREE.Vector3()));scene.add(hit);signs.push({group,hit,label,title,p,lettering});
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
 const details=document.createElement('button');details.type='button';details.className='qr-details';details.textContent='View project details';details.onclick=()=>{try{dialog.close();if(!window.openPortfolioSignProject?.(s.title,info.url))throw new Error('Project details unavailable');}catch(error){console.error(error);if(!dialog.open)dialog.showModal();caption.textContent='Project details could not open. You can still launch the experience above.';}};
 dialog.append(close,heading,caption,img,launch,details);dialog.showModal();
 }
 function open(s){if(!s||document.querySelector('dialog[open]'))return;stopMovement();window.openPortfolioSignProject?.(s.title,qrProjects[s.label]?.url);}
 function pick(e){if(document.body.classList.contains('ocean-active')||!document.body.classList.contains('is-exploring')||e.target!==canvas)return null;const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);ray.setFromCamera(pointer,camera);const hits=signs.flatMap(s=>{const point=ray.ray.intersectBox(new THREE.Box3().setFromObject(s.hit),new THREE.Vector3());return point?[{s,d:point.distanceTo(ray.ray.origin)}]:[];}).filter(h=>h.d<=100).sort((a,b)=>a.d-b.d);return hits[0]?.s||null;}
 host.addEventListener('click',e=>{const s=pick(e);if(!s)return;e.stopImmediatePropagation();open(s);},true);
 host.addEventListener('pointermove',e=>{if(!document.body.classList.contains('ocean-active'))canvas.style.cursor=pick(e)?'pointer':'';});
 button.addEventListener('click',()=>open(nearest));window.addEventListener('keydown',e=>{if(!document.body.classList.contains('ocean-active')&&e.code==='KeyF'&&document.body.classList.contains('is-exploring')&&nearest&&!document.querySelector('dialog[open]')){e.preventDefault();open(nearest);}});
 function update(){nearest=null;let best=5;for(const s of signs){const d=horizontal(camera.position,s.p);const active=d<6;if(s.lettering){const scale=active?1.035:1; s.lettering.scale.set(scale,scale,1); if(s.lettering.material?.color)s.lettering.material.color.set(active?0xfff8ee:0xffffff);} if(d<best){best=d;nearest=s;}}button.hidden=!nearest;button.textContent=nearest?'View '+nearest.label+' · F':'';hint.textContent=nearest?'Click or tap this sign to open the matching project, or press F.':`The forest signs are arranged in two easy-to-follow rows ahead of you. Click or tap any sign to open the matching project.`;}
 return {update,signs,open,pick};
}
