import * as T from 'three';
export class Paddle extends T.Group{
 constructor(scene){
  super();scene.add(this);this.prev=new T.Vector3();this.normal=new T.Vector3();this.visible=false;
  const part=(geo,color,y,z=0)=>{
    const m=new T.Mesh(geo,new T.MeshStandardMaterial({color}));m.position.set(0,y,z);this.add(m);return m;
  };
  part(new T.CylinderGeometry(.023,.019,.19,16),0x263643,-.202);
  part(new T.CylinderGeometry(.024,.024,.019,16),0xff9242,-.29);
  part(new T.CylinderGeometry(.137,.137,.018,48),0xffce88,0).rotation.x=Math.PI/2;
  for(const side of [-1,1])part(new T.CylinderGeometry(.134,.134,.005,48),side===1?0x087b78:0xe54438,0,side*.011).rotation.x=Math.PI/2;
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;
  this.ctx=canvas.getContext('2d');this.tex=new T.CanvasTexture(canvas);this.tex.colorSpace=T.SRGBColorSpace;
  this.label=new T.Sprite(new T.SpriteMaterial({map:this.tex,transparent:true}));
  this.label.scale.set(.24,.045,1);this.label.position.set(0,.18,0);this.add(this.label);this.label.visible=false;
  this.visible=false;
 }
 move(pos,q){
  this.prev.copy(this.position);this.position.copy(pos);this.quaternion.copy(q);
  if(!this.visible||this.prev.distanceTo(pos)>.45)this.prev.copy(pos);
  this.normal.set(0,0,1).applyQuaternion(q);this.visible=true;
 }
 pause(){this.visible=false}
 clear(){this.label.visible=false;this.source=null;this.pause();this.hand=null}
 input(event,src){if(event==='squeezestart')this.hand=src.handedness}
 pulse(){try{this.source?.gamepad?.hapticActuators?.[0]?.pulse(.55,50)?.catch(()=>{})}catch{}}
 update(frame,scan,game,restart){
  this.label.visible=true;
  const line='WAVE '+game.round+'    /    '+game.kills+' KILLS    /    '+game.health+' HP';
  if(line!==this.line){
    this.line=line;const c=this.ctx;c.fillStyle='#102133';c.fillRect(0,0,512,96);
    c.fillStyle='#80ffdf';c.font='bold 32px sans-serif';c.textAlign='center';c.fillText(line,256,60,490);this.tex.needsUpdate=true;
  }
  const sources=[...scan.session.inputSources].filter(x=>x.gripSpace&&x.gamepad);
  const src=this.source=sources.find(x=>x.handedness===(this.hand||'right'))||sources[0];
  if(game.over&&sources.some(x=>x.gamepad.buttons[5]?.pressed))restart();
  const pose=src&&frame.getPose(src.gripSpace,scan.ref);
  if(!pose){this.pause();return}
  const q=new T.Quaternion().copy(pose.transform.orientation);
  q.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-.52));
  this.move(new T.Vector3(0,.211,0).applyQuaternion(q).add(pose.transform.position),q);
  this.assist=.62;
 }
}
