import * as T from './vendor/three.module.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
export async function environment(scene,id){
 const names={forest:['jungle','Rainforest_trail'],ocean:['Ocean','Ripple_sand'],planet:['AlienPlanet','Rocky_plains_and_craters']};
 const [file,groundName]=names[id],gltf=await new GLTFLoader().loadAsync('./assets/world/'+file+'.glb');
 const root=gltf.scene; if(id==='forest')root.scale.setScalar(2.6); if(id==='ocean')root.scale.setScalar(1.6);
 scene.add(root);root.updateMatrixWorld(true);
 const ground=[],solid=[],ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),p=new T.Vector3(),cache=new Map();
 root.traverse(o=>{if(o.isLight||o.isCamera){o.visible=false;return;}if(!o.isMesh)return;const n=o.name; if(/Open_water|Mist_forest/i.test(n)){o.visible=false;return;}if(/Celestial_vault/i.test(n)){for(const m of [].concat(o.material)){m.fog=false;m.side=T.DoubleSide;}return;}if(n.includes(groundName))ground.push(o);else if(/rock|basalt|reef_foundations|arch_passage|hollow|grotto|cathedral|tidal_passage|hull|limestone|kapoks|outcrops/i.test(n))solid.push(o);});
 if(!ground.length)throw Error('Missing terrain '+groundName);
 const bounds=new T.Box3();ground.forEach(o=>bounds.union(new T.Box3().setFromObject(o)));
 function floor(x,z){const key=Math.round(x*5)+','+Math.round(z*5);if(cache.has(key))return cache.get(key);ray.set(p.set(x,bounds.max.y+10,z),down);ray.near=0;ray.far=bounds.max.y-bounds.min.y+20;const h=ray.intersectObjects(ground,false)[0]?.point.y??null;if(cache.size>16000)cache.clear();cache.set(key,h);return h;}
 function clear(x,z,r=.45){const y=floor(x,z);if(y===null)return false;for(const [dx,dz] of [[0,0],[r,0],[-r,0],[0,r],[0,-r]]){const h=floor(x+dx,z+dz);if(h===null||Math.abs(h-y)>.85)return false;ray.set(p.set(x+dx,y+2.1,z+dz),down);ray.near=0;ray.far=1.95;if(ray.intersectObjects(solid,false).length)return false;}return true;}
 const reserved=[];function spot(x,z,r=1){for(let i=0;i<240;i++){const d=i===0?0:.6*Math.sqrt(i),a=i*2.39996,u=x+Math.cos(a)*d,v=z+Math.sin(a)*d;if(clear(u,v,r)&&!reserved.some(s=>Math.hypot(u-s.x,v-s.z)<r+s.r+.5)){reserved.push({x:u,z:v,r});return [u,v];}}return [x,z];}
 return {root,gltf,ground,solid,bounds,floor,clear,spot};
}
