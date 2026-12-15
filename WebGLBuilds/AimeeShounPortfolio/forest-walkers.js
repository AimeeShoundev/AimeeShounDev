import * as T from './vendor/three.module.js'
import {GLTFLoader} from './vendor/GLTFLoader.js'

// Each character keeps its original size, skin and independent animation clock.
export function forestWalkers(scene,floor,roam,player){
 const loader=new GLTFLoader(),walkers=[]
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
 walkers.push({actor,brain,mixer,action,rest,rate:speed/.9})
 }))
 function update(dt){
 for(const {actor,brain,mixer,action,rest,rate} of walkers){
 const state=brain.update(dt)
 actor.position.set(state.x,floor(state.x,state.z),state.z);actor.rotation.y=state.yaw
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
