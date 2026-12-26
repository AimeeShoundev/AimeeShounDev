import {stroke} from './outline.js';
import * as T from 'three';

export function installClamps(groups,targets,enabled){
 const units=groups.map(group=>{
   let mesh;
   group.traverse(o=>{if(o.isSkinnedMesh)mesh=o});
   const jaws=mesh.skeleton.bones.filter(b=>b.name.startsWith('Clamp_polySurface')).map(b=>{
     const axis=new T.Vector3(1,0,0).applyQuaternion(b.getWorldQuaternion(new T.Quaternion()).invert());
     return {b,axis,rest:b.quaternion.clone(),sign:b.name.startsWith('Clamp_polySurface2')?-1:1};
   });
   const center=new T.Box3().setFromObject(mesh,true).getCenter(new T.Vector3());
   const edge=stroke(mesh,mesh.geometry,2.4,true);
   const hit=new T.Mesh(new T.BoxGeometry(.095,.112,.158),
     new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}));
   hit.position.copy(group.worldToLocal(center));group.add(hit);hit.visible=false;
   const unit={jaws,edge,hit,t:0,started:false,close(){
     if(enabled()&&!unit.started){unit.started=true;edge.visible=hit.visible=false;}
   }};
   hit.userData.activate=unit.close;targets.push(hit);
   return unit;
 });
 function update(dt){
   for(const u of units){
     if(u.started&&enabled())u.t=Math.min(1,u.t+dt/.38);
     u.hit.visible=enabled()&&!u.started;
     u.edge.visible=u.hit.visible;
     const angle=.82*(1-u.t*u.t*(3-2*u.t));
     for(const j of u.jaws)j.b.quaternion.copy(j.rest).multiply(new T.Quaternion().setFromAxisAngle(j.axis,angle*j.sign));
   }
 }
 return {update,next(){units.find(u=>!u.started)?.close()},
   get done(){return units.every(u=>u.t===1)},
   reset(){for(const u of units){u.started=false;u.t=0}update(0)}};
}
