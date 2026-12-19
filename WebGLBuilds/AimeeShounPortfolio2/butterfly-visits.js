import * as T from './vendor/three.module.js';

// Independent visitors keep the forest's authored flight paths intact.
export function createVisits(){
 const visits=new Map();
 function reset(){
   for(const v of visits.values())v.fly.removeFromParent();
   visits.clear();
 }
 function update(dt,scene,controllers,models){
   if(!models?.length)return;
   controllers.forEach((c,i)=>{
     const grip=c.userData.perch;
     let v=visits.get(c);
     if(!grip?.visible||!c.visible||!c.userData.connected||c.userData.source?.hand){
       v?.fly.removeFromParent();visits.delete(c);return;
     }
     grip.updateWorldMatrix(true,false);
     const target=new T.Vector3(0,.028,-.035).applyMatrix4(grip.matrixWorld);
     if(!v){
       const fly=models[(i*7)%models.length].clone();
       fly.position.set(0,0,0);fly.quaternion.identity();fly.scale.setScalar(1);
       const wings=fly.children.filter(n=>n.name.includes('_Wing_'));
       for(const wing of wings)wing.rotation.z=0;
       const width=new T.Box3().setFromObject(fly).getSize(new T.Vector3()).x;
       fly.scale.setScalar(.105/Math.max(width,.001));
       fly.visible=false;scene.add(fly);
       v={fly,wings,last:target.clone(),state:'wait',time:0,phase:i,delay:2+i*1.6};
       visits.set(c,v);
     }
     const {fly,wings}=v,side=c.userData.source?.handedness==='left'?-1:1;
     const speed=target.distanceTo(v.last)/Math.max(dt,.001);
     v.last.copy(target);v.time+=dt;
     const transition=state=>{v.state=state;v.time=0;v.from=fly.position.clone();};
     const outward=new T.Vector3(side*.9,.55,-1.25).applyQuaternion(c.parent.quaternion);
     if(v.state==='wait'){
       if(speed>.24)v.time=0;
       if(v.time<v.delay)return;
       fly.visible=true;fly.position.copy(target).add(outward);transition('approach');
     }
     if(speed>4){fly.visible=false;transition('wait');return;}
     if((v.state==='rest'&&(speed>.65||v.time>6))||(v.state==='approach'&&speed>.95)){
       transition('leave');v.end=fly.position.clone().add(outward);
     }
     if(v.state==='approach'||v.state==='leave'){
       const arriving=v.state==='approach',t=Math.min(1,v.time/(arriving?2.2:1.55));
       const u=t*t*(3-2*t),wave=Math.sin(Math.PI*t);
       fly.position.lerpVectors(v.from,arriving?target:v.end,u);
       fly.position.y+=wave*(.17+.052*Math.sin(t*16));
       fly.position.x+=side*.16*wave*Math.sin(t*9);
       fly.rotation.set(0,Math.atan2(outward.x,outward.z)+(arriving?Math.PI:0),0);
       if(arriving)fly.quaternion.slerp(grip.getWorldQuaternion(new T.Quaternion()),u);
       if(t===1){
         if(arriving)transition('rest');
         else{fly.visible=false;v.delay=5+Math.random()*4;transition('wait');}
       }
     }
     if(v.state==='rest'){
       fly.position.copy(target);grip.getWorldQuaternion(fly.quaternion);
     }
     v.phase+=dt*(v.state==='rest'?3.4:36);
     const angle=v.state==='rest'?.58+.24*Math.sin(v.phase):.45+.73*Math.sin(v.phase);
     for(const wing of wings)wing.rotation.z=wing.name.endsWith('_0')?-angle:angle;
   });
 }
 return {update,reset};
}
