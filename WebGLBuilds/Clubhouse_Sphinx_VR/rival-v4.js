import {AnimationMixer} from 'three';
import {X,Y,Z,L,V,Q,clamp} from './flight.js';

// Her authored rig faces +Z. Keep the original centimetre conversion on its root.
export function rival(scene,avatar,blade,c){
 const model=avatar.scene, bone=name=>model.getObjectByName(name);
 scene.add(model,blade);
 const body=bone('Body'),details=[];
 const side=V(1,0,0);
 const mixer=new AnimationMixer(model);
 const idle=avatar.animations.find(a=>a.name==='Idle_Breathing');
 // The idle includes her open-eye pose. Layer world-space aiming over that pose.
 mixer.clipAction(idle).play();mixer.update(0);
 model.traverse(m=>{if(m.isMesh){m.visible=true;m.frustumCulled=false;if(m.morphTargetInfluences)details.push(m.morphTargetInfluences)}});
 const inv=Q(),world=Q(),delta=Q(),axis=V(),temp=V(),shoulder=V(),dir=V(),bend=V(),joint=V();
 function rotate(node,q){
  node.getWorldQuaternion(world);node.parent.getWorldQuaternion(inv).invert();
  node.quaternion.copy(inv).multiply(q).multiply(world)
 }
 function align(node,local,to){
  node.getWorldQuaternion(world);axis.copy(local).applyQuaternion(world).normalize();
  rotate(node,delta.setFromUnitVectors(axis,to.normalize()))
 }
 function limb(suffix,tip){
  const leg=bone('Foreleg_'+suffix),paw=bone('Forepaw_'+suffix);
  const localTip=paw.worldToLocal(tip),localArm=paw.position.clone();
  const a=leg.getWorldPosition(V()).distanceTo(paw.getWorldPosition(V()));
  const b=paw.getWorldPosition(V()).distanceTo(paw.localToWorld(localTip.clone()));
  return {leg,paw,localTip,localArm,a,b,legRest:leg.quaternion.clone(),pawRest:paw.quaternion.clone(),out:suffix==='L'?-1:1}
 }
 const grip=limb('L',V(-.32,.125,1.30)),serve=limb('R',V(.415,.10,1.16));
 const scale=.47;
 model.scale.setScalar(scale);
 model.position.set(X-.06,0,Z-L-1.12);
 const target=V(),palm=V(),look=V(),home=V();
 // Solve shoulder and wrist against the same moving surface used by the ball.
 function reach(arm,point,weight){
  const {leg,paw,localTip,localArm,out}=arm;
  leg.quaternion.copy(arm.legRest);paw.quaternion.copy(arm.pawRest);
  if(weight<=.001)return;
  leg.getWorldPosition(shoulder);dir.subVectors(point,shoulder);
  const a=arm.a*scale,b=arm.b*scale,r=clamp(dir.length(),Math.abs(a-b)+.001,a+b-.0001);
  dir.normalize();const projected=(a*a-b*b+r*r)/(2*r);
  bend.set(.34*out,-1,-.14).projectOnPlane(dir).normalize();
  joint.copy(shoulder).addScaledVector(dir,projected).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-projected*projected)));
  align(leg,localArm,temp.subVectors(joint,shoulder));
  align(paw,localTip,temp.subVectors(point,joint));
  if(weight<1){leg.quaternion.slerp(arm.legRest,1-weight);paw.quaternion.slerp(arm.pawRest,1-weight)}
 }
 const animated=[body];
 const base=animated.map(o=>o.quaternion.clone());
 let yaw=0,pitch=0,lift=0;
 return function update(seconds){
  const h=Math.min(seconds,.05),bat=c.ai;
  for(let i=0;i<animated.length;i++)animated[i].quaternion.copy(base[i]);
  mixer.update(h);
  for(let i=0;i<animated.length;i++)base[i].copy(animated[i].quaternion);
  blade.position.copy(bat.p);blade.quaternion.copy(bat.q);
  target.set(0,-.122,-.025).applyQuaternion(bat.q).add(bat.p);
  // Idle frames run before the first serve. Never feed an unset point timer into a rotation.
  const age=Number.isFinite(c.age)?c.age:0;
  const reaction=!c.live&&c.winner!=null?Math.sin(Math.PI*clamp(age/1.15,0,1)):0;
  const win=c.winner===1?reaction:0;
  const prep=c.server&&!c.done&&((!c.live&&c.delay>0&&c.delay<.65)||(c.live&&c.phase==='toss'&&age<.095));
  lift+=((prep?1:0)-lift)*(1-Math.exp(-18*h));
  home.copy(target);
  if(c.pending)home.lerp(c.goal.p,.24);
  home.x+=.19;home.z-=1.015;home.y=.004+.008*Math.sin(c.clock*2.3)+.009*win;
  home.z=Math.min(home.z,Z-L-.64);
  temp.subVectors(home,model.position).multiplyScalar(1-Math.exp(-13*h)).clampLength(0,h*3.6);
  model.position.add(temp);model.position.y=Math.max(0,model.position.y);
  const lean=clamp((target.z-(Z-L-.08))*.34,0,.29);
  rotate(body,delta.setFromAxisAngle(side,lean+.035*Math.sin(c.clock*2.3)+.055*reaction));
  // A small step into a wide shot keeps the paw on the handle at contact.
  grip.leg.getWorldPosition(shoulder);dir.subVectors(target,shoulder);
  const maxReach=(grip.a+grip.b)*scale-.004;
  if(dir.length()>maxReach){
   const horizontal=Math.hypot(dir.x,dir.z);
   const extra=horizontal-Math.sqrt(Math.max(0,maxReach*maxReach-dir.y*dir.y));
   if(horizontal>.001){
    model.position.x+=dir.x*extra/horizontal;
    model.position.z=Math.min(Z-L-.48,model.position.z+dir.z*extra/horizontal)
   }
  }
  reach(grip,target,1);
  palm.set(X+.14,Y+.21+(c.live?Math.min(.105,age*1.7):0),Z-L-.18);
  reach(serve,palm,lift);
  temp.set(0,2.25,.615);model.localToWorld(temp);
  if(c.visible)look.copy(c.b.p);else look.set(X,1.48,Z+L);
  look.sub(temp);const smooth=1-Math.exp(-12*h);
  yaw+=(clamp(Math.atan2(look.x,Math.max(.25,look.z)),-.50,.50)-yaw)*smooth;
  pitch+=(clamp(Math.atan2(.22-look.y,Math.max(.35,look.z)),-.18,.32)-pitch)*smooth;
  // The default mesh already includes the entire face, crown and wings.
  // Motion is additive. Invalid inputs return to the complete neutral pose.
  const turn=Number.isFinite(yaw)?clamp(yaw/.42,-.86,1):0;
  const nod=pitch+.11*reaction*Math.sin(age*10);
  const flap=.035*Math.sin(c.clock*2.5)+win*(.14+.09*Math.sin(age*14));
  for(const weights of details){
   weights[0]=turn;
   weights[1]=Number.isFinite(nod)?clamp(nod/.32,-.55,1):0;
   weights[2]=Number.isFinite(flap)?clamp(flap/.20,-.4,1):0;
  }
 }
}
