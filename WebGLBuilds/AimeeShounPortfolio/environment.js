import {jungle,fitGrotto} from './trails.js?v=25'
import {layouts} from './layout.js?v=26';
import * as T from './vendor/three.module.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {verticalIndex} from './terrain-index.js?v=18';
export async function environment(scene,id){
 const names={forest:['jungle','Rainforest_trail'],ocean:['Ocean','Ripple_sand'],planet:['AlienPlanet','Rocky_plains_and_craters']};
 const [file,groundName]=names[id],gltf=await new GLTFLoader().loadAsync('./assets/world/'+file+'.glb');
 const root=gltf.scene; if(id==='forest')root.scale.setScalar(2.6); if(id==='ocean')root.scale.setScalar(1.6);
 scene.add(root);root.updateMatrixWorld(true);
 // The restored ocean color layer was exported with constant white emission.
 if(id==='ocean')root.traverse(o=>{
  if(o.isMesh&&o.geometry.attributes.color&&o.material.name==='Ocean_Vertex_Restored_VertexColors'){
   if(o.geometry.attributes.color_1)o.geometry.setAttribute('color',o.geometry.attributes.color_1);
   o.material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
  }
 });
 // Preserve glTF maps and vertex colors; only adjust the environment meshes.
 if(id==='forest'||id==='planet'){
  const adjusted=new Set();
  root.traverse(o=>{
   if(!o.isMesh)return;
   const sky=/Celestial_vault/i.test(o.name);
   if(sky){
    // Source sky radius is 390 world units, outside the VR camera's 250-unit far plane.
    o.scale.multiplyScalar(0.42);o.frustumCulled=false;o.renderOrder=-1000;
   }
   for(const m of [].concat(o.material||[])){
    if(!m||adjusted.has(m))continue;adjusted.add(m);
    m.toneMapped=false;
    if(o.geometry.getAttribute("color"))m.vertexColors=true;
    if(sky){m.fog=false;m.side=T.DoubleSide;m.depthWrite=false;m.depthTest=false;if(m.color)m.color.set(0xffffff);}
    else if(m.isMeshBasicMaterial&&m.vertexColors&&m.color){
     // glTF vertex colors are linear. Lift dark unlit surfaces without discarding their hue.
     m.color.setRGB(1,1,1);
    }
    m.needsUpdate=true;
   }
  });
  root.updateMatrixWorld(true);
 }
 const ground=[],solid=[];
 root.traverse(o=>{if(o.isLight||o.isCamera){o.visible=false;return;}if(!o.isMesh)return;const n=o.name; if(/Open_water/i.test(n)){o.visible=false;return;}if(/Celestial_vault/i.test(n)){for(const m of [].concat(o.material)){m.fog=false;m.side=T.DoubleSide;}return;}if(n.includes(groundName))ground.push(o);else if(/rock|basalt|reef_foundations|arch_passage|hollow|grotto|cathedral|tidal_passage|hull|limestone|kapoks|outcrops/i.test(n))solid.push(o);});
 if(!ground.length)throw Error('Missing terrain '+groundName);
 const bounds=new T.Box3();ground.forEach(o=>bounds.union(new T.Box3().setFromObject(o)));
 // Raise low hanging rock tips along the two tunnel axes. Render and
 // collision use the same adjusted vertices. Keep the original floor profile.
 if(id==='planet')for(const mesh of solid){
  const main=/Amethyst_Grotto/i.test(mesh.name);
  if(!main&&!/Riven_Cathedral|Tidal_Passage/i.test(mesh.name))continue;
  const inverse=mesh.matrixWorld.clone().invert(),v=new T.Vector3();
  const geo=mesh.geometry=mesh.geometry.clone(),p=geo.attributes.position;
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);
   const dist=main?Math.abs(v.x):Math.abs(v.z-(v.x<0?11:-13));
   const h=main?Math.max(-2.8,Math.min(0,(4-v.z)*.24)):-3;
   if(dist>=2.7||v.y<=h+.48||v.y>=h+2.65)continue;
   v.y=T.MathUtils.lerp(h+2.65,v.y,T.MathUtils.smoothstep(dist,1.65,2.7));
   v.applyMatrix4(inverse);p.setXYZ(i,v.x,v.y,v.z);
  }
  p.needsUpdate=true;geo.computeBoundingBox();geo.computeBoundingSphere();
 }
 // In AlienPlanet.glb the eastern trilithon straddles the Cathedral approach.
 // Move its two uprights and lintel together, leaving the circular platform fixed.
 if(id==='planet'){
  const arch=root.getObjectByName('Meeting_circle')
  if(arch?.isMesh){
   const p=arch.geometry.attributes.position,v=new T.Vector3(),inv=arch.matrixWorld.clone().invert()
   const first=2422,last=3223
   const points=[]
   for(let i=first;i<=last&&i<p.count;i++){
    v.fromBufferAttribute(p,i).applyMatrix4(arch.matrixWorld)
    if(v.x<23.1||v.x>24.8||v.z< -18||v.z> -12.9)break
    v.z-=1.55
    points.push(v.clone().applyMatrix4(inv))
   }
   if(points.length===last-first+1){
    points.forEach((v,i)=>p.setXYZ(first+i,v.x,v.y,v.z))
    p.needsUpdate=true;arch.geometry.computeBoundingBox();arch.geometry.computeBoundingSphere()
   }
  }
 }
 const groundAt=verticalIndex(ground)
 let caveMesh
 if(id==='forest'){
  caveMesh=(await new GLTFLoader().loadAsync('./assets/world/Amethyst.glb')).scene.children[0]
  scene.add(caveMesh)
  fitGrotto(caveMesh,(x,z)=>groundAt(x,z,15,40)??0)
  solid.push(caveMesh)
 }
 // Scenery rocks still exclude animal routes and item placements.
 const isRock=o=>/outcrops|basalt|reef_foundations|limestone|^rocks?(_|$)/i.test(o.name);
 const fixed=verticalIndex(solid.filter(o=>!isRock(o)));
 const rocks=verticalIndex(solid.filter(isRock));
 const blocked=(origin,dir,len)=>fixed.blocked(origin,dir,len)||rocks.blocked(origin,dir,len);
 function occupied(x,z,y,player){
  return fixed(x,z,y+2.1,1.95)!==null||(!player&&rocks(x,z,y+2.1,1.95)!==null);
 }
 function playerClear(x,z){
  const limit=id==='ocean'?45:id==='planet'?60:Infinity;
  return Math.abs(x)<limit&&Math.abs(z)<limit&&clear(x,z,.45,true);
 }
 const circleMeshes=[];if(id==='planet')root.traverse(o=>{if(o.isMesh&&/Meeting_circle/i.test(o.name))circleMeshes.push(o)});
 const circle= circleMeshes.length?verticalIndex(circleMeshes):null;
 // The planet caves have their own sloped floors over the landscape.
 // Sample below the roof, leaving the walls and overhead rock in the obstacle index.
 const cave=id==='planet'?verticalIndex(solid.filter(o=>/grotto|cathedral|tidal_passage/i.test(o.name)&&!/crystal/i.test(o.name))):null;
 function floor(x,z){
  let base=groundAt(x,z,bounds.max.y+10,bounds.max.y-bounds.min.y+20);
  if(base!==null&&circle){const h=circle(x,z,2,9);if(h!==null&&h>base){if(x<22||x>28||Math.abs(z+13)>3.85)return h;base=h;}}
  if(!cave||base===null)return base;
  let top;
  if(Math.abs(x)<3.65&&z>=2&&z<=27.8)top=Math.max(-2.8,Math.min(0,(4-z)*.24))+.56;
  else if(Math.abs(Math.abs(x)-34)<=12 && Math.abs(z-(x<0?11:-13))<3.85)top=-2.38;
  else return base;
  return Math.max(base,cave(x,z,top,3.5)??base);
 }
 function clear(x,z,r=.45,player=false){
  const [px,pz]=layouts[id].portals[1];if(Math.hypot(x-px-2.15,z-pz+2.5)<.83+r)return false;
  const y=floor(x,z);
  if(y===null||occupied(x,z,y,player))return false;
  for(let i=0;i<4;i++){
   const u=x+(i===0?r:i===1?-r:0), v=z+(i===2?r:i===3?-r:0);
   const h=floor(u,v);
   if(h===null||Math.abs(h-y)>(circle&&x>8&&x<28&&z>-26&&z<-6?2.5:.85)||occupied(u,v,y,player))return false;
  }
  return true;
 }
 const reserved=[];
 const center=bounds.getCenter(new T.Vector3());
 function spot(x,z,r=1){
  const accept=(u,v,rad)=>!reserved.some(s=>Math.hypot(u-s.x,v-s.z)<r+s.r+.5)&&clear(u,v,rad);
  const commit=(u,v)=>{reserved.push({x:u,z:v,r});return [u,v];};
  for(const rad of [r,Math.min(r,.65)]){
   for(let i=0;i<700;i++){const d=i===0?0:.85*Math.sqrt(i),a=i*2.39996,u=x+Math.cos(a)*d,v=z+Math.sin(a)*d;if(accept(u,v,rad))return commit(u,v);}
  }
  for(let i=0;i<1800;i++){const d=.95*Math.sqrt(i),a=i*2.39996,u=center.x+Math.cos(a)*d,v=center.z+Math.sin(a)*d;if(accept(u,v,.45))return commit(u,v);}
  // Last resort: valid terrain, never silently place at y=0 off the map.
  for(let i=0;i<1800;i++){const d=.8*Math.sqrt(i),a=i*2.39996,u=x+Math.cos(a)*d,v=z+Math.sin(a)*d;if(floor(u,v)!==null&&!reserved.some(s=>Math.hypot(u-s.x,v-s.z)<r+s.r+.5))return commit(u,v);}
  throw Error('No terrain placement for '+id);
 }
 const layout=layouts[id];
 const [sx,sz]=layout.spawn,spawn=new T.Vector3(sx,floor(sx,sz),sz);
 const anchor=([x,z])=>({x,z,y:floor(x,z),heading:Math.atan2(sx-x,sz-z)});
 const hub={heading:0,slots:layout.portals.map(pt=>({...anchor(pt),heading:0})),board:anchor(layout.board)};
 // Reserve sightlines before the procedural actors choose their landing sites.
 for(const pt of [layout.spawn,layout.board,...layout.portals,...layout.signs,layout.chest,...(layout.extraChests||[]),...Object.values(layout.stations),...layout.finds]){
  const [x,z]=pt;reserved.push({x,z,r:layout.finds.includes(pt)?1:3.2});
 }
 if(id==='forest'){
  jungle(scene,floor)
  illuminate(caveMesh,[ [23.4,1,19,2.7],[24.6,1.4,16.7,2.7],[24,1,14,2.6] ].map(([x,y,z,r])=>[x,y+floor(24,z),z,r]))
  reserved.push({x:24,z:19,r:5})
 }else root.traverse(o=>{
  if(!o.isMesh)return
  const n=o.name
  if(/Blue_arch_passage/.test(n))illuminate(o,[[-1,1,25,4],[1,1,30,4],[-1,1,35,4]])
  if(/The_hollow|Cave_sponges/.test(n))illuminate(o,[[23,1,34,4],[26,1,36,4],[28,1,39,4]])
  if(/Amethyst_Grotto|Grotto_crystals/.test(n))illuminate(o,[[-1,-.5,10,3.8],[1,-1.6,17,3.7],[-1,-1.6,22,3.6]])
  if(/Riven_Cathedral|Cathedral_crystals|Tidal_Passage|Tidal_crystals/.test(n)){
   const s=/Riven|Cathedral/.test(n)?1:-1
   illuminate(o,[28,34,40].map((x,i)=>[s*x,-1.8,(s>0?-13:11)+i-1,4]))
  }
 });
 sections(scene,root)
 return {blocked,playerBlocked:fixed.blocked,playerClear,root,gltf,ground,solid,bounds,floor,clear,spot,spawn,hub,layout};
}

