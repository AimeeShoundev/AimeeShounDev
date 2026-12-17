import {spectator} from './spectator-v9.js';
import {PANEL_W,PANEL_H,renderPanel} from './sphinx-panel-v9.js';
import {createMenuRay,menuPulse} from './menu-pointer-v9.js';
import * as T from 'three';
import {V,Q,X,Y,Z,L,R,dt,clamp,impact} from './flight.js';
import {Court,move} from './court-v4.js';
import {rival} from './rival-v9.js';

export function setup({scene,model,holders,desktop,entities,renderer,world,RAPIER,seat,take,release,excluded}){
 const status=document.querySelector('#status'),buttons=document.querySelector('#modes');
 const matchBall=new T.Mesh(new T.SphereGeometry(R,20,14),new T.MeshStandardMaterial({color:0xffb42d,roughness:.55,emissive:0x482200}));
 const shadow=new T.Mesh(new T.CircleGeometry(.022,16),new T.MeshBasicMaterial({color:0x001933,transparent:true,opacity:.32,depthWrite:false}));
 shadow.rotation.x=-Math.PI/2;shadow.visible=matchBall.visible=false;scene.add(shadow,matchBall);
 let audio,playing=false,mouseX=0,mouseY=1.04,stroke=1,acc=0,last='',autoServe=false,serve=false;
 const vr=()=>renderer.xr.isPresenting;
 const unlock=()=>{if(!audio&&window.AudioContext)audio=new AudioContext();if(audio?.state==='suspended')audio.resume().catch(()=>{})};
 window.addEventListener('pointerdown',unlock,{once:true});
 function sound(type,id){
  if(id<2)holders[id]?.input?.gamepad?.hapticActuators?.[0]?.pulse?.(.24,29);
  if(!audio||audio.state!=='running')return;
  const t=audio.currentTime;
  for(const base of type==='bat'?[780,1430,2380]:type==='net'?[125,216]:[480,940,1660]){
   const o=audio.createOscillator(),g=audio.createGain();o.type=type==='net'?'triangle':'sine';
   o.frequency.value=base*(.97+Math.random()*.06);g.gain.setValueAtTime(type==='net'?.028:.067,t);g.gain.exponentialRampToValueAtTime(.0001,t+.065);
   o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.07)
  }
 }
 const ray=new RAPIER.Ray(V(),V()),n=V(),dir=V(),zero=V();
 const filter=collider=>!excluded.has(collider.handle)&&!collider.parent();
 function room(old,b){
  const p=b.p;
  if(p.y<.025)return false;
  if(p.x>X-1.05&&p.x<X+1.05&&p.z>Z-L-.8&&p.z<Z+L+.78&&p.y>Y-.01&&p.y<2.42)return false;
  dir.subVectors(p,old);const len=dir.length();if(!len)return false;
  dir.divideScalar(len);ray.origin=old;ray.dir=dir;
  const result=world.castRayAndGetNormal(ray,len+R,true,undefined,0x00020001,undefined,undefined,filter);
  if(!result)return false;
  n.copy(result.normal);if(n.lengthSq()<.1||!impact(b,n,zero,.45,.25))return false;
  p.copy(old).addScaledVector(dir,Math.max(0,(result.timeOfImpact??result.toi)-R));return true
 }
 const c=new Court(sound,room);
 const props=entities.filter(e=>e.kind==='paddle'),balls=entities.filter(e=>e.kind==='ball');
 const blade=new T.Group(),original=props[0].wrapper.children[0].clone(true);
 original.position.y-=.039;blade.add(original);
 const watch=spectator(scene,model,c);
 const animate=rival(scene,model,blade,c);
 // Convert each existing prop's authored local axes into a common blade frame.
 for(const e of props){
  const flat=e.halfSize.y<.03,sign=e.name.endsWith('5')?-1:1;
  const y=flat?V(-.5,0,sign*.8660254):V(0,1,0),z=flat?V(0,1,0):V(0,0,1);
  e.frame=Q().setFromRotationMatrix(new T.Matrix4().makeBasis(V().crossVectors(y,z),y,z)).invert();
 }
 const panel=document.createElement('canvas');panel.width=PANEL_W;panel.height=PANEL_H;
 const ctx=panel.getContext('2d'),tex=new T.CanvasTexture(panel);tex.colorSpace=T.SRGBColorSpace;
 const board=new T.Mesh(new T.PlaneGeometry(1.32,.70125),new T.MeshBasicMaterial({map:tex,toneMapped:false}));
 board.position.set(-1.60,1.41,-1.64);board.rotation.y=.48;scene.add(board);
 const hitMenu=createMenuRay(board);
 const hovered=[-1,-1];
 const modeButtons=Array.from(buttons.querySelectorAll('button'));
 let pressed=-1,pressUntil=0;
 function menuTone(confirm){
  if(!audio||audio.state!=='running')return;
  const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime;
  osc.type='sine';
  osc.frequency.setValueAtTime(confirm?660:420,t);
  if(confirm)osc.frequency.exponentialRampToValueAtTime(950,t+.065);
  gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime(confirm?.045:.017,t+.009);
  gain.gain.exponentialRampToValueAtTime(.0001,t+(confirm?.12:.07));
  osc.connect(gain).connect(audio.destination);osc.start(t);osc.stop(t+(confirm?.13:.08));
 }
 function updateMenuPointers(){
  if(pressed>=0&&performance.now()>=pressUntil)pressed=-1;
  for(let i=0;i<holders.length;i++){
   const h=holders[i],hit=vr()&&h.input?hitMenu(h.target):null;
   const next=hit?.index??-1;
   if(next!==hovered[i]&&next>=0){menuPulse(h.input,.075,18);menuTone(false)}
   hovered[i]=next;
   if(hit)h.menuPointer.update(hit.distance,next,next>=0&&pressed===next);
   else h.menuPointer.hide();
  }
 }

 function draw(){
  const info=playing?(c.done?c.note:!c.live&&!hasBat()?'Grab a paddle':!c.live&&c.delay<=0&&!c.server?(vr()?'Trigger to toss':'Click to serve'):c.note):'Choose a mode';
  const active=playing?(c.practice?2:0):-1;
  const key=JSON.stringify([info,playing,c.score,c.rally,c.best,c.practice,c.server,c.done,hovered,pressed,active]);
  if(last===key)return;
  last=key;
  renderPanel(ctx,{playing,practice:c.practice,score:c.score,server:c.server,done:c.done,rally:c.rally,best:c.best,info,hovered,pressed,active});
  for(const i of [0,2])modeButtons[i].setAttribute('aria-pressed',String(i===active));
  tex.needsUpdate=true;
  if(playing)status.textContent=(c.practice?'Practice':'You '+c.score[0]+' - '+c.score[1]+' Sphinx')+'  |  '+info+'  |  Rally '+c.rally+' / Best '+c.best;
  else status.textContent='Ready | Choose a game or explore'
 }
 const hasBat=()=>vr()?!!(holders[0].held?.frame||holders[1].held?.frame):!!desktop.held?.frame;
 function mode(i){
  unlock();playing=i!==3;serve=autoServe=false;stroke=1;
  c.start(i===2||i===1&&c.practice);
  for(const e of balls){
   if(e.owner)release(e.owner);e.wrapper.visible=!playing;e.body.setEnabled(!playing);e.inactive=playing
  }
  if(playing){
   seat();
   if(!vr()&&desktop.held?.frame)desktop.held.body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased,true);
   if(!vr()&&!desktop.held?.frame){release(desktop);take(desktop,props.find(e=>!e.owner&&e.name.endsWith('5'))||props.find(e=>!e.owner),'desktop',true)}
  }else if(desktop.held?.frame)release(desktop);
  document.body.classList.toggle('playing',playing);draw()
 }
 modeButtons.forEach((b,i)=>{b.disabled=false;b.onclick=()=>{unlock();pressMenu(i,null)}});
 const q=Q(),p=V();
 function pressMenu(i,h){
  pressed=i;pressUntil=performance.now()+220;
  menuPulse(h?.input,.28,48);menuTone(true);mode(i);
 }
 function select(h){
  unlock();
  const hit=hitMenu(h.target);
  if(hit){
   if(hit.index>=0){pressMenu(hit.index,h);return true}
   // The board itself consumes a trigger; avoid accidentally serving or
   // grabbing a prop through a non-interactive part of the menu.
   return true
  }
  if(playing&&!c.live&&!c.server&&hasBat()&&c.delay<=0){serve=true;return true}
  return false
 }
 const gripQ=Q().setFromRotationMatrix(new T.Matrix4().makeBasis(V(0,-1,0),V(0,0,-1),V(1,0,0)));
 const pos=V(),ori=Q(),face=Q(),axis=V(0,1,0),tilt=Q(),right=V(1,0,0);
 const samples=[0,1].map(()=>({p:V(),q:Q(),start:V(),rot:Q(),e:null}));
 function pose(h,e){
  if(h===desktop){
   const z=Z+L+.34-(stroke<.19?.32*Math.sin(Math.PI*stroke/.38):stroke<.44?.32*Math.cos((stroke-.19)*Math.PI*2):0);
   const serving=autoServe&&c.live&&c.phase==='toss';
   pos.set(serving?c.b.p.x:X+mouseX,serving?1.2:mouseY,z);
   face.setFromAxisAngle(axis,serving?0:mouseX*.32).multiply(tilt.setFromAxisAngle(right,c.phase==='toss'&&!c.server?-.29:.18));
  }else{
   face.copy(h.rotation).multiply(gripQ);
   pos.set(0,.12,0).applyQuaternion(face).add(h.position)
  }
  ori.copy(face).multiply(e.frame);
  p.set(0,-.039,0).applyQuaternion(face).add(pos);
  h.offset.copy(p).sub(h.position).applyQuaternion(q.copy(h.rotation).invert());
  h.relRot.copy(q).multiply(ori)
 }
 function held(h){
  if(!h.held?.frame||h===desktop&&!playing)return false;
  
  pose(h,h.held);
  const body=h.held.body;
  body.setNextKinematicTranslation(p);body.setNextKinematicRotation(ori);return true
 }
 function cursor(e){
  mouseX=clamp((e.clientX/innerWidth-.5)*2.12,-1.06,1.06);
  mouseY=clamp(1.64-e.clientY/innerHeight*1.02,.88,1.62)
 }
 function click(e){
  if(!playing||vr()||!desktop.held?.frame)return false;
  cursor(e);if(!c.live&&!c.server&&c.delay<=0){serve=autoServe=true;stroke=1}
  else if(!autoServe&&stroke>.33)stroke=0;return true
 }
 function update(seconds){
  if(playing){
   stroke+=seconds;
   if(autoServe&&c.live&&c.phase==='toss')stroke=Math.max(0,c.age-.23);
   if(autoServe&&!serve&&(!c.live||c.phase!=='toss'))autoServe=false;acc=Math.min(acc+seconds,.06);
   const steps=Math.floor(acc/dt);
   for(let i=0;i<2;i++){
    const h=vr()?holders[i]:i?null:desktop,s=samples[i],b=c.hands[i];
    if(!h?.held?.frame){b.active=false;s.e=null;continue}
    pose(h,h.held);s.p.copy(pos);s.q.copy(face);
    if(s.e!==h.held||s.p.distanceTo(b.p)>.28||!b.active){b.active=false;move(b,s.p,s.q)}
    s.e=h.held;s.start.copy(b.p);s.rot.copy(b.q)
   }
   for(let k=1;k<=steps;k++){
    for(let i=0;i<2;i++){
     const s=samples[i];if(!s.e)continue;
     if(autoServe&&!vr()&&c.live&&c.phase==='toss'){
      stroke=Math.max(0,c.age-.23);pose(desktop,s.e);move(c.hands[i],pos,face);continue
     }
     move(c.hands[i],p.lerpVectors(s.start,s.p,k/steps),q.slerpQuaternions(s.rot,s.q,k/steps))
    }
    if(!c.live&&!c.done){
     if(hasBat())c.delay-=dt;
     if(c.delay<=0&&hasBat()&&(c.server||serve)){
      const h=c.hands[0].active?c.hands[0]:c.hands[1];
      c.toss(vr()?h.p.x:X+mouseX);serve=false
     }
    }
    c.step();acc-=dt
   }
  }else{c.clock+=seconds;c.swing()}
  updateMenuPointers();draw()
  matchBall.visible=c.visible;matchBall.position.copy(c.b.p);
  shadow.visible=c.visible&&Math.abs(c.b.p.x-X)<.76&&Math.abs(c.b.p.z-Z)<L&&c.b.p.y>Y;
  shadow.position.set(c.b.p.x,Y+.002,c.b.p.z);
  animate(seconds);watch(seconds)
 }
 draw();return {select,update,held,click,cursor,get playing(){return playing}}
}
