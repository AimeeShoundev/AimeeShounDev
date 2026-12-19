import * as T from './vendor/three.module.js'
import {V,add,board,preload,ball,up} from './play-kit.js?v=11'
export async function scuba(w){
 await preload(['table'])
 const s=w.dive,scene=w.scene,level=11.5
 const dock=w.station('SCUBA STATION',['1. Select Dive to enter the reef.','2. Swim with the movement controls.','3. Rise / sink: Space / Shift or left stick.','4. Surface, choose Exit or press X to return.'],false,'scuba')
 const box=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(1,1,1,12)
 function piece(shape,color,x,y,z,a,b,c){
 const o=add(dock,new T.Mesh(shape,new T.MeshStandardMaterial({color,roughness:.55})),x,y,z);o.scale.set(a,b,c);return o
 }
 for(let i=-4;i<=4;i++)piece(box,i%2?0xbf8451:0xd79964,0,-.045,i*.36+.65,3.54,.1,.348)
 const heading=dock.rotation.y, exitX=dock.position.x+2.5*Math.sin(heading),exitZ=dock.position.z+2.5*Math.cos(heading)
 const button=board(dock,0,1.01,.49,1.05,.31).write('DIVE')
 for(const x of [-1.18,-.92]){
 piece(cylinder,0xf9b539,x,1.24,.1,.105,.55,.105)
 for(const y of [1.08,1.39])piece(cylinder,0x1b394e,x,y,.1,.11,.055,.11)
 piece(cylinder,0x7897aa,x,1.55,.1,.045,.09,.045)
 }
 for(const x of [-.18,.18]){
 piece(new T.TorusGeometry(.12,.034,6,18),0x152c49,x,1.285,-.02,1.2,.84,1)
 piece(new T.CircleGeometry(.118,16),0x70e0ff,x,1.285,-.02,1.2,.84,1)
 }
 piece(box,0x152c49,0,1.285,0,.12,.03,.04)
 for(const x of [.83,1.13]){
 const fin=piece(box,0x10c8eb,x,1.24,0,.24,.64,.058);fin.rotation.z=-.18
 piece(box,0x132e4b,x-.038,1.06,.04,.145,.22,.04)
 }
 const keys=document.createElement('div');keys.id='diveKeys';keys.hidden=true
 keys.innerHTML='<button>Left</button><button>Right</button><button>Up</button><button>Down</button><button>Exit</button>';document.body.append(keys)
 const clear=()=>{s.vertical=s.strafe=0;s.keys.clear()}
 const surface=add(scene,new T.Mesh(new T.PlaneGeometry(100,100),new T.MeshBasicMaterial({color:0x94ecff,transparent:true,opacity:.34,side:T.DoubleSide,depthWrite:false})),0,level,0)
 surface.rotation.x=-Math.PI/2;surface.visible=false
 const rays=add(scene,new T.Group());rays.visible=false
 const shaft=new T.CylinderGeometry(.25,1.4,11,8,1,true)
 const rayMat=new T.MeshBasicMaterial({color:0xaffffd,transparent:true,opacity:.043,depthWrite:false,blending:T.AdditiveBlending})
 for(let i=0;i<17;i++){const o=add(rays,new T.Mesh(shaft,rayMat),Math.sin(i*3.7)*(5+i),6,Math.cos(i*3.7)*(5+i));o.rotation.z=.26}
 const base=scene.background.clone(),fog=scene.fog.color.clone(),density=scene.fog.density,deep=new T.Color(0x07537d),sky=new T.Color(0x8bdeff)
 let elapsed=0,v=0,immersion=0,ambient=null
 function hum(){
 const audio=window.portfolioMusic?.effects?.()
 if(!audio?.ctx||!audio.level)return
 const ctx=audio.ctx,osc=ctx.createOscillator(),gain=ctx.createGain()
 osc.frequency.value=96;gain.gain.value=0;osc.connect(gain).connect(ctx.destination);osc.start()
 ambient={ctx,osc,gain}
 }
 function exit(){
 if(!s.active)return
 clear();s.active=false;keys.hidden=true;surface.visible=rays.visible=false;button.write('DIVE')
 scene.background.copy(base);scene.fog.color.copy(fog);scene.fog.density=density
 if(ambient){const {ctx,osc,gain}=ambient;gain.gain.setTargetAtTime(0,ctx.currentTime,.03);osc.stop(ctx.currentTime+.18);osc.onended=()=>{osc.disconnect();gain.disconnect()};ambient=null}
 s.relocate(exitX,w.floor(exitX,exitZ),exitZ,heading)
 }
 s.exit=exit
 function begin(){
 if(s.active){exit();return}
 w.kit.put();s.active=true;s.exitHeld=false;elapsed=immersion=v=0;clear();button.write('RETURN')
 surface.visible=rays.visible=true;keys.hidden=w.renderer.xr.isPresenting
 s.relocate(exitX,level-1.48,exitZ,heading+Math.PI);hum()
 }
 w.on(button,begin,5,.32)
 w.stop(exit)
 for(const [i,b] of [...keys.children].entries()){
 if(i===4){b.onclick=exit;continue}
 const field=i<2?'strafe':'vertical'
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);s[field]=[-1,1,1,-1][i]}
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>s[field]=0
 }
 window.addEventListener('keydown',e=>{
 if(!s.active||e.ctrlKey||e.altKey||e.metaKey)return
 if(e.code==='KeyX'){exit();return}
 if(['Space','ShiftLeft','ShiftRight'].includes(e.code)){s.keys.add(e.code);e.preventDefault()}
 },true)
 window.addEventListener('keyup',e=>s.keys.delete(e.code));window.addEventListener('blur',clear)
 s.swim=(p,input,dt,eyeOffset)=>{
 const direction=elapsed<1.35?-.84:T.MathUtils.clamp(input,-1,1)
 v+=(direction*2.25-v)*(1-Math.exp(-5*dt))
 p.y=Math.max(w.floor(p.x,p.z)+eyeOffset,p.y+dt*v)
 if(p.y-eyeOffset+1.7>=level+.04&&elapsed>1.4&&direction>0)exit()
 }
 w.tick(dt=>{
 if(!s.active)return
 elapsed+=dt
 const p=w.eye().getWorldPosition(V())
 const depth=T.MathUtils.clamp((level-p.y)*1.2,0,1)
 immersion+=(depth-immersion)*(1-Math.exp(-4*dt))
 scene.background.copy(sky).lerp(deep,immersion);scene.fog.color.copy(scene.background)
 scene.fog.density=.015+.041*immersion;rayMat.opacity=.043*immersion;rays.position.x=Math.sin(elapsed*.32)*1.4
 if(ambient){const {ctx,gain,osc}=ambient;gain.gain.setTargetAtTime((window.portfolioMusic?.effects?.()?.level||0)*.065*immersion,ctx.currentTime,.08);osc.frequency.value=93+Math.sin(elapsed*1.15)*4}
 if(Math.random()<dt*1.5&&depth>.4){
 const air=p.clone().addScaledVector(w.eye().getWorldDirection(V()),.66);air.y-=.27
 for(let i=0;i<4;i++)w.spark(air,0xa7f5ff,V(Math.random()*.15-.075,.55+Math.random()*.3,0),.014,.95,0)
 w.sound(air,'pop',.35)
 }
 })
}
