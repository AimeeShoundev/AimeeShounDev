import * as T from 'three';
export class Paddle extends T.Group{
 constructor(scene){
  super();scene.add(this);this.oldQ=new T.Quaternion();this.prev=new T.Vector3();this.normal=new T.Vector3();this.visible=false;
  const part=(geo,color,y,z=0)=>{
    const m=new T.Mesh(geo,new T.MeshStandardMaterial({color}));m.position.set(0,y,z);this.add(m);return m;
  };
  part(new T.CylinderGeometry(.017,.014,.127,16),0x263643,-.148);
  part(new T.CylinderGeometry(.018,.018,.012,16),0xff9242,-.21);
  part(new T.CylinderGeometry(.095,.095,.012,48),0xffce88,0).rotation.x=Math.PI/2;
  for(const side of [-1,1])part(new T.CylinderGeometry(.093,.093,.004,48),side===1?0x087b78:0xe54438,0,side*.008).rotation.x=Math.PI/2;
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;
  this.ctx=canvas.getContext('2d');this.tex=new T.CanvasTexture(canvas);this.tex.colorSpace=T.SRGBColorSpace;
  this.label=new T.Sprite(new T.SpriteMaterial({map:this.tex,transparent:true}));
  this.label.scale.set(.24,.045,1);this.label.position.set(0,.18,0);this.add(this.label);this.label.visible=false;
  this.visible=false;
 }
 move(pos,q){
  this.oldQ.copy(this.quaternion);this.prev.copy(this.position);this.position.copy(pos);this.quaternion.copy(q);
  if(!this.visible||this.prev.distanceTo(pos)>.45){this.prev.copy(pos);this.oldQ.copy(q);}
  this.normal.set(0,0,1).applyQuaternion(q);this.visible=true;
 }
 pause(){this.visible=false}
 clear(){this.label.visible=false;this.source=null;this.pause();this.dock=null;this.request=null;this.back=false}
 input(event,src){if(event==='squeezestart')this.request=src}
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
  if(this.source&&!sources.includes(this.source)){this.source=null;this.dock=null}
  if(!this.source){
    if(!this.dock){
      const dir=new T.Vector3(0,0,-1).applyQuaternion(scan.rot);dir.y=0;
      if(dir.lengthSq()<.01)dir.set(0,0,-1);
      this.dock=dir.normalize().multiplyScalar(.39).add(scan.head);this.dock.y-=.32;
      this.rest=new T.Quaternion();
      this.rest.setFromAxisAngle(new T.Vector3(0,1,0),Math.atan2(scan.head.x-this.dock.x,scan.head.z-this.dock.z));
    }
    this.move(this.dock,this.rest);
    const handle=this.dock.clone();handle.y-=.148;
    let near=false;
    for(const src of sources){
      const pose=frame.getPose(src.gripSpace,scan.ref);
      if(!pose||handle.distanceTo(pose.transform.position)>.125)continue;
      near=true;
      if(request===src){this.source=src;this.visible=false;this.pulse();break}
    }
    this.children[1].material.color.set(near?0x48ffcf:0xff9242);
    this.text(near?'SQUEEZE GRIP':'REACH FOR HANDLE');
    if(!this.source)return false;
  }
  const src=this.source,pose=frame.getPose(src.gripSpace,scan.ref);
  if(!pose){this.pause();return false}
  this.children[1].material.color.set(0xff9242);
  const axes=src.gamepad.axes||[];
  const axis=i=>Math.abs(axes[i]||0)>.35?axes[i]:0;
  const time=performance.now(),dt=Math.min(.04,(time-(this.last||time))/1000);this.last=time;
  this.pitch=T.MathUtils.clamp((this.pitch??-.35)-axis(3)*dt,-1.45,.65);
  this.twist=(this.twist??0)+axis(2)*dt*1.6;
  const q=new T.Quaternion().copy(pose.transform.orientation)
    .multiply(new T.Quaternion().setFromEuler(new T.Euler(this.pitch,this.twist,0,'XYZ')));
  this.move(new T.Vector3(0,.148,0).applyQuaternion(q).add(pose.transform.position),q);
  this.text('WAVE '+game.round+'    /    '+game.kills+' KILLS    /    '+game.health+' HP');
  return true;
 }
}
