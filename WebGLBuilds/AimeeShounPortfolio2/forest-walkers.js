import * as T from './vendor/three.module.js'
import {GLTFLoader} from './vendor/GLTFLoader.js'

// Each character keeps its original size, skin and independent animation clock.
export function forestWalkers(scene,floor,player){
 const loader=new GLTFLoader(),walkers=[]
 function greeting(actor,hair){
 const canvas=document.createElement('canvas');canvas.width=900;canvas.height=334
 const ctx=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const bubble=new T.Sprite(new T.SpriteMaterial({map,toneMapped:false,opacity:0,transparent:true,depthWrite:false}))
 bubble.visible=false;scene.add(bubble)
 const phrases=hair==='Girl'?['Look for the little frogs!','The green dots show the signs you’ve visited.','I saw a macaw by the trail!']:hair==='Woman'?['Hi! Welcome to the forest!','Have you explored the other worlds yet?','There are fun activities hidden here.','Enjoy exploring!']:[
 "Hi! Welcome to the forest!",
 "Have you checked out some of Aimee's projects yet?",
 "Make sure to explore Aimee's interactive project displays!",
 "Aimee has created some really fun games and immersive experiences. You should check them out!",
 "Look for the project signs to learn more about Aimee's work.",
 "Don't forget to explore the other worlds to discover more of Aimee's projects!",
 "Have you tried any of Aimee's AR or VR experiences yet?",
 "Take a look around! There's plenty to discover."
 ]
  const arm=actor.getObjectByName('UpperArm_L'),fore=actor.getObjectByName('Forearm_L')
 let ready=true,t=0,cooldown=0,prior=-1,baseArm,baseFore
 function say(){
 const n=phrases.length
 prior=(prior+1+Math.floor(Math.random()*(prior<0?n:n-1)))%n
 const words=phrases[prior].split(' '),lines=[]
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
 }
 return (dt,brain,visible)=>{
 const d=Math.hypot(actor.position.x-player.position.x,actor.position.z-player.position.z)
 cooldown-=dt
 if(d>4.6)ready=true
 if(visible&&ready&&d<3.8&&cooldown<=0&&t<=0){
 ready=false;t=4.6;cooldown=9;say()
 }
 if(baseArm){arm.quaternion.copy(baseArm);fore.quaternion.copy(baseFore);baseArm=null}
 if(t<=0){bubble.visible=false;return false}
 if(d>4.6||!visible)t=Math.min(t,.32)
 t=Math.max(0,t-dt)
 const age=4.6-t,alpha=Math.min(1,t/.32,age/.32)
 bubble.visible=visible&&t>0;bubble.material.opacity=alpha
 const width=Math.min(1.95,Math.max(1.02,d*.8))
 bubble.scale.set(width,width*334/900,1)
 bubble.position.copy(actor.position);bubble.position.y+=(hair==='Girl'?1.54:1.96)+width*.186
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
 }
 // One lane per character, sampled along the bare trail in the jungle GLB.
 const lanes=[
  ['Man','Black',.91,[[3.6,-19],[3.45,-16],[3.7,-14],[2.75,-12],[1.55,-10],[.85,-8],[.35,-5.5]],.94],
  ['Girl','Brown',.77,[[.55,-1.8],[.5,0],[.85,2],[.5,4],[.15,6],[-.45,8.2]],.77],
  ['Woman','Brown',.85,[[-1.8,10],[-3,12],[-5.18,14],[-5,16],[-4,18],[-3.65,20],[-2.2,22]],.1]
 ]
 const ready=Promise.all(lanes.map(async ([role,hair,speed,points,start])=>{
 const route=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)))
 const length=route.getLength(),initial=route.getPointAt(start)
 const {x,z}=initial
 const asset=await loader.loadAsync('./assets/play/'+hair+'_Hair_Rigged_Walk.glb')
 const actor=asset.scene,clip=asset.animations.find(c=>/walk/i.test(c.name))
 const mixer=new T.AnimationMixer(actor),action=mixer.clipAction(clip)
 action.play()
 actor.name='Trail_'+role
 if(role==='Woman'){
  actor.scale.set(1.09,1.22,1.1)
  actor.traverse(o=>{
   if(!o.isMesh)return
   const color={shirt:0x008d91,pants:0x263957,hair:0x632e28,shoe:0xf6c55d}[o.material.name.split('_').at(-1)]
   if(color){o.material=o.material.clone();o.material.color.set(color)}
  })
  const head=actor.getObjectByName('Head')
  const bun=new T.Mesh(new T.SphereGeometry(.14,10,8),new T.MeshStandardMaterial({color:0x632e28}))
  bun.position.set(0,.23,-.14);head.add(bun)
 }
 let u=start,dir=start>.5?-1:1,pause=0
 const brain={x,z,yaw:dir>0?0:Math.PI,moving:false,update(dt){
  if(pause>0){pause-=dt;this.moving=false;return this}
  const tangent=route.getTangentAt(u).multiplyScalar(dir)
  const angle=Math.atan2(tangent.x,tangent.z)-this.yaw
  const delta=Math.atan2(Math.sin(angle),Math.cos(angle))
  this.yaw+=delta*(1-Math.exp(-9*dt))
  const next=T.MathUtils.clamp(u+dir*dt*speed/length,0,1)
  const p=route.getPointAt(next)
  this.moving=Math.abs(delta)<.65&&Math.hypot(p.x-player.position.x,p.z-player.position.z)>=Math.min(.82,Math.hypot(this.x-player.position.x,this.z-player.position.z))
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
 }))
 function update(dt,visible=true){
 for(const {actor,brain,mixer,action,rest,rate,greet} of walkers){
 if(actor.position.distanceToSquared(player.position)>40*40){actor.visible=false;greet(dt,brain,false);continue}
 actor.visible=true;const chatting=greet(dt,brain,visible)
 const state=chatting?brain:brain.update(dt)
 const h=floor(state.x,state.z)
 actor.position.set(state.x,T.MathUtils.damp(actor.position.y,h,15,dt),state.z);actor.rotation.y=state.yaw
 if(chatting)continue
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
