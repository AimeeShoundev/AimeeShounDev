import * as THREE from 'three';

// A real 3D layer stays visible inside Quest Browser without DOM overlay support.
export class ScanHUD {
  constructor(scene) {
    this.canvas=document.createElement('canvas');
    this.canvas.width=1024; this.canvas.height=266;
    this.ctx=this.canvas.getContext('2d');
    this.tex=new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace=THREE.SRGBColorSpace;
    this.tex.minFilter=THREE.LinearFilter; this.tex.generateMipmaps=false;
    this.panel=new THREE.Mesh(new THREE.PlaneGeometry(.94,.94*266/1024),
      new THREE.MeshBasicMaterial({map:this.tex,transparent:true,depthTest:false,depthWrite:false,toneMapped:false}));
    this.panel.visible=false; this.panel.renderOrder=1010; this.panel.frustumCulled=false;
    this.signature=''; this.last=-Infinity; this.location=new THREE.Vector3();
    scene.add(this.panel);
  }
  place(head,rot,preview,aspect) {
    const scale=preview ? Math.min(1.09,aspect*1.74) : 1;
    this.panel.scale.setScalar(scale);
    this.location.set(0,preview?-.56:-.39,-1.30).applyQuaternion(rot).add(head);
    this.panel.position.copy(this.location);
    this.panel.quaternion.copy(rot);
  }
  draw(state,t) {
    if(!state) { this.panel.visible=false; return; }
    this.panel.visible=true;
    const key=JSON.stringify(state);
    if(key===this.signature || t-this.last<.084) return;
    this.last=t; this.signature=key;
    const {label,title,detail,ratio=-1,metric='',alert=false,counts}=state;
    const c=this.ctx;
    const grad=c.createLinearGradient(0,0,1024,0);
    grad.addColorStop(0,'#50faff');grad.addColorStop(.48,'#68a8ff');grad.addColorStop(1,'#cb89ff');
    function box(x,y,w,h,r,fill) {
      c.beginPath(); c.roundRect(x,y,w,h,r); c.fillStyle=fill; c.fill();
    }
    function line(str,x,y,size,weight,colour,width,align='left') {
      c.font=weight+' '+size+'px Arial, sans-serif'; c.fillStyle=colour; c.textAlign=align;
      c.fillText(str,x,y,width);
    }
    c.clearRect(0,0,1024,266);
    box(3,3,1018,260,36,'rgba(8,13,30,.94)');
    c.strokeStyle=alert?'#ffc077':grad; c.lineWidth=3; c.stroke();
    const accent=alert?'#ffca8d':'#75f7ff';
    for(let y=0;y<3;y++) for(let i=0;i<3;i++) {
      c.beginPath(); c.arc(42+i*13,34+y*12,4.7,0,Math.PI*2);
      c.fillStyle=['#4feffa','#83a9ff','#d598ff'][i]; c.fill();
    }
    line(label,88,57,31,800,accent,655);
    line(metric,988,62,44,800,'#f5fbff',246,'right');
    line(title,35,122,49,750,'white',954);
    if(ratio>=0) {
      box(36,145,950,12,6,'#35405c');
      if(ratio>0) box(36,145,Math.max(12,950*Math.min(1,ratio)),12,6,grad);
    }
    if(counts) {
      const names=['Walls','Floors','Furniture','Other','Meshes'];
      const fills=['#75bfff','#77ffb8','#ffb867','#d59dff','#b5cbff'];
      counts.forEach((n,i)=>line(names[i]+' '+n,36+193*i,232,30,700,fills[i],182));
      line(detail,36,197,31,600,'#e3ebff',956);
    } else if(ratio>=0) {
      line(detail,36,218,34,600,'#e3ebff',956);
    } else {
      const lines=detail.split('\n');
      lines.forEach((s,i)=>line(s,36,lines.length===1?201:179+47*i,35,600,'#e3ebff',958));
    }
    this.tex.needsUpdate=true;
  }
  dispose() {
    this.panel.removeFromParent(); this.panel.geometry.dispose(); this.panel.material.dispose(); this.tex.dispose();
  }
}

// Start audio only from an explicit page gesture. Lack of audio never blocks capture.
export class ScanSound {
  arm(on) {
    this.on=on; this.last=-Infinity; this.next=0;
    if(!on) return;
    try {
      this.ctx ||= new AudioContext();
      this.ctx.resume().catch(()=>{});
    } catch { this.on=false; }
  }
  ping(hz,delay=0,level=.023) {
    const c=this.ctx;
    if(!this.on || c?.state!=='running') return;
    const start=c.currentTime+delay, wave=c.createOscillator(), gain=c.createGain();
    wave.type='sine'; wave.frequency.setValueAtTime(hz,start);
    wave.frequency.exponentialRampToValueAtTime(hz*1.014,start+.15);
    gain.gain.setValueAtTime(.0001,start);
    gain.gain.exponentialRampToValueAtTime(level,start+.021);
    gain.gain.exponentialRampToValueAtTime(.0001,start+.48);
    wave.connect(gain).connect(c.destination); wave.start(start); wave.stop(start+.5);
  }
  progress(n,t) {
    if(n<this.next || t-this.last<.7) return;
    this.ping([440,554.37,659.25,739.99,880][Math.floor(n*10)%5]);
    this.last=t; this.next=n+.09;
  }
  complete() { [554.37,659.25,880].forEach((v,i)=>this.ping(v,i*.105,.028)); }
}
