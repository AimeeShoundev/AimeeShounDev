import {batch} from './batches.js'
import * as T from './vendor/three.module.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
export function createOcean(){
 const scene=new T.Scene();scene.background=new T.Color(0x167d9b);scene.fog=new T.FogExp2(0x167d9b,.046);
 scene.add(new T.HemisphereLight(0x9efbff,0x426a76,2.4));const light=new T.DirectionalLight(0xb5fff0,2.5);light.position.set(-8,20,5);scene.add(light);
 let seed=(Math.random()*4294967296)>>>0;const rnd=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};const range=(a,b)=>a+(b-a)*rnd();
 const naturalFloor=(x,z)=>.25*Math.sin(x*.19)*Math.cos(z*.21)+.12*Math.sin(z*.4+x*.17);
 // Reserve a flat apron and a clear approach along the west reef.
 const floor=(x,z)=>{
 const t=T.MathUtils.clamp((Math.hypot(x+16,z)-3)/3,0,1)
 return T.MathUtils.lerp(naturalFloor(-16,0),naturalFloor(x,z),t*t*(3-2*t))
 }
 const geo=new T.PlaneGeometry(100,100,100,100);geo.rotateX(-Math.PI/2);const pos=geo.attributes.position;for(let i=0;i<pos.count;i++)pos.setY(i,floor(pos.getX(i),pos.getZ(i)));geo.computeVertexNormals();
 const sand=new T.MeshStandardMaterial({color:0xd7c998,roughness:1});const bottom=new T.Mesh(geo,sand);scene.add(bottom);
 // Animated caustic pattern integrated into the sand shader.
 const clock={value:0};sand.onBeforeCompile=s=>{s.uniforms.oceanTime=clock;s.vertexShader='varying vec3 vOceanPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvOceanPos=position;');s.fragmentShader='uniform float oceanTime; varying vec3 vOceanPos;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\nfloat a=sin(vOceanPos.x*2.6+sin(vOceanPos.z*1.7+oceanTime*.7)*1.5+oceanTime*.35); float b=sin(vOceanPos.z*2.9+sin(vOceanPos.x*1.5-oceanTime*.6)*1.4); float caustic=pow(max(0.,1.-abs(a+b)),7.); diffuseColor.rgb*=.88+caustic*.48;`);};
 const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.75});const rocks=[0x708d91,0x557d82,0x8e9f9e].map(mat);const stone=new T.DodecahedronGeometry(1,0);const obstacles=[];const weeds=[],stones=[],reefs=[];const reefSpots=[];const proceduralCorals=[];
 const videoLabels={"Thermo Fisher Scientific Nunc Automatic Cell Factory Manipulator": "Thermo Fisher VR", "Unreal Engine VR Interaction & Physics": "Unreal VR Interaction & Physics", "Accurate Angel Paddle Ball AR": "Accurate Angel Paddle Ball AR", "Unwelcome Visitors": "Unwelcome Visitors", "Fun Factory": "Fun Factory", "Spanish Conquest": "Spanish Conquest", "Mongol Invasion of China": "Mongol Invasion of China", "Threads of Innovation": "Threads of Innovation", "Great Depression Escape Room": "Great Depression Escape Room"};
 const markerSpots=Array.from({length:6},(_,i)=>{const a=i<8?i*Math.PI/4:(i-8)*Math.PI*2/9+Math.PI/9;const r=i<8?12:25;return [r*Math.sin(a),-r*Math.cos(a)];});
 const safe=(x,z)=>Math.hypot(x+16,z)<6||(Math.abs(x)<10&&z>-9&&z<-1)||Math.hypot(x,z)<5||Math.abs(x)<2.8||Math.abs(z)<2.8||markerSpots.some(([a,b])=>Math.hypot(x-a,z-b)<4);
 const coralM=[0xff7b85,0xef9b55,0xc884ed,0xffcc79,0xf45e90].map(mat);const twig=new T.CylinderGeometry(.055,.12,1,6);const tip=new T.SphereGeometry(.11,7,5);const up=new T.Vector3(0,1,0);
 function branch(g,a,b,m){const d=b.clone().sub(a);const o=new T.Mesh(twig,m);o.position.copy(a).add(b).multiplyScalar(.5);o.scale.y=d.length();o.quaternion.setFromUnitVectors(up,d.normalize());g.add(o);const t=new T.Mesh(tip,m);t.position.copy(b);g.add(t);}
 for(let i=0;i<110;i++){const x=range(-43,43),z=range(-43,43);if(safe(x,z))continue;const y=floor(x,z);const g=new T.Group();g.position.set(x,y,z);scene.add(g);const r=new T.Mesh(stone,rocks[i%3]);r.scale.set(range(.5,1.2),range(.25,.65),range(.5,1.1));g.add(r);stones.push(r);obstacles.push({x,z,r:.85});if(i%3!==0){const m=coralM[i%5];const cg=new T.Group();g.add(cg);proceduralCorals.push(cg);reefSpots.push({x,z});for(let k=0;k<4;k++){const a=new T.Vector3(range(-.4,.4),.25,range(-.4,.4));const b=a.clone().add(new T.Vector3(range(-.4,.4),range(.65,1.4),range(-.4,.4)));branch(cg,a,b,m);for(let j=0;j<2;j++)branch(cg,b.clone().lerp(a,.28),b.clone().add(new T.Vector3(range(-.48,.48),range(.12,.55),range(-.48,.48))),m);}}}
 batch(scene,stones,24);
 const blade=new T.PlaneGeometry(.34,1,1,10);blade.translate(0,.5,0);
 const kelpM=new T.MeshStandardMaterial({color:0x38aa78,side:T.DoubleSide,roughness:.85});for(let i=0;i<90;i++){const x=range(-42,42),z=range(-42,42);if(safe(x,z))continue;for(let j=0;j<3;j++){const h=range(1,3.8),mesh=new T.Object3D();mesh.scale.y=h;mesh.material={color:new T.Color()};mesh.material.color.setHSL(range(.29,.48),range(.45,.82),range(.27,.55));mesh.position.set(x+range(-.4,.4),floor(x,z),z+range(-.4,.4));mesh.rotation.y=range(0,6.28);mesh.updateMatrix();weeds.push(mesh);}}
 const bed=new T.InstancedMesh(blade,kelpM,weeds.length);kelpM.color.set(0xffffff);
 weeds.forEach((m,i)=>{bed.setMatrixAt(i,m.matrix);bed.setColorAt(i,m.material.color)});
 blade.setAttribute('phase',new T.InstancedBufferAttribute(Float32Array.from(weeds,()=>range(0,6.28)),1));
 kelpM.onBeforeCompile=s=>{
 s.uniforms.reefTime=clock;
 s.vertexShader='uniform float reefTime; attribute float phase;\n'+s.vertexShader.replace('#include <begin_vertex>',`
 #include <begin_vertex>
 float y=position.y*length(instanceMatrix[1].xyz);
 transformed.x+=sin(reefTime*1.4+phase+y*.7)*position.y*position.y*.48;
 transformed.z+=cos(reefTime*.9+phase+y)*position.y*position.y*.36;`)
 };
 scene.add(bed);weeds.length=0;
 const fish=[];const bodyGeo=new T.SphereGeometry(1,12,8),finGeo=new T.ConeGeometry(.27,.55,3),eyeGeo=new T.SphereGeometry(.065,7,5),black=mat(0x10232c),white=mat(0xfff8dc);const colors=[0xffb33e,0x50cbe9,0xff769e,0xf6e36d,0x9b88f5].map(mat);
 function mesh(g,m,x,y,z,sx=1,sy=1,sz=1){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);return o;}
 for(let i=0;i<48;i++){const g=new T.Group(),m=colors[i%5];g.add(mesh(bodyGeo,m,0,0,0,.25,.35,.65));const tail=new T.Group();tail.position.z=-.55;const fin=mesh(finGeo,m,0,0,-.18,.45,1,1);fin.rotation.x=-Math.PI/2;tail.add(fin);g.add(tail);for(const side of [-1,1]){g.add(mesh(eyeGeo,white,side*.195,.1,.39,1.1,1.1,1.1));g.add(mesh(eyeGeo,black,side*.235,.1,.41,.6,.6,.6));const f=mesh(finGeo,m,side*.23,-.1,-.05,.55,.55,.75);f.rotation.z=side*1.1;g.add(f);}g.scale.setScalar(range(.55,1.15));const school=Math.floor(i/8);const a=school*Math.PI/3;g.position.set(Math.sin(a)*9+range(-3,3),range(1.5,5.8),Math.cos(a)*9+range(-3,3));scene.add(g);fish.push({g,tail,school,v:new T.Vector3(range(-1,1),0,range(-1,1)).normalize().multiplyScalar(1.5),phase:range(0,6.28)});}

 // Normalize imported assets using world-space bounds, including off-origin models.
 const loader=new GLTFLoader(), mixers=[], horses=[];
 const palette=[0xff648d,0xffad59,0xfbd85f,0x9e78ff,0x4de6d3,0x55a8ff,0xf08bce];
 const pick=()=>palette[Math.floor(rnd()*palette.length)];
 function instance(asset,height,grounded,kind){
   const model=asset.scene.clone(true);model.updateMatrixWorld(true);
   const bounds=new T.Box3().setFromObject(model),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
   const scale=height/Math.max(.001,size.y);const group=new T.Group();const pivot=new T.Group();group.add(pivot);pivot.add(model);pivot.scale.setScalar(scale);pivot.position.set(-center.x*scale,-(grounded?bounds.min.y:center.y)*scale,-center.z*scale);
   const color=new T.Color(pick());
   model.traverse(o=>{if(!o.isMesh)return;const recolor=original=>{const m=original.clone();if(!m.color)return m;if(kind==='fish'&&o.geometry.attributes.color){o.geometry=o.geometry.clone();const a=o.geometry.attributes.color;const c=new T.Color();for(let i=0;i<a.count;i++){c.setRGB(a.getX(i),a.getY(i),a.getZ(i));const hsl={};c.getHSL(hsl);if(hsl.s>.19&&hsl.l>.12){const target={};color.getHSL(target);c.setHSL(target.h,Math.max(.45,hsl.s),hsl.l);a.setXYZ(i,c.r,c.g,c.b);}}a.needsUpdate=true;}else if(m.color.r+m.color.g+m.color.b>.07){m.color.copy(color);if(m.map)m.color.lerp(new T.Color(0xffffff),.28);}return m;};o.material=Array.isArray(o.material)?o.material.map(recolor):recolor(o.material);});
   if(asset.animations.length){const mixer=new T.AnimationMixer(model);mixer.clipAction(asset.animations[0]).play();mixers.push(mixer);}
   return group;
 }
 Promise.allSettled(['reef','coral','fish','seahorse'].map(name=>loader.loadAsync('./assets/ocean/'+name+'.glb'))).then(results=>{
   const [reef,coral,tropical,horse]=results.map(r=>r.status==='fulfilled'?r.value:null);
   reefSpots.forEach(({x,z},i)=>{const asset=i%2===0?(reef||coral):(coral||reef);if(!asset)return;const g=instance(asset,range(.65,1.8),true,'coral');g.position.set(x,floor(x,z)+.18,z);g.rotation.y=range(0,Math.PI*2);scene.add(g);proceduralCorals[i].visible=false;if(!asset.animations.length)g.traverse(o=>{if(o.isMesh)reefs.push(o)});});batch(scene,reefs,10);
   if(tropical)fish.forEach(f=>{const g=instance(tropical,range(.45,.85),false,'fish');while(f.g.children.length)f.g.remove(f.g.children[0]);f.g.add(g);f.imported=g;});
   if(horse)for(let i=0;i<12;i++){const g=instance(horse,range(.5,1.1),false,'horse');const x=range(-19,19),z=range(-19,19);g.position.set(x,floor(x,z)+range(.9,2.2),z);scene.add(g);horses.push({g,x,z,phase:range(0,6.28),radius:range(.6,2.3)});}
 });

 const bubbles=[];const bubbleGeo=new T.SphereGeometry(.08,7,5),bubbleMat=new T.MeshBasicMaterial({color:0xa7f5ff,transparent:true,opacity:.38});for(let i=0;i<65;i++){const m=new T.Mesh(bubbleGeo,bubbleMat);m.position.set(range(-35,35),range(0,15),range(-35,35));bubbles.push(m);}
 const beads=new T.InstancedMesh(bubbleGeo,bubbleMat,bubbles.length);beads.frustumCulled=false;scene.add(beads);
 const leaders=Array.from({length:6},()=>({target:new T.Vector3(range(-25,25),range(2,7),range(-25,25)),timer:range(1,6)}));let t=0;
 function update(dt,camera){t+=dt;clock.value=t;for(const m of mixers)m.update(dt);for(const h of horses){const a=t*.35+h.phase;h.g.position.set(h.x+Math.cos(a)*h.radius,floor(h.x,h.z)+1.5+Math.sin(a*2)*.38,h.z+Math.sin(a)*h.radius);h.g.rotation.y=-a;h.g.rotation.z=Math.sin(a*2)*.08;}for(const l of leaders){l.timer-=dt;if(l.timer<=0){l.target.set(range(-30,30),range(1.8,7),range(-30,30));l.timer=range(5,12);}}
 const steer=fish.map(f=>{const p=f.g.position,center=new T.Vector3(),align=new T.Vector3(),sep=new T.Vector3();let n=0;for(const o of fish){if(o===f)continue;const d=p.distanceTo(o.g.position);if(d<1.25&&d>.001)sep.addScaledVector(p.clone().sub(o.g.position),1/(d*d));if(o.school===f.school&&d<9){center.add(o.g.position);align.add(o.v);n++;}}const s=leaders[f.school].target.clone().sub(p).normalize().multiplyScalar(.8);if(n){s.add(center.divideScalar(n).sub(p).multiplyScalar(.23));s.add(align.divideScalar(n).sub(f.v).multiplyScalar(.45));}s.addScaledVector(sep,1.4);const away=p.clone().sub(camera.position);if(away.length()<2.4)s.addScaledVector(away.normalize(),2.2);if(p.y<floor(p.x,p.z)+1.2)s.y+=2;if(p.y>8)s.y-=2;return s;});fish.forEach((f,i)=>{f.v.addScaledVector(steer[i],dt).clampLength(.65,2.4);f.g.position.addScaledVector(f.v,dt);f.g.lookAt(f.g.position.clone().add(f.v));if(!f.imported)f.tail.rotation.y=Math.sin(t*9+f.phase)*.48;});let bi=0;for(const b of bubbles){b.position.y+=dt*.65;if(b.position.y>16)b.position.y=0;b.updateMatrix();beads.setMatrixAt(bi++,b.matrix)}beads.instanceMatrix.needsUpdate=true; if(typeof markers!=='undefined'){for(const m of markers){const near=Math.hypot(camera.position.x-m.g.position.x,camera.position.z-m.g.position.z)<6; if(m.plaque){const s=near?1.035:1; m.plaque.scale.set(s,s,1); if(m.plaque.material?.color)m.plaque.material.color.set(near?0xfff8ee:0xffffff);} if(m.rock?.material?.color){m.rock.material.color.set(near?0x5f737a:0x52656d);}}}}
 function projectCategory(title){
 if(/AR/.test(title)) return 'AR EXPERIENCE';
 if(/Escape Room/i.test(title)) return 'WEBGL ESCAPE ROOM';
 if(/Configurator/i.test(title)) return '3D CONFIGURATOR';
 return 'INTERACTIVE PROJECT';
}
function roundedRect2(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function makeRockPlaque(T,title,category){
 const c=document.createElement('canvas'); c.width=1024; c.height=360; const ctx=c.getContext('2d');
 roundedRect2(ctx,60,38,904,284,42);
 const grad=ctx.createLinearGradient(0,38,0,322); grad.addColorStop(0,'#24333a'); grad.addColorStop(1,'#1a252b');
 ctx.fillStyle=grad; ctx.fill(); ctx.lineWidth=8; ctx.strokeStyle='#d8bf7a'; ctx.stroke();
 ctx.lineWidth=2; ctx.strokeStyle='rgba(255,245,214,0.35)'; roundedRect2(ctx,74,52,876,256,30); ctx.stroke();
 ctx.fillStyle='#d8bf7a'; ctx.font='700 32px Lato, Arial, sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(category,512,92,820);
 ctx.strokeStyle='rgba(216,191,122,0.5)'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(212,118); ctx.lineTo(812,118); ctx.stroke();
 const words=title.split(' ');let lines=[title];if(title.length>17&&words.length>1){let best=Infinity;for(let k=1;k<words.length;k++){const a=words.slice(0,k).join(' '),b=words.slice(k).join(' '),score=Math.max(a.length,b.length);if(score<best){best=score;lines=[a,b];}}}
 let size=lines.length>1?68:84;while(size>22){ctx.font=`700 ${size}px Lato, Arial, sans-serif`;if(lines.every(line=>ctx.measureText(line).width<=800))break;size-=2;}
 ctx.fillStyle='#fbf3de'; ctx.shadowColor='rgba(0,0,0,0.28)'; ctx.shadowBlur=8; ctx.shadowOffsetY=3;
 lines.forEach((line,i)=>ctx.fillText(line,512, lines.length>1 ? 184 + i*68 : 204, 820));
 ctx.shadowColor='transparent'; ctx.font='600 22px Lato, Arial, sans-serif'; ctx.fillStyle='rgba(251,243,222,0.8)'; ctx.fillText('CLICK TO OPEN PROJECT',512,286,820);
 const tex=new T.CanvasTexture(c); tex.colorSpace=T.SRGBColorSpace;
 const mat=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:T.DoubleSide,color:0xffffff});
 const mesh=new T.Mesh(new T.PlaneGeometry(1.95,1.95*360/1024),mat);
 mesh.userData.material=mat; return mesh;
}

