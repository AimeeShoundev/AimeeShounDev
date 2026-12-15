import * as T from './vendor/three.module.js'
import {V,pos,up,tau,colors,add,model,ball,board,pool,bubble,preload} from './play-kit.js?v=503'
const {sin,cos,random}=Math
const rainbow=[...colors.slice(0,6)]
export async function finds(w,origin){
 const names={forest:'mushroom acorn flower orb leaf amber',ocean:'pearl shell star glass coin ice',planet:'crystal meteor power relic chip ufo'}[w.id].split(' ')
 await preload(names)
 const routes={
 forest:[[-8,-8],[-32,-33],[-31,18],[38,34],[24,-39],[-12,32]],
 ocean:[[11,7],[-29,-17],[34,-34],[-37,24],[9,39],[38,14]],
 planet:[[10,11],[-39,43],[32,-44],[-51,-16],[46,24],[-18,-48]]}
 const hues={forest:[0xff5486,0xffb836,0xff79b4,0x50ffc8,0xffcb44,0xffa622],ocean:[0xfff4dc,0xff9abc,0xff783e,0x5dfac6,0xffcd36,0x45dfff],planet:[0xffffff,0xff7738,0xb580ff,0xffce49,0x53deff,0x50f5d8]}
 names.forEach((name,i)=>{
 const [x,z]=routes[w.id][i]
 let p
 if(w.id==='forest'){
 // Surveyed flat patches on the edited terrain, including pockets behind tree lines.
 const u=x+random()*.5-.25,v=z+random()*.5-.25
 p=V(u,w.floor(u,v),v);w.spots.push({x:u,z:v,size:.3})
 }else{
 p=w.place(.65,V(x,0,z),.1,7)||w.place(.65,V(x,0,z),5,16)||w.place(.45,origin,13,40)
 }
 if(!p)return
 const o=model(w.scene,name,p.x,p.y+1,p.z);o.name=name
 const tint=new T.Color(hues[w.id][i])
 if(name==='crystal'){
 tint.setHSL(random(),.95,.63);o.material=o.material.clone();o.material.vertexColors=false;o.material.color.copy(tint)
 }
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
 if(fade){fade+=dt;o.scale.setScalar(Math.max(0,1-fade*4));if(fade>.25)o.visible=false}
 else if(random()<dt*2)w.spark(o.position,tint,V(random()-.5,.38,random()-.5),.034,.6,0)
 })
 })
}
export async function festival(w){
 const names=Array.from({length:7},(_,i)=>'rocket'+i)
 await preload(['table','launcher',...names])
 const lines=['Load a color  •  Hold the tube to aim, release to launch','Pink stars   /   Blue heart   /   Gold rain   /   Mint rainbow','Violet spiral   /   Orange trio   /   White cascade']
 const g=w.station('Sky Festival',lines,false,[-21,-16]),tube=model(g,'launcher',0,.94,.28)
 const pad=add(g,new T.Mesh(new T.RingGeometry(.16,.21,32),new T.MeshBasicMaterial({color:0xffb336,side:2})),0,.929,.25);pad.rotation.x=-1.57
 let loaded=null
 const flights=pool(6,()=>ball(w.scene,.086,0xffffff))
 names.forEach((n,i)=>{
 const x=[-1.21,-.93,-.65,-.37,.52,.86,1.19][i],o=model(g,n,x,1.12,.12)
 function load(){
 if(loaded)loaded.visible=true
 loaded=o;o.visible=false;w.sound(pos(tube),'unlock');w.burst(pos(tube).addScaledVector(up,.41),colors[i],9,.45)
 }
 o.kind=i
 w.on(o,c=>{if(!c){load();return}return w.carry(o,c,p=>{if(p.distanceTo(pos(tube).addScaledVector(up,.42))<.52){load();return true}})},5,.135)
 })
 const tip=ball(tube,.083,0xffffff,0,.43,0);tip.visible=false
 function explode(p,k){
 w.sound(p,'boom');w.later(.27,()=>w.sound(p,'twinkle'))
 const right=V().crossVectors(pos(w.eye()).sub(p),up).normalize()
 for(let i=0;i<108;i++){
 let a=i*tau/108,v=V().randomDirection().multiplyScalar(2.8+random()*1.35),c=rainbow[i%6],life=1.45+random()*.6,gravity=1.6
 if(k===1){v=right.clone().multiplyScalar(3.5*sin(a)**3).addScaledVector(up,(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))*.21);c=0xff468d;gravity=.6}
 if(k===2){c=0xffcc51;gravity=4;life=2.3}
 if(k===3){v=right.clone().multiplyScalar(4*cos(a)).addScaledVector(up,4*sin(a));c=rainbow[Math.floor(i/18)]}
 if(k===4)v=right.clone().multiplyScalar(a*.65*cos(a*3)).addScaledVector(up,a*.65*sin(a*3))
 if(k===6){v.y=Math.abs(v.y);gravity=5;life=2.8;c=i%2?0xffffee:0x78eeff}
 w.spark(p,c,v,.12,life,gravity)
 }
 }
 function launch(){
 if(!loaded)return
 const k=loaded.kind,p=pos(tip),axis=up.clone().applyQuaternion(tube.getWorldQuaternion(new T.Quaternion()));if(!w.eye().isArrayCamera){axis.y=Math.min(axis.y,.71);axis.normalize()}
 for(let j=0;j<(k===5?3:1);j++){
 const f=flights.take();if(!f)break
 f.position.copy(p);f.v=axis.clone().multiplyScalar(16).add(V((j===1?-1:j===2?1:0)*4,0,0));f.t=0;f.kind=k;f.material.color.set(colors[k])
 }
 w.sound(p,'launch');loaded.visible=true;loaded=null;tube.quaternion.identity()
 }
 w.on(tube,(c,r)=>{
 if(!loaded){w.sound(pos(tube),'puff');return}
 return {move(ray){const d=ray.direction.clone();d.y=Math.max(.72,d.y+1.25);d.normalize();d.applyQuaternion(g.quaternion.clone().invert());tube.quaternion.setFromUnitVectors(up,d)},release:launch,cancel(){tube.quaternion.identity()}}
 },6,.24)
 w.tick(dt=>{
 tip.visible=!!loaded;if(loaded)tip.material.color.set(colors[loaded.kind])
 for(const f of flights.items)if(f.visible){
 f.position.addScaledVector(f.v,dt);w.spark(f.position,colors[f.kind],V().randomDirection(),.082,.49,1)
 if((f.t+=dt)>1.48){f.visible=false;explode(f.position.clone(),f.kind)}
 }
 })
}
export async function range(w,origin){
 await preload(['table','target','bow','arrow','quiver'])
 const g=w.station('Orchard Archery',['VR  •  Hold bow, grab quiver with free hand, draw & release','Screen  •  Hold a target to charge, release to shoot','Rings   10   /   25   /   50   /   100'],false,[32,2])
 g.rotation.y=0;w.line=V(36,0,2);
 const bow=model(g,'bow',-.76,1.34,.18);bow.rotation.z=1.57
 const quiver=model(g,'quiver',.98,1.13,.12)
 let score=0,hand=null,draw=null
 const panel=board(g,0,1.09,.47,.94,.29)
 function show(){panel.write(score+' pts   •   Reset')}show()
 const targets=[],arrows=pool(14,()=>model(w.scene,'arrow'))
 w.on(panel,()=>{score=0;show();for(const t of targets)t.flash=0;for(const a of arrows.items){a.visible=false;w.scene.add(a)}})
 const string=add(bow,new T.Line(new T.BufferGeometry().setFromPoints([V(0,-.61,.42),V(0,0,.42),V(0,.61,.42)]),new T.LineBasicMaterial({color:0xffefcb})))
 string.frustumCulled=false
 function tension(v){const a=string.geometry.attributes.position;a.setXYZ(1,v.x,v.y,v.z);a.needsUpdate=true}
 const preview=model(w.scene,'arrow');preview.visible=false
 function fire(p,d,strength){
 const a=arrows.take()||arrows.items.filter(a=>a.stuck).sort((a,b)=>b.t-a.t)[0];if(!a)return
 w.scene.add(a);a.position.copy(p);a.v=d.clone().multiplyScalar(7+strength*19);a.t=0;a.stuck=false;a.embedded=false;w.sound(p,'pluck',2)
 }
 w.on(bow,c=>{
 if(!c||hand)return false
 hand=c;const grip=w.carry(bow,c,()=>true,.1)
 const end=()=>{hand=null;draw?.cancel();grip.cancel()}
 return {move:grip.move,release:end,cancel:end}
 })
 w.on(quiver,c=>{
 if(!hand||!c||c===hand||draw)return false
 let pull=0,d=V()
 function cancel(){draw=null;preview.visible=false;tension(V(0,0,.42))}
 draw={cancel,move(r){
 const point=r.origin.clone().addScaledVector(r.direction,.06),p=pos(bow)
 d.subVectors(p,point);pull=Math.min(1,d.length()/.75);d.normalize()
 preview.visible=true;preview.position.copy(point).addScaledVector(d,.68);preview.lookAt(point)
 tension(bow.worldToLocal(point))
 },release(){if(draw&&pull>.24)fire(pos(bow),d,pull);cancel()}}
 return draw
 },6,.27)
 // The firing mark faces north. Stagger height and bearing to keep the far row visible.
 const railMat=new T.MeshBasicMaterial({color:0x995331}),beam=new T.BoxGeometry()
 function wood(x,y,z,a,b,c){const part=add(w.scene,new T.Mesh(beam,railMat),x,y,z);part.scale.set(a,b,c)}
 for(const x of [27.8,44.8])for(let z=-18;z<=0;z+=3){
 wood(x,.39,z,.12,.82,.12);wood(x,.57,z+1.5,.1,.12,3)
 }
 const mark=add(w.scene,new T.Mesh(new T.RingGeometry(1.31,1.42,36),new T.MeshBasicMaterial({color:0xffbd53,side:2})),36,.035,2)
 mark.rotation.x=-Math.PI/2
 wood(36,.024,.54,3,.04,.11)
 const field=[[33,-3,1.4],[39,-4,1.74],[29.7,-6,2.7],[43,-6,1.36],[33,-9,2.92],[38,-10,1.27],[42,-13,3.43],[29.6,-15,1.15],[35.5,-18,1.93],[39,-19,4.15]]
 for(const [i,[x,z,y]] of field.entries()){
 const p=V(x,w.floor(x,z)+y,z)
 const o=model(w.scene,'target',...p.toArray());o.rotation.y=Math.atan2(36-x,2-z)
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
 if((a.t+=dt)>(a.embedded?Infinity:a.stuck?16:4)){a.visible=false;w.scene.add(a);continue}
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
 const g=w.station('Orbit Bubble Club',['Blue lifts   /   Pink pops   •   Aim at an alien or bubble','VR  •  Select a toy, then trigger to play','Select again at the dock to return it'],true)
 let mode=null,owner=null,cooldown=0
 const shots=pool(9,()=>ball(w.scene,.14,0x66eeff)),shells=pool(4,()=>bubble(w.scene))
 const status=board(g,0,1.12,.34,1.04,.29)
 function label(){status.write(mode===null?'Choose a toy':mode?'Pop equipped':'Lift equipped')}label()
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
 orb.scale.setScalar(.02)
 a.float={orb,t:0,start:a.g.position.clone(),lift:3.45+random()*4,phase:random()*tau,heading:random()*tau,turn:1+random()*3,rate:.55+random()*.95,base:w.floor(a.g.position.x,a.g.position.z),speed:a.action?.timeScale}
 orb.position.copy(center(a));if(a.action){a.action.paused=false;a.action.timeScale=2.85}
 w.sound(orb.position,'unlock')
 }
 function shoot(ray){
 if(cooldown>0||mode===null)return
 const o=shots.take();if(!o)return
 cooldown=.23;o.kind=mode;o.t=0;o.position.copy(ray.origin).addScaledVector(ray.direction,.35);o.v=ray.direction.clone().multiplyScalar(22)
 o.material.color.set(mode?colors[0]:colors[1]);w.sound(o.position,'pop',1.6)
 }
 function unequip(){mode=null;owner=null;label()}
 w.stop(unequip)
 ;['catcher','popper'].forEach((n,i)=>{
 const tool=model(g,n,i?.88:-.88,1.14,.18);tool.rotation.y=i?1.57:-1.57
 if(i){tool.scale.set(1.1,1.1,.76);for(let j=0;j<3;j++)ball(tool,.038,0xffbbdc,0,.161,-.09*j)}
 else{const ring=add(tool,new T.Mesh(new T.TorusGeometry(.145,.018,6,20),new T.MeshBasicMaterial({color:0x76ffff})),0,.055,-.35)}
 const light=ball(g,.16,i?colors[0]:colors[1],i?.94:-.94,.94,.11);light.scale.y=.024
 w.on(tool,c=>{
 if(owner)return false
 if(!c){mode=mode===i?null:i;label();return}
 mode=i;owner=c;label()
 const grip=w.carry(tool,c,()=>true,.035)
 const end=()=>{grip.cancel();unequip()}
 const held={move:grip.move,cancel:end,release:end,fire(ray){
 if(ray.distanceToPoint(pos(status))<.83&&ray.origin.distanceTo(pos(status))<6)held.done=true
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
 o.position.addScaledVector(o.v,dt);w.spark(o.position,o.material.color,V(),.09,.22,0)
 for(const a of w.aliens){
 if(!a.model||!!o.kind!==!!a.float||a.float?.fall)continue
 const radius=o.kind?a.float.orb.scale.x+.1:.88*a.g.scale.x
 if(o.position.distanceToSquared(center(a))<=radius*radius){if(o.kind)pop(a);else lift(a);o.visible=false;break}
 }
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
