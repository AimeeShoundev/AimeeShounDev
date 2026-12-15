import * as T from './vendor/three.module.js'
import {V,pos,up,tau,colors,add,model,ball,board,pool,bubble,preload} from './play-kit.js'
const {sin,cos,random}=Math
const rainbow=[...colors.slice(0,6)]
export async function finds(w,origin){
 const names={forest:'mushroom acorn flower orb leaf feather potion amber',ocean:'pearl shell star glass coin message ice treasure',planet:'crystal meteor egg power ufo chip cosmic relic'}[w.id].split(' ')
 await preload(names)
 const palette={forest:[0xffce56,0x8cffba],planet:[0xea84ff,0x50ebff],ocean:[0x59ccff,0xfff7e3]}[w.id]
 names.forEach((name,i)=>{
 const p=w.place(.27,origin,3+i*2,29)||w.place(.24,origin,3,20);if(!p)return
 const o=model(w.scene,name,p.x,p.y+1,p.z);o.name=name
 let age=i,fade=0
 
 const collect=()=>{
 if(fade)return false
 o.userData.busy=true;fade=.001;w.spark(o.position,0xffffff,V(),.24,.17,0);w.sound(o.position);w.burst(o.position,palette)
 }
 w.on(o,collect,3.8,.23)
 w.tick(dt=>{
 if(!o.visible)return
 age+=dt;o.rotation.y+=dt*1.22;o.position.y=p.y+1+.105*sin(age*2)
 if(fade){fade+=dt;o.scale.setScalar(Math.max(0,1-fade*4));if(fade>.25)o.visible=false}
 else if(random()<dt*2)w.spark(o.position,palette[i%2],V(random()-.5,.38,random()-.5),.034,.6,0)
 })
 })
}
export async function alchemy(w){
 await preload(['table','star','pot','wand','mushroom','ice','flower','amber','potion','message'])
 const lines=['Add two, then stir with the wand or tap the pot','Ice + flower  •  bubbles     /     Flower + cap  •  bloom','Ice + cap  •  stars     /     Amber + cap  •  sparks','Ice + amber  •  rainbow']
 const g=w.station('Moonleaf Alchemy',lines),pot=model(g,'pot',0,1.215,0),center=pos(pot).addScaledVector(up,.18)
 const liquid=ball(g,.302,0x57e1cb,0,1.387,0);liquid.scale.y=.038
 const wand=model(g,'wand',.51,1.247,.14);wand.rotation.z=-.21
 model(g,'potion',-1.28,1.06,-.25);model(g,'message',1.28,1.06,-.25)
 const floating=pool(12,()=>bubble(w.scene)),blooms=pool(11,()=>model(w.scene,'flower')),stars=pool(14,()=>model(w.scene,'star'))
 let mix=[],clock=0,timer=0
 const result={'01':1,'12':3,'02':4,'23':5,'03':6}
 function stir(){
 if(mix.length<2){w.sound(center,'stir');return}
 const k=result[mix.sort().join('')]??-1;mix=[];timer=3
 liquid.material.color.set(k<0?0x887c91:colors[k]);w.sound(center,k<0?'puff':'win')
 if(k===6||k===5)w.burst(center,k===6?rainbow:colors[k],k===6?130:57,k===6?4:2.4)
 const batch=k===1?floating:k===3?blooms:k===4?stars:null
 if(batch)for(let i=0;i<batch.items.length;i++){
 const o=batch.take();if(!o)break
 const a=i*2.4;o.position.copy(center).add(V(cos(a),0,sin(a)).multiplyScalar(k===3?1.85:.14));o.age=-i*.075;o.a=a
 if(k===3)o.position.y=(w.floor(o.position.x,o.position.z)??g.position.y)+.22
 o.scale.setScalar(0)
 }
 if(k<0)for(let i=0;i<27;i++)w.spark(center,0xb8acc3,V(random()-.5,.8+random(),random()-.5),.22,1.2,.2)
 }
 const stirClick=()=>{w.sound(center,'stir');stir()}
 w.on(pot,stirClick);w.on(liquid,stirClick)
 w.on(wand,c=>{
 if(!c){stirClick();return}
 const held=w.carry(wand,c,()=>true),follow=held.move;let last,turn=0
 held.move=r=>{follow(r);const tip=wand.localToWorld(V(0,-.31,0)).sub(center)
 if(tip.length()<.42){if(last)turn+=last.distanceTo(tip);last=tip;if(turn>.32){turn=0;stirClick()}}else last=null}
 return held
 })
 ;['ice','flower','mushroom','amber'].forEach((name,i)=>{
 const o=model(g,name,[-1.08,-.66,.81,1.19][i],1.12,.11)
 function pour(){
 if(mix.length>=2)mix=[]
 mix.push(i);liquid.material.color.lerp(new T.Color(colors[[1,0,4,2][i]]),mix.length===1?1:.55)
 w.burst(center,liquid.material.color,12,.7);w.sound(center,'pour');o.visible=false;w.later(.56,()=>o.visible=true)
 }
 w.on(o,c=>{if(!c){pour();return}return w.carry(o,c,p=>{if(Math.hypot(p.x-center.x,p.z-center.z)<.38&&p.y>center.y-.33&&p.y<center.y+1.25){pour();return true}})},5,.18)
 })
 w.tick(dt=>{
 clock+=dt;liquid.scale.y=.04+.012*sin(clock*6)
 if(timer>0&&(timer-=dt)<=0&&!mix.length)liquid.material.color.set(0x57e1cb)
 if(random()<dt*8)w.spark(center.clone().add(V(random()*.4-.2,0,random()*.4-.2)),liquid.material.color,V(0,.44,0),.046,.75,0)
 if(random()<dt*.85&&pos(w.eye()).distanceTo(center)<4)w.sound(center,'pop',.44)
 for(const batch of [blooms,floating,stars])for(const o of batch.items)if(o.visible){
 const t=o.age+=dt;if(t<0)continue
 o.lookAt(pos(w.eye()));o.scale.setScalar(Math.max(0,Math.min(1,t*4,3-t))*(batch===floating?.16:1.4))
 if(batch!==blooms)o.position.addScaledVector(V(cos(o.a),1.25,sin(o.a)),dt*.65)
 if(batch===stars){o.rotateZ(t*3);w.spark(o.position,0xd391ff,V(),.055,.28,0)}
 if(t>=3)o.visible=false
 }
 })
}
export async function festival(w){
 const names=Array.from({length:7},(_,i)=>'rocket'+i)
 await preload(['table','launcher',...names])
 const lines=['Load a color  •  Hold the tube to aim, release to launch','Pink stars   /   Blue heart   /   Gold rain   /   Mint rainbow','Violet spiral   /   Orange trio   /   White cascade']
 const g=w.station('Sky Festival',lines),tube=model(g,'launcher',0,.94,.28)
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
 f.position.copy(p);f.v=axis.clone().multiplyScalar(10).add(V((j===1?-1:j===2?1:0)*4,0,0));f.t=0;f.kind=k;f.material.color.set(colors[k])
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
 if((f.t+=dt)>1.1){f.visible=false;explode(f.position.clone(),f.kind)}
 }
 })
}
export async function range(w,origin){
 await preload(['table','target','bow','arrow','quiver'])
 const g=w.station('Orchard Archery',['VR  •  Hold bow, grab quiver with free hand, draw & release','Screen  •  Hold a target to charge, release to shoot','Rings   10   /   25   /   50   /   100'])
 const bow=model(g,'bow',-.76,1.34,.18);bow.rotation.z=1.57
 const quiver=model(g,'quiver',.98,1.13,.12)
 let score=0,hand=null,draw=null
 const panel=board(g,0,1.09,.47,.94,.29)
 function show(){panel.write(score+' pts   •   Reset')}show()
 const targets=[],arrows=pool(14,()=>model(w.scene,'arrow'))
 w.on(panel,()=>{score=0;show();for(const a of arrows.items){a.visible=false;w.scene.add(a)}})
 const string=add(bow,new T.Line(new T.BufferGeometry().setFromPoints([V(0,-.61,.42),V(0,0,.42),V(0,.61,.42)]),new T.LineBasicMaterial({color:0xffefcb})))
 string.frustumCulled=false
 function tension(v){const a=string.geometry.attributes.position;a.setXYZ(1,v.x,v.y,v.z);a.needsUpdate=true}
 const preview=model(w.scene,'arrow');preview.visible=false
 function fire(p,d,strength){
 const a=arrows.take();if(!a)return
 w.scene.add(a);a.position.copy(p);a.v=d.clone().multiplyScalar(7+strength*19);a.t=0;a.stuck=false;w.sound(p,'stir',2)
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
 for(let i=0;i<3;i++){
 const p=w.place(1,g.position,5+2*i,10+i*3);if(!p)continue
 const o=model(w.scene,'target',p.x,p.y+1.48,p.z);o.rotation.y=Math.atan2(g.position.x-p.x,g.position.z-p.z)
 const axis=V(1,0,0).applyQuaternion(o.quaternion);targets.push({o,p:p.clone().addScaledVector(up,1.48),axis,i})
 w.on(o,(c,r)=>{
 if(c||r.origin.distanceTo(g.position)>9)return false
 let hold=0
 const cancel=()=>show()
 return {move(ray,dt=0){const old=Math.floor(hold*10);hold=Math.min(1,hold+dt*1.25);if(Math.floor(hold*10)!==old)panel.write(Math.round(hold*100)+'% draw')},
 release(ray){const d=ray.direction.clone(),speed=7+hold*19;d.y+=4.905*o.position.distanceTo(ray.origin)/(speed*speed);fire(ray.origin,d.normalize(),hold);show()},cancel}
 },21)
 }
 let clock=0
 w.tick(dt=>{
 clock+=dt
 for(const t of targets)if(t.i===2)t.o.position.copy(t.p).addScaledVector(t.axis,.55*sin(clock*1.23))
 for(const a of arrows.items)if(a.visible){
 if((a.t+=dt)>(a.stuck?16:4)){a.visible=false;w.scene.add(a);continue}
 if(a.stuck)continue
 const old=a.position.clone();a.v.y-=9.81*dt;a.position.addScaledVector(a.v,dt);a.lookAt(old)
 for(const {o} of targets){
 const from=o.worldToLocal(old.clone()),to=o.worldToLocal(a.position.clone())
 if(from.z*to.z>0||from.z===to.z)continue
 const q=from.lerp(to,from.z/(from.z-to.z)),r=q.length()
 if(r>.69)continue
 const value=r<=.137?100:r<=.33?50:r<=.51?25:10
 score+=value;show();a.stuck=true;a.t=0;o.attach(a);a.position.copy(q)
 const hit=pos(a);w.sound(hit,value===100?'win':'pick');w.burst(hit,value===100?rainbow:colors[2],value===100?40:7);break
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
 const center=a=>pos(a.g).addScaledVector(up,1.22*a.g.scale.x)
 function pop(a){
 const b=a.float;if(!b||b.fall)return
 b.fall=true;b.orb.visible=false;b.t=0;b.height=a.g.position.y
 w.burst(center(a),rainbow,42,2.2);w.sound(center(a),'pop')
 }
 function lift(a){
 if(a.float||!a.model)return
 const orb=shells.take();if(!orb)return
 a.float={orb,t:0,base:w.floor(a.g.position.x,a.g.position.z),speed:a.action?.timeScale}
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
 if(!a)return false
 if(mode===null){mode=Number(!!a.float);shoot(r);mode=null}else shoot(r)
 return true
 }
 w.tick(dt=>{
 cooldown-=dt
 for(const o of shots.items)if(o.visible){
 o.position.addScaledVector(o.v,dt);w.spark(o.position,o.material.color,V(),.09,.22,0)
 for(const a of w.aliens)if(a.model&&o.position.distanceTo(center(a))<(a.float?1.72:1.23)){if(o.kind)pop(a);else lift(a);o.visible=false;break}
 if((o.t+=dt)>2.5)o.visible=false
 }
 for(const a of w.aliens)if(a.float){
 const b=a.float,t=b.t+=dt
 if(b.fall){
 const f=Math.min(1,t/.95);a.g.position.y=b.height+(b.base-b.height)*f*f*(3-2*f)
 a.model.rotation.z=.16*sin(t*9)*(1-f);a.model.position.y=-.12*sin(Math.max(0,f-.72)*Math.PI/.28)
 if(f===1){a.g.position.y=b.base;a.model.position.y=a.model.rotation.z=0;if(a.action)a.action.timeScale=b.speed;a.timer=0;a.float=null}
 }else{
 a.g.position.y=b.base+Math.min(1,t)*(1.45+.19*sin(t*2));a.model.rotation.z=.15*sin(t*5)
 const o=b.orb;o.position.copy(center(a));o.lookAt(pos(w.eye()));o.scale.setScalar(a.g.scale.x*(1.56+.045*sin(t*4)));o.scale.y*=1+.04*cos(t*3);o.material.color.setHSL(.55+.18*sin(t),.9,.7)
 if(t>14)pop(a)
 }
 }
 })
}

