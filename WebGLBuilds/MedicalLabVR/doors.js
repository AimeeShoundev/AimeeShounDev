import * as T from 'three';
import {bounds,highlight} from './equipment.js?v=3';

const openAngle=Math.PI/2;
const clamp=angle=>T.MathUtils.clamp(angle,0,openAngle);

export function installDoor(scene,part,sign){
 // The imported origin is the hinge. Its local axes are rotated, so use
 // a world-aligned pivot to constrain motion to the vertical axis.
 const hinge=new T.Group();
 hinge.position.copy(part.getWorldPosition(new T.Vector3()));
 scene.add(hinge);
 hinge.attach(part);
 const box=bounds(part);
 const size=box.getSize(new T.Vector3());
 const pick=new T.Mesh(new T.BoxGeometry(size.x,size.y,size.z+.04),
   new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}));
 pick.geometry.computeBoundingBox();
 pick.position.copy(box.getCenter(new T.Vector3()).sub(hinge.position));
 hinge.add(pick);
 const outline=highlight(part);
 let angle=0,target=0,velocity=0,drag=null;
 const toggle=()=>{target=target>openAngle/2?0:openAngle;};
 pick.userData.activate=toggle;

 function begin(point,hand){
   if(drag)return false;
   const radius=point.clone().sub(hinge.position).setY(0);
   if(radius.length()<.3)radius.set(-sign*.3*Math.cos(angle),0,-.3*Math.sin(angle));
   drag={hand,origin:point,radius,start:angle,moved:false};
   target=angle;
   velocity=0;
   return true;
 }
 function move(point){
   const delta=point.clone().sub(drag.origin).setY(0);
   if(!drag.moved&&delta.length()<.025)return;
   drag.moved=true;
   const from=drag.radius,to=from.clone().add(delta);
   const turn=Math.atan2(from.x*to.z-from.z*to.x,from.dot(to));
   // A short pull at the handle should be enough to swing the door.
   const tangent=sign*(from.x*delta.z-from.z*delta.x)/from.length();
   const swing=Math.abs(tangent)>.01?tangent/.4:0;
   target=clamp(drag.start+(Math.abs(swing)>Math.abs(turn)?swing:sign*turn));
 }
 function release(cancel=false){
   if(!drag)return;
   if(drag.hand)drag.hand.drag=null;
   if(!drag.moved&&!cancel)toggle();
   else target=target>openAngle/2?openAngle:0;
   drag=null;
 }
 return {
   pick,begin,move,release,sign,
   slide(dx){
     if(Math.abs(dx)<.025&&!drag.moved)return;
     drag.moved=true;
     target=clamp(drag.start+dx*sign*openAngle/.6);
   },
   get hand(){return drag?.hand},
   get open(){return angle>=openAngle-.03&&target===openAngle},
   get closed(){return angle<=.03&&target===0},
   update(dt,active){
     // A damped hinge follows the hand and settles at the nearest stop.
     while(dt>0){
       const t=Math.min(dt,1/120);
       velocity+=(240*(target-angle)-28*velocity)*t;
       angle=clamp(angle+velocity*t);
       if(angle===0||angle===openAngle)velocity=0;
       dt-=t;
     }
     hinge.rotation.y=-sign*angle;
     hinge.updateMatrixWorld(true);
     outline(active||!!drag);
   },
   reset(){
     release(true);
     angle=target=velocity=0;
     hinge.rotation.y=0;
     hinge.updateMatrixWorld(true);
   }
 };
}
