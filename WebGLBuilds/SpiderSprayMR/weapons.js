import * as T from 'three';

// The supplied pistol points down its own -X axis. Use a known handle pivot
// and strip the tiny import rotation before rotating the barrel onto -Z.
const HANDLE = new T.Vector3(2.04,-1.02,.04626);
const TIP = new T.Vector3(-3.70856,1.34231,.04626);
const UNIT = .25/7.35458;
const FORWARD = new T.Vector3(0,0,-1);
const X = new T.Vector3(1,0,0);
const PITCH_KEY='spider-aim-pitch';
const rotation=new T.Quaternion(),local=new T.Vector3();
const flat=color=>new T.MeshBasicMaterial({color});
const enamel=(color,metalness=.12,roughness=.4)=>new T.MeshStandardMaterial({color,metalness,roughness});
function part(root,geometry,material,x,y,z){
  const mesh=new T.Mesh(geometry,material);
  mesh.position.set(x,y,z);root.add(mesh);return mesh;
}

export function makePistol(loaded){
  const root=new T.Group(), shell=loaded.scene.getObjectByName('Pistol1_C_1');
  if(!shell) throw Error('The original pistol model is missing');
  shell.scale.setScalar(UNIT);shell.rotation.set(0,-Math.PI/2,0);
  shell.position.copy(HANDLE).multiplyScalar(-UNIT).applyQuaternion(shell.quaternion);
  root.add(shell);
  const muzzle=TIP.clone().sub(HANDLE).multiplyScalar(UNIT).applyQuaternion(shell.quaternion);
  // A slim sight line and a pair of back dots make level readable in passthrough.
  const white=flat(0xf5ffe2),metal=enamel(0x203034);
  for(const x of [-.008,.008]){
    part(root,new T.BoxGeometry(.005,.011,.008),metal,x,.106,.011);
    part(root,new T.BoxGeometry(.0026,.0026,.002),white,x,.109,.015);
  }
  part(root,new T.BoxGeometry(.004,.012,.009),metal,0,.104,-.174);
  part(root,new T.BoxGeometry(.003,.003,.003),white,0,.109,-.17);
  return {name:'gun',root,muzzle,model:shell};
}

export function makeSpray(){
  const root=new T.Group(), steel=enamel(0xd1dbe0,.56,.3), ink=enamel(0x101820), mint=enamel(0x37d886);
  function cylinder(r1,r2,height,y,mat){
    return part(root,new T.CylinderGeometry(r1,r2,height,28),mat,0,y,0);
  }
  cylinder(.037,.037,.169,0,mint);
  cylinder(.0377,.0377,.074,-.015,ink);
  for(const y of [-.085,.085])cylinder(.038,.038,.007,y,steel);
  for(const y of [-.065,.04])cylinder(.0374,.0374,.003,y,ink);
  cylinder(.02,.037,.018,.097,steel);
  cylinder(.02,.02,.009,.108,ink);
  part(root,new T.BoxGeometry(.025,.021,.035),ink,0,.121,-.004);
  part(root,new T.CylinderGeometry(.005,.005,.007,16),steel,0,.122,-.024).rotation.x=Math.PI/2;
  for(const sign of [-1,1]){
    part(root,new T.BoxGeometry(.006,.047,.003),mint,0,-.015,.038).rotation.z=sign*.69;
  }
  return {name:'spray',root,muzzle:new T.Vector3(0,.122,-.028)};
}

export function aimTool(tool,grip,aim,pitchDegrees){
  // Both spaces are read from the same XRFrame and local-floor reference.
  // Grip controls position only. The calibrated pointing ray sets all three axes.
  tool.root.position.copy(grip.position);
  tool.root.quaternion.copy(aim.orientation).multiply(rotation.setFromAxisAngle(X,pitchDegrees*Math.PI/180));
}
export function barrel(tool,origin,dir){
  origin.copy(tool.muzzle).applyQuaternion(tool.root.quaternion).add(tool.root.position);
  dir.copy(FORWARD).applyQuaternion(tool.root.quaternion).normalize();
}

