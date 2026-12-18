// Explicit desktop-only sample. This never supplies fallback geometry to an XR session.
import * as THREE from 'three';

function panelTexture(dark) {
  const c=document.createElement('canvas'); c.width=c.height=512;
  const x=c.getContext('2d');
  x.fillStyle=dark?'#70888b':'#9bafa9'; x.fillRect(0,0,512,512);
  x.strokeStyle='#415458'; x.lineWidth=5; x.strokeRect(0,0,512,512);
  x.strokeStyle='#ffffff13'; x.lineWidth=2; x.strokeRect(4,4,504,504);
  let seed=251;
  function rnd(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;}
  for(let i=0;i<12500;i++){
    x.fillStyle=rnd()>.55?'#f3fcff07':'#060a1212';
    x.fillRect(rnd()*512,rnd()*512,rnd()*4,1);
  }
  for(const u of [18,494]) for(const v of [18,494]) {
    x.fillStyle='#111b2b'; x.beginPath(); x.arc(u,v,3.2,0,Math.PI*2); x.fill();
    x.fillStyle='#ffffff20'; x.fillRect(u-2,v,4,1.5);
  }
  const tex=new THREE.CanvasTexture(c);
  tex.colorSpace=THREE.SRGBColorSpace;
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping; tex.anisotropy=4;
  return tex;
}
const rectangle=(w,d)=>[{x:-w/2,z:-d/2},{x:w/2,z:-d/2},{x:w/2,z:d/2},{x:-w/2,z:d/2}];

export class PreviewRoom {
  constructor(scene,canvas) {
    this.canvas=canvas; this.room=new THREE.Group();
    this.yaw=0; this.pitch=-.08; this.keys=new Set(); this.drag=null;
    this.frame={detectedPlanes:new Set(),detectedMeshes:new Set(),getPose:space=>space};
    const half=Math.PI/2;
    const addPanel=(label,w,h,x,y,z,rx,ry=0)=>{
      const obj=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({
        map:panelTexture(label==='floor'),side:THREE.DoubleSide,roughness:.87}));
      obj.material.map.repeat.set(Math.max(1,Math.round(w/1.5)),Math.max(1,Math.round(h/1.5)));
      const rotation=new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,0,'YXZ'));
      obj.position.set(x,y,z); obj.quaternion.copy(rotation); obj.rotateX(-half);
      this.room.add(obj);
      this.frame.detectedPlanes.add({planeSpace:{transform:{position:obj.position,orientation:rotation}},
        semanticLabel:label,polygon:rectangle(w,h),lastChangedTime:1});
    };
    addPanel('wall',6,3,0,1.5,-2.5,half);
    addPanel('wall',6,3,0,1.5,2.5,half,Math.PI);
    addPanel('wall',5,3,-3,1.5,0,half,half);
    addPanel('wall',5,3,3,1.5,0,half,-half);
    addPanel('floor',6,5,0,0,0,0);
    addPanel('ceiling',6,5,0,3,0,Math.PI);
    const box=(w,h,d,x,y,z,mat)=>{
      const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
      o.position.set(x,y,z); this.room.add(o); return o;
    };
    const strip=colour=>new THREE.MeshBasicMaterial({color:colour});
    const trim=new THREE.MeshStandardMaterial({color:0x1a2239,metalness:.38,roughness:.48});
    for(const side of [-1,1]) {
      const accent=strip(side<0?0x5ee7fc:0xbd87ff);
      for(const y of [.05,2.82]) {
        box(6,.082,.037,0,y,side*2.478,trim);
        box(.037,.082,5,side*2.978,y,0,trim);
        box(5.78,.014,.01,0,y,side*2.454,accent);
        box(.01,.014,4.8,side*2.954,y,0,accent);
      }
      const glow=new THREE.PointLight(side<0?0x5fbdff:0xba65ff,6.5,5);
      glow.position.set(side*2.38,2.5,-1.92); this.room.add(glow);
    }
    // Solid labelled equipment cases give the same scanner both plane and mesh input.
    const crate=(w,h,d,x,z,colour)=>{
      const body=box(w,h,d,x,h/2,z,new THREE.MeshStandardMaterial({color:colour,roughness:.58}));
      this.frame.detectedMeshes.add({semanticLabel:'cabinet',meshSpace:{transform:{position:body.position,
        orientation:body.quaternion}},vertices:body.geometry.attributes.position.array,
        indices:body.geometry.index.array,lastChangedTime:0});
      for(const y of [.045,h-.048]) box(w+.018,.078,d+.018,x,y,z,trim);
      for(const sign of [-1,1]) box(.038,h,d+.012,x+w*.39*sign,h/2,z,trim);
      box(.32,.079,.016,x,h*.65,z+d/2,trim);
      box(.22,.013,.018,x,h*.65,z+d/2+.006,strip(0x7bdafc));
    };
    crate(1.35,.85,.75,-1.72,-1.84,0x4c717c);
    crate(.72,.51,.72,-.82,-1.15,0xa86a42);
    crate(.78,1.12,.88,2.22,.54,0x356a61);
    scene.add(this.room);
    this.events=new AbortController();
    const bind=(o,event,fn)=>o.addEventListener(event,fn,{signal:this.events.signal});
    bind(canvas,'pointerdown',e=>{
      if(e.button!==2)return;
      this.drag={x:e.clientX,y:e.clientY,id:e.pointerId};
      canvas.setPointerCapture(e.pointerId);
    });
    bind(canvas,'pointermove',e=>{
      if(!this.drag || e.pointerId!==this.drag.id) return;
      this.yaw+=(e.clientX-this.drag.x)*.005;
      this.pitch=THREE.MathUtils.clamp(this.pitch+(e.clientY-this.drag.y)*.005,-1.45,1.45);
      this.drag.x=e.clientX; this.drag.y=e.clientY;
    });
    bind(canvas,'lostpointercapture',()=>this.drag=null);
    bind(window,'keydown',e=>{ if(e.code.startsWith('Arrow')){ this.keys.add(e.code); e.preventDefault(); } });
    bind(window,'keyup',e=>this.keys.delete(e.code));
    bind(window,'blur',()=>{this.keys.clear(); this.drag=null;});
  }
  pose(camera,ms) {
    const dt=Math.min(.08,(ms-(this.last??ms))/1000); this.last=ms;
    this.yaw+=(this.keys.has('ArrowLeft')-this.keys.has('ArrowRight'))*dt*1.34;
    this.pitch=THREE.MathUtils.clamp(this.pitch+(this.keys.has('ArrowUp')-this.keys.has('ArrowDown'))*dt,-1.45,1.45);
    camera.position.set(0,1.54,0); camera.rotation.set(this.pitch,this.yaw,0,'YXZ');
    return {transform:{position:camera.position,orientation:camera.quaternion}};
  }
  dispose() {
    this.events.abort();
    this.room.removeFromParent();
    this.room.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose();});
  }
}
