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
 ['01_single_arrow.glb','Poolscape AR','Poolscape AR','AR EXPERIENCE',1.04,1.24,.37,{x:0,y:.01,z:-.246,ry:Math.PI}],
 ['07_double_post_rectangular.glb','TinyTroops AR','TinyTroops AR','AR GAME',1.02,1.38,.25,{x:0,y:.01,z:-.246,ry:Math.PI}],
 ["07_double_post_rectangular.glb", "Unreal VR Physics", "Unreal Engine VR Interaction & Physics", "VR DEMO", 1.02, 1.38, 0.25, {"x": 0, "y": 0.01, "z": -0.246}],
 ["07_double_post_rectangular.glb", "Accurate Angel Paddle Ball AR", "Accurate Angel Paddle Ball AR", "AR DEMO", 1.02, 1.38, 0.25, {"x": 0, "y": 0.01, "z": -0.246}],
 ["07_double_post_rectangular.glb", "Unwelcome Visitors", "Unwelcome Visitors", "VR GAME", 1.02, 1.38, 0.25, {"x": 0, "y": 0.01, "z": -0.246}],
 ["07_double_post_rectangular.glb", "Fun Factory", "Fun Factory", "MATH GAME", 1.02, 1.38, 0.25, {"x": 0, "y": 0.01, "z": -0.246}],
 ["07_double_post_rectangular.glb", "Spanish Conquest", "Spanish Conquest", "HISTORY EXPERIENCE", 1.02, 1.38, 0.25, {"x": 0, "y": 0.01, "z": -0.246}],
 ["07_double_post_rectangular.glb", "Mongol Invasion of China", "Mongol Invasion of China", "HISTORY EXPERIENCE", 1.02, 1.38, 0.25, {"x": 0, "y": 0.01, "z": -0.246}],
 ["07_double_post_rectangular.glb", "Threads of Innovation", "Threads of Innovation", "HISTORY EXPERIENCE", 1.02, 1.38, 0.25, {"x": 0, "y": 0.01, "z": -0.246}],
 ["07_double_post_rectangular.glb", "Great Depression Escape Room", "Great Depression Escape Room", "ESCAPE ROOM", 1.02, 1.38, 0.25, {"x": 0, "y": 0.01, "z": -0.246}]
].filter(d=>window.portfolioDiscovery.worlds.forest.includes(d[2]));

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
 const plaqueWidth = 1.65;
 const plaqueHeight = plaqueWidth * c.height / c.width;
 const lettering = new THREE.Mesh(new THREE.PlaneGeometry(plaqueWidth, plaqueHeight), mat);
 lettering.position.set(placement?.x || 0, placement?.y || 0, placement?.z || -0.246);
 lettering.rotation.y = placement?.ry ?? Math.PI;
 lettering.userData.defaultScale = new THREE.Vector3(1,1,1);
 lettering.userData.material = mat;
 return lettering;
}

