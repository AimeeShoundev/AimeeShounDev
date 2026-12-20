import {layouts} from './layout.js?v=17';
import * as T from './vendor/three.module.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {verticalIndex} from './terrain-index.js?v=17';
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
 const groundAt=verticalIndex(ground),obstacleAt=verticalIndex(solid);
 // The planet caves have their own sloped floors over the landscape.
 // Sample below the roof, leaving the walls and overhead rock in the obstacle index.
 const cave=id==='planet'?verticalIndex(solid.filter(o=>/grotto|cathedral|tidal_passage/i.test(o.name)&&!/crystal/i.test(o.name))):null;
 function floor(x,z){
  const base=groundAt(x,z,bounds.max.y+10,bounds.max.y-bounds.min.y+20);
  if(!cave||base===null)return base;
  let top;
  if(Math.abs(x)<3.65&&z>=2&&z<=27.8)top=Math.max(-2.8,Math.min(0,(4-z)*.24))+.56;
  else if(Math.abs(Math.abs(x)-34)<=12 && Math.abs(z-(x<0?11:-13))<3.85)top=-2.38;
  else return base;
  return Math.max(base,cave(x,z,top,3.5)??base);
 }
 function clear(x,z,r=.45){
  const y=floor(x,z);
  if(y===null||obstacleAt(x,z,y+2.1,1.95)!==null)return false;
  for(let i=0;i<4;i++){
   const u=x+(i===0?r:i===1?-r:0), v=z+(i===2?r:i===3?-r:0);
   const h=floor(u,v);
   if(h===null||Math.abs(h-y)>.85||obstacleAt(u,v,y+2.1,1.95)!==null)return false;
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
 return {blocked:obstacleAt.blocked,root,gltf,ground,solid,bounds,floor,clear,spot,spawn,hub,layout};
}
