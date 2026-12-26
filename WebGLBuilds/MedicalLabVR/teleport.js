import * as T from 'three';

export function createTeleport(){
 const visual=new T.Group(),cyan=0x13fffa,red=0xff4555;
 const paint=opacity=>new T.MeshBasicMaterial({color:cyan,transparent:true,opacity,depthWrite:false,toneMapped:false,side:T.DoubleSide,fog:false});
 const bright=paint(1),soft=paint(.19),ring=new T.Group();
 const band=new T.Mesh(new T.RingGeometry(.29,.33,64),bright);
 band.rotation.x=-Math.PI/2;
 const wall=new T.Mesh(new T.CylinderGeometry(.33,.33,.16,64,1,true),soft);
 wall.position.y=.08;
 const center=new T.Mesh(new T.CircleGeometry(.055,24),bright);
 center.rotation.x=-Math.PI/2;
 ring.add(band,wall,center);visual.add(ring);
 const tube=new T.CylinderGeometry(.012,.012,1,8);
 const arc=new T.InstancedMesh(tube,bright,48);
 arc.frustumCulled=false;visual.add(arc);
 const segment=new T.Object3D(),up=new T.Vector3(0,1,0),start=new T.Vector3(),dir=start.clone(),prev=start.clone(),point=start.clone(),step=start.clone();
 let aiming=false,lock=false,scene=null;
 function cancel(){
   lock=aiming||lock;aiming=false;visual.removeFromParent();scene=null;
 }
 function frame(controller,axis,world,rig,offset,clear){
   if(!controller?.visible||axis==null||(aiming&&scene!==world)){
     cancel();return false;
   }
   if(lock){if(Math.abs(axis)<.25)lock=false;return false;}
   if(!aiming){
     if(axis>-.45)return false;
     aiming=true;scene=world;scene.add(visual);
   }
   controller.updateWorldMatrix(true,false);
   start.setFromMatrixPosition(controller.matrixWorld);
   dir.set(0,0,-1).transformDirection(controller.matrixWorld);
   prev.copy(start);arc.count=0;
   let landed=false;
   for(let i=1;i<=48;i++){
     const t=i*.035;
     point.copy(start).addScaledVector(dir,8*t);
     point.y-=5.5*t*t;
     if(point.y<=0&&prev.y>=0){
       point.lerp(prev,-point.y/Math.max(.00001,prev.y-point.y));
       point.y=0;
       landed=true;
     }
     step.subVectors(point,prev);
     if(step.lengthSq()>1e-9){
       segment.position.lerpVectors(prev,point,.5);
       segment.scale.y=step.length()+.003;
       segment.quaternion.setFromUnitVectors(up,step.normalize());
       segment.updateMatrix();arc.setMatrixAt(arc.count++,segment.matrix);
     }
     prev.copy(point);
     if(landed||point.y<rig.position.y-4||Math.hypot(point.x-start.x,point.z-start.z)>10)break;
   }
   arc.instanceMatrix.needsUpdate=true;
   ring.visible=landed;
   ring.position.copy(point);ring.position.y+=.035;
   // Only the head lands on the floor marker. The rig origin is an offset
   // in tracking space and may be outside the walkable area.
   const valid=landed&&clear(point.x,point.z);
   bright.color.setHex(valid?cyan:red);soft.color.copy(bright.color);
   if(axis>=-.25){
     if(valid&&axis<.35)rig.position.set(point.x-offset.x,0,point.z-offset.z);
     cancel();lock=axis>=.35;
   }
   return true;
 }
 return {frame,cancel,get active(){return aiming;}};
}