function pulse(source,value,ms){
  try{source?.gamepad?.hapticActuators?.[0]?.pulse(value,ms)?.catch(()=>{});}catch{}
}
const pos=new T.Vector3(),dir=new T.Vector3(),target=new T.Vector3();
const ray=new T.Raycaster();
function alignSegment(line,origin,direction,distance) {
  line.position.copy(origin).addScaledVector(direction,distance*.5);
  line.scale.z=distance;line.quaternion.setFromUnitVectors(FORWARD,direction);
}
function beam(parent,colour,radius){
  const tube=new T.CylinderGeometry(radius,radius,1,6);tube.rotateX(Math.PI/2);
  const m=part(parent,tube,flat(colour),0,0,0);m.visible=false;
  return m;
}
function aimDot(parent,colour){
  const point=part(parent,new T.SphereGeometry(1,12,8),flat(colour),0,0,0);
  part(point,new T.SphereGeometry(1.32,12,8),new T.MeshBasicMaterial({color:0x0b1021,side:T.BackSide}),0,0,0);
  point.visible=false;return point;
}
function getPose(frame,space,ref){
  try{return space&&frame.getPose(space,ref)?.transform;}catch{return null;}
}

export class Hands{
  constructor(scene,gun,can,slider,readout){
    this.tools=[gun,can];this.scene=scene;this.slider=slider;
    this.states=new Map();this.dock=new T.Group();scene.add(this.dock);
    const body=enamel(0x203034,.28);
    for(const [i,tool] of this.tools.entries()){
      tool.side=i===0?1:-1;
      this.scene.add(tool.root);
      tool.dot=aimDot(scene,i===0?0xff974b:0x9bffb3);
      const plate=part(this.dock,new T.CylinderGeometry(.093,.084,.018,28),body,tool.side*.185,-.114,0);
      plate.add(new T.Mesh(new T.TorusGeometry(.081,.002,6,36),flat(i===0?0xff914d:0x55ffba)));
      plate.children[0].rotation.x=Math.PI/2;plate.children[0].position.y=.01;
      tool.home=new T.Vector3();tool.rest=new T.Quaternion();
    }
    this.shot=beam(scene,0xffce69,.0014);
    this.setPitch=v=>{
      this.pitch=Math.max(-25,Math.min(25,Math.round(Number(v)||0)));
      readout.textContent=this.pitch===0?'Level':Math.abs(this.pitch)+'° '+(this.pitch<0?'down':'up');
      slider.value=String(this.pitch);
      try{localStorage.setItem(PITCH_KEY,String(this.pitch));}catch{}
    };
    let initial=0;try{initial=localStorage.getItem(PITCH_KEY)||0;}catch{}
    this.setPitch(initial);slider.oninput=()=>this.setPitch(slider.value);
    this.clear();
  }
  park(t){
    if(t.owner)t.owner.tool=null;
    t.owner=null;t.root.position.copy(t.home);t.root.quaternion.copy(t.rest);
    t.dot.visible=false;t.root.visible=this.enabled;
  }
  place(head,rot){
    this.enabled=true;
    const yaw=new T.Euler().setFromQuaternion(rot,'YXZ').y;
    this.dock.visible=true;this.dock.rotation.set(0,yaw,0);
    this.dock.position.set(0,-.345,-.52).applyQuaternion(this.dock.quaternion).add(head);
    for(const tool of this.tools){
      tool.home.set(tool.side*.185,0,0).applyQuaternion(this.dock.quaternion).add(this.dock.position);
      tool.rest.copy(this.dock.quaternion);
      if(tool.name==='gun')tool.rest.multiply(rotation.setFromAxisAngle(new T.Vector3(0,1,0),.83));
      if(!tool.owner)this.park(tool);
    }
  }
  resetInput(s){
    s.fire=false;s.pressed=false;s.wantGrab=false;s.wantRelease=false;s.tap=false;
  }
  pause(){
    this.dock.visible=false; this.shot.visible=false;
    for(const t of this.tools)t.root.visible=t.dot.visible=false;
    for(const s of this.states.values()){s.pointer.visible=s.line.visible=false;this.resetInput(s);}
  }
  clear(){
    this.enabled=false;this.pause();
    for(const t of this.tools)this.park(t);
    for(const s of this.states.values()){
      for(const m of [s.pointer,s.line]){
        m.removeFromParent();m.traverse(o=>{o.geometry.dispose();o.material.dispose();});
      }
    }
    this.states.clear();this.tracerUntil=0;
  }
  state(source){
    if(!this.states.has(source)){
      const s={source,pointer:aimDot(this.scene,0x87f7ec),line:beam(this.scene,0x77d7c8,.0009),nextShot:0,tilt:0,menu:false,grip:false};
      this.resetInput(s);this.states.set(source,s);
    }
    return this.states.get(source);
  }
  input(type,source){
    if(!this.enabled||!source)return;
    const s=this.state(source);
    if(type==='selectstart'){s.fire=true;s.tap=true;}
    if(type==='selectend')s.fire=false;
    if(type==='squeezestart')s.wantGrab=true;
    if(type==='squeezeend')s.wantRelease=true;
  }
  update(time,frame,scan,fire,recall,gameOver,playable=true){
    if(!this.enabled)return;
    const sources=new Set(frame.session.inputSources);
    for(const [source,s] of this.states)if(!sources.has(source)){
      if(s.tool)this.park(s.tool);
      s.pointer.visible=s.line.visible=false;this.resetInput(s);
      for(const m of [s.pointer,s.line]){
        m.removeFromParent();m.traverse(o=>{o.geometry.dispose();o.material.dispose();});
      }
      this.states.delete(source);
    }
    this.dock.visible=!this.tools.every(t=>t.owner);
    this.shot.visible=playable && time<this.tracerUntil;
    for(const t of this.tools){t.root.visible=!t.owner;t.dot.visible=false;}
    for(const source of sources){
      if(source.targetRayMode!=='tracked-pointer'||source.hand)continue;
      const s=this.state(source);
      s.pointer.visible=s.line.visible=false;
      const aim=getPose(frame,source.targetRaySpace,scan.ref);
      const grip=getPose(frame,source.gripSpace,scan.ref);
      const gp=source.gamepad, button=gp?.buttons?.[1];
      const squeezed=!!button?.pressed || button?.value>.65;
      if(button&&squeezed!==s.grip){
        if(squeezed)s.wantGrab=true;else s.wantRelease=true;
        s.grip=squeezed;
      }
      if(s.wantRelease){
        if(s.tool)this.park(s.tool);
        s.wantRelease=s.wantGrab=false; s.fire=false;s.tap=false;
      }
      if(!aim||!grip){s.tap=false;s.fire=false;continue;}
      const menu=!!gp?.buttons?.[5]?.pressed;
      if(menu&&!s.menu){this.place(scan.head,scan.rot);recall();}
      s.menu=menu;
      if(gameOver)continue;
      pos.copy(aim.position);dir.copy(FORWARD).applyQuaternion(aim.orientation);
      if(!s.tool){
        let best=Infinity,choice=null;
        ray.set(pos,dir);
        for(const t of this.tools)if(!t.owner){
          local.copy(grip.position);
          const d=local.distanceTo(t.home);
          const a=ray.ray.closestPointToPoint(t.home,target).distanceTo(t.home);
          const score=d<.145?d-1:a<.117?a:Infinity;
          if(score<best){choice=t;best=score;}
        }
        if(s.wantGrab){
          const tool=choice||this.tools.find(t=>!t.owner&&t.side===(source.handedness==='left'?-1:1))||this.tools.find(t=>!t.owner);
          if(tool){
            s.tool=tool;tool.owner=s;s.fire=false;s.tap=false;
            pulse(source,.32,32);
          }
        }else if(choice){
          const length=pos.distanceTo(choice.home);
          s.line.visible=s.pointer.visible=true;
          alignSegment(s.line,pos,dir,length);
          s.pointer.position.copy(pos).addScaledVector(dir,length);s.pointer.scale.setScalar(.007);
        }
      }
      s.wantGrab=false;
      const t=s.tool;
      if(!t){s.tap=false;continue;}
      const isGun=t.name==='gun';
      if(isGun){
        const axis=gp?.axes?.[3]||0;
        const step=Math.abs(axis)>.82?-Math.sign(axis):0;
        if(step&&s.tilt===0){this.setPitch(this.pitch+step*2);pulse(source,.16,17);}
        if(step||Math.abs(axis)<.42)s.tilt=step;
      }
      aimTool(t,grip,aim,isGun?this.pitch:0);
      t.root.visible=true;
      if(!playable){s.tap=s.fire=false;continue;}
      barrel(t,pos,dir);
      const use=s.tap||s.fire||!!gp?.buttons?.[0]?.pressed;
      s.tap=false;
      const active=use&&(!isGun||time>=s.nextShot);
      const distance=fire(pos,dir,isGun,active);
      t.dot.visible=true;t.dot.position.copy(pos).addScaledVector(dir,Math.max(.01,distance-.008));
      t.dot.scale.setScalar(Math.max(.003,distance*.003));
      if(active&&isGun){
        s.nextShot=time+.17;
        this.tracerUntil=time+.045;this.shot.visible=true;
        alignSegment(this.shot,pos,dir,distance);pulse(source,.4,32);
      }
    }
  }
}
