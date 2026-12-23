import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {RoomScan} from './room-scan.js'
const $=s=>document.querySelector(s), V=T.Vector3, canvas=$('canvas')
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
renderer.xr.enabled=true
renderer.xr.setReferenceSpaceType('local-floor')
const scene=new T.Scene(), camera=new T.PerspectiveCamera(49,1,.02,45)
function resize(){
 if(renderer.xr.isPresenting)return
 renderer.setSize(innerWidth,innerHeight)
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
}
resize();onresize=resize
scene.add(new T.HemisphereLight(0xffffff,0xdacaff,2))
const sun=new T.DirectionalLight(0xfffaff,2);sun.position.set(3,6,4);scene.add(sun)
const grid=new T.GridHelper(12,36,0x927eff,0x493968);scene.add(grid)
const gems=[],models=[],hands=new Map(),walls=new Map(),ray=new T.Raycaster()
let world,scan,session,ref,paused=false,mode='menu',elapsed=0,debt=0,last=0,head=new V(),floor,top
function restart(){
 for(const g of gems)scene.remove(g.m)
 gems.length=0;hands.clear();walls.clear();world?.free()
 world=new R.World({x:0,y:-9.81,z:0});world.timestep=1/72
 world.createCollider(R.ColliderDesc.cuboid(30,.1,30).setTranslation(0,-.1,0))
 if(mode!=='xr')for(const s of [-1,1]){
 world.createCollider(R.ColliderDesc.cuboid(.1,4,3).setTranslation(s*2.2,2,0))
 world.createCollider(R.ColliderDesc.cuboid(3,4,.1).setTranslation(0,2,s*1.45))}
 floor=null;top=3.2;elapsed=debt=0;paused=false;$('#pause').textContent='Pause rain'
 grid.visible=mode==='preview'
 camera.position.set(mode==='menu'?-1:0,1.9,4);camera.lookAt(camera.position.x,1,0)
}
function room(){
 const live=new Set()
 floor=null;top=3.2
 for(const r of scan.field.items.values()){
 if(!r.active)continue
 const o=r.obj,a=o.geometry
 if(r.kind===1&&!r.isMesh)floor=o
 if(r.obj.userData.source.semanticLabel==='ceiling')top=Math.min(top,o.position.y-.22)
 live.add(r)
 const old=walls.get(r)
 if(old?.pose.equals(r.baseline))continue
 if(old)world.removeCollider(old.c,true)
 const c=world.createCollider(R.ColliderDesc.trimesh(new Float32Array(a.attributes.position.array),new Uint32Array(a.index.array)).setTranslation(...o.position.toArray()).setRotation(o.quaternion))
 walls.set(r,{c,pose:r.baseline.clone()})
 }
 for(const [r,w] of walls)if(!live.has(r)){world.removeCollider(w.c,true);walls.delete(r)}
}
const rand=()=>Math.random()*2-1
function spawn(){
 const p=new V()
 if(mode==='xr'){
 for(let i=0;i<16;i++){
 p.set(head.x+rand()*2.5,top,head.z+rand()*2.5)
 if(Math.hypot(p.x-head.x,p.z-head.z)<.48){if(i===15)return;continue}
 ray.set(p,new V(0,-1,0))
 if(!floor||ray.intersectObject(floor,false).length)break
 if(i===15)return
 }
 }else p.set(rand()*1.75,3.25,rand())
 const model=models[Math.floor(Math.random()*models.length)],m=model.clone()
 const size=(mode==='menu'?.45:.235)*(1+.27*rand())
 m.scale.setScalar(size);m.quaternion.random();m.position.copy(p);scene.add(m)
 const b=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...p.toArray()).setRotation(m.quaternion).setAngvel({x:rand()*6,y:rand()*6,z:rand()*6}).setAngularDamping(.65).setCcdEnabled(true))
 const h=model.userData.h
 world.createCollider(R.ColliderDesc.cuboid(...h.map(x=>Math.max(.023,x*size))).setMass(.24).setRestitution(.32).setFriction(.65),b)
 gems.push({m,b,size})
}
function grab(key,p,d){
 let best,score=Infinity
 for(const g of gems){
 if(g.held)continue
 const v=g.m.position.clone().sub(p),dist=v.length(),t=v.dot(d)
 const s=dist<.24?dist:t>0&&t<6&&v.addScaledVector(d,-t).length()<g.size*.57?1+t:Infinity
 if(s<score){score=s;best=g}
 }
 if(!best)return
 best.held=true;best.b.setBodyType(R.RigidBodyType.KinematicPositionBased,true)
 best.b.collider(0).setSensor(true)
 hands.set(key,{g:best,last:best.m.position.clone(),v:new V(),age:0})
}
function move(k,target,dt,q){
 const a=hands.get(k);if(!a)return
 a.age+=dt
 const next=a.last.clone().lerp(target,Math.min(1,dt*19))
 a.v.lerp(next.clone().sub(a.last).divideScalar(Math.max(dt,.001)),.55)
 a.last.copy(next);a.g.b.setNextKinematicTranslation(next)
 if(q)a.g.b.setNextKinematicRotation(q)
}
function release(k){
 const a=hands.get(k);if(!a)return
 const {g,v}=a;hands.delete(k);g.held=false
 g.b.collider(0).setSensor(false);g.b.setBodyType(R.RigidBodyType.Dynamic,true)
 g.b.setLinvel(a.age<.18?new V():v.clampLength(0,8),true)
 g.b.setAngvel({x:v.z,y:0,z:-v.x},true)
}
const buttons=new WeakMap()
const dots=Array.from({length:2},()=>{
 const dot=new T.Mesh(new T.SphereGeometry(.009,10,8),new T.MeshBasicMaterial({color:0x77ffee,depthTest:false}))
 dot.visible=false;dot.renderOrder=5;scene.add(dot);return dot
})
function controls(frame,dt){
 for(const k of hands.keys())if(!Array.from(session.inputSources).includes(k))release(k)
 for(const k of session.inputSources){
 const b=k.gamepad?.buttons;if(!b)continue
 const old=buttons.get(k)||[],now=b.map(x=>x.pressed)
 buttons.set(k,now)
 if(now[5]&&!old[5])restart()
 if(now[0]&&!old[0])paused=!paused
 const grip=k.gripSpace&&frame.getPose(k.gripSpace,ref)?.transform
 const aim=frame.getPose(k.targetRaySpace,ref)?.transform
 if(!grip||!aim){release(k);continue}
 const d=new V(0,0,-1).applyQuaternion(aim.orientation),p=new V().copy(grip.position)
 if(!now[1]){
 release(k)
 const dot=dots[k.handedness==='left'?0:1]
 ray.set(p,d)
 const hit=ray.intersectObjects(gems.map(g=>g.m),false)[0]
 if(hit&&hit.distance<6){dot.visible=true;dot.position.copy(hit.point);dot.scale.setScalar(Math.max(1,hit.distance*.6))}
 continue
 }
 if(!hands.has(k))grab(k,p,d)
 move(k,p.addScaledVector(d,.135),dt,grip.orientation)
 }
}
let depth,target=new V()
function pointer(e){
 ray.setFromCamera({x:2*e.clientX/innerWidth-1,y:1-2*e.clientY/innerHeight},camera)
}
canvas.onpointerdown=e=>{
 if(mode!=='preview')return
 pointer(e);grab('mouse',ray.ray.origin,ray.ray.direction)
 if(hands.has('mouse')){
 canvas.setPointerCapture(e.pointerId);depth=hands.get('mouse').last.distanceTo(camera.position)
 ray.ray.at(depth,target)
 }}
