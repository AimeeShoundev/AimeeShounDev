import * as T from './vendor/three.module.js'
import {V,pos,add,model,board,preload,effects} from './play-kit.js?v=6'
import {range,bubbles,finds} from './activities.js?v=6'
import {festival} from './fireworks.js?v=6'
import {equipment} from './equipment.js?v=6'
import {scuba} from './scuba.js?v=6'
const enabled={scuba:true,festival:true,range:true,bubbles:true,finds:true}
export function createPlay({renderer,camera,world,blocked,protectedHit,trace,turn,restoreView,crystalHit,dive}){
 const worlds={},canvas=renderer.domElement,ray=new T.Raycaster(),hands=new Map(),cursor=new T.Vector2()
 const eye=()=>renderer.xr.isPresenting?renderer.xr.getCamera():camera
 const kit=equipment(renderer,camera,turn,restoreView);let active,mouse,consume=false
 function enter(id,scene,floor,clear,origin,aliens,avoid){
 if(worlds[id])return
 const w=worlds[id]={id,scene,floor,aliens,clear,avoid,eye,kit,trace,crystalHit,dive,renderer,targets:[],updates:[],stops:[],spots:[],...effects(scene,eye,id)}
 w.on=(o,start,range=5,radius=0)=>{w.targets.push({o,start,range,radius});return o}
 w.tick=fn=>w.updates.push(fn)
 w.stop=fn=>w.stops.push(fn)
 w.later=(time,fn)=>{const f=dt=>{if((time-=dt)<=0){w.updates.splice(w.updates.indexOf(f),1);fn()}};w.tick(f)}
 w.place=(size=1.6,base=origin,min=5,max=27)=>{
 for(let k=0;k<400;k++){
 const a=(k+w.spots.length)*2.39996,r=min+(max-min)*((k%100)/100),x=base.x+Math.sin(a)*r,z=base.z-Math.cos(a)*r
 if((w.id==='forest'&&x>28&&x<44&&z>-26&&z<7)||w.spots.some(s=>Math.hypot(x-s.x,z-s.z)<size+s.size+1)||avoid().some(p=>p&&Math.hypot(x-p.x,z-p.z)<size+1.6)||!clear(x,z))continue
 const y=floor(x,z);if(!Number.isFinite(y))continue
 const margin=k<200?size:size*.7
 if(size>.5&&[[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]].some(([i,j])=>{let u=x+i*margin,v=z+j*margin,h=floor(u,v);return !clear(u,v)||!Number.isFinite(h)||Math.abs(y-h)>(k<200?.24:.52)}))continue
 w.spots.push({x,z,size});return V(x,y,z)
 }
 }
 w.station=(title,lines,tech=false,site)=>{
 const p=site?V(site[0],floor(...site),site[1]):w.place(2.05,origin,13,36);
 if(site)w.spots.push({x:p.x,z:p.z,size:4});if(!p)throw Error('No clearance for '+title)
 const g=add(scene,new T.Group(),...p.toArray());g.rotation.y=Math.atan2(origin.x-p.x,origin.z-p.z)
 g.scale.setScalar(.81)
 g.table=model(g,tech?'dock':'table')
 g.table.userData.returnHere=true
 w.on(g.table,c=>{if(c||!kit.current)return false;kit.put()},4)
 g.label=board(g,0,2.25,-.19,3.2,1.12).write(title,...lines)
 g.name=title;g.userData.station=true;return g
 }
 w.carry=(o,c,drop,offset=.19)=>{
 const parent=o.parent,home=o.position.clone(),rot=o.quaternion.clone()
 const homeScale=o.scale.clone();o.userData.busy=true;scene.attach(o)
 const reset=()=>{parent.add(o);o.position.copy(home);o.quaternion.copy(rot);o.scale.copy(homeScale);o.userData.busy=false}
 return {move(r){o.position.copy(r.origin).addScaledVector(r.direction,offset);o.quaternion.copy(c.getWorldQuaternion(new T.Quaternion()))},
 cancel:reset,release(r){
 if(drop(o.position,r)){reset();return}
 let speed=0,age=0;const q=parent.worldToLocal(o.position.clone()),h=floor(o.position.x,o.position.z)
 const bottom=Math.abs(q.x)<1.52&&Math.abs(q.z)<.56?parent.position.y+home.y*parent.scale.y:(h??parent.position.y)+.2
 const fall=dt=>{o.position.y=Math.max(bottom,o.position.y-(speed+=9.8*dt)*dt);if((age+=dt)>1.1){reset();w.updates.splice(w.updates.indexOf(fall),1)}};w.tick(fall)
 }}
 }
 const systems=id==='forest'?[festival,range]:id==='planet'?[bubbles]:[scuba]
 ;(async()=>{for(const fn of [...systems,finds])if(enabled[fn.name])try{await fn(w,origin)}catch(err){console.error(fn.name,err)}})()
 }
 function hit(r){
 if(!active)return
 let best
 for(const t of active.targets){
 const {o,range,radius}=t;if(o.userData.returnHere&&kit.current?.table!==o)continue;if(!o.visible||o.userData.busy)continue
 const p=pos(o);if(p.distanceTo(r.ray.origin)>range)continue
 if(!renderer.xr.isPresenting&&t.o.name==='target'&&active.line&&active.line.distanceTo(r.ray.origin)>8)continue
 const h=radius?r.ray.intersectSphere(new T.Sphere(p,radius),V()):null
 const distance=h?h.distanceTo(r.ray.origin):r.intersectObject(o,true)[0]?.distance
 if(distance!=null&&(!best||distance<best.distance))best={...t,distance}
 }
 return best
 }
 const highlights=new Map(),lit=new WeakMap()
 function hover(h){
 if(!h)return
 const o=h.o;if(!o.material||highlights.has(o))return
 const original=o.material;highlights.set(o,original);if(!lit.has(original)){const m=original.clone();m.color.setRGB(1.75,1.6,1.32);lit.set(original,m)}
 o.material=lit.get(original)
 }
 function clearHover(){for(const [o,m] of highlights){o.material=m}highlights.clear()}
 function pulse(c){c?.userData.source?.gamepad?.hapticActuators?.[0]?.pulse?.(.28,45)?.catch?.(()=>{})}
 function press(h,c,r){
 if(!active||!h)return false
 const result=h.start(c,r)
 if(result===false)return false
 pulse(c);active.sound(pos(h.o),'grab')
 if(result&&typeof result==='object'){hands.set(c,result);result.move?.(r)}
 return true
 }
 function grip(c,r,other){
 if(!active||hands.has(c))return false
 const hand=c.userData.perch
 const near=hand?.visible&&active.targets.find(t=>t.o.userData.rocket&&t.o.visible&&pos(t.o).distanceTo(pos(hand))<.23)
 const h=near||hit(r)
 if(!h?.o.userData.rocket||(!near&&other&&other.distance<h.distance))return false
 return press(h,c,r.ray)
 }
 function ungrip(c){const a=hands.get(c);if(a?.grip){a.cancel();hands.delete(c)}}
 function down(c,r,other){
 const held=hands.get(c)
 if(held?.grip){if(held.fire(r.ray)!==false){hands.delete(c);pulse(c)}return true}
 if(held?.fire&&other&&!other.crystal){hands.delete(c);held.cancel();return false}
 if(held?.fire){held.fire(r.ray);pulse(c);return true}
 const hand=c?.userData.perch
 const close=hand?.visible&&active?.targets.find(t=>t.o.visible&&!t.o.userData.busy&&t.radius>0&&pos(t.o).distanceTo(pos(hand))<Math.min(.25,t.radius+.07))
 if(close)return press(close,c,r.ray)
 const h=hit(r)
 if(h&&h.distance<=(other?.distance??Infinity))return press(h,c,r.ray)
 if(!other&&active?.free)return !!active.free(c,r.ray)
 return false
 }
 function release(c,r){
 const a=hands.get(c);if(!a)return
 if(a.grip)return; if(a.fire&&!a.ready){a.ready=true;return}
 if(a.fire&&!a.done)return
 hands.delete(c);a.release?.(r)
 }
 function reset(){kit.put(true);for(const a of hands.values())a.cancel?.();hands.clear();active?.stops.forEach(f=>f());clearHover();mouse=null}
 function aim(e){
 const b=canvas.getBoundingClientRect();cursor.set((e.clientX-b.left)*2/b.width-1,1-(e.clientY-b.top)*2/b.height);ray.setFromCamera(cursor,camera)
 }
 function usable(e){return active&&!blocked()&&!renderer.xr.isPresenting&&e.target===canvas}
 window.addEventListener('pointerdown',e=>{
 consume=false;if(!usable(e)||e.button!==0)return
 aim(e);mouse=e;const h=hit(ray),d=protectedHit(ray)
 if(kit.intercept(e,ray,h))consume=true
 else if(h&&h.distance<d)consume=press(h,null,ray.ray)
 else if(d===Infinity)consume=!!active.free?.(null,ray.ray,hands)
 if(consume){canvas.setPointerCapture(e.pointerId);e.stopImmediatePropagation()}
 },true)
 window.addEventListener('pointermove',e=>{if(usable(e))mouse=e})
 window.addEventListener('pointerup',e=>{if(hands.has(null)){aim(e);release(null,ray.ray)}},true)
 window.addEventListener('pointercancel',()=>{hands.get(null)?.cancel?.();hands.delete(null)})
 window.addEventListener('click',e=>{if(consume&&e.target===canvas){consume=false;e.stopImmediatePropagation()}},true)
 renderer.xr.addEventListener('sessionend',reset)
 renderer.xr.addEventListener('sessionstart',reset)
 function update(dt){
 const w=blocked()?null:worlds[world()]
 if(w!==active){reset();active=w}
 if(!w)return
 clearHover();kit.update(dt)
 if(mouse&&!renderer.xr.isPresenting){aim(mouse);hover(hit(ray))}
 for(const [c,a] of hands){
 if(c&&(!c.userData.connected||(a.home&&a.home.distanceTo(pos(c))>12))){a.cancel?.();hands.delete(c);continue}
 a.move?.(c?new T.Ray(pos(c),V(0,0,-1).transformDirection(c.matrixWorld)):ray.ray,dt)
 }
 for(const f of [...w.updates])f(dt)
 w.step(dt)
 }
 return {enter,hit,hover,down,grip,ungrip,release,update,reset,fx:id=>worlds[id]}
}

