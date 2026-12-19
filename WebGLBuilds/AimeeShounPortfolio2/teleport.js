import * as T from './vendor/three.module.js';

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
 const segment=new T.Object3D(),up=new T.Vector3(0,1,0),start=new T.Vector3(),dir=start.clone(),prev=start.clone(),point=start.clone(),step=start.clone(),offset=start.clone();
 let aiming=false,lock=false,scene=null;
 function cancel(){
   lock=aiming||lock;aiming=false;visual.removeFromParent();scene=null;
 }
 function frame(controller,axis,world,rig,pose,floor,clear){
   if(!controller?.visible||!pose||axis==null||(aiming&&scene!==world)){
     cancel();return false;
   }
   if(lock){if(Math.abs(axis)<.25)lock=false;return false;}
   if(!aiming){
     if(axis>-.72)return false;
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
     const h=floor(point.x,point.z);
     if(Number.isFinite(h)&&point.y<=h&&prev.y>=h-.12){
       const f=T.MathUtils.clamp((prev.y-h)/Math.max(.00001,prev.y-point.y),0,1);
       point.lerp(prev,1-f);
       const y=floor(point.x,point.z);
       if(Number.isFinite(y)){point.y=y;landed=true;}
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
   const p=pose.transform.position;
   offset.set(p.x,0,p.z).applyQuaternion(rig.quaternion);
   const x=point.x-offset.x,z=point.z-offset.z;
   let valid=landed&&clear(point.x,point.z)&&clear(x,z)&&Math.abs(floor(x,z)-point.y)<.35;
   if(valid){
     const heights=[];
     for(const [dx,dz] of [[.32,0],[-.32,0],[0,.32],[0,-.32]]){
       const h=floor(point.x+dx,point.z+dz);
       if(!Number.isFinite(h)||Math.abs(h-point.y)>.22||!clear(point.x+dx,point.z+dz)){valid=false;break;}
       heights.push(h);
     }
     if(valid)ring.quaternion.setFromUnitVectors(up,step.set(heights[1]-heights[0],.64,heights[3]-heights[2]).normalize());
   }
   if(!valid)ring.quaternion.identity();
   bright.color.setHex(valid?cyan:red);soft.color.copy(bright.color);
   if(axis>=-.25){
     if(valid&&axis<.35)rig.position.set(x,point.y,z);
     cancel();lock=axis>=.35;
   }
   return true;
 }
 return {frame,cancel,get active(){return aiming;}};
}