// Professional plaque markers on the ocean rocks.
 const markers=[];const projectUrls={"AR Solar System": "https://aimeeshoundev.github.io/AimeeShounDev/WebGLBuilds/SolarSystemAR/", "Wedding Planner AR": "https://aimeeshoundev.github.io/AimeeShounDev/WebGLBuilds/VOWSPACE/index.html", "Garden AR": "https://aimeeshoundev.github.io/AimeeShounDev/WebGLBuilds/GardenAR/index.html", "Poolscape AR": "https://aimeeshoundev.github.io/AimeeShounDev/WebGLBuilds/Poolscape_AR/index.html", "Rewind AR Tape Shelf": "https://aimeeshoundev.github.io/AimeeShounDev/WebGLBuilds/Rewind_AR_Tape_Shelf/index.html", "Multiplayer Basketball AR": "https://aimeeshoundev.github.io/AimeeShounDev/WebGLBuilds/SkyboundWorld_GitHub_Render_Ready/github-pages/index.html", "Configurator Studio": "https://aimeeshoundev.github.io/AimeeShounDev/WebGLBuilds/ConfiguratorStudio/index.html", "Tiny Troops AR": "https://aimeeshoundev.github.io/AimeeShounDev/WebGLBuilds/TinyTroopsAR/index.html"};const rockTitles=["Poolscape AR", "Wedding Planner AR", "Garden AR", "Digestion Expedition", "Accurate Angel Paddle Ball AR", "Configurator Studio"];
 rockTitles.forEach((title,i)=>{const [x,z]=markerSpots[i];const g=new T.Group();g.position.set(x,floor(x,z),z);g.rotation.y=Math.atan2(-x,-z);scene.add(g);const rock=new T.Mesh(new T.DodecahedronGeometry(1,0),mat(0x647f86));rock.scale.set(1.18,.74,.68);rock.position.y=.55;g.add(rock);const plaque=makeRockPlaque(T,videoLabels[title]||title,videoLabels[title]?"VIDEO DEMO":projectCategory(title));plaque.position.set(0,.75,.72);g.add(plaque);const hit=new T.Mesh(new T.BoxGeometry(2.8,1.8,1.95),new T.MeshBasicMaterial({visible:false}));hit.position.y=.85;g.add(hit);const marker={title,label:videoLabels[title]||title,url:projectUrls[title],g,hit,rock,plaque};hit.userData.marker=marker;rock.userData.marker=marker;plaque.userData.marker=marker;markers.push(marker);window.portfolioDiscovery.register(title,plaque);obstacles.push({x,z,r:.82});});
 const ray=new T.Raycaster(),pointer=new T.Vector2();
 function pickRock(event,camera,canvas){const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return null;pointer.set((event.clientX-r.left)/r.width*2-1,-(event.clientY-r.top)/r.height*2+1);scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);ray.setFromCamera(pointer,camera);ray.near=0;ray.far=100;const hits=markers.flatMap(m=>{const box=new T.Box3().setFromObject(m.hit);const point=ray.ray.intersectBox(box,new T.Vector3());return point?[{marker:m,distance:point.distanceTo(ray.ray.origin)}]:[];}).filter(h=>h.distance<=ray.far).sort((a,b)=>a.distance-b.distance);return hits[0]?.marker||null;}
 function nearby(camera){let best=null,d=5;for(const m of markers){const dist=Math.hypot(camera.position.x-m.g.position.x,camera.position.z-m.g.position.z);if(dist<d){best=m;d=dist;}}return best;}

 return {scene,floor,update,pick:pickRock,nearby,markers,canMove:(x,z)=>Math.abs(x)<45&&Math.abs(z)<45&&!obstacles.some(o=>Math.hypot(x-o.x,z-o.z)<o.r+.3)};
}