// Keep collision geometry intact. Sections share the original vertex buffers.
function sections(scene,root){
 const point=new T.Vector3(),sections=[]
 root.traverse(o=>{
   if(!o.isMesh||!o.visible||o.isSkinnedMesh||o.children.length||o.material.transparent||Array.isArray(o.material))return
   const geo=o.geometry,ix=geo.index?.array,p=geo.attributes.position
   if(!ix||ix.length<15000||/Celestial_vault|Amethyst_Grotto|Coral_patch/.test(o.name)||geo.groups.length)return
   geo.computeBoundingBox()
   const b=geo.boundingBox,n=ix.length>=90000?8:5
   const dx=n/(b.max.x-b.min.x||1),dz=n/(b.max.z-b.min.z||1)
   const bins=Array.from({length:n*n},()=>[])
   const cell=v=>Math.max(0,Math.min(n-1,Math.floor(v)))
   for(let i=0;i<ix.length;i+=3){
     const a=ix[i],c=ix[i+1],d=ix[i+2]
     const x=cell(((p.getX(a)+p.getX(c)+p.getX(d))/3-b.min.x)*dx)
     const z=cell(((p.getZ(a)+p.getZ(c)+p.getZ(d))/3-b.min.z)*dz)
     bins[(z%2?n-1-x:x)+n*z].push(a,c,d)
   }
   const part=new T.BufferGeometry(),ordered=new ix.constructor(ix.length),cells=[]
   let start=0
   for(const indices of bins){
     if(!indices.length)continue
     ordered.set(indices,start)
     const box=new T.Box3()
     for(const j of indices)box.expandByPoint(point.fromBufferAttribute(p,j))
     cells.push({box:box.applyMatrix4(o.matrixWorld),start,count:indices.length})
     start+=indices.length
   }
   for(const [name,attr] of Object.entries(geo.attributes))part.setAttribute(name,attr)
   part.setIndex(new T.BufferAttribute(ordered,1))
   const tile=new T.Mesh(part,[o.material])
   tile.name='Section_'+o.name;tile.matrixAutoUpdate=false;tile.matrix.copy(o.matrixWorld)
   tile.frustumCulled=false
   scene.add(tile);o.visible=false
   sections.push({part,cells,tile,pool:cells.map(()=>({start:0,count:0,materialIndex:0}))})
 })
 // Use the union of the two eye views and merge adjacent visible index ranges.
 const volumes=[new T.Frustum(),new T.Frustum()],vp=new T.Matrix4()
 scene.onBeforeRender=(_r,_scene,camera)=>{
   const eyes=camera.isArrayCamera&&camera.cameras.length?camera.cameras:null
   const count=eyes?Math.min(eyes.length,2):1
   for(let i=0;i<count;i++){
     const c=eyes?eyes[i]:camera
     volumes[i].setFromProjectionMatrix(vp.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse))
   }
   for(const {part,cells,tile,pool} of sections){
     const groups=part.groups
     groups.length=0
     let last=null
     for(const c of cells){
       if(!volumes[0].intersectsBox(c.box)&&!(count===2&&volumes[1].intersectsBox(c.box)))continue
       if(last&&last.start+last.count===c.start)last.count+=c.count
       else{last=pool[groups.length];last.start=c.start;last.count=c.count;groups.push(last)}
     }
     tile.visible=!!last
   }
 }
}

