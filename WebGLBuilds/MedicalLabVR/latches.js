import * as T from 'three';

export function installLatches(cart,targets,enabled,complete){
 const arms=['Left','Right'].map((side,i)=>{
   const part=cart.getObjectByName(side+'_Latch_StaticMesh1');
   const joint=new T.Group();
   joint.position.copy(cart.worldToLocal(part.getWorldPosition(new T.Vector3())));
   cart.add(joint);joint.attach(part);
   // Give the narrow imported bar a wider picking surface.
   const pick=new T.Mesh(new T.BoxGeometry(.075,.47,.075),
     new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}));
   pick.position.y=.26;joint.add(pick);targets.push(pick);
   const cue=new T.Mesh(new T.CylinderGeometry(.014,.014,.14,16),
     new T.MeshBasicMaterial({color:0x169aff}));
   cue.position.y=.406;joint.add(cue);cue.visible=false;
   const arm={side,joint,part,pick,cue,sign:i?-1:1,t:0,goal:0,locked:false};
   arm.close=()=>{if(enabled()&&!arm.locked&&!arm.drag)arm.goal=1};
   joint.traverse(o=>{if(o.isMesh)o.userData.activate=arm.close});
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
   if(a.t>=.78){
     a.drag.hand?.source?.gamepad?.hapticActuators?.[0]?.pulse(.65,60);
     finish(a,true);
   }
 }
 function begin(hit,hand){
   const a=arms.find(x=>x.close===hit?.activate);
   if(!a||!enabled()||a.locked||a.drag||a.goal===1)return null;
   const drag=a.drag={hand,start:a.t};
   if(hand){
     hand.drag={latch:a,depth:hit.dist};
     drag.origin=hand.c.localToWorld(new T.Vector3(0,0,-hit.dist));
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
   update(dt){
     for(const a of arms){
       const hand=a.drag?.hand;
       if(hand){
         const d=hand.c.localToWorld(new T.Vector3(0,0,-hand.drag.depth)).sub(a.drag.origin);
         pull(a,a.drag.start+Math.max(-d.y,d.z*a.sign)/.36);
       }
       if(!a.drag&&!a.locked){
         const speed=a.t>.77?6:2.6;
         pose(a,T.MathUtils.clamp(a.t+Math.sign(a.goal-a.t)*speed*dt,0,1));
         a.locked=a.t===1;
         if(a.locked)complete(a.side+' latch closed');
       }
       a.pick.visible=a.cue.visible=enabled()&&!a.locked&&a.goal===0;
     }
   },
   reset(){
     for(const a of arms){
       finish(a,false);a.locked=false;pose(a,0);a.pick.visible=a.cue.visible=false;
     }
   }
 };
}
