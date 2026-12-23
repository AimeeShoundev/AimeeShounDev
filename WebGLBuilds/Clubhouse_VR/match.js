import * as T from 'three';
import {V,Q,X,Y,Z,L,R,dt,clamp,impact} from './flight.js';
import {Court,move} from './court.js';
import {rival} from './rival.js?v=no-head-nod-3';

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
 const animate=rival(scene,model,blade,c);
 // Convert each existing prop's authored local axes into a common blade frame.
 for(const e of props){
  const flat=e.halfSize.y<.03,sign=e.name.endsWith('5')?-1:1;
  const y=flat?V(-.5,0,sign*.8660254):V(0,1,0),z=flat?V(0,1,0):V(0,0,1);
  e.frame=Q().setFromRotationMatrix(new T.Matrix4().makeBasis(V().crossVectors(y,z),y,z)).invert();
 }
 const panel=document.createElement('canvas');panel.width=1024;panel.height=768;
 const ctx=panel.getContext('2d'),tex=new T.CanvasTexture(panel);tex.colorSpace=T.SRGBColorSpace;
 const board=new T.Mesh(new T.PlaneGeometry(1.48,1.11),new T.MeshBasicMaterial({map:tex,toneMapped:false,transparent:true,side:T.DoubleSide,depthWrite:false}));
 // Keep the menu left of the table, away from the doorway exit control.
 board.position.set(-1.72,1.58,-1.32);board.rotation.y=.48;scene.add(board);
 const sprites={};
 const names=['logo_ping_pong_practice','panel_background_blank','scoreboard_you_vs_rival','stats_rally_longest'];
 const buttonsDef=[
  {id:'practice',text:'PRACTICE',x:48,y:230,w:302,h:102,mode:2},
  {id:'rally',text:'RALLY',x:361,y:230,w:302,h:102,mode:2},
  {id:'match',text:'MATCH',x:674,y:230,w:302,h:102,mode:0},
  {id:'start_match',text:'Start Match',x:48,y:620,w:362,h:104,mode:0},
  {id:'restart',text:'Restart',x:422,y:620,w:250,h:104,mode:1},
  {id:'practice_mode',text:'Practice Mode',x:682,y:620,w:294,h:104,mode:2}
 ];
 for(const id of ['practice','rally','match','start_match','restart','practice_mode'])for(const state of ['default','hover','pressed','selected'])names.push(id+'_'+state);
 let readyImages=0,hoverId='',pressedId='',pressedUntil=0,activeTab='practice';
 for(const id of names){const img=new Image();sprites[id]=img;img.onload=()=>{readyImages++;draw(true)};img.onerror=()=>{readyImages++;draw(true)};img.src='./menu_assets/'+id+'.png'}
 function sprite(id,x,y,w,h){const img=sprites[id];if(img?.complete&&img.naturalWidth)ctx.drawImage(img,x,y,w,h)}
 function pickButton(x,y){return buttonsDef.find(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h)||null}
 function print(s,x,y,size,col='#fff'){ctx.fillStyle=col;ctx.font='800 '+size+'px system-ui';ctx.textAlign='center';ctx.fillText(String(s),x,y)}
 let lastUI='';
 function draw(force=false){
  const info=playing?(c.done?c.note:!c.live&&!hasBat()?'Grab a paddle':!c.live&&c.delay<=0&&!c.server?(vr()?'Trigger to auto-serve':'Click to auto-serve'):c.note):'Choose a mode';
  const sig=[info,c.score[0],c.score[1],c.rally,c.best,c.practice,c.server,c.done,playing,activeTab,hoverId,pressedId,readyImages].join('|');
  if(!force&&lastUI===sig)return;lastUI=sig;
  ctx.clearRect(0,0,1024,768);
  // Backup blue panel while image loads.
  ctx.fillStyle='#07294b';ctx.beginPath();ctx.roundRect(14,76,996,674,38);ctx.fill();
  sprite('panel_background_blank',14,76,996,674);
  sprite('logo_ping_pong_practice',276,0,472,244);
  sprite('scoreboard_you_vs_rival',48,365,928,156);
  sprite('stats_rally_longest',48,525,928,88);
  // Clear numerical areas within the underlying scoreboard art, then draw current live values.
  ctx.fillStyle='#082b50';ctx.fillRect(242,445,85,45);ctx.fillRect(743,445,85,45);
  print(c.practice?'-':c.score[0],284,481,46,'#fff');
  print(c.practice?'-':c.score[1],788,481,46,'#fff');
  // Rally totals are dynamic and never remain stuck on the reference screenshot values.
  ctx.fillStyle='#07365f';ctx.beginPath();ctx.roundRect(356,550,90,52,15);ctx.fill();ctx.beginPath();ctx.roundRect(836,550,90,52,15);ctx.fill();
  print(c.rally,401,590,43,'#ffdc31');print(c.best,881,590,43,'#ffdc31');
  for(const b of buttonsDef){
   const selected=b.id===activeTab&&['practice','rally','match'].includes(b.id);
   const state=pressedId===b.id?'pressed':hoverId===b.id?'hover':selected?'selected':'default';
   sprite(b.id+'_'+state,b.x,b.y,b.w,b.h);
  }
  ctx.textAlign='right';ctx.fillStyle='#7dd9ff';ctx.font='700 16px system-ui';ctx.fillText('MENU UPDATE 2',965,742);
  // Gameplay and interaction instruction line.
  ctx.font='600 23px system-ui';ctx.fillStyle='#9deaff';ctx.textAlign='center';ctx.fillText(info,512,351,870);
  tex.needsUpdate=true;
  status.textContent=playing?(c.practice?'Practice':'You '+c.score[0]+' - '+c.score[1]+' Rival')+' | '+info+' | Rally '+c.rally+' / Best '+c.best:'Ready | Choose a game or explore';
 }
 function activate(b){
  if(!b)return false;
  if(['practice','rally','match'].includes(b.id))activeTab=b.id;
  else if(b.id==='practice_mode')activeTab='practice';
  else if(b.id==='start_match')activeTab='match';
  mode(b.mode);pressedId=b.id;pressedUntil=performance.now()+140;draw(true);return true;
 }
 const pointRay=new T.Raycaster();
 function boardHit(origin,direction){pointRay.set(origin,direction);const hit=pointRay.intersectObject(board)[0];if(!hit||hit.distance>=5)return null;return pickButton(hit.uv.x*1024,(1-hit.uv.y)*768)}
 function controllerHover(){
  if(!vr())return;
  let candidate=null;
  for(const h of holders){if(!h.input)continue;const origin=h.target.getWorldPosition(V()),direction=V(0,0,-1).applyQuaternion(h.target.getWorldQuaternion(Q()));const b=boardHit(origin,direction);if(b){candidate=b;break}}
  const next=candidate?.id||'';if(next!==hoverId){if(candidate)holders.find(h=>h.input)?.input?.gamepad?.hapticActuators?.[0]?.pulse?.(.12,17);hoverId=next;pressedId='';draw(true)}
 }
 // Desktop mouse selection of the in-world menu, independent of the top-left HTML controls.
 const mouseRay=new T.Raycaster(),mouseNdc=new T.Vector2();
 function mouseButton(event){
  if(vr())return null;
  mouseNdc.set(event.clientX/window.innerWidth*2-1,1-event.clientY/window.innerHeight*2);
  mouseRay.setFromCamera(mouseNdc,renderer.xr.isPresenting?renderer.xr.getCamera():desktopCamera());
  const hit=mouseRay.intersectObject(board)[0];if(!hit||hit.distance>8)return null;
  return pickButton(hit.uv.x*1024,(1-hit.uv.y)*768);
 }
 function desktopCamera(){return scene.userData.clubhouseCamera||scene.getObjectByName('ClubhouseCamera')||renderer.xr.getCamera()}
 window.addEventListener('pointermove',e=>{if(vr())return;const b=mouseButton(e);const next=b?.id||'';if(next!==hoverId){hoverId=next;draw(true)}});
 window.addEventListener('pointerdown',e=>{if(vr())return;const b=mouseButton(e);if(b){activate(b);e.preventDefault();e.stopImmediatePropagation()}},true);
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
 buttons.querySelectorAll('button').forEach((b,i)=>{b.disabled=false;b.onclick=()=>{activeTab=i===2?'practice':'match';mode(i)}});
 const q=Q(),p=V();
 function select(h){
  unlock();const origin=h.target.getWorldPosition(V()),direction=V(0,0,-1).applyQuaternion(h.target.getWorldQuaternion(Q()));
  const b=boardHit(origin,direction);if(b){activate(b);return true}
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
 function automaticPlayerServe(x){
  // One-click/trigger serve: bounce on the player's half, clear the net,
  // then land on the rival's half for the AI to return.
  c.toss(x);c.hit(0);
  c.b.p.set(clamp(x,X-.35,X+.35),Y+.27,Z+1.07);
  c.b.v.set((X-c.b.p.x)*.65,-.42,-3.8);c.b.w.set(0,0,0);
  c.timer=.12;c.lock=0;autoServe=false;stroke=1;
 }
 function update(seconds){
  if(pressedId&&performance.now()>=pressedUntil){pressedId='';draw(true)}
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
      if(c.server===0)automaticPlayerServe(vr()?h.p.x:X+mouseX);else c.toss(vr()?h.p.x:X+mouseX);serve=false
     }
    }
    c.step();acc-=dt
   }
   draw()
  }else{c.clock+=seconds;c.swing()}
  matchBall.visible=c.visible;matchBall.position.copy(c.b.p);
  shadow.visible=c.visible&&Math.abs(c.b.p.x-X)<.76&&Math.abs(c.b.p.z-Z)<L&&c.b.p.y>Y;
  shadow.position.set(c.b.p.x,Y+.002,c.b.p.z);
  controllerHover();animate(seconds)
 }
 draw();return {select,update,held,click,cursor,get playing(){return playing}}
}
