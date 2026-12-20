const dialogue={ocean:["Have you visited the ocean yet? There's an entire underwater world waiting for you!","Some of my augmented reality projects are hidden beneath the waves.","Look for the plaques on the rocks. Each one has something different to discover.","Don't forget to explore the underwater caves. There might be treasure inside!","Look for Garden AR and Poolscape AR to see how you can design outdoor spaces.","Take your time exploring the ocean floor!"],planet:["If you're feeling adventurous, take a portal to Alien Planet!","The aliens are friendly… unless you shoot them with the red gun!","Try trapping an alien in a bubble. I promise they'll be okay!","You can shoot the crystals and collect their shards!","Even the UFOs react when you shoot them. Give it a try!","Look for the crystal plaques to discover more of my projects.","Keep an eye out for hidden treasure on this planet!"]}
import * as T from './vendor/three.module.js'
import {GLTFLoader} from './vendor/GLTFLoader.js'

// Each character keeps its original size, skin and independent animation clock.
export function worldGuide(world,player,view,id){
 const {scene,floor,canMove}=world, loader=new GLTFLoader(),walkers=[]; let lineIndex=0; const origin=world.env.spawn
 function greeting(actor,hair){
 const canvas=document.createElement('canvas');canvas.width=900;canvas.height=334
 const ctx=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const bubble=new T.Sprite(new T.SpriteMaterial({map,toneMapped:false,opacity:0,transparent:true,depthWrite:false}))
 bubble.visible=false;scene.add(bubble)
 const next=()=>dialogue[id][lineIndex++%dialogue[id].length],direction=new T.Vector3(),toward=new T.Vector3()
 bubble.name='Aimee_dialogue'
 const arm=actor.getObjectByName('UpperArm_L'),fore=actor.getObjectByName('Forearm_L')
 let t=0,cooldown=0,baseArm,baseFore,duration=0
 function say(){
 const pending=next(window.portfolioDiscovery,[],actor.position)
 if(!pending){cooldown=3;return}
 bubble.userData.text=pending
 duration=Math.max(5,pending.split(' ').length*.34+1.6)
 const words=pending.trim().split(' '),lines=[]
 ctx.font='700 48px Lato,Arial';let line=''
 for(const word of words){
 const test=line?line+' '+word:word
 if(line&&(ctx.measureText(test)?.width??test.length*24)>805){lines.push(line);line=word}else line=test
 }
 lines.push(line)
 const top=288-56*lines.length-54
 ctx.clearRect(0,0,900,334);ctx.fillStyle='white';ctx.strokeStyle='#86d1f4';ctx.lineWidth=7
 ctx.beginPath();ctx.roundRect(5,top,890,288-top,46);ctx.fill();ctx.stroke()
 ctx.fillStyle='white';ctx.beginPath();ctx.moveTo(410,280);ctx.lineTo(450,333);ctx.lineTo(490,280);ctx.fill()
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#162d45'
 lines.forEach((text,i)=>ctx.fillText(text,450,top+55+i*56,809))
  map.needsUpdate=true
  t=duration;cooldown=duration+2.4
 }
 function greet(dt,brain,visible){
 const eye=view()
 const d=Math.hypot(actor.position.x-eye.position.x,actor.position.z-eye.position.z)
 cooldown-=dt
 const facingPlayer=visible&&d<4.3&&eye.getWorldDirection(direction).dot(toward.copy(actor.position).sub(eye.position).setY(0).normalize())>.86
 if(facingPlayer&&d<3.85&&cooldown<=0&&t<=0){
   say()
 }
 if(baseArm){arm.quaternion.copy(baseArm);fore.quaternion.copy(baseFore);baseArm=null}
 if(t<=0){bubble.visible=false;return false}
 if(!facingPlayer){if(t>duration*.45)cooldown=.65;t=Math.min(t,.32)}
 t=Math.max(0,t-dt)
 const age=duration-t,alpha=Math.min(1,t/.32,age/.32)
 bubble.visible=visible&&t>0;bubble.material.opacity=alpha
 const width=Math.min(2.6,Math.max(.48,d*Math.min(.84,(eye.aspect||1.2)*1.08)))
 bubble.scale.set(width,width*334/900,1)
 bubble.position.copy(actor.position);bubble.position.y+=1.9+width*.186
 if(!eye.isArrayCamera&&eye.aspect<1){
  const right=toward.setFromMatrixColumn(eye.matrixWorld,0)
  const offset=right.dot(bubble.position)-right.dot(eye.position)
  bubble.position.addScaledVector(right,-offset)
 }
 const facing=Math.atan2(player.position.x-brain.x,player.position.z-brain.z)
 brain.yaw+=Math.atan2(Math.sin(facing-brain.yaw),Math.cos(facing-brain.yaw))*(1-Math.exp(-6*dt))
 brain.moving=false
 if(arm&&fore&&age<2.2){
 baseArm=arm.quaternion.clone();baseFore=fore.quaternion.clone()
 const weight=Math.min(alpha,(2.2-age)*3)
 arm.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(0,-.25,.42)),weight)
 fore.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(0,0,1.24+.39*Math.sin(age*10))),weight)
 }
 return true
 }
 greet.dismiss=()=>{t=0;cooldown=0;bubble.visible=false}
 return greet
 }
 // One lane per character, sampled along the bare trail in the jungle GLB.
 const ready=(async()=>{
 const valid=(x,z)=>canMove(x,z)&&world.env.floor(x,z)!=null;
 let points=[];
 for(const radius of [3,5,7,2])for(let i=0;i<16;i++){
  const a=i*Math.PI/8,x=origin.x+Math.cos(a)*radius,z=origin.z+Math.sin(a)*radius;
  if(valid(x,z))points.push(new T.Vector3(x,0,z));
 }
 if(!points.length)throw Error('No walkable guide location');
 const first=points[0];
 const candidates=points.filter(p=>p.distanceTo(first)>2&&Array.from({length:21},(_,i)=>first.clone().lerp(p,i/20)).every(q=>valid(q.x,q.z)));
 const last=candidates.sort((a,b)=>b.distanceTo(first)-a.distanceTo(first))[0]||first;
 const route=new T.LineCurve3(first,last),length=Math.max(.01,route.getLength()),start=0,speed=.77,role='Girl';
 const {x,z}=first;
 const asset=await loader.loadAsync('./assets/play/Aimee_'+(id==='ocean'?'Diver':'Astronaut')+'.glb');
 const actor=asset.scene,clip=asset.animations[0];
 const mixer=new T.AnimationMixer(actor),action=mixer.clipAction(clip)
 action.play()
 actor.name='Aimee_'+id
 let u=start,dir=1,pause=0
 const brain={x,z,yaw:dir>0?0:Math.PI,moving:false,update(dt){
  if(pause>0){pause-=dt;this.moving=false;return this}
  const tangent=route.getTangentAt(u).multiplyScalar(dir)
  const angle=Math.atan2(tangent.x,tangent.z)-this.yaw
  const delta=Math.atan2(Math.sin(angle),Math.cos(angle))
  this.yaw+=delta*(1-Math.exp(-9*dt))
  const next=T.MathUtils.clamp(u+dir*dt*speed/length,0,1)
  const p=route.getPointAt(next)
  this.moving=length>.02&&valid(p.x,p.z)&&Math.abs(delta)<.65&&Math.hypot(p.x-player.position.x,p.z-player.position.z)>=Math.min(.82,Math.hypot(this.x-player.position.x,this.z-player.position.z))
  if(this.moving){u=next;this.x=p.x;this.z=p.z}
  else if(Math.abs(delta)<.65){dir*=-1;pause=.45}
  if(u===0&&dir<0||u===1&&dir>0){dir*=-1;pause=.85}
  return this
 }}
 actor.position.set(x,floor(x,z),z);scene.add(actor)
 // Stop at a feet-together frame rather than freezing halfway through a stride.
 const l=actor.getObjectByName('Foot_L'),r=actor.getObjectByName('Foot_R')
 let rest=0,min=Infinity
 if(l&&r)for(let i=0;i<32;i++){
 const time=clip.duration*i/32;mixer.setTime(time)
 const a=l.getWorldPosition(new T.Vector3()),b=r.getWorldPosition(new T.Vector3())
 const distance=Math.abs(a.z-b.z)+Math.abs(a.y-b.y)
 if(distance<min){min=distance;rest=time}
 }
 mixer.setTime(rest)
 walkers.push({role,route,greet:greeting(actor,role),actor,brain,mixer,action,rest,rate:speed/.9})
 })()
 function update(dt,visible=true){
 for(const {actor,brain,mixer,action,rest,rate,greet} of walkers){
 if(actor.position.distanceToSquared(player.position)>40*40){actor.visible=false;greet(dt,brain,false);continue}
 actor.visible=true;const chatting=greet(dt,brain,visible)
 const state=chatting||!visible?brain:brain.update(dt)
 const h=floor(state.x,state.z)
 actor.position.set(state.x,T.MathUtils.damp(actor.position.y,h,15,dt),state.z);actor.rotation.y=state.yaw
 if(chatting||!visible)continue
 if(state.moving)mixer.update(dt*rate)
 else{
 const duration=action.getClip().duration
 const delta=((rest-action.time+duration*1.5)%duration)-duration*.5
 if(Math.abs(delta)>.001)mixer.update(delta*Math.min(1,dt*12))
 }
 }
 }
 return {ready,update,walkers}
}
