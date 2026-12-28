import {stroke} from './outline.js';
import * as T from 'three';

export function installClamps(groups){
 function pose(jaws,t){
   const angle=.82*(1-t*t*(3-2*t));
   for(const j of jaws)j.b.quaternion.copy(j.rest).multiply(new T.Quaternion().setFromAxisAngle(j.axis,angle*j.sign));
 }
 const units=groups.map((group,index)=>{
   let mesh;
   group.traverse(o=>{if(o.isSkinnedMesh)mesh=o});
   const jaws=mesh.skeleton.bones.filter(b=>b.name.startsWith('Clamp_polySurface')).map(b=>{
     const axis=new T.Vector3(1,0,0).applyQuaternion(b.getWorldQuaternion(new T.Quaternion()).invert());
     return {b,axis,rest:b.quaternion.clone(),sign:b.name.startsWith('Clamp_polySurface2')?-1:1};
   });
   // The bind pose is below the working position. Measure the posed jaws.
   pose(jaws,0);
   group.updateMatrixWorld(true);
   const bounds=new T.Box3().setFromObject(mesh,true);
   const center=bounds.getCenter(new T.Vector3());
   const edge=stroke(mesh,mesh.geometry,2.4,true);
   const hit=new T.Mesh(new T.BoxGeometry(.12,.14,.18),
     new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}));
   hit.position.copy(group.worldToLocal(center));group.add(hit);hit.visible=false;
   const unit={jaws,edge,hit,index,t:1,goal:1};
   hit.userData.activate=()=>{
     if(!edge.visible)return;
     unit.goal=1-unit.goal;
     edge.visible=hit.visible=false;
   };
   return unit;
 });
 const closed=()=>units.filter(u=>u.t===1).length;
 function update(dt,opening=false,closing=false,drainIndex=-1){
   for(const u of units){
     if(u.t!==u.goal){
       const delta=dt/.38;
       u.t=u.goal===0?Math.max(0,u.t-delta):Math.min(1,u.t+delta);
       pose(u.jaws,u.t);
     }
     const canOpen=(opening||u.index===drainIndex)&&u.t===1&&u.goal===1;
     const canClose=closing&&u.index===closed()&&u.t===0&&u.goal===0;
     u.hit.visible=canOpen||canClose;
     u.edge.visible=u.hit.visible;
   }
 }
 return {update,
   activeTargets:()=>units.filter(u=>u.hit.visible).map(u=>u.hit),
   focus:index=>units[index].hit.getWorldPosition(new T.Vector3()),
   ports:units.map(u=>u.hit.getWorldPosition(new T.Vector3())),
   hit(ray,grip){
     const active=units.filter(u=>u.edge.visible).map(u=>u.hit);
     if(!active.length)return;
     // Check the controller ring and grip before the distant pointer.
     if(grip){
       const tip=grip.localToWorld(new T.Vector3(0,.04,-.095));
       const center=grip.getWorldPosition(new T.Vector3());
       const box=new T.Box3();
       for(const object of active){
         box.setFromObject(object);
         if(box.containsPoint(tip)||box.containsPoint(center))return {object,distance:0};
       }
     }
     return ray.intersectObjects(active,false)[0];
   },
   get opened(){return units.filter(u=>u.t===0).length},
   get closed(){return closed()},
   reset(){for(const u of units){u.goal=u.t=1;pose(u.jaws,1)}update(0)}};
}
