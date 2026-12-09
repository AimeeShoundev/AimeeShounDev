import * as THREE from './vendor/three.module.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';

const definitions = [
 ['01_single_arrow.glb','Rewind AR','Rewind AR Tape Shelf',1.04,1.24,.37],
 ['02_hanging.glb','Garden AR','Garden AR',.25,1.25,.23],
 ['03_arch_double.glb','Grammar Glider','Grammar Glider',1.31,1.22,.37],
 ['04_tall_directional.glb','Thermo Fisher VR','Thermo Fisher Scientific Nunc Automatic Cell Factory Manipulator',2.52,1.52,.39],
 ['05_opposing_arrows.glb','AR Basketball','Skybound AR Basketball',1.12,1.40,.38],
 ['06_three_plank.glb','Digestion Expedition','Digestion Expedition',1.13,1.18,.25],
 ['07_double_post_rectangular.glb','Wedding Planner','VOWSPACE Wedding Planner',1.02,1.38,.25],
 ['08_double_post_arch.glb','VR Escape Room','World War II Escape Room',1.15,1.40,.35]
];
export async function createProjectSigns({scene,camera,host,panel,groundAt,obstacles,stopMovement}) {
 const ray=new THREE.Raycaster(), pointer=new THREE.Vector2(), loader=new GLTFLoader(), signs=[];
 const start=camera.position.clone(); const canvas=host.querySelector('canvas');
 const ui=document.createElement('div');ui.className='project-sign-tools';
 const hint=document.createElement('span');hint.setAttribute('role','status');hint.textContent='Explore the wooden project signs.';
 const button=document.createElement('button');button.type='button';button.hidden=true;ui.append(hint,button);panel.append(ui);
 let nearest=null;
 const horizontal=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 function clear(x,z,y,r=.9){const meshes=obstacles.filter(o=>o.box.max.y>y+.25&&o.box.min.y<y+3&&x>o.box.min.x-r&&x<o.box.max.x+r&&z>o.box.min.z-r&&z<o.box.max.z+r).map(o=>o.mesh);for(const dx of [-r,0,r])for(const dz of [-r,0,r]){const floor=groundAt(x+dx,z+dz);if(floor===null||Math.abs(floor-y)>.65)return false;ray.set(new THREE.Vector3(x+dx,y+3,z+dz),new THREE.Vector3(0,-1,0));ray.near=0;ray.far=2.7;if(ray.intersectObjects(meshes,false).length)return false;}return true;}
 function walkable(a,b){const y=groundAt(b.x,b.z);if(y===null||Math.abs(y-a.y)>.75)return false;const d=new THREE.Vector3(b.x-a.x,0,b.z-a.z),len=d.length();for(const h of [.65,1.35]){ray.set(new THREE.Vector3(a.x,a.y+h,a.z),d.clone().normalize());ray.near=0;ray.far=len+.25;const meshes=obstacles.filter(o=>b.x>o.box.min.x-2&&b.x<o.box.max.x+2&&b.z>o.box.min.z-2&&b.z<o.box.max.z+2).map(o=>o.mesh);if(ray.intersectObjects(meshes,false).length)return false;}return true;}
 // Search connected walkable ground, not arbitrary positions outside the playable world.
 const queue=[{x:start.x,z:start.z,y:groundAt(start.x,start.z)}], seen=new Set(['0,0']), candidates=[];const step=1.5;
 for(let i=0;i<queue.length&&i<950;i++){const p=queue[i];const distance=horizontal(p,start);if(distance>=4&&distance<=23&&clear(p.x,p.z,p.y))candidates.push(p);if(distance>24)continue;for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=p.x+dx*step,z=p.z+dz*step,key=Math.round((x-start.x)/step)+','+Math.round((z-start.z)/step);if(seen.has(key))continue;const b={x,z};if(!walkable(p,b))continue;seen.add(key);b.y=groundAt(x,z);queue.push(b);}}
 const locations=[];
 for(let i=0;i<definitions.length;i++){const angle=i*Math.PI/4;const target={x:start.x+Math.sin(angle)*(i===0?5:12),z:start.z-Math.cos(angle)*(i===0?5:12)};let pool=candidates.filter(p=>locations.every(q=>horizontal(p,q)>4));if(!pool.length)pool=candidates.filter(p=>locations.every(q=>horizontal(p,q)>2.5));pool.sort((a,b)=>horizontal(a,target)-horizontal(b,target));if(pool.length)locations.push(pool[0]);}
 // Prefer real model geometry; use a camera-facing readable sign title above each model as well.
 await Promise.all(definitions.map(async(def,i)=>{const p=locations[i];if(!p)return;const [file,label,title,boardY,boardW,boardH]=def;try{const gltf=await loader.loadAsync('./assets/signs/'+file);const group=new THREE.Group();group.name='ProjectSign_'+label;const model=gltf.scene;model.rotation.x=-Math.PI/2;group.add(model);const scale=i===3?.95:1.35;group.scale.setScalar(scale);const offset=i===1?1.1:0;model.position.y=offset;group.position.set(p.x,p.y,p.z);group.rotation.y=Math.atan2(p.x-start.x,p.z-start.z);scene.add(group);
 if(i===1){const post=new THREE.Mesh(new THREE.CylinderGeometry(.07,.09,2.15,7),new THREE.MeshStandardMaterial({color:0x795033}));post.position.set(-.94,1.075,0);group.add(post);const bar=new THREE.Mesh(new THREE.BoxGeometry(1.08,.09,.12),post.material);bar.position.set(-.48,2.12,0);group.add(bar);}
 const c=document.createElement('canvas');c.width=1024;c.height=256;const ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);let font=112;do{ctx.font=`bold ${font--}px Georgia`;}while(ctx.measureText(label).width>940&&font>30);ctx.textAlign='center';ctx.textBaseline='middle';ctx.strokeStyle='#4c2b16';ctx.lineWidth=7;ctx.strokeText(label,512,128);ctx.fillStyle='#fff0c9';ctx.fillText(label,512,128);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const mat=new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:THREE.DoubleSide});const lettering=new THREE.Mesh(new THREE.PlaneGeometry(boardW,boardH),mat);lettering.position.set(0,boardY+offset,-.235);lettering.rotation.y=Math.PI;group.add(lettering);
 const marker=new THREE.Sprite(new THREE.SpriteMaterial({map:makeMarker(label),transparent:true,depthTest:true,depthWrite:false}));marker.scale.set(2.8,.68,1);const height=new THREE.Box3().setFromObject(group).max.y-p.y;marker.position.set(p.x,p.y+height+.38,p.z);scene.add(marker);
 group.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(group);const hit=new THREE.Mesh(new THREE.BoxGeometry(Math.max(1,box.max.x-box.min.x),height+.65,Math.max(.7,box.max.z-box.min.z)),new THREE.MeshBasicMaterial({visible:false}));hit.position.set(p.x,p.y+(height+.65)/2,p.z);scene.add(hit);signs.push({group,hit,marker,label,title,p});
 }catch(e){console.error('Project sign failed',file,e);}}));
 function makeMarker(label){const c=document.createElement('canvas');c.width=768;c.height=192;const x=c.getContext('2d');x.fillStyle='#244b36';x.beginPath();x.roundRect(8,8,752,176,45);x.fill();x.strokeStyle='#f4d79e';x.lineWidth=7;x.stroke();x.fillStyle='#fff6dc';x.font='bold 49px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText(label,384,77,700);x.font='32px Arial';x.fillText('Click to explore',384,134);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
 function open(s){if(!s||document.querySelector('dialog[open]'))return;stopMovement();window.openPortfolioSignProject?.(s.title);}
 function pick(e){if(document.body.classList.contains('ocean-active')||!document.body.classList.contains('is-exploring')||e.target!==canvas)return null;const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);ray.near=0;ray.far=35;const hits=ray.intersectObjects(signs.map(s=>s.hit),false);if(!hits.length)return null;const wall=ray.intersectObjects(obstacles.map(o=>o.mesh),false)[0];if(wall&&wall.distance<hits[0].distance)return null;return signs.find(s=>s.hit===hits[0].object);}
 host.addEventListener('click',e=>{const s=pick(e);if(!s)return;e.stopImmediatePropagation();if(horizontal(camera.position,s.p)<=5)open(s);else hint.textContent='Walk closer to '+s.label+' to explore.';},true);
 host.addEventListener('pointermove',e=>{canvas.style.cursor=pick(e)?'pointer':'';});
 button.addEventListener('click',()=>open(nearest));window.addEventListener('keydown',e=>{if(!document.body.classList.contains('ocean-active')&&e.code==='KeyF'&&document.body.classList.contains('is-exploring')&&nearest&&!document.querySelector('dialog[open]')){e.preventDefault();open(nearest);}});
 function update(){const exploring=document.body.classList.contains('is-exploring');nearest=null;let best=5;for(const s of signs){const d=horizontal(camera.position,s.p);s.marker.visible=exploring&&d<20;s.marker.material.opacity=d<5?1:.75;s.marker.scale.set(d<5?3.1:2.8,d<5?.75:.68,1);if(d<best){best=d;nearest=s;}}button.hidden=!nearest;button.textContent=nearest?'View '+nearest.label+' · F':'';hint.textContent=nearest?'Click the nearby sign or use the button.':`Explore ${signs.length} wooden project signs around the forest.`;}
 return {update,signs};
}
