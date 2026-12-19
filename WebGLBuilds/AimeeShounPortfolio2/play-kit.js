import * as T from './vendor/three.module.js'
import {GLTFLoader} from './vendor/GLTFLoader.js'
export const V=(...a)=>new T.Vector3(...a), pos=o=>o.getWorldPosition(V()), up=V(0,1,0), tau=2*Math.PI
export const colors=[0xff598c,0x49deff,0xffbe37,0x49ffa1,0xbd77ff,0xff7321,0xfff7df]
const loader=new GLTFLoader(), cache=new Map()
export async function preload(names){
 await Promise.all(names.map(n=>{
 if(!cache.has(n))cache.set(n,loader.loadAsync('./assets/play/'+n+'.glb').then(a=>{
 const mesh=a.scene.children[0];mesh.material=new T.MeshBasicMaterial({vertexColors:true});cache.set(n,mesh)
 }))
 return cache.get(n)
 }))
}
export function add(parent,o,x=0,y=0,z=0){parent.add(o);o.position.set(x,y,z);return o}
export function model(parent,n,...xyz){return add(parent,cache.get(n).clone(),...xyz)}
const sphere=new T.SphereGeometry(1,12,9)
export function ball(parent,r,color,...xyz){
 const o=add(parent,new T.Mesh(sphere,new T.MeshBasicMaterial({color})),...xyz);o.scale.setScalar(r);return o
}
export function board(parent,x,y,z,width,height){
 const c=document.createElement('canvas');c.width=1024;c.height=Math.round(1024*height/width)
 const ctx=c.getContext('2d'),map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 const o=add(parent,new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map,alphaTest:.35})),x,y,z)
 o.write=(title,...lines)=>{
 ctx.clearRect(0,0,c.width,c.height);ctx.fillStyle='#12263c';ctx.strokeStyle='#ffb34f';ctx.lineWidth=12
 ctx.beginPath();ctx.roundRect(8,8,1008,c.height-16,42);ctx.fill();ctx.stroke()
 ctx.textAlign='center';ctx.textBaseline='middle'
 const h=(c.height-44)/(lines.length+1.25)
 ;[title,...lines].forEach((s,i)=>{ctx.fillStyle=i?'#e0faff':'#ffbc5b';ctx.font='800 '+Math.floor(h*(i?.76:.98))+'px Lato,Arial';ctx.fillText(s,512,22+(i+(i?.75:.61))*h,945)})
 map.needsUpdate=true;return o
 }
 return o
}
export function pool(n,make){const items=Array.from({length:n},()=>{const o=make();o.visible=false;return o})
 return {items,take(){const o=items.find(m=>!m.visible);if(o)o.visible=true;return o}}}
export function effects(scene,eye,id){
 const n=480,mesh=new T.InstancedMesh(new T.OctahedronGeometry(),new T.MeshBasicMaterial(),n),dummy=new T.Object3D()
 scene.add(mesh);mesh.frustumCulled=false;mesh.count=0
 const particles=Array.from({length:n},()=>({p:V(),v:V(),life:0,c:new T.Color()}))
 const fade=new T.Color(),dark=new T.Color(0x10142e);let cursor=0
 function spark(p,c,v,size=.05,time=.8,g=2){
 const q=particles[cursor++%n];q.p.copy(p);q.v.copy(v);q.c.set(c);q.life=q.max=time;q.size=size;q.g=g
 }
 function burst(p,c,count=23,speed=1.8){
 for(let j=0;j<count;j++)spark(p,Array.isArray(c)?c[j%c.length]:c,V().randomDirection().multiplyScalar(speed*Math.random()).addScaledVector(up,.65),.035+Math.random()*.052,.45+Math.random()*.68)
 }
 function step(dt){
 let i=0
 for(const q of particles)if(q.life>0&&(q.life-=dt)>0){
 q.v.y-=q.g*dt;q.p.addScaledVector(q.v,dt);dummy.position.copy(q.p);dummy.scale.setScalar(q.size*Math.sqrt(q.life/q.max));dummy.rotation.set(q.life*4,q.life*3,0);dummy.updateMatrix()
 mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i++,fade.copy(q.c).lerp(scene.fog?.color||dark,1-Math.min(1,q.life*3.5)))
 }
 mesh.count=i;if(i){mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true}
 }
 let last=-1
 function sound(p,type='pick',pitch=1){
 const audio=window.portfolioMusic?.effects?.();if(!audio?.level||!audio.ctx)return
 const {ctx,level}=audio,t=ctx.currentTime
 if(type==='pick'){if(t-last<.075)return;last=t;pitch*=.93+Math.random()*.15}
 const diff=p.clone().sub(pos(eye())),dist=diff.length(),pan=ctx.createStereoPanner()
 pan.pan.value=diff.normalize().dot(V(1,0,0).applyQuaternion(eye().getWorldQuaternion(new T.Quaternion())))
 pan.connect(ctx.destination)
 const notes={portal:[440,659,880,1318],travel:[890],glass:[1010,1480,1975],pick:[740,1110],unlock:[392,587,784],win:[523,659,784,1047],wood:[186,112],pop:[350],pluck:[240,270],grab:[600],launch:[160],boom:[94,61],creak:[117,105,114,98],puff:[150,90],twinkle:[1320,1568,1976]}[type]
 const world=id==='planet'?1.22:id==='ocean'?.75:1
 notes.forEach((freq,i)=>{
 const start=t+i*.075,len=type==='travel'?.39:type==='wood'?.108:type==='boom'?.66:type==='launch'?.73:type==='pick'||type==='win'?.34:.16
 const osc=ctx.createOscillator(),gain=ctx.createGain()
 osc.type=['creak','boom','puff'].includes(type)?'sawtooth':id==='planet'?'triangle':'sine'
 osc.frequency.setValueAtTime(freq*world*pitch,start);osc.frequency.exponentialRampToValueAtTime(freq*world*pitch*(type==='travel'?1.32:type==='launch'?6:type==='pop'?3:['wood','boom','puff','creak'].includes(type)?.4:id==='ocean'?1.3:1),start+len)
 gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(Math.max(.0002,(type==='travel'?.075:.25)*level/(1+dist*.16)),start+.012);gain.gain.exponentialRampToValueAtTime(.0001,start+len)
 osc.connect(gain).connect(pan);osc.onended=()=>{osc.disconnect();gain.disconnect();if(i===notes.length-1)pan.disconnect()};osc.start(start);osc.stop(start+len+.01)
 })
 }
 return {spark,burst,step,sound}
}
export function bubble(parent){
 const o=ball(parent,1,0x72edff);Object.assign(o.material,{transparent:true,opacity:.21,depthWrite:false})
 const rim=add(o,new T.Mesh(new T.TorusGeometry(.976,.012,4,32),new T.MeshBasicMaterial({color:0xffacfa})))
 const rgb=[]
 const v=rim.geometry.attributes.position
 for(let i=0;i<v.count;i++)rgb.push(...new T.Color().setHSL((Math.atan2(v.getY(i),v.getX(i))/tau+1)%1,.92,.72).toArray())
 rim.geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));rim.material.vertexColors=true;rim.material.color.set(0xffffff)
 ball(o,.095,0xffffff,-.43,.62,.65);ball(o,.041,0xffffff,-.59,.43,.68)
 return o
}
