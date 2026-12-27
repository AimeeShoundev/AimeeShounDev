import * as T from 'three';
import {highlight} from './equipment.js';

export function installLatches(cart,targets,enabled){
 const arms=['Left','Right'].map((side,i)=>{
   const part=cart.getObjectByName(side+'_Latch_StaticMesh1');
   const joint=new T.Group();
   joint.position.copy(cart.worldToLocal(part.getWorldPosition(new T.Vector3())));
   cart.add(joint);joint.attach(part);
   // Cover the full bar, including its hinge and the handle at the top.
   const pick=new T.Mesh(new T.BoxGeometry(.19,.61,.19),
     new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}));
   pick.position.y=.235;joint.add(pick);targets.push(pick);
   const outline=highlight(part);
   const blue=new T.MeshBasicMaterial({color:0x168cff,toneMapped:false});
   const surfaces=[];
   part.traverse(o=>{
     if(o.isMesh&&o.material.isMeshStandardMaterial)surfaces.push({mesh:o,original:o.material});
   });
   const arm={joint,pick,sign:i?-1:1,t:0,goal:0,locked:false,highlight(available,hovered){
     outline(available);
     for(const {mesh,original} of surfaces)mesh.material=hovered?blue:original;
   }};
   arm.close=()=>{if(enabled()&&!arm.locked&&!arm.drag)arm.goal=1};
   pick.userData.activate=arm.close;
   return arm;
 });
 function pose(a,t){
   a.t=t;a.joint.rotation.x=a.sign*t*Math.PI/2;
 }
 function finish(a,close){
   if(a.drag?.hand)a.drag.hand.drag=null;
   a.drag=null;a.goal=close?1:0;
 }
 function pull(a,amount){
   pose(a,T.MathUtils.clamp(amount,0,.85));
   if(a.t>=.65){
     a.drag.hand?.source?.gamepad?.hapticActuators?.[0]?.pulse(.65,60);
     finish(a,true);
   }
 }
 function begin(hit,hand){
   const a=arms.find(x=>x.close===hit?.activate);
   if(!a||!enabled()||a.locked||a.drag||a.goal===1)return null;
   const drag=a.drag={hand,start:a.t};
   if(hand){
     hand.drag={latch:a};
     drag.controller=hand.grip?.visible?hand.grip:hand.c;
     drag.origin=drag.controller.getWorldPosition(new T.Vector3());
   }
   return (delta,end=false,cancel=false)=>{
     if(a.drag!==drag)return;
     if(cancel){finish(a,false);return}
     pull(a,drag.start+delta);
     if(end&&a.drag)finish(a,Math.abs(delta)<.035);
   };
 }
 return {
   begin,
   release(hand){
     const a=hand?.drag?.latch;
     if(!a)return false;
     finish(a,false);return true;
   },
   get closed(){return arms.every(a=>a.locked)},
   update(dt,hands){
     for(const a of arms){
       if(a.drag?.hand){
         const d=a.drag.controller.getWorldPosition(new T.Vector3()).sub(a.drag.origin);
         // A 13 cm downward pull reaches the snap point, from any grip height.
         pull(a,a.drag.start+Math.max(-d.y,d.z*a.sign)/.2);
       }
       if(!a.drag&&!a.locked){
         const speed=a.t>.65?6:2.6;
         pose(a,T.MathUtils.clamp(a.t+Math.sign(a.goal-a.t)*speed*dt,0,1));
         a.locked=a.t===1;
       }
       a.pick.visible=enabled()&&!a.locked&&a.goal===0;
       a.highlight(a.pick.visible,a.pick.visible&&(!!a.drag||hands.some(r=>r.hover===a.pick)));
     }
   },
   reset(){
     for(const a of arms){
       finish(a,false);a.locked=false;pose(a,0);a.pick.visible=false;a.highlight(false);
     }
   }
 };
}
