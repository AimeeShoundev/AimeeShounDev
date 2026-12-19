import * as T from './vendor/three.module.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js'
// Merge fixed siblings only. The lid hinge and its animation tracks stay intact.
function prepareChest(asset){
 const parents=[]
 asset.scene.traverse(p=>{if(p.children.length>2)parents.push(p)})
 for(const p of parents){
 const groups=new Map()
 for(const o of p.children){
 if(!o.isMesh||o.children.length||o.isSkinnedMesh||o.material.transparent||Array.isArray(o.material))continue
 const key=[o.material.uuid,!!o.geometry.index,...Object.keys(o.geometry.attributes)].join('/')
 if(!groups.has(key))groups.set(key,[])
 groups.get(key).push(o)
 }
 for(const group of groups.values()){
 if(group.length<2)continue
 const geo=mergeGeometries(group.map(o=>{o.updateMatrix();return o.geometry.clone().applyMatrix4(o.matrix)}))
 if(geo){p.add(new T.Mesh(geo,group[0].material));p.remove(...group)}
 }
 }
 return asset
}
export function createTreasureSystem({play,canvas,camera,getWorld}){
 const loader=new GLTFLoader(), load=n=>loader.loadAsync(new URL('./assets/treasure/'+n,import.meta.url).href);
 let assets;const provision=()=>assets??=Promise.all([load('chest.glb').then(prepareChest),...Array.from({length:5},(_,i)=>load(`gem-${i+1}.glb`))]);
 const worlds={},ray=new T.Raycaster(),pointer=new T.Vector2();let collected={};try{collected=JSON.parse(localStorage.getItem('portfolio-treasure-v1')||'{}')||{};}catch{}
 const hud=document.createElement('div');hud.className='treasure-hud';hud.setAttribute('aria-live','polite');document.body.append(hud);
 const toast=document.createElement('div');toast.className='treasure-toast';document.body.append(toast);let timer;
 function count(){hud.textContent='💎 '+Object.values(collected).filter(Boolean).length+' / 15 gems';}count();
 function say(s){toast.textContent=s;toast.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>toast.classList.remove('show'),2400);}
 const rand=(a,b)=>a+Math.random()*(b-a);
 async function add(id,scene,floor,clear,spots){if(worlds[id])return;const w=worlds[id]={scene,floor,gems:[],particles:[],opened:false};play.enter(id,scene,floor,clear,play.origin(id),play.aliens(id),()=>[w.chest?.position,...play.avoid(id)]);
 try{const [chest,...gems]=await provision();let p;const candidates=[];for(let i=0;i<160;i++){const a=rand(0,Math.PI*2),r=rand(7,20);const o=play.origin(id);candidates.push([o.x+Math.cos(a)*r,o.z+Math.sin(a)*r]);}candidates.push(...spots);for(const [x,z] of candidates){if(id==='forest'&&x>28&&x<44&&z>-26&&z<7)continue;const y=floor(x,z);if(y==null||!Number.isFinite(y))continue; if(play.fx(id).spots.some(p=>Math.hypot(x-p.x,z-p.z)<3.6)||play.avoid(id).some(p=>Math.hypot(x-p.x,z-p.z)<3))continue;if([[0,0],[1.8,0],[-1.8,0],[0,1.8],[0,-1.8]].every(([dx,dz])=>clear(x+dx,z+dz)&&floor(x+dx,z+dz)!=null&&Math.abs(floor(x+dx,z+dz)-y)<.7)){p=new T.Vector3(x,y,z);break;}}if(!p){console.warn('No safe treasure placement',id);return;}
 const root=w.chest=chest.scene.clone(true);root.position.copy(p);root.rotation.y=rand(0,6.28);scene.add(root);w.mixer=new T.AnimationMixer(root);w.open=w.mixer.clipAction(chest.animations.find(a=>a.name==='Open'));w.open.setLoop(T.LoopOnce,1);w.open.clampWhenFinished=true;w.assets=gems;
 const glow=w.glow=new T.Mesh(new T.SphereGeometry(.54,12,8),new T.MeshBasicMaterial({color:0xffce55,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));
 glow.position.y=.86;root.add(glow);glow.visible=false; if(Array.from({length:5},(_,i)=>collected[id+'-'+i]).every(Boolean)){w.open.play();w.mixer.update(w.open.getClip().duration);w.opened=true;}
 }catch(e){console.error('Treasure assets:',e);}}
 function burst(w,p,color){for(let i=0;i<18;i++){const m=new T.Mesh(new T.OctahedronGeometry(rand(.035,.075)),new T.MeshBasicMaterial({color,transparent:true}));m.position.copy(p);w.scene.add(m);w.particles.push({m,v:new T.Vector3(rand(-1.8,1.8),rand(.7,2.7),rand(-1.8,1.8)),age:0});}}
 function release(w,id){w.assets.forEach((asset,i)=>{if(collected[id+'-'+i])return;const model=asset.scene.clone(true),box=new T.Box3().setFromObject(model),center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());const g=new T.Group();model.position.sub(center);g.add(model);g.scale.setScalar(.48/Math.max(size.x,size.y,size.z)); // scale model, not position
 const a=i*2*Math.PI/5+w.chest.rotation.y, start=w.chest.position.clone().add(new T.Vector3(0,1.15,0));let x=start.x+Math.cos(a)*1.55,z=start.z+Math.sin(a)*1.55;const y=w.floor(x,z)??w.chest.position.y;g.position.copy(start);w.scene.add(g);w.gems.push({g,i,start,end:new T.Vector3(x,y+.25,z),age:-i*.08,landed:false});});}
 function pick(w,g,id){if(!g.landed||g.done)return;g.done=true;collected[id+'-'+g.i]=true;try{localStorage.setItem('portfolio-treasure-v1',JSON.stringify(collected));}catch{}let color=0xffdf7b;g.g.traverse(o=>{if(o.material?.color)color=o.material.color.getHex()});const fx=play.fx(id);fx?.spark(g.g.position,color,new T.Vector3(),.31,.21,0);fx?.sound(g.g.position);fx?.burst(g.g.position,color);g.fade=.001;g.scale=g.g.scale.x;count();const n=Object.values(collected).filter(Boolean).length;say(n===15?'🏆 All 15 gems collected!': '💎 Gem collected! '+n+'/15');}
 canvas.addEventListener('click',e=>{if(!document.body.classList.contains('is-exploring')||document.querySelector('dialog[open]'))return;const id=getWorld(),w=worlds[id];if(!w?.chest)return;const b=canvas.getBoundingClientRect();pointer.set((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1);ray.setFromCamera(pointer,camera);const targets=[w.chest,...w.gems.filter(g=>g.landed&&!g.done).map(g=>g.g)];const hit=ray.intersectObjects(targets,true)[0];if(!hit)return;let root=hit.object;while(root.parent&&!targets.includes(root))root=root.parent;if(!targets.includes(root))return;e.stopImmediatePropagation();if(root===w.chest){if(!w.opened){w.opened=true;w.open.reset().play();w.releaseDelay=.75;w.glow.visible=true;play.fx(id)?.sound(w.chest.position,'unlock');play.fx(id)?.later(.17,()=>play.fx(id).sound(w.chest.position,'creak'));say('Treasure found!');}}else{pick(w,w.gems.find(g=>g.g===root),id);}},true);
 let introduced=false;
 function update(dt){const id=getWorld(),w=worlds[id];
 if(!introduced&&play.fx(id)&&document.body.classList.contains('is-exploring')&&!document.querySelector('dialog[open]')){
 introduced=true;try{if(!localStorage.getItem('play-intro-v1')){say('Grab or tap floating treasures to collect them.');localStorage.setItem('play-intro-v1','1')}}catch{}
 }if(!w?.chest||!document.body.classList.contains('is-exploring')||document.querySelector('dialog[open]'))return;w.mixer.update(dt);
 if(w.glow.visible){w.glow.material.opacity=w.releaseDelay!==undefined?.52*(1-w.releaseDelay/.75):Math.max(0,w.glow.material.opacity-dt*.32);if(w.releaseDelay===undefined&&!w.glow.material.opacity)w.glow.visible=false}
 if(w.releaseDelay!==undefined){w.releaseDelay-=dt;if(w.releaseDelay<=0){delete w.releaseDelay;release(w,id);play.fx(id)?.sound(w.chest.position,"win");play.fx(id)?.burst(w.chest.position.clone().add(new T.Vector3(0,1,0)),0xffd66b);}}for(const g of w.gems){if(g.done){if(g.fade){g.fade+=dt;g.g.scale.setScalar(g.scale*Math.max(0,1-g.fade*3.5));if(g.fade>.29){w.scene.remove(g.g);g.fade=0}}continue;}if(!g.landed){g.age+=dt;const t=T.MathUtils.clamp(g.age/1.05,0,1);g.g.position.lerpVectors(g.start,g.end,t);g.g.position.y+=Math.sin(Math.PI*t)*1.65+Math.abs(Math.sin(t*Math.PI*4))* .18*(1-t);g.g.rotation.y+=dt*7;if(t===1){g.landed=true;g.g.rotation.set(0,0,0);}}else{g.g.rotation.y+=dt*.7;if(Math.hypot(camera.position.x-g.end.x,camera.position.z-g.end.z)<.7)pick(w,g,id);}}for(let i=w.particles.length-1;i>=0;i--){const p=w.particles[i];p.age+=dt;p.v.y-=dt*3;p.m.position.addScaledVector(p.v,dt);p.m.material.opacity=Math.max(0,1-p.age/.85);if(p.age>.85){w.scene.remove(p.m);p.m.geometry.dispose();p.m.material.dispose();w.particles.splice(i,1);}}}
 function selectRay(r,preview=false){const id=getWorld(),w=worlds[id];if(!w?.chest)return false;const targets=[...(w.opened?[]:[w.chest]),...w.gems.filter(g=>g.landed&&!g.done).map(g=>g.g)];const hit=r.intersectObjects(targets,true)[0];if(!hit)return false;if(preview)return hit;let root=hit.object;while(root.parent&&!targets.includes(root))root=root.parent;if(root===w.chest){if(!w.opened){w.opened=true;w.open.reset().play();w.releaseDelay=.75;w.glow.visible=true;play.fx(id)?.sound(w.chest.position,'unlock');play.fx(id)?.later(.17,()=>play.fx(id).sound(w.chest.position,'creak'));say('Treasure found!');}}else{const g=w.gems.find(g=>g.g===root);if(g)pick(w,g,id);}return true;}
 return {add,update,selectRay,chest:id=>worlds[id]?.chest};
}
