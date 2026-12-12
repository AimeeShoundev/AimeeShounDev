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
 const rockPalette=[0x3f2b62,0x6a4b97,0x2a6f7c,0x7a5cc4].map(c=>new T.MeshStandardMaterial({color:c,roughness:1,flatShading:true}));
 const crystalPalette=[0xff7ad9,0x6de6ff,0x95ff7a,0xffc65d].map(c=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.28,roughness:.35,metalness:.05,flatShading:true}));
 const plantPalette=[0x65dc9e,0xc468ff,0xff7c8d].map(c=>new T.MeshStandardMaterial({color:c,roughness:.95,flatShading:true}));

 const markerSpots=[[0,-9],[15,-14],[-16,-13],[23,9],[-24,8],[4,27],[-9,-32],[34,-26]];
 const landingSpots=[[9,-7],[-10,7],[20,20],[-23,-24],[35,12],[-35,20]];
 function safe(x,z){ return Math.hypot(x,z)<6 || [...markerSpots,...landingSpots].some(([a,b])=>Math.hypot(x-a,z-b)<5); }
 for(let i=0;i<90;i++){
   const x=range(-55,55), z=range(-55,55); if(safe(x,z)) continue; const y=floor(x,z);
   const g=new T.Group(); g.position.set(x,y,z); g.rotation.y=range(0,Math.PI*2); scene.add(g);
   const rock=new T.Mesh(new T.DodecahedronGeometry(range(.7,1.6),0), rockPalette[i%rockPalette.length]);
   rock.scale.set(range(.8,1.5),range(.55,1.25),range(.8,1.5)); g.add(rock); obstacles.push({x,z,r:1.15});
   if(i%2===0){ const crystal=new T.Mesh(new T.OctahedronGeometry(range(.35,.9),0), crystalPalette[i%crystalPalette.length]); crystal.position.set(range(-.25,.25),range(.9,1.6),range(-.25,.25)); crystal.scale.y=range(1.3,2.5); g.add(crystal); g.userData.crystal=crystal; }
   if(i%3===0){ for(let k=0;k<3;k++){ const stem=new T.Mesh(new T.CylinderGeometry(.05,.11,range(.8,1.6),5), plantPalette[(i+k)%plantPalette.length]); stem.position.set(range(-.45,.45),range(.4,.8),range(-.45,.45)); stem.rotation.z=range(-.25,.25); g.add(stem);} }
 }

 // low-poly alien walkers
 const aliens=[];
 function makeAlien(colorA,colorB){
   const g=new T.Group();
   const bodyMat=new T.MeshStandardMaterial({color:colorA,roughness:.9,flatShading:true});
   const accentMat=new T.MeshStandardMaterial({color:colorB,roughness:.85,flatShading:true,emissive:colorB,emissiveIntensity:.18});
   const body=new T.Mesh(new T.CapsuleGeometry(.38, .9, 3, 6), bodyMat); body.position.y=1.25; g.add(body);
   const head=new T.Mesh(new T.SphereGeometry(.44,10,8), bodyMat); head.position.y=2.15; g.add(head);
   const eyeGeo=new T.SphereGeometry(.07,8,6);
   [-1,1].forEach(side=>{ const eye=new T.Mesh(eyeGeo, accentMat); eye.position.set(side*.13,2.18,.38); g.add(eye); });
   const mouth=new T.Mesh(new T.BoxGeometry(.18,.04,.04), accentMat); mouth.position.set(0,1.98,.39); g.add(mouth);
   const armGeo=new T.CylinderGeometry(.06,.08,.8,5); const legGeo=new T.CylinderGeometry(.08,.1,.9,5);
   const leftArm=new T.Mesh(armGeo, bodyMat), rightArm=new T.Mesh(armGeo, bodyMat), leftLeg=new T.Mesh(legGeo, bodyMat), rightLeg=new T.Mesh(legGeo, bodyMat);
   leftArm.position.set(-.48,1.36,0); rightArm.position.set(.48,1.36,0); leftArm.rotation.z=.24; rightArm.rotation.z=-.24;
   leftLeg.position.set(-.18,.48,0); rightLeg.position.set(.18,.48,0);
   g.add(leftArm,rightArm,leftLeg,rightLeg);
   const antenna1=new T.Mesh(new T.CylinderGeometry(.025,.04,.35,4), accentMat); antenna1.position.set(-.12,2.55,0); antenna1.rotation.z=-.24;
   const antenna2=antenna1.clone(); antenna2.position.x=.12; antenna2.rotation.z=.24; g.add(antenna1,antenna2);
   const tip1=new T.Mesh(new T.SphereGeometry(.06,6,5), accentMat); tip1.position.set(-.18,2.7,0); const tip2=tip1.clone(); tip2.position.x=.18; g.add(tip1,tip2);
   return {g,leftArm,rightArm,leftLeg,rightLeg,head};
 }
 const loader=new GLTFLoader();
 function normalized(asset,height){const model=asset.scene.clone(true);model.updateMatrixWorld(true);const b=new T.Box3().setFromObject(model),size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());const scale=height/size.y;const pivot=new T.Group();pivot.add(model);model.scale.multiplyScalar(scale);model.position.add(new T.Vector3(-center.x*scale,-b.min.y*scale,-center.z*scale));return pivot;}
 const alienColors=[[0xa5ff87,0x50e3c2],[0xff9f75,0xffe680],[0x86c8ff,0xd883ff],[0xff82c3,0x8bfaff]];
 for(let i=0;i<12;i++){
   const [a,b]=alienColors[i%alienColors.length]; const alien=makeAlien(a,b);
   let x=range(-38,38),z=range(-38,38); while(Math.hypot(x,z)<4 || obstacles.some(o=>Math.hypot(x-o.x,z-o.z)<o.r+1.3)) {x=range(-38,38);z=range(-38,38);} const y=floor(x,z);
   alien.g.position.set(x,y,z); alien.g.scale.setScalar(range(.9,1.25)); scene.add(alien.g);
   aliens.push({ ...alien, x, z, y, dir:range(0,Math.PI*2), speed:range(.55,.95), target:new T.Vector3(x,y,z), timer:0, phase:range(0,Math.PI*2)});
 }
 function chooseTarget(alien){
   for(let tries=0;tries<20;tries++){
     const tx=alien.g.position.x+range(-8,8), tz=alien.g.position.z+range(-8,8);
     if(Math.abs(tx)>58||Math.abs(tz)>58) continue;
     if(obstacles.some(o=>Math.hypot(tx-o.x,tz-o.z)<o.r+1.3)) continue;
     alien.target.set(tx,floor(tx,tz),tz); alien.timer=range(2.5,6.5); return;
   }
   alien.target.set(alien.g.position.x, floor(alien.g.position.x, alien.g.position.z), alien.g.position.z); alien.timer=2.5;
 }
 aliens.forEach(chooseTarget);
 loader.loadAsync('./assets/planet/alien.glb').then(asset=>{aliens.forEach((a,i)=>{if(i%3===0)return;const model=normalized(asset,2.4);for(const child of a.g.children)child.visible=false;a.g.add(model);a.imported=model;});}).catch(e=>console.warn('Alien model:',e));
 const saucers=[];
 const hull=new T.CylinderGeometry(1.7,1.5,.3,12), dome=new T.SphereGeometry(.75,12,8,0,Math.PI*2,0,Math.PI/2);
 landingSpots.forEach(([x,z],i)=>{const g=new T.Group(),visual=new T.Group();g.add(visual);const h=new T.Mesh(hull,new T.MeshStandardMaterial({color:0x9cb1cd,metalness:.55,roughness:.4}));h.position.y=.2;visual.add(h);const d=new T.Mesh(dome,new T.MeshStandardMaterial({color:0x64e5ff,emissive:0x174a71}));d.position.y=.35;visual.add(d);g.position.set(x,floor(x,z)+.12,z);scene.add(g);saucers.push({g,visual,x,z,i,clock:i*9,parked:i<2});});
 loader.loadAsync('./assets/planet/saucer.glb').then(asset=>{saucers.forEach(s=>{s.visual.clear();s.visual.add(normalized(asset,1.9));});}).catch(e=>console.warn('Saucer model:',e));
 const titles=['Wedding Planner AR','Rewind AR Tape Shelf','Multiplayer Basketball AR','Tiny Troops AR','Garden AR','AR Solar System','Configurator Studio','Poolscape AR'];
 const markers=[];
 markerSpots.forEach(([x,z],i)=>{const title=titles[i],g=new T.Group();g.position.set(x,floor(x,z),z);g.rotation.y=Math.atan2(-x,-z);scene.add(g);const base=new T.Mesh(new T.DodecahedronGeometry(1.2),rockPalette[i%4]);base.scale.set(1.2,.65,.85);base.position.y=.65;g.add(base);const crystal=new T.Mesh(new T.OctahedronGeometry(.85),crystalPalette[i%4]);crystal.scale.y=1.9;crystal.position.y=2;g.add(crystal);
 const c=document.createElement('canvas');c.width=768;c.height=384;const ctx=c.getContext('2d');ctx.fillStyle='#172333';ctx.fillRect(0,0,768,384);ctx.strokeStyle='#e5c579';ctx.lineWidth=12;ctx.strokeRect(12,12,744,360);ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#e5c579';ctx.font='700 28px Lato, Arial';ctx.fillText('PROJECT EXHIBIT',384,62);const words=title.split(' ');let lines=[title];if(title.length>15){let split=Math.ceil(words.length/2);lines=[words.slice(0,split).join(' '),words.slice(split).join(' ')];}let size=78;do{ctx.font=`700 ${size}px Lato, Arial`;if(lines.every(l=>ctx.measureText(l).width<690))break;size-=2;}while(size>26);ctx.fillStyle='#fff3da';lines.forEach((l,k)=>ctx.fillText(l,384,192+(k-(lines.length-1)/2)*size*1.1));ctx.font='700 26px Lato, Arial';ctx.fillText('CLICK TO EXPLORE',384,326);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const plaque=new T.Mesh(new T.PlaneGeometry(1.8,.9),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));plaque.position.set(0,.85,1.05);g.add(plaque);const hit=new T.Mesh(new T.BoxGeometry(3,3.5,2.8),new T.MeshBasicMaterial({visible:false}));hit.position.y=1.4;g.add(hit);const record=window.portfolioProjectRecords?.find(r=>r.title===title);markers.push({title,url:record?.url,g,hit,crystal});obstacles.push({x,z,r:1.3});});
 const ray=new T.Raycaster(),pointer=new T.Vector2();
 function pick(e,camera,canvas){const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);ray.setFromCamera(pointer,camera);return markers.map(m=>({m,p:ray.ray.intersectBox(new T.Box3().setFromObject(m.hit),new T.Vector3())})).filter(v=>v.p).sort((a,b)=>a.p.distanceTo(ray.ray.origin)-b.p.distanceTo(ray.ray.origin))[0]?.m||null;}
 function nearby(camera){return markers.filter(m=>Math.hypot(camera.position.x-m.g.position.x,camera.position.z-m.g.position.z)<5).sort((a,b)=>a.g.position.distanceTo(camera.position)-b.g.position.distanceTo(camera.position))[0]||null;}


 let time=0;
 function update(dt,camera){
   time+=dt;
   for(const s of saucers){if(s.parked)continue;s.clock+=dt;const t=s.clock%74;const smooth=v=>{v=T.MathUtils.clamp(v,0,1);return v*v*(3-2*v);};let x=s.x,z=s.z,h=.12;if(t<10){h=.12+10*smooth(t/10);}else if(t<44){const a=(t-10)/34*Math.PI*2;const radius=12+s.i; x+=Math.sin(a)*radius;z+=(1-Math.cos(a))*radius;h=10+1.5*Math.sin(a*2);}else if(t<54){h=.12+9.88*(1-smooth((t-44)/10));}s.g.position.set(x,floor(x,z)+h,z);if(t<54)s.visual.rotation.y+=dt*.8;}
   stars.rotation.y += dt*.004; planets.forEach((p,i)=>{p.position.y += Math.sin(time*.12+i)*0.002;});
   scene.traverse(obj=>{ if(obj.userData?.crystal){ obj.userData.crystal.rotation.y += dt*.5; obj.userData.crystal.position.y += Math.sin(time*2 + obj.position.x*.1 + obj.position.z*.1)*.002; }});
   for(const alien of aliens){
     alien.timer-=dt; if(alien.timer<=0 || alien.g.position.distanceTo(alien.target)<.5) chooseTarget(alien);
     const pos=alien.g.position; const oldX=pos.x,oldZ=pos.z; const desired=new T.Vector3(alien.target.x-pos.x,0,alien.target.z-pos.z); const dist=desired.length();
     if(dist>.001){ desired.normalize();
       // avoid camera and rocks a little
       const away=new T.Vector3(pos.x-camera.position.x,0,pos.z-camera.position.z); if(away.length()<3.5) desired.addScaledVector(away.normalize(),1.2);
       for(const o of obstacles){ const d=Math.hypot(pos.x-o.x,pos.z-o.z); if(d<o.r+1.1){ desired.add(new T.Vector3(pos.x-o.x,0,pos.z-o.z).normalize().multiplyScalar(1.3)); } }
       desired.normalize(); alien.dir = Math.atan2(desired.x, desired.z); const step=Math.min(dist, alien.speed*dt);
       const nx=pos.x+Math.sin(alien.dir)*step, nz=pos.z+Math.cos(alien.dir)*step;
       if(Math.abs(nx)<60&&Math.abs(nz)<60&&!obstacles.some(o=>Math.hypot(nx-o.x,nz-o.z)<o.r+.5)){ pos.x=nx; pos.z=nz; pos.y += (floor(nx,nz)-pos.y)*Math.min(1,dt*8); }
     }
     alien.g.rotation.y = alien.dir;
     const walking=Math.hypot(pos.x-oldX,pos.z-oldZ)>.0001; if(walking)alien.phase += dt*6; const swing=walking?Math.sin(alien.phase)*.55:0;if(alien.imported){alien.imported.position.y=walking?Math.abs(Math.sin(alien.phase))*.10:0;alien.imported.rotation.z=walking?Math.sin(alien.phase)*.075:0;alien.imported.rotation.x=walking?Math.cos(alien.phase)*.035:0;}
     alien.leftLeg.rotation.x=swing; alien.rightLeg.rotation.x=-swing; alien.leftArm.rotation.x=-swing*.7; alien.rightArm.rotation.x=swing*.7; alien.head.rotation.z=Math.sin(alien.phase*.5)*.06;
   }
 }
 function canMove(x,z){ return Math.abs(x)<60 && Math.abs(z)<60 && !obstacles.some(o=>Math.hypot(x-o.x,z-o.z)<o.r+.4); }
 return {scene,floor,update,pick,nearby,markers,canMove};
}
