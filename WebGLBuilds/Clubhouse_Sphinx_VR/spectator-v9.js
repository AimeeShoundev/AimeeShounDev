import {AnimationMixer,Vector3} from 'three';
import {X,Z,W,clamp} from './flight.js';
import {calmIdle} from './calm-idle-v9.js';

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
 const idle=calmIdle(avatar.animations.find(a=>a.name==='Idle_Breathing'));
 if(idle){
  const action=mixer.clipAction(idle);
  action.time=idle.duration*.43;action.timeScale=.86;action.play()
 }
 const look=new Vector3(),base=Math.atan2(X-fan.position.x,Z-fan.position.z);
 let turn=0;
 fan.rotation.y=base;
 mixer.update(0);fan.updateMatrixWorld(true);
 return function watch(seconds){
  const dt=clamp(seconds,0,.05);mixer.update(dt);
  // Sit still between rallies. Only follow the ball horizontally during play.
  if(c.live&&c.visible)look.copy(c.b.p);
  else look.set(X,1.13,Z);
  const dx=look.x-fan.position.x,dz=look.z-fan.position.z;
  const direction=Math.atan2(dx,dz);
  const angle=clamp(Math.atan2(Math.sin(direction-base),Math.cos(direction-base)),-.50,.50);
  turn+=(clamp(angle/.42,-.75,.75)-turn)*(1-Math.exp(-dt*7));
  for(const w of shapes){w[0]=turn;w[1]=0;w[2]=0}
 }
}
