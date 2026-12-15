import * as T from './vendor/three.module.js'
import {V,pos,up,tau,colors,add,model,ball,pool,preload} from './play-kit.js?v=4'
const {sin,cos,random}=Math
export async function festival(w){
 const names=colors.map((_,i)=>'rocket'+i)
 await preload(['table','launcher',...names])
 const g=w.station('FIREWORK STATION',['1. Pick up a rocket.','2. Point it in your desired direction.','3. Press the launch button.','4. Watch your firework explode!','5. Grab another rocket and try again.'],false,[-21,-16])
 const tube=model(g,'launcher',0,.94,.28)
 const pad=add(g,new T.Mesh(new T.RingGeometry(.16,.21,32),new T.MeshBasicMaterial({color:0xffb336,side:2})),0,.929,.25);pad.rotation.x=-1.57
 const rack=names.map((n,i)=>model(g,n,[-1.21,-.93,-.65,-.37,.52,.86,1.19][i],1.12,.12))
 const flights=pool(6,()=>{const o=model(w.scene,'rocket0');o.scale.setScalar(.81);return o})
 const held=pool(2,()=>{
 const group=add(w.scene,new T.Group())
 group.body=model(group,'rocket0')
 group.tube=model(group,'launcher',0,-.34,0)
 group.dots=Array.from({length:6},(_,i)=>ball(group,.011+i*.002,0xffedab,0,.32+i*.17,0))
 return group
 })
 let cycle=0
 function explode(p,kind){
 const k=random()<.53?kind:Math.floor(random()*7),size=.74+random()*.63
 const palette=colors.map((_,i)=>new T.Color().setHSL((i/7+cycle)%1,.96,.62));cycle=random()
 w.sound(p,'boom');w.later(.24,()=>w.sound(p,'twinkle'))
 const right=V(1,0,0).applyQuaternion(w.eye().getWorldQuaternion(new T.Quaternion()))
 const vertical=V(0,1,0).applyQuaternion(w.eye().getWorldQuaternion(new T.Quaternion()))
 for(let i=0;i<96;i++){
 const a=i*tau/96
 let v=V().randomDirection().multiplyScalar(2.8+random()*1.35),c=palette[i%7],life=1.55+random()*.68,gravity=1.45,point=p
 if(k===1){v=right.clone().multiplyScalar(3.5*sin(a)**3).addScaledVector(vertical,(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))*.21);c=0xff468d;gravity=.6}
 if(k===2){c=i%3?0xffcc51:0xfff1c7;gravity=4;life=2.3}
 if(k===3){v=right.clone().multiplyScalar(4*cos(a)).addScaledVector(vertical,4*sin(a));c=palette[Math.floor(i/14)]}
 if(k===4)v=right.clone().multiplyScalar(a*.65*cos(a*3)).addScaledVector(vertical,a*.65*sin(a*3))
 if(k===5){point=p.clone().addScaledVector(right,4*(i%3-1)).addScaledVector(vertical,i%3===1?2:0);v.multiplyScalar(.62)}
 if(k===6){v.y=Math.abs(v.y);gravity=5;life=2.8;c=i%2?0xffffee:0x78eeff}
 w.spark(point,c,v.multiplyScalar(size),.13*size,life,gravity)
 }
 }
 function pick(source,c){
 if(source.userData.busy||!source.visible)return false
 const obj=held.take();if(!obj)return false
 const index=source===tube?Math.floor(random()*7):rack.indexOf(source)
 obj.body.geometry=rack[index].geometry;obj.tube.visible=source===tube
 obj.scale.setScalar(c?.82:.56)
 source.visible=false;source.userData.busy=true
 function restore(){obj.visible=false;source.visible=true;source.userData.busy=false}
 function move(ray){
 if(c){
 obj.position.copy(ray.origin).addScaledVector(ray.direction,.19)
 obj.quaternion.copy(c.getWorldQuaternion(new T.Quaternion())).multiply(new T.Quaternion().setFromAxisAngle(V(1,0,0),-Math.PI/2))
 }else{
 const q=w.eye().getWorldQuaternion(new T.Quaternion())
 obj.position.copy(ray.origin).add(V(Math.min(.145,(w.eye().aspect||1)*.16),-.13,-.45).applyQuaternion(q))
 obj.quaternion.setFromUnitVectors(up,ray.at(24,V()).sub(obj.position).normalize())
 }
 }
 function fire(ray){
 move(ray)
 const f=flights.take()
 if(!f){w.sound(obj.position,'puff');return false}
 const axis=up.clone().applyQuaternion(obj.quaternion).normalize()
 f.geometry=obj.body.geometry;f.quaternion.copy(obj.quaternion)
 f.position.copy(obj.position).addScaledVector(axis,.23*obj.scale.y)
 f.axis=axis;f.life=2.55+random()*.65;f.kind=index;f.time=0;f.trail=0;f.whistle=.36
 w.sound(f.position,'launch');restore();return true
 }
 if(c)return {move,fire,cancel:restore,grip:true,home:g.position}
 source.userData.busy=false
 return w.kit.take(w,{source,label:source===tube?'Launcher':'Firework',aim:true,once:true,home:g.position,table:g.table,restore,move,fire})
 }
 for(const o of [...rack,tube]){
 o.userData.rocket=true
 w.on(o,c=>pick(o,c),4,o===tube?.16:.112)
 }
 w.tick(dt=>{
 for(const f of flights.items)if(f.visible){
 f.time+=dt
 const length=dt*10.6
 const hit=w.trace?.(f.position,f.axis,length+.16)
 f.position.addScaledVector(f.axis,hit?Math.max(0,hit.distance-.16):length)
 const {x,y,z}=f.position
 if(hit||y<=(w.floor(x,z)??-5)+.16||f.time>=f.life){
 f.visible=false;explode(f.position.clone(),f.kind);continue
 }
 if((f.whistle-=dt)<0){f.whistle=.43;w.sound(f.position,'travel',1.16-f.time*.14)}
 f.trail+=dt
 while(f.trail>=.022){
 f.trail-=.022
 const tail=f.position.clone().addScaledVector(f.axis,-.15-f.trail*10.6)
 w.spark(tail,0xffedab,V(),.115,.33,0)
 w.spark(tail,colors[f.kind],V().randomDirection().multiplyScalar(.69),.083,.58,.82)
 }
 }
 })
}
