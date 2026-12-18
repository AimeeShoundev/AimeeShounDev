import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {SpiderScan as RoomScan} from './spider-scan.js';
import {ScanSound} from './scan-hud.js';
import {PreviewRoom} from './preview-room.js';
import {SurfaceField} from './surface-field.js';
import {SwarmRenderer,clips} from './swarm-renderer.js';
import {Hands,makePistol,makeSpray} from './weapons.js';
import {Infestation,RULES} from './infestation.js';

const $=id=>document.getElementById(id), status=t=>$('status').textContent=t;
const canvas=$('game'),scene=new T.Scene(),camera=new T.PerspectiveCamera(69,1,.018,60);
const sound=new ScanSound(),load=new GLTFLoader(),models={};
let batch,hands,game,session,scan,practice,field,renderer,shadow;
let endless=true,soundOn=true,gun=true,debug=false,active=false,clicked=false,recenter=false;
let last,now=0,dt=0,nextShot=0,nextHiss=0;
const hero={alive:true,q:new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),2.27),
  pos:new T.Vector3(),normal:new T.Vector3(0,1,0),anim:'Idle',elapsed:0,size:1};
const pointer=new T.Vector2(),ray=new T.Raycaster(),heroView=[hero];
const hemi=new T.HemisphereLight(0xf7ffff,0xb5c0cd,1.76),key=new T.DirectionalLight(0xfff6e6,1.62);
key.position.set(2,4,2);scene.add(hemi,key);
const narrow=matchMedia('(max-width:780px),(max-aspect-ratio:1/1)');
function resize(){
  if(!renderer||session||renderer.xr.isPresenting)return;
  const ratio=innerWidth/innerHeight;
  camera.aspect=ratio;camera.fov=practice?69:36;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
  if(practice)return;
  const small=narrow.matches;
  camera.position.set(0,2.63,2.64);camera.lookAt(0,.35,0);
  const height=2*camera.position.distanceTo(new T.Vector3(0,.35,0))*Math.tan(Math.PI/10);
  hero.size=height*(small?Math.min(ratio*.238,.146):Math.min(ratio*.232,.335));
  const dx=height*ratio*(small?.25:.19),dy=height*(small?.23:.01);
  hero.pos.set(dx,dy*.752+.35-hero.size*.35,-dy*.654);
  if(shadow){shadow.position.copy(hero.pos);shadow.scale.setScalar(hero.size*2.25);}
}
function hud(mode){
  document.body.className=mode;
  $('menu').hidden=$('art').hidden=!!mode;
  $('practice').hidden=mode!=='play';
  if(shadow)shadow.visible=!mode;
}
function menu(){
  if(practice){practice.dispose();field.dispose();practice=field=null;}
  if(scan){scan.dispose();scan=null;}
  hands.clear();game.reset(endless);
  active=clicked=recenter=false;mist.visible=false;
  hud('');resize();last=undefined;status('');
  $('enter').disabled=$('demo').disabled=false;
}
function mode(value){
  endless=value;
  $('endless').setAttribute('aria-pressed',value);
  $('survival').setAttribute('aria-pressed',!value);
  $('modeinfo').textContent=value?'No time limit. Health refills when it runs out.':'No time limit. Survive on one health bar.';
}
$('endless').onclick=()=>mode(true);$('survival').onclick=()=>mode(false);
$('audio').onclick=()=>{
  soundOn=!soundOn;sound.arm(soundOn);sound.ping(500);
  $('audio').setAttribute('aria-pressed',soundOn);
  $('audio').querySelector('span').textContent=soundOn?'Sound on':'Sound off';
};
$('level').onclick=()=>hands?.setPitch(0);

// Short noise envelopes for shots and a softer, repeating spray hiss.
function noise(duration,frequency,volume){
  const c=sound.ctx;if(!sound.on||c?.state!=='running')return;
  if(!sound.buffer){
    sound.buffer=c.createBuffer(1,Math.ceil(c.sampleRate*.3),c.sampleRate);
    const a=sound.buffer.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
  }
  const src=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain();
  src.buffer=sound.buffer;filter.type='bandpass';filter.frequency.value=frequency;
  const t=c.currentTime;gain.gain.setValueAtTime(volume,t);gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
  src.connect(filter).connect(gain).connect(c.destination);src.start(t);src.stop(t+duration);
}
function bite(){
  sound.ping(108,0,.06);
  for(const input of session?.inputSources||[]){
    try{input.gamepad?.hapticActuators?.[0]?.pulse(.43,75)?.catch(()=>{});}catch{}
  }
}
const mist=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({
  size:.022,color:0xa6ffcb,transparent:true,opacity:.54,depthWrite:false}));
