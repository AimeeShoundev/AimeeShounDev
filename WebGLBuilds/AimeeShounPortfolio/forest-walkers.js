import * as T from './vendor/three.module.js'
import {GLTFLoader} from './vendor/GLTFLoader.js'

// Each character keeps its original size, skin and independent animation clock.
export function forestWalkers(scene,floor,roam,player){
 const loader=new GLTFLoader(),walkers=[]
 function greeting(actor,hair){
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=198
 const ctx=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const bubble=new T.Sprite(new T.SpriteMaterial({map,opacity:0,transparent:true,depthWrite:false}))
 bubble.visible=false;scene.add(bubble)
 const phrases=hair==='Brown'?['Hi! Welcome to the forest!','Have you explored the other worlds yet?','There are fun activities hidden here.','Enjoy exploring!']:['Hey! Glad you’re here!','Have you tried the archery range?','There’s plenty to discover here.','Don’t forget the other worlds!']
 const arm=actor.getObjectByName('UpperArm_L'),fore=actor.getObjectByName('Forearm_L')
 let ready=true,t=0,cooldown=0,prior=-1,baseArm,baseFore
 function say(){
 prior=(prior+1+Math.floor(Math.random()*(prior<0?4:3)))%4
 ctx.clearRect(0,0,768,198);ctx.fillStyle='white';ctx.strokeStyle='#86d1f4';ctx.lineWidth=7
 ctx.beginPath();ctx.roundRect(5,5,758,149,49);ctx.fill();ctx.stroke()
 ctx.fillStyle='white';ctx.beginPath();ctx.moveTo(351,146);ctx.lineTo(384,196);ctx.lineTo(417,146);ctx.fill()
 ctx.font='800 43px Lato, Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#162d45'
 const words=phrases[prior].split(' '),split=Math.ceil(words.length/2)
 if(phrases[prior].length>27){ctx.fillText(words.slice(0,split).join(' '),384,54,700);ctx.fillText(words.slice(split).join(' '),384,105,700)}
 else ctx.fillText(phrases[prior],384,80,705)
 map.needsUpdate=true
 }
 return (dt,brain,visible)=>{
 const d=Math.hypot(actor.position.x-player.position.x,actor.position.z-player.position.z)
 cooldown-=dt
 if(d>3.35)ready=true
 if(visible&&ready&&d<2.75&&cooldown<=0&&t<=0){
 ready=false;t=4.6;cooldown=15;say()
 }
 if(baseArm){arm.quaternion.copy(baseArm);fore.quaternion.copy(baseFore);baseArm=null}
 if(t<=0){bubble.visible=false;return false}
 if(d>3.35||!visible)t=Math.min(t,.32)
 t=Math.max(0,t-dt)
 const age=4.6-t,alpha=Math.min(1,t/.32,age/.32)
 bubble.visible=visible&&t>0;bubble.material.opacity=alpha
 const width=Math.min(1.95,Math.max(1.02,d*.8))
 bubble.scale.set(width,width*198/768,1)
 bubble.position.copy(actor.position);bubble.position.y+=(hair==='Brown'?1.57:1.9)+width*.13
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
 const ready=Promise.all([['Black',5,-4,.96],['Brown',12,-4.75,.71]].map(async ([hair,x,z,speed])=>{
 const asset=await loader.loadAsync('./assets/play/'+hair+'_Hair_Rigged_Walk.glb')
 const actor=asset.scene,clip=asset.animations.find(c=>/walk/i.test(c.name))
 const mixer=new T.AnimationMixer(actor),action=mixer.clipAction(clip)
 action.play()
 const canStep=(u,v,a,b)=>{
 const y=floor(a,b)
 return y!=null&&Math.abs(y-floor(u,v))<.2&&b>-5.8&&b<-.9&&
 Math.hypot(a-10,b+9)>3.7&&Math.hypot(a-12,b+3)>.95&&
 Math.hypot(a-player.position.x,b-player.position.z)>Math.min(.87,Math.hypot(u-player.position.x,v-player.position.z))&&
 !walkers.some(w=>w.actor!==actor&&Math.hypot(w.actor.position.x-a,w.actor.position.z-b)<1)
 }
 const brain=roam({x,z,speed,radius:3.65,yaw:Math.atan2(7-x,-3-z),canStep})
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
 walkers.push({greet:greeting(actor,hair),actor,brain,mixer,action,rest,rate:speed/.9})
 }))
 function update(dt,visible=true){
 for(const {actor,brain,mixer,action,rest,rate,greet} of walkers){
 const chatting=greet(dt,brain,visible)
 const state=chatting?brain:brain.update(dt)
 actor.position.set(state.x,floor(state.x,state.z),state.z);actor.rotation.y=state.yaw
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
