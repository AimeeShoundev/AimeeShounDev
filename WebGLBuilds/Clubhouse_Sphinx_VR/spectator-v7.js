import {AnimationMixer,Vector3} from 'three';
import {X,Y,Z,L,W,clamp} from './flight.js';

// Clone the rig before the opponent's paddle IK modifies it. The mesh data,
// materials and textures remain shared, while each character owns her bones.
function cloneRig(source){
 const copy=source.clone(true),map=new Map();
 function pair(a,b){
  map.set(a,b);
  a.children.forEach((child,i)=>pair(child,b.children[i]))
 }
 pair(source,copy);
 const rigs=new Map();
 map.forEach((obj,original)=>{
  if(!original.isSkinnedMesh)return;
  const src=original.skeleton;
  if(!rigs.has(src)){
   const rig=src.clone();
   rig.bones=src.bones.map(b=>{
    const bone=map.get(b);if(!bone)throw new Error('Spectator skeleton is incomplete');return bone
   });
   rigs.set(src,rig)
  }
  obj.bind(rigs.get(src),original.bindMatrix);
  obj.frustumCulled=false;
 });
 return copy
}

export function spectator(scene,avatar,c){
 const fan=cloneRig(avatar.scene),mixer=new AnimationMixer(fan),shapes=[];
 fan.name='Courtside Sphinx';
 fan.userData.role='spectator';
 // Player faces -Z from the near end of the table. +X is the player's right.
 // Keep the spectator on the far half of the right sideline, clear of the tabletop.
 fan.scale.setScalar(.42);
 fan.position.set(X+W+1.08,.006,Z-.94);
 fan.visible=true;
 fan.traverse(m=>{
  m.visible=true;
  if(m.isMesh){m.frustumCulled=false;if(m.morphTargetInfluences)shapes.push(m.morphTargetInfluences)}
 });
 scene.add(fan);
 const idle=avatar.animations.find(a=>a.name==='Idle_Breathing');
 if(idle){
  const action=mixer.clipAction(idle);
  action.time=idle.duration*.43;action.timeScale=.86;action.play()
 }
 const look=new Vector3(),base=Math.atan2(X-fan.position.x,Z-fan.position.z);
 let turn=0,nod=0,time=0;
 fan.rotation.y=base;
 mixer.update(0);fan.updateMatrixWorld(true);
 return function watch(seconds){
  const dt=clamp(seconds,0,.05);time+=dt;mixer.update(dt);
  const age=Number.isFinite(c.age)?c.age:0;
  const cheer=!c.live&&c.winner!=null&&age<1.25?Math.sin(Math.PI*age/1.25):0;
  if(c.live&&c.visible)look.copy(c.b.p);
  else if(cheer)look.set(X,1.38,Z+(c.winner===0?1:-1)*(L+.45));
  else look.set(X,1.13,Z+.47*Math.sin(.94*time));
  const dx=look.x-fan.position.x,dz=look.z-fan.position.z;
  const direction=Math.atan2(dx,dz);
  const angle=clamp(Math.atan2(Math.sin(direction-base),Math.cos(direction-base)),-.88,.88);
  const follow=1-Math.exp(-dt*10);
  // Turn the seated body slightly; let the eyes and face lead each change.
  fan.rotation.y+=(base+.51*angle-fan.rotation.y)*(1-Math.exp(-dt*5));
  turn+=(clamp((base+angle-fan.rotation.y)/.42,-.88,1)-turn)*follow;
  const inclination=Math.atan2(1.11-look.y,Math.max(.4,Math.hypot(dx,dz)));
  nod+=(clamp(inclination/.32,-.45,.75)-nod)*follow;
  const flutter=.12*Math.sin(1.8*time+.7)+cheer*(.47+.28*Math.sin(14*age));
  for(const w of shapes){
   w[0]=turn;w[1]=clamp(nod+cheer*.23*Math.sin(age*11),-.55,1);w[2]=flutter
  }
 }
}