const motes=new T.BufferAttribute(new Float32Array(3*128),3);
mist.geometry.setAttribute('position',motes);mist.frustumCulled=false;mist.visible=false;scene.add(mist);
const front=new T.Vector3(0,0,-1),look=new T.Vector3();
function fire(pos,dir,bullet,using){
  const d=game.fire(pos,dir,bullet,using,dt);
  if(!using)return d;
  if(bullet)noise(.17,410,.62);
  else{
    if(now>nextHiss){nextHiss=now+.067;noise(.26,4500,.045);}
    mist.position.copy(pos);mist.quaternion.setFromUnitVectors(front,dir);mist.visible=true;
    for(let i=0;i<motes.count;i++){
      const z=(now*4.9+i*.447)%Math.max(.03,d),angle=i*2.4;
      const r=(.013+z*.133)*Math.sqrt((i*37%129)/129);
      motes.setXYZ(i,r*Math.cos(angle),r*Math.sin(angle),-z);
    }
    motes.needsUpdate=true;
  }
  return d;
}
function weapon(isGun){
  gun=isGun;
  $('gun').setAttribute('aria-pressed',gun);$('spray').setAttribute('aria-pressed',!gun);
}
$('gun').onclick=()=>weapon(true);$('spray').onclick=()=>weapon(false);
$('check').onclick=()=>{
  debug=!debug;field.show(debug?'debug':'play');
  $('check').setAttribute('aria-pressed',debug);
};
function restart(){game.reset(endless);nextShot=0;active=clicked=false;}
$('reset').onclick=restart;$('exit').onclick=menu;
$('demo').onclick=()=>{
  if(session||practice)return;
  sound.arm(soundOn);hud('play');restart();weapon(true);
  practice=new PreviewRoom(scene,canvas);
  field=new SurfaceField(scene);field.show('play');debug=false;$('check').setAttribute('aria-pressed',false);
  resize();
};
function move(e){pointer.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);}
canvas.addEventListener('pointermove',move);
canvas.addEventListener('pointerdown',e=>{
  if(!practice||e.button!==0)return;
  move(e);active=clicked=true;canvas.setPointerCapture(e.pointerId);
});
canvas.oncontextmenu=e=>e.preventDefault();
window.addEventListener('pointerup',e=>{if(e.button===0)active=false;});
window.addEventListener('pointercancel',()=>{active=clicked=false;});
window.addEventListener('blur',()=>{active=clicked=false;});
window.addEventListener('keydown',e=>{
  if(!practice||e.repeat)return;
  if(e.code==='Escape')menu();
  if(e.code==='Digit1'||e.code==='Digit2')weapon(e.code==='Digit1');
});
function desktop(ms){
  practice.pose(camera,ms);camera.updateMatrixWorld(true);
  field.sync(practice.frame,null);
  game.tick(dt,camera.position,field.targets());
  if((active||clicked)&&!game.over&&(!gun||now>=nextShot)){
    ray.setFromCamera(pointer,camera);
    fire(ray.ray.origin,ray.ray.direction,gun,true);if(gun)nextShot=now+.17;
  }
  clicked=false;batch.draw(game.spiders,camera.position,camera.getWorldDirection(look));
  const score='Alive '+game.live+'   ·   Kills '+game.kills+'   ·   HP '+game.health;
  if($('score').textContent!==score)$('score').textContent=score;
  $('over').hidden=!game.over;
  if(game.over)$('over').textContent='Game over · '+game.kills+' kills';
}
$('enter').onclick=async()=>{
  if(session||practice)return;
  if(!window.isSecureContext){status('Use an HTTPS link in Quest Browser to enter mixed reality.');return;}
  if(!navigator.xr?.requestSession){status('Open this link in Quest Browser for mixed reality.');return;}
  $('enter').disabled=$('demo').disabled=true;sound.arm(soundOn);status('Waiting for room access…');
  let xr=null;
  try{
    // Keep the same required features, reference space and frame order as GraffitiMR.
    xr=await navigator.xr.requestSession('immersive-ar',{
      requiredFeatures:['local-floor','plane-detection'],
      optionalFeatures:['mesh-detection']
    });
    session=xr;
    hud('xr');restart();batch.draw([],camera.position);
    scene.background=null;renderer.setClearColor(0,0);
    xr.addEventListener('end',()=>queueMicrotask(()=>{
      if(session!==xr)return;
      const noRoom=scan?.phase==='ready' && !scan.field.planes && !scan.field.meshes;
      const setupFailed=scan?.phase==='failed';
      session=null;menu();
      if(noRoom)status('No room surfaces were available at exit. Check spatial access or try Quest Space Setup.');
      if(setupFailed)status('Open Space Setup on your Quest, then retry with the setup box unchecked.');
    }),{once:true});
    renderer.xr.setReferenceSpaceType('local-floor');
    await renderer.xr.setSession(xr);
    if(session!==xr)return;
    const ref=renderer.xr.getReferenceSpace();
    if(!ref)throw new Error('No local floor reference space');
    scan=new RoomScan({scene,session:xr,ref,sound,dots:true,
      notify:status,onLock:()=>hands.pause(),
      onLeave:()=>xr.end().catch(()=>status('Exit MR from the Quest menu.')),
      onReady:(head,rot)=>hands.place(head,rot),
      onReset:()=>{game.relocalize();recenter=true;hands.pause();}});
    for(const event of ['selectstart','selectend','squeezestart','squeezeend']){
      xr.addEventListener(event,e=>{
        if(!scan || session!==xr)return;
        if(!scan.ready){
          if(event==='selectstart')scan.press();
          if(event==='squeezestart')scan.grip();
        }else hands.input(event,e.inputSource);
      });
    }
    if($('setup').checked)void scan.requestFreshRoom();
  }catch(err){
    if(xr)try{await xr.end();}catch{}
    if(session===xr || !session){session=null;menu();}
    const how=err.name==='NotSupportedError'?'Use Quest Browser with plane detection on HTTPS.':
      'Allow spatial access and check Quest Space Setup.';
    status('Could not start MR ('+err.name+'). '+how);
  }
};
function immersive(ms,frame){
  if(!scan||!frame)return;
  let pose=null;
  try{pose=frame.getViewerPose(scan.ref);}catch{}
  const eye=renderer.xr.getCamera().cameras[0];
  const pixels=eye?.viewport?.w && pose?.views[0] ?
    eye.viewport.w*pose.views[0].projectionMatrix[5]*.5 : 900;
  scan.tick(ms,frame,pose,pixels);
  if(!scan.ready){
    hands.pause();batch.draw([],scan.head);return;
  }
  if(recenter){hands.place(scan.head,scan.rot);recenter=false;}
  // Query the same active meshes and planes used by the scan and diagnostics.
  // Keep the stand available during a delay in room access. Never substitute
  // the desktop room or allow a shot against an old pose.
  const surfaces=scan.field.targets();
  // During play, use labelled furniture as a depth mask. A duplicate
  // whole-room mesh should never hide the entire swarm or the tool stand.
  if(!scan.debug)for(const obj of surfaces)if(obj.userData.kind===2){
    obj.material=scan.field.mask;obj.renderOrder=-50;
  }
  game.tick(dt,scan.head,surfaces);
  const playable=game.room.pools.length>0;
  if(!playable && surfaces.length && !scan.debug){
    scan.report({label:'ROOM',title:'Waiting for a larger surface',
      detail:'A / X to inspect the room boundaries.'},now);
  }
  hands.update(now,frame,scan,fire,()=>{if(game.over)restart();},game.over,playable);
  batch.draw(playable?game.spiders:[],scan.head,look.copy(front).applyQuaternion(scan.rot));
  if(game.over && playable && !scan.debug)
    scan.report({title:'Game over',label:'SURVIVAL',detail:game.kills+' kills   •   B or Y to restart'},now);
}
function loop(ms,frame){
  dt=Math.max(0,Math.min(.075,(ms-(last??ms))/1000));last=ms;now+=dt;
  mist.visible=false;
  if(session)immersive(ms,frame);
  else if(practice)desktop(ms);
  else{
    hero.elapsed=now;batch.draw(heroView,hero.pos);
  }
  renderer.render(scene,camera);
}
async function start(){
  renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
  renderer.setClearColor(0,0);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local-floor');
  renderer.outputColorSpace=T.SRGBColorSpace;
  addEventListener('resize',resize);resize();
  await Promise.all([...clips,'Distance','gun'].map(async k=>{
    models[k]=await load.loadAsync('./assets/'+(k==='gun'?'':'Spider_')+k+'.glb?v=11');
  }));
  batch=new SwarmRenderer(scene,models,RULES.capacity);
  hands=new Hands(scene,makePistol(models.gun),makeSpray(),$('pitch'),$('reading'));
  game=new Infestation(batch,bite);
  shadow=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    transparent:true,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 v;void main(){vec2 p=v-.5;gl_FragColor=vec4(.025,.066,.047,.49*exp(-dot(p,p)*24.));}'}));
  shadow.rotation.x=-Math.PI/2;scene.add(shadow);
  menu();renderer.setAnimationLoop(loop);
}
start().catch(e=>{console.error(e);status('Loading failed. Serve the complete folder over HTTPS. '+e.message);});
