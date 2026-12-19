import * as T from './vendor/three.module.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
export async function environment(scene,id){
 const names={forest:['jungle','Rainforest_trail'],ocean:['Ocean','Ripple_sand'],planet:['AlienPlanet','Rocky_plains_and_craters']};
 const [file,groundName]=names[id],gltf=await new GLTFLoader().loadAsync('./assets/world/'+file+'.glb');
 const root=gltf.scene; if(id==='forest')root.scale.setScalar(2.6); if(id==='ocean')root.scale.setScalar(1.6);
 scene.add(root);root.updateMatrixWorld(true);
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
 const ground=[],solid=[],ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),p=new T.Vector3(),cache=new Map();
 root.traverse(o=>{if(o.isLight||o.isCamera){o.visible=false;return;}if(!o.isMesh)return;const n=o.name; if(/Open_water/i.test(n)){o.visible=false;return;}if(/Celestial_vault/i.test(n)){for(const m of [].concat(o.material)){m.fog=false;m.side=T.DoubleSide;}return;}if(n.includes(groundName))ground.push(o);else if(/rock|basalt|reef_foundations|arch_passage|hollow|grotto|cathedral|tidal_passage|hull|limestone|kapoks|outcrops/i.test(n))solid.push(o);});
 if(!ground.length)throw Error('Missing terrain '+groundName);
 const bounds=new T.Box3();ground.forEach(o=>bounds.union(new T.Box3().setFromObject(o)));
 function floor(x,z){const key=Math.round(x*5)+','+Math.round(z*5);if(cache.has(key))return cache.get(key);ray.set(p.set(x,bounds.max.y+10,z),down);ray.near=0;ray.far=bounds.max.y-bounds.min.y+20;const h=ray.intersectObjects(ground,false)[0]?.point.y??null;if(cache.size>16000)cache.clear();cache.set(key,h);return h;}
 function clear(x,z,r=.45){const y=floor(x,z);if(y===null)return false;for(const [dx,dz] of [[0,0],[r,0],[-r,0],[0,r],[0,-r]]){const h=floor(x+dx,z+dz);if(h===null||Math.abs(h-y)>.85)return false;ray.set(p.set(x+dx,y+2.1,z+dz),down);ray.near=0;ray.far=1.95;if(ray.intersectObjects(solid,false).length)return false;}return true;}
 const reserved=[];
 const center=bounds.getCenter(new T.Vector3());
 function spot(x,z,r=1){
  const accept=(u,v,rad)=>clear(u,v,rad)&&!reserved.some(s=>Math.hypot(u-s.x,v-s.z)<r+s.r+.5);
  const commit=(u,v)=>{reserved.push({x:u,z:v,r});return [u,v];};
  for(const rad of [r,Math.min(r,.65)]){
   for(let i=0;i<700;i++){const d=i===0?0:.85*Math.sqrt(i),a=i*2.39996,u=x+Math.cos(a)*d,v=z+Math.sin(a)*d;if(accept(u,v,rad))return commit(u,v);}
  }
  for(let i=0;i<1800;i++){const d=.95*Math.sqrt(i),a=i*2.39996,u=center.x+Math.cos(a)*d,v=center.z+Math.sin(a)*d;if(accept(u,v,.45))return commit(u,v);}
  // Last resort: valid terrain, never silently place at y=0 off the map.
  for(let i=0;i<1800;i++){const d=.8*Math.sqrt(i),a=i*2.39996,u=x+Math.cos(a)*d,v=z+Math.sin(a)*d;if(floor(u,v)!==null&&!reserved.some(s=>Math.hypot(u-s.x,v-s.z)<r+s.r+.5))return commit(u,v);}
  throw Error('No terrain placement for '+id);
 }
 const [sx,sz]=spot(id==='forest'?7:0,id==='forest'?-3:0,1.2);
 const spawn=new T.Vector3(sx,floor(sx,sz),sz);
 const heading=0;
 const slots=[-4,0,4].map(dx=>{const [x,z]=spot(sx+dx,sz-6,1.6);return {x,z,y:floor(x,z),heading:Math.atan2(sx-x,sz-z)};});
 const [bx,bz]=spot(sx+7,sz-5,1.5);
 const hub={heading,slots,board:{x:bx,z:bz,y:floor(bx,bz),heading:Math.atan2(sx-bx,sz-bz)}};
 return {root,gltf,ground,solid,bounds,floor,clear,spot,spawn,hub};
}