// Local pools on the inner faces only. No scene-wide lights.
function illuminate(o,lights){
 const g=o.geometry,p=g.attributes.position,normal=g.attributes.normal
 const v=new T.Vector3(),n=new T.Vector3(),to=new T.Vector3(),matrix=new T.Matrix3().getNormalMatrix(o.matrixWorld)
 const colors=[0x368aff,0xff49b5,0xa34aff].map(c=>new T.Color(c))
 const old=g.attributes.color,c=new T.Color(),out=new Float32Array(p.count*3)
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld)
  if(normal)n.fromBufferAttribute(normal,i).applyNormalMatrix(matrix)
  if(old)c.fromBufferAttribute(old,i);else c.setRGB(1,1,1)
  for(let j=0;j<lights.length;j++){
   const [x,y,z,r]=lights[j],d=to.set(x,y,z).sub(v).length()
   if(d>=r||v.y>y+2.65)continue
   const f=(1-d*d/(r*r))**2*(normal?Math.max(0,n.dot(to.normalize())):1)
   c.lerp(colors[j],.7*f)
   c.r+=colors[j].r*f;c.g+=colors[j].g*f;c.b+=colors[j].b*f
  }
  c.toArray(out,i*3)
 }
 g.setAttribute('color',new T.BufferAttribute(out,3))
 o.material=o.material.clone();o.material.vertexColors=true
}