export async function createProjectSigns({scene,camera,host,panel,groundAt,obstacles,stopMovement,placement}) {
 const ray=new THREE.Raycaster(), pointer=new THREE.Vector2(), loader=new GLTFLoader(), signs=[];
 const start=camera.position.clone(); const canvas=host.querySelector('canvas');
 const ui=document.createElement('div');ui.className='project-sign-tools';
 const hint=document.createElement('span');hint.setAttribute('role','status');hint.textContent='Explore the forest to discover projects. Walk up to a wooden sign and click or tap it to view a project.';
 const button=document.createElement('button');button.type='button';button.hidden=true;ui.append(hint,button);panel.append(ui);
 let nearest=null;
 const horizontal=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 // Precomputed on mincraftworld.glb.gz from the forest entrance.
 const locations=[{"x": 10, "z": -9, "y": 3}, {"x": 5.5, "z": -39, "y": 3}, {"x": 13, "z": -27, "y": 3}, {"x": 28, "z": -39, "y": 3}, {"x": 17.5, "z": 3, "y": 3}, {"x": 17.5, "z": 18, "y": 3}];
 await Promise.race([ensureFonts(),new Promise(resolve=>setTimeout(resolve,220))]);
 await Promise.all(definitions.map(async(def,i)=>{const a=i*2.39996,r=9+Math.floor(i/5)*5;const p={x:start.x+Math.sin(a)*r,z:start.z-Math.cos(a)*r,y:0};if(placement){[p.x,p.z]=placement(p.x,p.z,1.2);p.y=groundAt(p.x,p.z)??0;}const [file,label,title,category,boardY,boardW,boardH,letterPlacement]=def;try{const group=new THREE.Group();group.name='ProjectSign_'+label;
 // Dedicated exhibit board: consistent proportions, upright and facing the approach.
 const wood=new THREE.MeshStandardMaterial({color:0x69442c,roughness:.87});
 const post=new THREE.Mesh(new THREE.BoxGeometry(.14,1.7,.16),wood);post.position.y=.85;group.add(post);
 const board=new THREE.Mesh(new THREE.BoxGeometry(1.78,.88,.15),wood);board.position.y=1.55;group.add(board);
 group.position.set(p.x,p.y,p.z);group.rotation.y=Math.atan2(p.x-start.x,p.z-start.z);scene.add(group);
 const lettering=makeLettering(label,category,boardW,boardH,{x:0,y:1.55,z:-.081,ry:Math.PI});group.add(lettering);
 group.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(group);const height=box.max.y-p.y;const hit=new THREE.Mesh(new THREE.BoxGeometry(Math.max(.75,box.max.x-box.min.x+.25),height+.3,Math.max(.65,box.max.z-box.min.z+.25)),new THREE.MeshBasicMaterial({visible:false}));hit.position.copy(box.getCenter(new THREE.Vector3()));scene.add(hit);signs.push({group,hit,label,title,p,lettering});window.portfolioDiscovery.register(title,lettering);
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
 function open(s){if(!s||document.querySelector('dialog[open]'))return;stopMovement();if(window.openPortfolioSignProject?.(s.title,qrProjects[s.label]?.url))window.portfolioDiscovery.discover(s.title);}
 function pick(e){if((document.body.classList.contains('ocean-active')||document.body.classList.contains('planet-active'))||!document.body.classList.contains('is-exploring')||e.target!==canvas)return null;const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);ray.setFromCamera(pointer,camera);const hits=signs.flatMap(s=>{const point=ray.ray.intersectBox(new THREE.Box3().setFromObject(s.hit),new THREE.Vector3());return point?[{s,d:point.distanceTo(ray.ray.origin)}]:[];}).filter(h=>h.d<=100).sort((a,b)=>a.d-b.d);return hits[0]?.s||null;}
 host.addEventListener('click',e=>{const s=pick(e);if(!s)return;e.stopImmediatePropagation();open(s);},true);
 host.addEventListener('pointermove',e=>{if(!document.body.classList.contains('ocean-active')&&!document.body.classList.contains('planet-active'))canvas.style.cursor=pick(e)?'pointer':'';});
 button.addEventListener('click',()=>open(nearest));window.addEventListener('keydown',e=>{if(!document.body.classList.contains('ocean-active')&&!document.body.classList.contains('planet-active')&&e.code==='KeyF'&&document.body.classList.contains('is-exploring')&&nearest&&!document.querySelector('dialog[open]')){e.preventDefault();open(nearest);}});
 function update(){nearest=null;let best=5;for(const s of signs){const d=horizontal(camera.position,s.p);const active=d<6;if(s.lettering){const scale=active?1.035:1; s.lettering.scale.set(scale,scale,1); if(s.lettering.material?.color)s.lettering.material.color.set(active?0xfff8ee:0xffffff);} if(d<best){best=d;nearest=s;}}button.hidden=!nearest;button.textContent=nearest?'View '+nearest.label+' · F':'';hint.textContent=nearest?'Click or tap this sign to open the matching project, or press F.':`Explore the forest in every direction to discover project signs. Click or tap a sign to open its project.`;}
 return {update,signs,open,pick};
}
