import {spectator} from './spectator.js';
import * as T from 'three';
import {V,Q,X,Y,Z,L,R,dt,clamp,impact} from './flight.js';
import {Court,move} from './court-v4.js';
import {rival} from './rival-v4.js';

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
 const panel=document.createElement('canvas');panel.width=1024;panel.height=544;
 const ctx=panel.getContext('2d'),tex=new T.CanvasTexture(panel);tex.colorSpace=T.SRGBColorSpace;
 const board=new T.Mesh(new T.PlaneGeometry(1.32,.70125),new T.MeshBasicMaterial({map:tex,toneMapped:false}));
 board.position.set(-1.60,1.41,-1.64);board.rotation.y=.48;scene.add(board);
 const labels=['Start Match','Restart Match','Practice Mode','Leave'];
 const widths=[235,266,273,145],xs=[30,280,561,849];
 function draw(){
  const info=playing?(c.done?c.note:!c.live&&!hasBat()?'Grab a paddle':!c.live&&c.delay<=0&&!c.server?(vr()?'Trigger to toss':'Click to serve'):c.note):'Choose a mode';
  if(last===info&&draw.a===c.score[0]&&draw.b===c.score[1]&&draw.count===c.rally&&draw.mode===c.practice&&draw.server===c.server)return;
  last=info;draw.a=c.score[0];draw.b=c.score[1];draw.count=c.rally;draw.mode=c.practice;draw.server=c.server;
  ctx.fillStyle='#0b2035';ctx.fillRect(0,0,1024,544);
  const print=(s,x,y,size,col='#ffffff')=>{ctx.fillStyle=col;ctx.font='bold '+size+'px system-ui';ctx.fillText(s,x,y)};
  ctx.textAlign='left';print(c.practice?'PRACTICE':'SPHINX V5   /   SINGLES',36,61,33,'#8edfff');
  ctx.textAlign='right';print(info,988,61,34,'#ffbc76');
  ctx.textAlign='center';
  for(let i=0;i<2;i++){
   const x=i?754:270;
   print((i?'SPHINX':'YOU')+(playing&&c.server===i&&!c.done?'   |   SERVE':''),x,138,36,'#9ee9de');
   print(c.practice?'-':c.score[i],x,284,143)
  }
  ctx.fillStyle='#29455c';ctx.fillRect(511,109,2,182);ctx.fillRect(36,319,952,2);
  print(playing?'Rally   '+c.rally+'         Longest   '+c.best:'Trigger to select     /     Hold grip for paddle',512,387,playing?42:36);
  labels.forEach((s,i)=>{
   ctx.fillStyle=i===0?'#ffab55':'#224661';ctx.beginPath();ctx.roundRect(xs[i],428,widths[i],87,20);ctx.fill();
   print(s,xs[i]+widths[i]/2,483,32,i===0?'#10263d':'white')
  });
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
 buttons.querySelectorAll('button').forEach((b,i)=>{b.disabled=false;b.onclick=()=>mode(i)});
 const pointer=new T.Raycaster(),q=Q(),p=V();
 function select(h){
  unlock();pointer.set(h.target.getWorldPosition(p),V(0,0,-1).applyQuaternion(h.target.getWorldQuaternion(q)));
  const hit=pointer.intersectObject(board)[0];
  if(hit&&hit.distance<5){
   const x=hit.uv.x*1024,y=(1-hit.uv.y)*544;
   const i=xs.findIndex((a,j)=>x>=a&&x<a+widths[j]);
   if(i>=0&&y>=428&&y<=515){mode(i);return true}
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
   draw()
  }else{c.clock+=seconds;c.swing()}
  matchBall.visible=c.visible;matchBall.position.copy(c.b.p);
  shadow.visible=c.visible&&Math.abs(c.b.p.x-X)<.76&&Math.abs(c.b.p.z-Z)<L&&c.b.p.y>Y;
  shadow.position.set(c.b.p.x,Y+.002,c.b.p.z);
  animate(seconds);watch(seconds)
 }
 draw();return {select,update,held,click,cursor,get playing(){return playing}}
}
