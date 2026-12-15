import {batch} from './batches.js'
import {createCrystals} from './crystals.js?v=6';
import * as T from './vendor/three.module.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';

export function createPlanet(){
 const scene=new T.Scene();
 scene.background=new T.Color(0x0b0b18);
 scene.fog=new T.FogExp2(0x120d1f,.012);
 scene.add(new T.HemisphereLight(0x9f8dff,0x26172a,1.85));
 const sun=new T.DirectionalLight(0xffc672,2.2);sun.position.set(18,30,8);scene.add(sun);
 const rim=new T.DirectionalLight(0x73b4ff,1.1);rim.position.set(-20,15,-8);scene.add(rim);

 let seed=(Math.random()*4294967296)>>>0;const rnd=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};const range=(a,b)=>a+(b-a)*rnd();
 const floor=(x,z)=>Math.sin(x*.09)*1.2+Math.cos(z*.08)*1.1+Math.sin((x+z)*.05)*.8;
 const terrainGeo=new T.PlaneGeometry(130,130,120,120);terrainGeo.rotateX(-Math.PI/2);const pos=terrainGeo.attributes.position;
 for(let i=0;i<pos.count;i++)pos.setY(i,floor(pos.getX(i),pos.getZ(i)));
 terrainGeo.computeVertexNormals();
 const terrainMat=new T.MeshStandardMaterial({color:0x5f3b86,roughness:1,flatShading:true});
 const terrain=new T.Mesh(terrainGeo,terrainMat);scene.add(terrain);

 // stars
 const starGeo=new T.BufferGeometry(); const starCount=900; const starPos=new Float32Array(starCount*3);
 for(let i=0;i<starCount;i++){const r=70+range(0,85), a=range(0,Math.PI*2), e=range(-.35,.65); starPos[i*3]=Math.cos(a)*r; starPos[i*3+1]=range(18,70)+e*15; starPos[i*3+2]=Math.sin(a)*r;}
 starGeo.setAttribute('position', new T.BufferAttribute(starPos,3));
 const stars=new T.Points(starGeo, new T.PointsMaterial({color:0xf7f6ff,size:.55,sizeAttenuation:true})); scene.add(stars);

 // distant planets
 const planets=[];
 function skyPlanet(color,size,x,y,z){ const m=new T.Mesh(new T.SphereGeometry(size,18,14),new T.MeshBasicMaterial({color})); m.position.set(x,y,z); scene.add(m); planets.push(m); return m; }
 skyPlanet(0xd96cff,5.2,-28,24,-48); skyPlanet(0x4ec6ff,3.8,36,18,-42); skyPlanet(0xf6b35f,2.2,14,30,-60);

 const obstacles=[];
 const stemGeo=new T.CylinderGeometry(.05,.11,1,5),stones=[],stoneGeo=new T.DodecahedronGeometry(1,0);const rockPalette=[0x3f2b62,0x6a4b97,0x2a6f7c,0x7a5cc4].map(c=>new T.MeshStandardMaterial({color:c,roughness:1,flatShading:true}));
 const crystalPalette=[0xff7ad9,0x6de6ff,0x95ff7a,0xffc65d].map(c=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.28,roughness:.35,metalness:.05,flatShading:true}));
 const plantPalette=[0x65dc9e,0xc468ff,0xff7c8d].map(c=>new T.MeshStandardMaterial({color:c,roughness:.95,flatShading:true}));

 const videoLabels={"Thermo Fisher Scientific Nunc Automatic Cell Factory Manipulator": "Thermo Fisher VR", "Unreal Engine VR Interaction & Physics": "Unreal VR Interaction & Physics", "Accurate Angel Paddle Ball AR": "Accurate Angel Paddle Ball AR", "Unwelcome Visitors": "Unwelcome Visitors", "Fun Factory": "Fun Factory", "Spanish Conquest": "Spanish Conquest", "Mongol Invasion of China": "Mongol Invasion of China", "Threads of Innovation": "Threads of Innovation", "Great Depression Escape Room": "Great Depression Escape Room"};
 const markerSpots=[[0,-9],[15,-14],[-16,-13],[23,9],[-24,8],[4,27],[-9,-32]];
 const landingSpots=[[9,-7],[-10,7],[20,20],[-23,-24],[35,12],[-35,20]];
 function safe(x,z){ return (Math.abs(x-12)<4.8&&z>-4.8&&z<15)||Math.hypot(x,z)<6 || [...markerSpots,...landingSpots].some(([a,b])=>Math.hypot(x-a,z-b)<5); }
 const crystalAssets=[];
 const animatedCrystals=[];
 const pendingCrystalPlacements=[];
 for(let i=0;i<90;i++){
   const x=range(-55,55), z=range(-55,55); if(safe(x,z)) continue; const y=floor(x,z);
   const g=new T.Group(); g.position.set(x,y,z); g.rotation.y=range(0,Math.PI*2); scene.add(g);
   const rock=new T.Mesh(stoneGeo, rockPalette[i%rockPalette.length]);
   rock.scale.set(range(.8,1.5),range(.55,1.25),range(.8,1.5)); rock.scale.multiplyScalar(range(.7,1.6));stones.push(rock);g.add(rock); obstacles.push({x,z,r:1.15});
   if(i%2===0){
     const crystalAnchor=new T.Group();
     crystalAnchor.position.set(range(-.25,.25),range(.7,1.2),range(-.25,.25));
     g.add(crystalAnchor);
     const decorHeight=range(1.2,2.6), decorScaleY=range(1.05,1.9);
     if(crystalAssets.length) populateCrystalAnchor(crystalAnchor,decorHeight,decorScaleY); else pendingCrystalPlacements.push({anchor:crystalAnchor,height:decorHeight,scaleY:decorScaleY});
     animatedCrystals.push({node:crystalAnchor, baseY:crystalAnchor.position.y, spinSpeed:range(0.25,0.65), bobPhase:range(0,Math.PI*2)});
   }
   if(i%3===0){ for(let k=0;k<3;k++){ const stem=new T.Mesh(stemGeo, plantPalette[(i+k)%plantPalette.length]); stem.scale.y=range(.8,1.6);stones.push(stem);stem.position.set(range(-.45,.45),range(.4,.8),range(-.45,.45)); stem.rotation.z=range(-.25,.25); g.add(stem);} }
 }

 // imported alien walkers using the uploaded rigged walking alien
 const aliens=[];
 const loader=new GLTFLoader();
 const alienMixers=[];
 batch(scene,stones,24);const crystalFiles=[
   './assets/planet/big_crystal.glb',
   './assets/planet/crystal_a.glb',
   './assets/planet/crystal_b.glb',
   './assets/planet/gem_crystal.glb'
 ];
 const crystalColors=[0xff66d1,0x66e0ff,0x8eff6b,0xffc44d,0xb67cff,0xff7d7d,0x7effd4,0x6da8ff].map(c=>new T.Color(c));
 function cloneStaticAsset(asset){ return asset.scene.clone(true); }
 function normalizeStatic(asset,height){
   const model=cloneStaticAsset(asset);
   model.updateMatrixWorld(true);
   const b=new T.Box3().setFromObject(model),size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());
   const scale=height/Math.max(size.y,.001);
   const pivot=new T.Group();
   pivot.add(model);
   model.scale.multiplyScalar(scale);
   model.position.add(new T.Vector3(-center.x*scale,-b.min.y*scale,-center.z*scale));
   return pivot;
 }
 function tintCrystal(root,colorHex){
   const tint=new T.Color(colorHex);
   root.traverse(obj=>{
     if(!obj.isMesh||!obj.material)return;
     const mats=Array.isArray(obj.material)?obj.material:[obj.material];
     const newMats=mats.map(mat=>{
       const m=mat.clone();
       if(m.color){
         const hsl={h:0,s:0,l:0};
         m.color.getHSL(hsl);
         if(hsl.l<0.12){
           m.color.offsetHSL(0,0,0.03);
         }else{
           m.color.copy(tint).offsetHSL(range(-0.03,0.03), range(-0.05,0.08), range(-0.06,0.08));
         }
       }
       if('roughness' in m) m.roughness=Math.min(1,(m.roughness??0.4)+0.08);
       if('metalness' in m) m.metalness=Math.max(0.02,(m.metalness??0.05)*0.35);
       if(m.color){m.map=null;m.vertexColors=false;m.color.copy(tint); }
       if('opacity' in m) m.opacity = Math.min(1, (m.opacity??1)*0.97 + 0.03);
       if(m.emissive) m.emissive.copy(tint).multiplyScalar(0.22);
       return m;
     });
     obj.material=Array.isArray(obj.material)?newMats:newMats[0];
   });
   return root;
 }
 function createRandomCrystal(height, scaleY=1){
   if(!crystalAssets.length) return null;
   const asset=crystalAssets[Math.floor(rnd()*crystalAssets.length)];
   const model=normalizeStatic(asset,height);
   tintCrystal(model, crystalColors[Math.floor(rnd()*crystalColors.length)]);
   model.scale.y*=scaleY;
   return model;
 }
 function populateCrystalAnchor(anchor,height,scaleY=1){
   const crystal=createRandomCrystal(height,scaleY);
   if(crystal){anchor.clear();anchor.add(crystal); } else { const fallback=new T.Mesh(new T.OctahedronGeometry(.5),crystalPalette[Math.floor(rnd()*crystalPalette.length)]); fallback.scale.y=height*scaleY; fallback.position.y=height*scaleY*.5; anchor.add(fallback); }
 }
 Promise.allSettled(crystalFiles.map(file=>loader.loadAsync(file))).then(list=>{ crystalAssets.push(...list.filter(r=>r.status==='fulfilled').map(r=>r.value)); pendingCrystalPlacements.forEach(entry=>populateCrystalAnchor(entry.anchor,entry.height,entry.scaleY)); }).catch(err=>console.warn('Crystal models:',err));
 function normalized(asset,height){
   const model=asset.scene.clone(true);
   // Remap every skinned mesh to the bones of its own clone.
   const map=new Map();
   function pair(source,target){map.set(source,target);source.children.forEach((child,i)=>pair(child,target.children[i]));}
   pair(asset.scene,model);
   asset.scene.traverse(source=>{if(!source.isSkinnedMesh)return;const target=map.get(source);target.skeleton=source.skeleton.clone();target.skeleton.bones=source.skeleton.bones.map(bone=>map.get(bone));target.bindMatrix.copy(source.bindMatrix);target.bindMatrixInverse.copy(source.bindMatrixInverse);});
   model.updateMatrixWorld(true);
   const b=new T.Box3().setFromObject(model),size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());
   const scale=height/Math.max(size.y,.001);
   const pivot=new T.Group();
   pivot.add(model);
   model.scale.multiplyScalar(scale);
   model.position.add(new T.Vector3(-center.x*scale,-b.min.y*scale,-center.z*scale));
   return pivot;
 }
 for(let i=0;i<12;i++){
   let x=range(-38,38),z=range(-38,38); while(Math.hypot(x,z)<4 || markerSpots.some(([a,b])=>Math.hypot(x-a,z-b)<2.8) || obstacles.some(o=>Math.hypot(x-o.x,z-o.z)<o.r+1.4)) {x=range(-38,38);z=range(-38,38);} const y=floor(x,z);
   const g=new T.Group();
   g.position.set(x,y,z);
   g.scale.setScalar(range(.92,1.18));
   scene.add(g);
   aliens.push({g, x, z, y, dir:range(0,Math.PI*2), speed:range(.55,.95), target:new T.Vector3(x,y,z), timer:0, phase:range(0,Math.PI*2), mixer:null, action:null, model:null});
 }
 function chooseTarget(alien){
   for(let tries=0;tries<20;tries++){
     const tx=alien.g.position.x+range(-8,8), tz=alien.g.position.z+range(-8,8);
     if(Math.abs(tx)>58||Math.abs(tz)>58) continue;
     if(obstacles.some(o=>Math.hypot(tx-o.x,tz-o.z)<o.r+1.4)) continue;
     alien.target.set(tx,floor(tx,tz),tz); alien.timer=range(2.5,6.5); return;
   }
   alien.target.set(alien.g.position.x, floor(alien.g.position.x, alien.g.position.z), alien.g.position.z); alien.timer=2.5;
 }
 aliens.forEach(chooseTarget);
 loader.loadAsync('./assets/planet/green_alien_lowpoly_walk.glb').then(asset=>{
   const clip = asset.animations?.[0] || null;
   aliens.forEach(alien=>{
     const model=normalized(asset,2.45);
     alien.g.add(model);
     alien.model=model;
     if(clip){
       const mixer=new T.AnimationMixer(model);
       const action=mixer.clipAction(clip);
       action.play();
       action.time=range(0,clip.duration);
       action.timeScale = alien.speed*1.55;
       alien.mixer=mixer;
       alien.action=action;
       alienMixers.push(mixer);
     }
   });
 }).catch(e=>console.warn('Rigged alien model:',e));
 const saucers=[];
 const hull=new T.CylinderGeometry(1.7,1.5,.3,12), dome=new T.SphereGeometry(.75,12,8,0,Math.PI*2,0,Math.PI/2);
 landingSpots.forEach(([x,z],i)=>{const g=new T.Group(),visual=new T.Group();g.add(visual);const h=new T.Mesh(hull,new T.MeshStandardMaterial({color:0x9cb1cd,metalness:.55,roughness:.4}));h.position.y=.2;visual.add(h);const d=new T.Mesh(dome,new T.MeshStandardMaterial({color:0x64e5ff,emissive:0x174a71}));d.position.y=.35;visual.add(d);g.position.set(x,floor(x,z)+.12,z);scene.add(g);saucers.push({g,visual,x,z,i,clock:i*9,parked:i<2});});
 loader.loadAsync('./assets/planet/saucer.glb').then(asset=>{saucers.forEach(s=>{s.visual.clear();s.visual.add(normalized(asset,1.9));});}).catch(e=>console.warn('Saucer model:',e));
 const rocks=animatedCrystals.map(c=>c.node);
 const titles=["AR Solar System", "Multiplayer Basketball AR", "Tiny Troops AR", "Rewind AR Tape Shelf", "Unreal Engine VR Interaction & Physics", "Unwelcome Visitors", "Thermo Fisher Scientific Nunc Automatic Cell Factory Manipulator"];
 const markers=[];
 markerSpots.forEach(([x,z],i)=>{const title=titles[i],g=new T.Group();g.position.set(x,floor(x,z),z);g.rotation.y=Math.atan2(-x,-z);scene.add(g);const base=new T.Mesh(new T.DodecahedronGeometry(1.2),rockPalette[i%4]);base.scale.set(1.2,.65,.85);base.position.y=.65;g.add(base);const crystalAnchor=new T.Group();crystalAnchor.position.y=1.45;g.add(crystalAnchor);if(crystalAssets.length) populateCrystalAnchor(crystalAnchor,2.15,1.5); else pendingCrystalPlacements.push({anchor:crystalAnchor,height:2.15,scaleY:1.5});
 const c=document.createElement('canvas');c.width=768;c.height=384;const ctx=c.getContext('2d');ctx.fillStyle='#172333';ctx.beginPath();ctx.roundRect(0,0,768,384,46);ctx.fill();ctx.strokeStyle='#e5c579';ctx.lineWidth=12;ctx.beginPath();ctx.roundRect(12,12,744,360,34);ctx.stroke();ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#e5c579';ctx.font='700 28px Lato, Arial';ctx.fillText(videoLabels[title]?'VIDEO DEMO':'PROJECT EXHIBIT',384,62);const label=videoLabels[title]||title;const words=label.split(' ');let lines=[label];if(label.length>15){let split=Math.ceil(words.length/2);lines=[words.slice(0,split).join(' '),words.slice(split).join(' ')];}let size=78;do{ctx.font=`700 ${size}px Lato, Arial`;if(lines.every(l=>ctx.measureText(l).width<690))break;size-=2;}while(size>26);ctx.fillStyle='#fff3da';lines.forEach((l,k)=>ctx.fillText(l,384,192+(k-(lines.length-1)/2)*size*1.1));ctx.font='700 26px Lato, Arial';ctx.fillText('CLICK TO EXPLORE',384,326);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const plaque=new T.Mesh(new T.PlaneGeometry(1.8,.9),new T.MeshBasicMaterial({map:tex,alphaTest:.45,side:T.DoubleSide}));plaque.position.set(0,.85,1.05);g.add(plaque);const hit=new T.Mesh(new T.BoxGeometry(3,3.7,2.9),new T.MeshBasicMaterial({visible:false}));hit.position.y=1.55;g.add(hit);const record=window.portfolioProjectRecords?.find(r=>r.title===title);markers.push({title,label:videoLabels[title]||title,url:record?.url,g,hit,crystal:crystalAnchor});window.portfolioDiscovery.register(title,plaque);animatedCrystals.push({node:crystalAnchor, baseY:crystalAnchor.position.y, spinSpeed:range(0.28,0.58), bobPhase:range(0,Math.PI*2)});obstacles.push({x,z,r:1.3});});
 const ray=new T.Raycaster(),pointer=new T.Vector2();
 function pick(e,camera,canvas){const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);ray.setFromCamera(pointer,camera);return markers.map(m=>({m,p:ray.ray.intersectBox(new T.Box3().setFromObject(m.hit),new T.Vector3())})).filter(v=>v.p).sort((a,b)=>a.p.distanceTo(ray.ray.origin)-b.p.distanceTo(ray.ray.origin))[0]?.m||null;}
 function nearby(camera){return markers.filter(m=>Math.hypot(camera.position.x-m.g.position.x,camera.position.z-m.g.position.z)<5).sort((a,b)=>a.g.position.distanceTo(camera.position)-b.g.position.distanceTo(camera.position))[0]||null;}


 let time=0;
 function update(dt,camera){
   time+=dt;crystals.update(dt);
   for(const mixer of alienMixers)mixer.update(dt);
   for(const s of saucers){if(s.parked)continue;s.clock+=dt;const t=s.clock%74;const smooth=v=>{v=T.MathUtils.clamp(v,0,1);return v*v*(3-2*v);};let x=s.x,z=s.z,h=.12;if(t<10){h=.12+10*smooth(t/10);}else if(t<44){const a=(t-10)/34*Math.PI*2;const radius=12+s.i; x+=Math.sin(a)*radius;z+=(1-Math.cos(a))*radius;h=10+1.5*Math.sin(a*2);}else if(t<54){h=.12+9.88*(1-smooth((t-44)/10));}s.g.position.set(x,floor(x,z)+h,z);if(t<54)s.visual.rotation.y+=dt*.8;}
   stars.rotation.y += dt*.004; planets.forEach((p,i)=>{p.position.y += Math.sin(time*.12+i)*0.002;});
   for(const crystal of animatedCrystals){
     crystal.node.rotation.y += dt*crystal.spinSpeed;
     crystal.node.position.y = crystal.baseY + Math.sin(time*1.8 + crystal.bobPhase)*0.06;
   }
   for(const alien of aliens){if(alien.float)continue;
     alien.timer-=dt; if(alien.timer<=0 || alien.g.position.distanceTo(alien.target)<.5) chooseTarget(alien);
     const pos=alien.g.position; const oldX=pos.x,oldZ=pos.z; const desired=new T.Vector3(alien.target.x-pos.x,0,alien.target.z-pos.z); const dist=desired.length();
     if(dist>.001){ desired.normalize();
       const away=new T.Vector3(pos.x-camera.position.x,0,pos.z-camera.position.z); if(away.length()<3.5) desired.addScaledVector(away.normalize(),1.2);
       for(const o of obstacles){ const d=Math.hypot(pos.x-o.x,pos.z-o.z); if(d<o.r+1.1){ desired.add(new T.Vector3(pos.x-o.x,0,pos.z-o.z).normalize().multiplyScalar(1.3)); } }
       desired.normalize(); alien.dir = Math.atan2(desired.x, desired.z); const step=Math.min(dist, alien.speed*dt);
       const nx=pos.x+Math.sin(alien.dir)*step, nz=pos.z+Math.cos(alien.dir)*step;
       if(Math.abs(nx)<60&&Math.abs(nz)<60&&!obstacles.some(o=>Math.hypot(nx-o.x,nz-o.z)<o.r+.5)){ pos.x=nx; pos.z=nz; pos.y += (floor(nx,nz)-pos.y)*Math.min(1,dt*8); }
     }
     alien.g.rotation.y = alien.dir;
     const walking=Math.hypot(pos.x-oldX,pos.z-oldZ)>.0001;
     if(alien.action) alien.action.paused = !walking;
     if(alien.model){
       alien.model.position.y = walking ? Math.abs(Math.sin(time*6 + alien.phase))*.03 : 0;
       alien.model.rotation.z = walking ? Math.sin(time*6 + alien.phase)*.02 : 0;
     }
   }
 }
 function canMove(x,z){ return Math.abs(x)<60 && Math.abs(z)<60 && !obstacles.some(o=>Math.hypot(x-o.x,z-o.z)<o.r+.4); }
 const crystals=createCrystals(scene,floor,canMove,rocks);
 return {landingSpots,aliens,scene,floor,update,pick,nearby,markers,canMove,crystals};
}
