import {X,Y,Z,L,V,Q,clamp} from './flight.js';
export function rival(scene,model,blade,c){
 scene.add(model,blade);
 const bone=s=>model.getObjectByName(s);
 const hips=bone('Hips'),spine=bone('Spine'),head=bone('Head'),base=hips.position.y;
 const upper=bone('UpperArm_R'),lower=bone('Forearm_R'),hand=bone('Hand_R');
 const free=bone('UpperArm_L'),elbow=bone('Forearm_L');
 const shinL=bone('Shin_L'),shinR=bone('Shin_R'),plus=V(1,0,0),palm=V(),freePose=Q(),elbowPose=Q();
 const left=bone('Thigh_L'),right=bone('Thigh_R');
 const a=V(),d=V(),pole=V(),joint=V(),end=V(),axis=V(-1,0,0),q=Q(),parent=Q(),target=V(),look=V();
 const eyes=[];model.traverse(o=>{if(o.isSkinnedMesh&&/_(iris|pupil|highlight)$/.test(o.material.name))eyes.push(o)});
 let walk=0,side=X+.16,twist=0,tossBlend=0;
 model.position.set(side,0,Z-L-.41);
 model.traverse(m=>{if(m.isSkinnedMesh)m.frustumCulled=false});
 function aim(b,dir,pivot=axis){
  b.parent.getWorldQuaternion(parent).invert();
  q.setFromUnitVectors(pivot,dir.normalize());b.quaternion.multiplyQuaternions(parent,q);
 }
 return function update(dt){
  const g=c.goal,bat=c.ai,time=c.clock;
  blade.position.copy(bat.p);blade.quaternion.copy(bat.q);
  const active=c.pending||c.follow>0;
  const x=active?g.p.x:X-.12;
  const back=x>X+.11;
  const goal=clamp(x+(back?-.15:.29),X-1.15,X+1.16);
  const dx=clamp((goal-side)*(1-Math.exp(-11*dt)),-3.7*dt,3.7*dt);
  side+=dx;walk+=Math.abs(dx)*10;
  const stride=Math.min(1,Math.abs(dx)/Math.max(.001,dt)*.72);
  const cheer=!c.live&&c.winner!=null?Math.sin(Math.min(1,c.age/1.15)*Math.PI):0;
  const win=c.winner===1?cheer:0;
  const z=active?clamp(g.p.z-.36,Z-L-.88,Z-L-.075):Z-L-.43;
  model.position.z+=(z-model.position.z)*(1-Math.exp(-9*dt));
  model.position.x=side;
  hips.position.y=base-.034+.008*Math.sin(time*3)+.018*stride*Math.abs(Math.sin(walk))+.05*win;
  left.rotation.set(.25*stride*Math.sin(walk)-.13,0,.16);
  right.rotation.set(-.25*stride*Math.sin(walk)-.13,0,-.16);
  shinL.rotation.x=.24+stride*.24*Math.max(0,Math.sin(walk));
  shinR.rotation.x=.24+stride*.24*Math.max(0,-Math.sin(walk));
  target.set(0,-.118,0).applyQuaternion(bat.q).add(bat.p);
  const reach=clamp((target.x-side)*.5,-.36,.36);
  spine.rotation.set(.22+clamp((target.z-model.position.z-.42)*.85,-.18,.75),twist+=((back?.32:-.14)-twist)*(1-Math.exp(-16*dt)),-reach);
  free.rotation.set(0,-.6,-1.12+win*2.25+(c.phase==='toss'&&c.server&&c.live?.6*Math.sin(c.age*7):0));
  elbow.rotation.set(0,-.84,.2+cheer*.55);
  // Place the free palm under the toss, then withdraw before the stroke.
  const preparing=c.server&&!c.done&&((!c.live&&c.delay>0&&c.delay<.57)||(c.live&&c.phase==='toss'&&c.age<.13));
  tossBlend+=((preparing?1:0)-tossBlend)*(1-Math.exp(-20*dt));
  if(tossBlend>.001){
   freePose.copy(free.quaternion);elbowPose.copy(elbow.quaternion);
   const rise=c.live?Math.min(.12,c.age*1.75):-.09*clamp(c.delay/.35,0,1);
   palm.set(X+.14,Y+.22+rise,Z-L-.18);
   free.getWorldPosition(a);d.subVectors(palm,a);const span=clamp(d.length(),.04,.569);d.normalize();
   const projection=(span*span+.0057)/(2*span);
   pole.set(.86,-1,-.33).projectOnPlane(d).normalize();
   joint.copy(a).addScaledVector(d,projection).addScaledVector(pole,Math.sqrt(Math.max(0,.0841-projection*projection)));
   aim(free,end.subVectors(joint,a),plus);aim(elbow,end.subVectors(palm,joint),plus);
   free.quaternion.slerp(freePose,1-tossBlend);elbow.quaternion.slerp(elbowPose,1-tossBlend)
  }
  look.copy(c.visible?c.b.p:look.set(X,1.5,Z+L)).sub(model.position);
  head.rotation.set(clamp(Math.atan2(1.47-look.y,Math.max(.4,look.z)),-.45,.55)-spine.rotation.x+cheer*.19*Math.sin(time*13),clamp(Math.atan2(look.x,Math.max(.2,look.z)),-.95,.95)-spine.rotation.y,reach*.6);
  for(const eye of eyes){
   eye.position.x=.012*clamp(head.rotation.y+spine.rotation.y,-1,1);
   eye.position.y=-.014*clamp(head.rotation.x+spine.rotation.x,-.5,.6)
  }
  // Two-link arm IK, outward elbow pole and small reach allowance.
  upper.getWorldPosition(a);d.subVectors(target,a);const dist=d.length();d.normalize();
  const scale=clamp(dist/.568,1,1.16);
  lower.position.x=-.29*scale;hand.position.x=-.28*scale;
  const r=clamp(dist,.025,.569*scale);
  const along=(r*r+(.29*.29-.28*.28)*scale*scale)/(2*r);
  pole.set(-.62,-1,-.28).projectOnPlane(d).normalize();
  joint.copy(a).addScaledVector(d,along).addScaledVector(pole,Math.sqrt(Math.max(0,(.29*scale)**2-along**2)));
  aim(upper,end.subVectors(joint,a));aim(lower,end.subVectors(target,joint));
  lower.getWorldQuaternion(parent).invert();hand.quaternion.multiplyQuaternions(parent,bat.q);
 }
}
