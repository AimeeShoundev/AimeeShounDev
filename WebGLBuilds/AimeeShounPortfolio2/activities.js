import {jewel} from './jewels.js'
import * as T from './vendor/three.module.js'
import {V,pos,up,tau,colors,add,model,ball,board,pool,bubble,preload} from './play-kit.js?v=26'
const {sin,cos,random}=Math
const rainbow=[...colors.slice(0,6)]
export async function finds(w,origin){
 const names={forest:'mushroom acorn flower orb leaf amber',ocean:'pearl shell star glass coin ice',planet:'crystal meteor power relic chip ufo'}[w.id].split(' ')
 await preload(names)
 const hues={forest:[0xff5486,0xffb836,0xff79b4,0x50ffc8,0xffcb44,0xffa622],ocean:[0xfff4dc,0xff9abc,0xff783e,0x5dfac6,0xffcd36,0x45dfff],planet:[0xffffff,0xff7738,0xb580ff,0xffce49,0x53deff,0x50f5d8]}
 names.forEach((name,i)=>{
 const p=w.anchor(w.layout.finds[i],.65)
 const isGem=["amber","ice","glass","crystal","power"].includes(name);const o=isGem?add(w.scene,jewel(i,.45),p.x,p.y+1,p.z):model(w.scene,name,p.x,p.y+1,p.z);o.name=name
 const tint=new T.Color(hues[w.id][i])
 const initial=o.scale.clone()
 if(isGem)tint.setHex(0xc299ff)
 const glow=ball(w.scene,.225,tint);Object.assign(glow.material,{transparent:true,opacity:.14,depthWrite:false,blending:T.AdditiveBlending})
  let age=i,fade=0
 
 const collect=()=>{
 if(fade)return false
 o.userData.busy=true;fade=.001;w.spark(o.position,0xffffff,V(),.24,.17,0);w.sound(o.position);w.burst(o.position,tint);glow.visible=false
 }
 w.on(o,collect,3.8,.23)
 w.tick(dt=>{
 if(!o.visible)return
 age+=dt;o.rotation.y+=dt*1.22;o.position.y=p.y+1+.105*sin(age*2)
 glow.position.copy(o.position);glow.material.opacity=.14+.05*sin(age*3)
 if(fade){fade+=dt;o.scale.copy(initial).multiplyScalar(Math.max(0,1-fade*4));if(fade>.25)o.visible=false}
 else if(random()<dt*2)w.spark(o.position,tint,V(random()-.5,.38,random()-.5),.034,.6,0)
 })
 })
}
export async function range(w,origin){
 await preload(['table','target','bow','arrow'])
 const g=w.station('ARCHERY & DART RANGE',['1. Stand in the gold circle. Turn to pick up gear.','2. Choose a dart or a bow and arrow.','3. Aim at a target. Hold, then release.','4. Use the score button to reset.'],false,'range')
 g.rotation.y=Math.PI;const dx=g.position.x-36,dz=g.position.z-3.08;w.line=V(36+dx,g.position.y,2+dz)
 const bow=model(g,'bow',-.72,1.28,.29);bow.rotation.z=1.57;bow.scale.setScalar(.81)
 const shafts=[.30,.71,1.12].map((x,i)=>{
 const arrow=model(g,'arrow',x,1.57,.24)
 arrow.rotation.x=Math.PI/2;arrow.name='RackArrow'+(i+1)
 return arrow
 })
 // Keep darts accessible in their own side cradle, away from the arrows.
 const dart=add(g,new T.Group(),-1.47,1.04,.14);dart.name='Dart'
 const part=(geometry,color,z)=>add(dart,new T.Mesh(geometry,new T.MeshBasicMaterial({color})),0,0,z)
 part(new T.CylinderGeometry(.035,.032,.24,9),0x13c5be,0).rotation.x=Math.PI/2
 part(new T.ConeGeometry(.036,.09,9),0xffb339,-.16).rotation.x=-Math.PI/2
 for(const a of [0,1.57])part(new T.BoxGeometry(.125,.012,.11),0x50f2cc,.11).rotation.z=a
 add(g,new T.Mesh(new T.BoxGeometry(.23,.08,.48),new T.MeshBasicMaterial({color:0x183949})),-1.48,.94,.14)
 const dartLabel=board(g,-1.46,.84,.4,.48,.18).write('DART')
 for(const o of [dart,...shafts,bow])o.userData.equipment=true
   let score=0,hand=null,draw=null
 const panel=board(g,-.47,1.065,.49,.83,.245)
 function show(){panel.write(score+' pts   •   Reset')}show()
 const targets=[],arrows=pool(14,()=>model(w.scene,'arrow'))
 w.on(panel,()=>{score=0;show();for(const t of targets)t.flash=0;for(const a of arrows.items){a.visible=false;w.scene.add(a)}})
 const string=add(bow,new T.Line(new T.BufferGeometry().setFromPoints([V(0,-.61,.42),V(0,0,.42),V(0,.61,.42)]),new T.LineBasicMaterial({color:0xffefcb})))
 string.frustumCulled=false
 function tension(v){const a=string.geometry.attributes.position;a.setXYZ(1,v.x,v.y,v.z);a.needsUpdate=true}
 const preview=model(w.scene,'arrow');preview.visible=false
 function fire(p,d,strength,isDart=false){
 const a=arrows.take()||arrows.items.filter(a=>a.stuck).sort((a,b)=>b.t-a.t)[0];if(!a)return
 w.scene.add(a);a.scale.set(isDart?1.65:1,isDart?1.65:1,isDart?.48:1);a.position.copy(p);a.v=d.clone().multiplyScalar(7+strength*19);a.t=0;a.stuck=false;a.embedded=false;w.sound(p,'pluck',2)
 }
 function equip(isDart,spare=shafts[0]){
 w.kit.put(true)
 let pull=0,drawing=false
 const source=isDart?dart:bow
 const setLoaded=value=>{if(!isDart){spare.visible=!value;spare.userData.busy=value}}
 setLoaded(true)
 return w.kit.take(w,{source,home:g.position,limit:8,table:g.table,aim:true,label:isDart?'Dart':'Bow + arrow',button:'Hold to aim',
 start(){setLoaded(true);drawing=true;pull=0},cancelCharge(){drawing=false;pull=0;show()},
 move(ray,dt){if(!drawing)return
 const prev=Math.floor(pull*10);pull=Math.min(1,pull+dt*1.33)
 if(prev!==Math.floor(pull*10))w.kit.label.textContent=(isDart?'Dart ':'Bow ')+Math.round(100*pull)+'%'},
 fire(ray){fire(ray.origin,ray.direction,Math.max(.43,pull),isDart);setLoaded(false);pull=0;drawing=false;show();w.kit.label.textContent=isDart?'Dart':'Bow + arrow'},
 restore(){setLoaded(false);show()}})
 }
 w.on(dart,c=>{
 if(!c)return equip(true)
 const held=w.carry(dart,c,()=>true,.13)
 return {cancel:held.cancel,move(r){held.move(r);dart.position.addScaledVector(r.direction,.23)},
 release(r){fire(dart.position,r.direction,.88,true);held.cancel()}}
 },4,.127)
 w.on(bow,c=>{
 if(!c)return equip(false)
 
 if(!c||hand)return false
 hand=c;const grip=w.carry(bow,c,()=>true,.1)
 const end=()=>{hand=null;draw?.cancel();grip.cancel()}
 return {move:grip.move,release:end,cancel:end}
 })
 function drawArrow(c,spare){
 if(!c)return equip(false,spare)
 
 if(!hand||!c||c===hand||draw)return false
 let pull=0,d=V()
 spare.visible=false;spare.userData.busy=true;function cancel(){spare.visible=true;spare.userData.busy=false;draw=null;preview.visible=false;tension(V(0,0,.42))}
 draw={cancel,move(r){
 const point=r.origin.clone().addScaledVector(r.direction,.06),p=pos(bow)
 d.subVectors(p,point);pull=Math.min(1,d.length()/.75);d.normalize()
 preview.visible=true;preview.position.copy(point).addScaledVector(d,.68);preview.lookAt(point)
 tension(bow.worldToLocal(point))
 },release(){if(draw&&pull>.24)fire(pos(bow),d,pull);cancel()}}
 return draw
 }
 for(const spare of shafts){
 const grip=add(spare,new T.Mesh(new T.BoxGeometry(.23,.18,.79),new T.MeshBasicMaterial({visible:false})),0,0,.31)
 w.on(spare,c=>drawArrow(c,spare),4,.09)
 }
 // The firing mark faces north. Stagger height and bearing to keep the far row visible.
 const railMat=new T.MeshBasicMaterial({color:0x995331}),beam=new T.BoxGeometry()
 function wood(x,y,z,a,b,c){const h=w.floor(x+dx,z+dz);if(h==null)return;const part=add(w.scene,new T.Mesh(beam,railMat),x+dx,h+y,z+dz);part.scale.set(a,b,c)}
 for(const x of [32.2,39.8])for(let z=-18;z<=0;z+=3){
 wood(x,.39,z,.12,.82,.12);wood(x,.57,z+1.5,.1,.12,3)
 }
 const mark=add(w.scene,new T.Mesh(new T.RingGeometry(.61,.71,48),new T.MeshBasicMaterial({color:0xffbd53,side:2})),36+dx,(w.floor(36+dx,2+dz)??g.position.y)+.035,2+dz)
 mark.rotation.x=-Math.PI/2
 wood(36,.024,.54,3,.04,.11)
 const field=[[33,-3,1.4],[39,-4,1.74],[29.7,-6,2.7],[43,-6,1.36],[33,-9,2.92],[38,-10,1.27],[42,-13,3.43],[29.6,-15,1.15],[35.5,-18,1.93],[39,-19,4.15]]
 for(const [i,[x,z,y]] of field.entries()){
 const site=w.anchor([36+dx+(x-36)*.44,z+dz],.45);const p=V(site.x,site.y+y,site.z)
 const o=model(w.scene,'target',...p.toArray());o.rotation.y=Math.atan2(w.line.x-p.x,w.line.z-p.z)
 const axis=V(1,0,0).applyQuaternion(o.quaternion)
 const extension=add(o,new T.Mesh(beam,railMat),0,-2.85,-.11);extension.scale.set(.13,3.3,.11)
 const halo=add(o,new T.Mesh(new T.RingGeometry(.755,.83,32),new T.MeshBasicMaterial({color:0xffe36c,side:2})),0,0,.02);halo.visible=false
 targets.push({o,p,axis,i,base:o.rotation.y,halo,flash:0})
  w.on(o,(c,r)=>{
 if(c||r.origin.distanceTo(g.position)>9)return false
 let hold=0
 const cancel=()=>show()
 return {move(ray,dt=0){const old=Math.floor(hold*10);hold=Math.min(1,hold+dt*1.25);if(Math.floor(hold*10)!==old)panel.write(Math.round(hold*100)+'% draw')},
 release(ray){const d=ray.direction.clone(),speed=7+hold*19;d.y+=4.905*o.position.distanceTo(ray.origin)/(speed*speed);fire(ray.origin,d.normalize(),hold);show()},cancel}
 },30)
 }
 let clock=0
 w.tick(dt=>{
 clock+=dt
 for(const t of targets){
 const {i,o,p}=t
 if(i===2||i===8)o.position.copy(p).addScaledVector(t.axis,.74*sin(clock*.84+i))
 if(i===3||i===6)o.rotation.y=t.base+.68*sin(clock*1.1+i)
 if(i===4||i===9)o.position.y=p.y+.66*sin(clock*1.3+i)
 t.halo.visible=(t.flash-=dt)>0
 }
 for(const a of arrows.items)if(a.visible){
 if((a.t+=dt)>(a.embedded?35:a.stuck?16:4)){a.visible=false;w.scene.add(a);continue}
 if(a.stuck)continue
 const old=a.position.clone();a.v.y-=9.81*dt;a.position.addScaledVector(a.v,dt);a.lookAt(old)
 for(const target of targets){const {o}=target
 const from=o.worldToLocal(old.clone()),to=o.worldToLocal(a.position.clone())
 if(from.z*to.z>0||from.z===to.z)continue
 const q=from.lerp(to,from.z/(from.z-to.z)),r=q.length()
 if(r>.69)continue
 const value=r<=.137?100:r<=.33?50:r<=.51?25:10
 target.flash=.33;a.embedded=true;score+=value;show();a.stuck=true;a.t=0;o.attach(a);a.position.copy(q)
 const hit=pos(a);w.sound(hit,'wood');if(value===100)w.sound(hit,'win');w.burst(hit,value===100?rainbow:colors[2],value===100?40:7);break
 }
 if(!a.stuck&&a.position.y<=(w.floor(a.position.x,a.position.z)??-12)+.05){a.position.y+=.06;a.stuck=true;a.t=14}
 }
 })
}
export async function bubbles(w){
 await preload(['dock','catcher','popper'])
 const g=w.station('ORBIT BUBBLE CLUB',['1. Use blue to trap an alien in a bubble.','2. Shoot red at bubbles, aliens or UFOs.','3. Break prisms with red. Click shards.','4. Return the toy here when done.'],true,'bubbles')
 let mode=null,owner=null,cooldown=0
 const shots=pool(9,()=>ball(w.scene,.14,0x66eeff)),shells=pool(w.aliens.length,()=>bubble(w.scene))
 const status=board(g,0,1.12,.34,1.04,.29)
 function label(){status.write(mode===null?'Choose a toy':mode?'Red • Pop':'Blue • Capture')}label()
 const safe=(x,z,a)=>{
 if(Math.abs(x)>56||Math.abs(z)>56||Math.hypot(x-g.position.x,z-g.position.z)<3.6||
 w.avoid().some(p=>p&&Math.hypot(x-p.x,z-p.z)<3.6)||
 w.aliens.some(other=>other!==a&&other.float&&Math.hypot(x-other.g.position.x,z-other.g.position.z)<3.3))return false
 for(const [u,v] of [[0,0],[1.6,0],[-1.6,0],[0,1.6],[0,-1.6],[1,1],[-1,1],[1,-1],[-1,-1]])if(!w.clear(x+u,z+v))return false
 return true
 }
 const fizz=pool(20,()=>{const o=ball(w.scene,.1,0xffffff);Object.assign(o.material,{opacity:.6,transparent:true,depthWrite:false});return o})
 const center=a=>pos(a.g).addScaledVector(up,1.22*a.g.scale.x)
 function pop(a){
 const b=a.float;if(!b||b.fall)return
 b.fall=true;b.orb.visible=false;b.t=0;b.height=a.g.position.y
 const p=a.g.position
 b.base=w.floor(p.x,p.z);b.duration=.47+Math.sqrt(Math.max(0,b.height-b.base)/6)
 if(a.action)a.action.timeScale=3.8
 for(let i=0;i<12;i++){const f=fizz.take();if(!f)break;f.material.color.set(rainbow[i%6]);f.v=V().randomDirection().multiplyScalar(2+random()*2);f.position.copy(center(a));f.age=0}
 w.burst(center(a),rainbow,42,2.2);w.sound(center(a),'pop')
 }
 function lift(a){
 if(a.float||!a.model)return
 const orb=shells.take();if(!orb)return
 a.anger=0;if(a.badge)a.badge.visible=false
 a.model.rotation.x=0
 orb.scale.setScalar(.02)
 a.float={orb,t:0,start:a.g.position.clone(),lift:3.45+random()*4,phase:random()*tau,heading:random()*tau,turn:1+random()*3,rate:.55+random()*.95,base:w.floor(a.g.position.x,a.g.position.z),speed:a.action?.timeScale}
 orb.position.copy(center(a));if(a.action){a.action.paused=false;a.action.timeScale=2.85}
 w.sound(orb.position,'unlock')
 }
 // Test the whole body, including the head, and choose the nearest target.
 function acquire(ray,red,limit=55){
  let best=null,nearest=limit;
  const p=V(),hit=V(),sphere=new T.Sphere();
  for(const a of w.aliens){
   if(!a.model||(!red&&a.float)||a.float?.fall)continue;
   for(const y of a.float?[1.22]:[.55,1.25,1.98]){
    p.copy(a.g.position);p.y+=y*a.g.scale.x;
    sphere.set(p,a.float?Math.max(.6,a.float.orb.scale.x)+.18:.84*a.g.scale.x);
    if(!ray.intersectSphere(sphere,hit))continue;
    const distance=ray.origin.distanceTo(hit);
    if(distance<nearest){best=a;nearest=distance}
   }
  }
  return best
 }
 function shoot(ray){
 if(cooldown>0||mode===null)return
 const o=shots.take();if(!o)return
 cooldown=.23;o.kind=mode;o.prop=mode?w.redTarget(ray):null;
 o.lock=acquire(ray,mode,o.prop?.distance);if(o.lock)o.prop=null;
 o.from=ray.origin.clone();o.t=0;o.position.copy(ray.origin).addScaledVector(ray.direction,.35);o.v=ray.direction.clone().multiplyScalar(22)
 o.material.color.set(mode?0xff3030:0x239cff);w.sound(o.position,'pop',1.6)
 }
 function unequip(){mode=null;owner=null;label()}
 w.stop(unequip)
 ;['catcher','popper'].forEach((n,i)=>{
 const tool=model(g,n,i?.88:-.88,1.14,.18);tool.rotation.y=i?1.57:-1.57
 tool.userData.blaster=true
 const attr=tool.geometry.attributes.color
 if(attr){
  tool.geometry=tool.geometry.clone()
  const tint=tool.geometry.attributes.color
  for(let j=0;j<tint.count;j++){
   const r=tint.getX(j),g=tint.getY(j),b=tint.getZ(j)
   if(Math.max(r,g,b)-Math.min(r,g,b)>.12)tint.setXYZ(j,...(i?[.96,.024,.016]:[.02,.32,1]))
  }
  tint.needsUpdate=true
 }
 if(i){tool.scale.set(1.1,1.1,.76);for(let j=0;j<3;j++)ball(tool,.038,0xff4444,0,.161,-.09*j)}
 else{const ring=add(tool,new T.Mesh(new T.TorusGeometry(.145,.018,6,20),new T.MeshBasicMaterial({color:0x76ffff})),0,.055,-.35)}
 const light=ball(g,.16,i?0xff3030:0x239cff,i?.94:-.94,.94,.11);light.scale.y=.024
 w.on(tool,c=>{
 if(owner)return false
 if(!c){
 w.kit.put();mode=i;label()
 return w.kit.take(w,{source:tool,label:i?'Red • Pop':'Blue • Capture',aim:true,button:'Fire',table:g.table,fire:shoot,restore:unequip})
 }
 mode=i;owner=c;label()
 const grip=w.carry(tool,c,()=>true,.035)
 const end=()=>{grip.cancel();unequip()}
 const held={move:grip.move,cancel:end,release:end,fire(ray){
 if(!acquire(ray,i)&&ray.distanceToPoint(pos(status))<.45&&ray.origin.distanceTo(pos(status))<4)held.done=true
 else shoot(ray)
 }}
 return held
 },6,.32)
 })
 w.free=(c,r)=>{
 if(c)return false
 const a=w.aliens.filter(a=>a.model&&r.distanceToPoint(center(a))<(a.float?1.6:1.13)).sort((a,b)=>center(a).distanceTo(r.origin)-center(b).distanceTo(r.origin))[0]
 if(!a&&mode===null)return false
 if(mode===null){mode=Number(!!a.float);shoot(r);mode=null}else {shoot(r);if(!a)return false}
 return true
 }
 w.tick(dt=>{
 cooldown-=dt
 for(const f of fizz.items)if(f.visible){f.age+=dt;f.position.addScaledVector(f.v,dt);f.v.y-=dt*2;f.material.opacity=Math.max(0,.67-f.age);if(f.age>.68)f.visible=false}
 for(const o of shots.items)if(o.visible){
 if(o.prop){
   const b=o.prop;b.track?.()
   if(o.position.distanceTo(b.point)<=dt*22+.15){
     b.impact();w.sound(b.point,'glass');w.burst(b.point,0x9dfaff,14,1.9)
     o.visible=false;o.prop=null;continue
   }
   o.v.subVectors(b.point,o.position).normalize().multiplyScalar(22)
 }
 const target=o.lock
 if(target&&(o.kind||!target.float)&&!target.float?.fall){
  o.v.subVectors(center(target),o.position).normalize().multiplyScalar(22)
 }else o.lock=null
 const direction=o.v.clone().normalize(),step=dt*22
 const ray=new T.Ray(o.position,direction)
 const a=o.prop?null:o.lock||acquire(ray,o.kind)
 const end=ray.at(step,V())
 if(a){
  const body=center(a),r=a.float?Math.max(.5,a.float?.orb.scale.x||0)+.13:.96*a.g.scale.x
  const nearest=new T.Line3(o.position,end).closestPointToPoint(body,true,V())
  if(nearest.distanceToSquared(body)<=r*r){
   if(o.kind){
    if(a.float)pop(a)
    a.anger=2.25;a.face=Math.atan2(o.from.x-a.g.position.x,o.from.z-a.g.position.z)
    w.burst(body,0xff5443,12,1.7);w.sound(body,'pop',.65)
   }else lift(a)
   o.visible=false;o.lock=null;continue
  }
 }

 o.position.copy(end);w.spark(o.position,o.material.color,V(),.09,.22,0)
 if((o.t+=dt)>2.5)o.visible=false
 }
 for(const a of w.aliens)if(a.float){
 const b=a.float,t=b.t+=dt
 if(b.fall){
 const f=Math.min(1,t/b.duration),recover=Math.min(1,Math.max(0,(t-b.duration)/.72))
 a.g.position.y=b.height+(b.base-b.height)*f*f+.2*sin(recover*Math.PI*2)*(1-recover)
 a.model.rotation.z=f<1?.26*sin(t*10):1.08*sin(recover*Math.PI)*(1-recover*.55)
 a.model.scale.y=1-.27*sin(recover*Math.PI*2)*(1-recover)
 if(f===1&&!b.touch){b.touch=true;w.sound(center(a),'pop',.53);w.burst(a.g.position,colors[3],9,1.3)}
 if(recover>=1){a.g.position.y=b.base;a.model.position.y=a.model.rotation.z=0;a.model.scale.y=1;if(a.action)a.action.timeScale=b.speed;a.timer=0;a.float=null}
 }else{
 const p=a.g.position,phase=t*b.rate+b.phase
 const rise=Math.min(1,t/2.2),ease=rise*rise*(3-2*rise)
 if(t>.55){
 b.turn-=dt
 if(b.turn<=0){b.heading+=(random()-.5)*3.6;b.turn=1.5+random()*3}
 const angle=b.heading+.45*sin(phase*1.8),step=dt*b.rate
 const x=p.x+cos(angle)*step,z=p.z+sin(angle)*step
 if(Math.hypot(x-b.start.x,z-b.start.z)<6.5&&safe(x,z,a)){p.x=x;p.z=z}
 else b.heading=Math.atan2(b.start.z-p.z,b.start.x-p.x)+(random()-.5)*1.6
 }
 p.y=w.floor(p.x,p.z)+ease*(b.lift+.39*sin(phase*1.57))
 a.model.rotation.z=.13*sin(t*5+b.phase)
 const o=b.orb;o.position.copy(center(a));o.lookAt(pos(w.eye()));o.rotateZ(.32*sin(phase))
 o.scale.setScalar(a.g.scale.x*(1.56+.045*sin(phase*4))*Math.min(1,.05+t*2.6));o.scale.y*=1+.04*cos(phase*3);o.material.color.setHSL(.55+.18*sin(phase),.9,.7)
 if(random()<dt*5)w.spark(o.position.clone().addScaledVector(V().randomDirection(),o.scale.x),0xe7ffff,V(0,.4,0),.069,.6,0)
 if(t>28)pop(a)
 }
 }
 })
}