canvas.onpointermove=e=>{if(hands.has('mouse')){pointer(e);ray.ray.at(depth,target)}}
canvas.onpointerup=canvas.onpointercancel=()=>release('mouse')
function loop(ms,frame){
 dots.forEach(o=>o.visible=false)
 const dt=Math.min(.055,Math.max(0,(ms-last)/1000));last=ms
 if(mode==='xr'){
 if(!frame||!scan)return
 const pose=frame.getViewerPose(ref)
 scan.tick(ms,frame,pose,1000)
 if(!scan.ready){renderer.render(scene,camera);return}
 head.copy(scan.head);room();controls(frame,dt)
 }else move('mouse',target,dt)
 elapsed+=dt
 const interval=mode==='menu'?.16:.085
 if(elapsed>=interval&&!paused){
 elapsed=0
 if(mode==='menu'&&gems.length>=42){const g=gems.shift();world.removeRigidBody(g.b);scene.remove(g.m)}
 if(gems.length<Number($('#limit').value))spawn()
 }
 debt+=dt
 while(debt>=world.timestep){world.step();debt-=world.timestep}
 for(const g of gems){
 g.m.position.copy(g.b.translation());g.m.quaternion.copy(g.b.rotation())
 if(!g.held&&(g.m.position.y< -1||g.m.position.distanceToSquared(mode==='xr'?head:scene.position)>100)){
 g.b.setTranslation({x:head.x,y:top,z:head.z},true);g.b.setLinvel(new V(),true)
 }}
 renderer.render(scene,camera)
}
function menu(){
 mode='menu';head.set(0,0,0);scan?.dispose();scan=session=null
 $('main').hidden=false;$('aside').hidden=true;resize();restart()
}
$('#back').onclick=menu
$('#preview').onclick=()=>{mode='preview';$('main').hidden=true;$('aside').hidden=false;restart()}
$('#pause').onclick=e=>{paused=!paused;e.target.textContent=paused?'Resume rain':'Pause rain'}
$('#reset').onclick=restart
$('#enter').onclick=async()=>{
 try{
 session=await navigator.xr.requestSession('immersive-ar',{requiredFeatures:['local-floor','plane-detection'],optionalFeatures:['mesh-detection']})
 session.addEventListener('end',menu,{once:true})
 mode='xr';restart()
 await renderer.xr.setSession(session)
 ref=renderer.xr.getReferenceSpace()
 scan=new RoomScan({scene,session,ref,sound:{complete(){}},onLock(){},onReady(){},onLeave:()=>session.end(),notify(){},onReset:restart})
 session.addEventListener('selectstart',()=>scan?.press())
 session.addEventListener('squeezestart',()=>scan?.grip())
 if($('#fresh').checked)scan.requestFreshRoom()
 }catch(e){session?.end();$('#msg').textContent=e.message+' Check room access and Space Setup.'}
}
async function init(){
 await R.init()
 const {scene:asset}=await new GLTFLoader().loadAsync('gems.glb')
 asset.traverse(o=>{
 if(!o.isMesh)return
 const geo=o.geometry.clone().center();geo.computeBoundingBox()
 const s=geo.boundingBox.getSize(new V()),factor=1/Math.max(...s.toArray())
 geo.scale(factor,factor,factor)
 const m=new T.Mesh(geo,new T.MeshStandardMaterial({map:o.material.map,color:o.material.color,roughness:.22,metalness:.08,flatShading:true}))
 m.userData.h=s.multiplyScalar(.445*factor).toArray();models.push(m)
 })
 menu();renderer.setAnimationLoop(loop);$('#preview').disabled=false
 const supported=await navigator.xr?.isSessionSupported('immersive-ar')
 $('#enter').disabled=!supported
 $('#msg').textContent=supported?'Trigger pauses rain • B or Y restarts':'Open this HTTPS page in Quest Browser for mixed reality.'
}
init().catch(e=>{$('#msg').textContent=e.message;console.error(e)})
