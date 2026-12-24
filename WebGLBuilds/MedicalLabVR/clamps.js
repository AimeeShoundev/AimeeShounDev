import * as T from 'three';

export function installClamps(groups,targets,enabled){
 const units=groups.map(group=>{
   let mesh;
   group.traverse(o=>{if(o.isSkinnedMesh)mesh=o});
   const jaws=mesh.skeleton.bones.filter(b=>b.name.startsWith('Clamp_polySurface')).map(b=>{
     const axis=new T.Vector3(1,0,0).applyQuaternion(b.getWorldQuaternion(new T.Quaternion()).invert());
     return {b,axis,rest:b.quaternion.clone(),sign:b.name.startsWith('Clamp_polySurface2')?-1:1};
   });
   // The outline uses the same skeleton so it follows both moving jaws.
   const ink=new T.MeshBasicMaterial({color:0x058fff,side:T.BackSide,toneMapped:false});
   ink.onBeforeCompile=shader=>{
     shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',
       '#include <begin_vertex>\ntransformed += normal * widthLocal;');
     shader.vertexShader='uniform float widthLocal;\n'+shader.vertexShader;
     shader.uniforms.widthLocal={value:.0016/mesh.getWorldScale(new T.Vector3()).length()*Math.sqrt(3)};
   };
   const edge=new T.SkinnedMesh(mesh.geometry,ink);
   edge.bind(mesh.skeleton,mesh.bindMatrix);edge.frustumCulled=false;
   mesh.add(edge);edge.visible=false;
   const center=new T.Box3().setFromObject(mesh,true).getCenter(new T.Vector3());
   const hit=new T.Mesh(new T.BoxGeometry(.095,.112,.112),
     new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}));
   hit.position.copy(group.worldToLocal(center));group.add(hit);hit.visible=false;
   const unit={jaws,edge,hit,t:0,started:false,open(){
     if(enabled())unit.started=true;
   }};
   hit.userData.activate=unit.open;targets.push(hit);
   return unit;
 });
 function update(dt){
   for(const u of units){
     if(u.started&&enabled())u.t=Math.min(1,u.t+dt/.38);
     u.hit.visible=enabled()&&!u.started;
     u.edge.visible=enabled()&&u.t<1;
     const angle=.82*u.t*u.t*(3-2*u.t);
     for(const j of u.jaws)j.b.quaternion.copy(j.rest).multiply(new T.Quaternion().setFromAxisAngle(j.axis,angle*j.sign));
   }
 }
 return {update,next(){units.find(u=>!u.started)?.open()},
   get done(){return units.every(u=>u.t===1)},
   reset(){for(const u of units){u.started=false;u.t=0}update(0)}};
}
