import * as T from 'three';
export class Paddle extends T.Group{
 constructor(scene){
  super();scene.add(this);this.oldQ=new T.Quaternion();this.prev=new T.Vector3();this.normal=new T.Vector3();this.visible=false;
  const part=(geo,color,y,z=0)=>{
    const m=new T.Mesh(geo,new T.MeshStandardMaterial({color}));m.position.set(0,y,z);this.add(m);return m;
  };
  // The head origin is 43 cm above the center of the wrapped grip.
  part(new T.CylinderGeometry(.018,.019,.17,8),0xf9f6eb,-.43);
  part(new T.CylinderGeometry(.022,.022,.014,8),0xff9242,-.515);
  this.fits={};
  const wrap=[];
  for(let i=0;i<=240;i++){
    const a=i*Math.PI/10,r=.0195;
    wrap.push(new T.Vector3(Math.cos(a)*r,-.505+i*.00063,Math.sin(a)*r));
  }
  part(new T.TubeGeometry(new T.CatmullRomCurve3(wrap),240,.00085,5,false),0xb8c5c8,0);
  const rim=part(new T.TorusGeometry(.135,.009,10,72),0x00bcb2,0);
  rim.scale.y=1.23;
  for(const side of [-1,1]){
    const arm=part(new T.CylinderGeometry(.009,.011,.225,8),0x153456,-.242);
    arm.position.x=side*.042;arm.rotation.z=-side*.39;
  }
  part(new T.CylinderGeometry(.019,.019,.014,8),0xfc8431,-.348);
  const strings=[];
  for(let i=-7;i<=7;i++){
    const x=(i+.5)*.016,y=.165*Math.sqrt(1-(x/.135)**2);
    strings.push(x,-y,0,x,y,0);
  }
  for(let i=-9;i<=9;i++){
    const y=i*.017,x=.135*Math.sqrt(1-(y/.165)**2);
    strings.push(-x,y,0,x,y,0);
  }
  const grid=new T.BufferGeometry();
  grid.setAttribute('position',new T.Float32BufferAttribute(strings,3));
  this.add(new T.LineSegments(grid,new T.LineBasicMaterial({color:0xfff5ce})));
  this.holder=new T.Group();scene.add(this.holder);this.holder.visible=false;
  const cup=new T.Mesh(new T.CylinderGeometry(.053,.043,.073,32),new T.MeshStandardMaterial({color:0x19364b}));
  const band=new T.Mesh(new T.TorusGeometry(.052,.005,8,40),new T.MeshBasicMaterial({color:0x42ffe3}));
  band.rotation.x=Math.PI/2;band.position.y=.037;
  this.holder.add(cup,band);
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;
  this.ctx=canvas.getContext('2d');this.tex=new T.CanvasTexture(canvas);this.tex.colorSpace=T.SRGBColorSpace;
  this.label=new T.Sprite(new T.SpriteMaterial({map:this.tex,transparent:true}));
  this.label.scale.set(.24,.045,1);this.label.position.set(0,.218,0);this.add(this.label);this.label.visible=false;
  this.visible=false;
 }
 move(pos,q){
  this.oldQ.copy(this.quaternion);this.prev.copy(this.position);this.position.copy(pos);this.quaternion.copy(q);
  if(!this.visible||this.prev.distanceTo(pos)>.45){this.prev.copy(pos);this.oldQ.copy(q);}
  this.normal.set(0,0,1).applyQuaternion(q);this.visible=true;
 }
 pause(){this.visible=false;this.holder.visible=false;this.source=null;this.request=null}
 clear(){this.label.visible=false;this.source=null;this.pause();this.calibrate=null;this.dock=null;this.request=null;this.back=false}
 input(event,src){if(event==='selectstart'&&this.source===src)this.calibrate=src;if(event==='squeezestart'&&!this.source)this.request=src;
  if(event==='squeezeend'){
    if(this.request===src)this.request=null;
    if(this.source===src){this.calibrate=null;this.source=null;this.visible=false;}
  }}
 text(line){
  this.label.visible=true;
  if(line!==this.line){
    this.line=line;const c=this.ctx;c.fillStyle='#102133';c.fillRect(0,0,512,96);
    c.fillStyle='#80ffdf';c.font='bold 32px sans-serif';c.textAlign='center';c.fillText(line,256,60,490);this.tex.needsUpdate=true;
  }
 }
 pulse(){try{this.source?.gamepad?.hapticActuators?.[0]?.pulse(.55,50)?.catch(()=>{})}catch{}}
 update(frame,scan,game,restart){
  const sources=[...scan.session.inputSources].filter(x=>x.gripSpace&&x.gamepad);
  const back=sources.some(x=>x.gamepad.buttons[5]?.pressed);
  const request=this.request;this.request=null;
  if(back&&!this.back){
    if(game.over)restart();
    else {this.source=null;this.dock=null;}
  }
  this.back=back;
  if(this.source&&!sources.includes(this.source)){this.source=null;this.visible=false}
  this.holder.visible=true;
  if(!this.source){
    if(!this.dock){
      const dir=new T.Vector3(0,0,-1).applyQuaternion(scan.rot);dir.y=0;
      if(dir.lengthSq()<.01)dir.set(0,0,-1);
      this.dock=dir.normalize().multiplyScalar(.39).add(scan.head);this.dock.y-=.015;
      this.rest=new T.Quaternion();
      this.rest.setFromAxisAngle(new T.Vector3(0,1,0),Math.atan2(scan.head.x-this.dock.x,scan.head.z-this.dock.z));
    }
    this.holder.position.copy(this.dock);this.holder.position.y-=.548;
    this.move(this.dock,this.rest);
    const handle=this.dock.clone();handle.y-=.448;
    let near=false;
    for(const src of sources){
      const pose=frame.getPose(src.gripSpace,scan.ref);
      if(!pose||handle.distanceTo(pose.transform.position)>.125)continue;
      near=true;
      if(request===src){this.source=src;this.visible=false;this.pulse();break}
    }
    this.children[1].material.color.set(near?0x48ffcf:0xff9242);
    this.text(near?'HOLD GRIP':'REACH FOR HANDLE');
    if(!this.source)return false;
  }
  const src=this.source,pose=frame.getPose(src.gripSpace,scan.ref);
  if(!pose){this.pause();return false}
  this.children[1].material.color.set(0xff9242);
  const axes=src.gamepad.axes||[];
  const axis=i=>Math.abs(axes[i]||0)>.35?axes[i]:0;
  const time=performance.now(),dt=Math.min(.04,(time-(this.last||time))/1000);this.last=time;
  const hand=src.handedness||'right',sign=hand==='left'?-1:1;
  const fit=this.fits[hand]??={offset:new T.Quaternion().setFromEuler(
    new T.Euler(-.24,sign*Math.PI/2,0,'XYZ')),pitch:0,roll:0};
  const grip=new T.Quaternion().copy(pose.transform.orientation);
  // Calibrate with the handle upright and the narrow rim facing the viewer.
  if(this.calibrate===src){
    const f=new T.Vector3(0,0,-1).applyQuaternion(scan.rot);
    if(Math.hypot(f.x,f.z)>.05){
      const yaw=Math.atan2(-f.x,-f.z);
      fit.offset.copy(grip).invert().multiply(new T.Quaternion().setFromAxisAngle(
        new T.Vector3(0,1,0),yaw+sign*Math.PI/2));
      fit.pitch=fit.roll=0;this.pulse();this.confirm=time+1300;
    }
    this.calibrate=null;
  }
  fit.pitch=T.MathUtils.clamp(fit.pitch-axis(3)*dt,-1.3,1.3);
  fit.roll+=axis(2)*dt*1.6;
  const q=grip.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),fit.pitch))
    .multiply(fit.offset).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),fit.roll));
  this.move(new T.Vector3(0,.448,0).applyQuaternion(q).add(pose.transform.position),q);
  if(time<this.confirm)this.text('GRIP ALIGNED');
  else this.text('WAVE '+game.round+'    /    '+game.kills+' KILLS    /    '+game.health+' HP');
  return true;
 }
}
