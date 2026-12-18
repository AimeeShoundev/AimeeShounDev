// Samples live XRPlane and XRMesh triangles. No room models or scene data are cached.
import * as THREE from 'three';
import {MeshBVH, acceleratedRaycast} from './vendor/three-mesh-bvh/index.module.js';

const COLOURS = [0x54aaff, 0x54ef87, 0xffac44, 0xc78aff];
const MAX_DOTS = 10000;
const SIZE = 0.145; // approximate distance between dots, metres
const CELL_COLS = 144, CELL_ROWS = 72;
const tmp = new THREE.Vector3();
const inv = new THREE.Matrix4();
const observed = new THREE.Vector3(), orientation = new THREE.Quaternion(), axis = new THREE.Vector3();
const grace=190; // milliseconds. Hide a stale surface when tracking stays lost.
function inferredKind(source,mesh,position,q){
  const kind=classify(source);
  if(mesh || kind!==3 || source.semanticLabel && !/unknown|other/i.test(source.semanticLabel)) return kind;
  const y=Math.abs(axis.set(0,1,0).applyQuaternion(q).y);
  if(y<.18)return 0;
  if(y>.96 && Math.abs(position.y)<.23)return 1;
  if(y>.93 && position.y>.3 && position.y<1.4)return 2;
  return 3;
}
function stablePose(r,ms){
  const o=r.obj;
  const dist=observed.distanceTo(o.position), turn=orientation.angleTo(o.quaternion);
  const continuous=r.active && ms-r.seen<=grace;
  const jumped=dist>.11 || turn>.15;
  if(continuous && jumped && (!r.candidate || r.candidate.distanceTo(observed)>.038 ||
      r.candidateQ.angleTo(orientation)>.05)){
    r.candidate=observed.clone();r.candidateQ=orientation.clone();
    return false; // require a matching second observation before a jump
  }
  const dt=THREE.MathUtils.clamp(ms-r.seen,1,75);
  const tau=dist>.012 || turn>.014 ? 18 : 73;
  const alpha=(!continuous||jumped)?1:1-Math.exp(-dt/tau);
  if(!continuous||dist>.00065)o.position.lerp(observed,alpha);
  if(!continuous||turn>.0008)o.quaternion.slerp(orientation,alpha);
  r.candidate=null;r.candidateQ=null;r.seen=ms;
  return true;
}

function classify(source) {
  const label = (source.semanticLabel || '').toLowerCase();
  if (/wall/.test(label) || (!label && source.orientation === 'vertical')) return 0;
  if (/floor/.test(label)) return 1;
  if (/table|desk|couch|sofa|chair|bed|shelf|counter|cabinet|storage/.test(label)) return 2;
  return 3;
}

function planeGeometry(source) {
  const pts = [];
  for (const p of source.polygon || []) {
    if (!Number.isFinite(p.x) || !Number.isFinite(p.z)) return null;
    const v = new THREE.Vector2(p.x,-p.z);
    if (!pts.length || pts.at(-1).distanceToSquared(v)>1e-10) pts.push(v);
  }
  if (pts.length>2 && pts[0].distanceToSquared(pts.at(-1))<1e-10) pts.pop();
  if (pts.length<3 || Math.abs(THREE.ShapeUtils.area(pts)) < .0001) return null;
  // WebXR polygons are in the plane's local XZ space. Triangulate concave boundaries too.
  const geometry = new THREE.ShapeGeometry(new THREE.Shape(pts));
  geometry.rotateX(-Math.PI/2);
  return geometry;
}

function meshGeometry(source) {
  const v = source.vertices, i = source.indices;
  if (!v || v.length<9 || v.length%3 || !i || i.length<3 || i.length%3) return null;
  for (let k=0;k<v.length;k++) if (!Number.isFinite(v[k])) return null;
  for (let k=0;k<i.length;k++) if (i[k]>=v.length/3 || i[k]<0) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(v),3));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(i),1));
  return g;
}

// Rasterise each triangle on its dominant local plane. Interpolate the third
// coordinate, so the same even lattice wraps over angled furniture and walls.
export function surfaceSamples(g, spacing=SIZE, limit=MAX_DOTS) {
  const p=g.attributes.position.array, idx=g.index.array, out=[];
  const a=new THREE.Vector3(), b=new THREE.Vector3(), c=new THREE.Vector3();
  const normal=new THREE.Vector3(), centre=new THREE.Vector3();
  let biggest=0, work=0;
  for(let n=0;n<idx.length;n+=3) {
    const i=idx[n]*3, j=idx[n+1]*3, k=idx[n+2]*3;
    a.fromArray(p,i); b.fromArray(p,j).sub(a); c.fromArray(p,k).sub(a);
    normal.crossVectors(b,c);
    const area2=normal.lengthSq();
    if (area2<1e-16) continue;
    if (area2>biggest) {
      biggest=area2;
      centre.copy(a).addScaledVector(b,1/3).addScaledVector(c,1/3);
    }
    const nx=Math.abs(normal.x), ny=Math.abs(normal.y), nz=Math.abs(normal.z);
    const d=nx>=ny && nx>=nz ? 0 : ny>=nz ? 1 : 2;
    const u=(d+1)%3, v=(d+2)%3;
    const ax=p[i+u], ay=p[i+v], bx=p[j+u]-ax, by=p[j+v]-ay, cx=p[k+u]-ax, cy=p[k+v]-ay;
    const det=bx*cy-by*cx;
    const minY=Math.ceil((ay+Math.min(0,by,cy))/spacing-.5);
    const maxY=Math.floor((ay+Math.max(0,by,cy))/spacing-.5);
    const minX=Math.ceil((ax+Math.min(0,bx,cx))/spacing-.5);
    const maxX=Math.floor((ax+Math.max(0,bx,cx))/spacing-.5);
    if ((work+=(maxX-minX+1)*(maxY-minY+1))>4000000) break;
    for(let y=minY;y<=maxY;y++) {
      const dy=(y+.5)*spacing-ay;
      for(let x=minX;x<=maxX;x++) {
        const dx=(x+.5)*spacing-ax;
        const s=(dx*cy-dy*cx)/det, t=(dy*bx-dx*by)/det;
        if(s<-.000001 || t<-.000001 || s+t>1.000001) continue;
        out.push(a.x+b.x*s+c.x*t,a.y+b.y*s+c.y*t,a.z+b.z*s+c.z*t);
        if (out.length>=limit*3) return new Float32Array(out);
      }
    }
  }
  if (!out.length && biggest>0 && limit>0) out.push(centre.x,centre.y,centre.z);
  return new Float32Array(out);
}

function pointMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {uTime:{value:0},uFade:{value:1},uPixels:{value:1}},
    transparent:true, depthWrite:false, depthTest:true, toneMapped:false,
    vertexShader: `
      uniform float uTime, uFade, uPixels;
      attribute float born;
      varying vec3 tint;
      varying float power, reveal;
      void main() {
        float age = uTime - born;
        if(born<0. || age<0.) {
          gl_Position=vec4(2.,2.,2.,1.);
          gl_PointSize=1.;
          return;
        }
        vec4 world=modelMatrix*vec4(position,1.);
        vec4 eye=viewMatrix*world;
        // Bias billboard depth toward the eye without moving its screen centre.
        // Otherwise a sloping depth mask cuts every glow in half.
        vec4 nearEye=eye;
        nearEye.xyz*=1.-min(.12,.051/max(.15,-eye.z));
        gl_Position=projectionMatrix*nearEye;
        float noise=fract(sin(dot(position,vec3(12.7,33.1,91.4)))*4154.83);
        float wave=dot(world.xyz,vec3(1.8,-2.3,.88));
        float gradient=.5+.5*sin(wave*.78+noise*.35);
        vec3 cyan=vec3(.024,.9,1.);
        vec3 blue=vec3(.075,.21,1.);
        vec3 purple=vec3(.62,.07,1.);
        tint=mix(mix(cyan,blue,smoothstep(.04,.55,gradient)),purple,smoothstep(.53,.98,gradient));
        power=.56;
        reveal=uFade*smoothstep(0.,.50,age);
        float diameter=.064;
        gl_PointSize=clamp(uPixels*diameter/max(.15,-eye.z),5.,34.);
      }
    `,
    fragmentShader: `
      varying vec3 tint;
      varying float power, reveal;
      void main() {
        float r=2.*length(gl_PointCoord-vec2(.5));
        if(r>=1.) discard;
        float core=1.-smoothstep(.105,.255,r);
        float glow=exp(-4.4*r*r)*(1.-smoothstep(.66,1.,r));
        float alpha=reveal*clamp(power*(core+.69*glow),0.,1.);
        vec3 rgb=mix(tint,vec3(1.),.64*core*power);
        gl_FragColor=vec4(rgb,alpha);
        #include <colorspace_fragment>
      }
    `
  });
}

function makeDots(positions,material) {
  const g=new THREE.BufferGeometry();
  const born=new THREE.BufferAttribute(new Float32Array(positions.length/3).fill(-1),1);
  born.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position',new THREE.BufferAttribute(positions,3));
  g.setAttribute('born',born);
  const points=new THREE.Points(g,material);
  points.renderOrder=5;
  return points;
}

export class SurfaceField {
  constructor(scene) {
    this.group=new THREE.Group();
    this.group.name='Session surfaces';
    scene.add(this.group);
    this.items=new Map();
    this.material=pointMaterial();
    this.mask=new THREE.MeshBasicMaterial({side:THREE.DoubleSide,colorWrite:false,
      polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:3});
    this.depth=new Float32Array(CELL_ROWS*CELL_COLS);
    this.centre=new THREE.Vector3(Infinity,0,0);
    this.mode='scan';
    this.reset();
  }
  remove(key) {
    const r=this.items.get(key);
    if(!r) return;
    this.group.remove(r.obj);
    r.obj.geometry.boundsTree=null; r.obj.geometry.dispose(); r.debug.dispose();
    if(r.dots) { r.dots.geometry.dispose(); this.allocated-=r.dots.geometry.attributes.born.count; }
    if(r.outline) { r.outline.geometry.dispose(); r.outline.material.dispose(); }
    this.items.delete(key);
    this.dirty=true;
  }
  reset() {
    for(const key of this.items.keys()) this.remove(key);
    this.group.visible=true;
    this.mode='scan'; this.allocated=0; this.material.uniforms.uFade.value=1;
    this.counts=[0,0,0,0]; this.planes=0; this.meshes=0; this.reported=0;
    this.dirty=true; this.lastSample=-Infinity; this.lastChange=0;
    this.accessError=false;

  }
  dispose() {
    this.reset();
    this.group.removeFromParent(); this.material.dispose(); this.mask.dispose();
  }
  style(r) {
    const scanning=this.mode==='scan', debug=this.mode==='debug';
    r.obj.material=debug ? r.debug : this.mask;
    r.debug.visible=debug;
    if(r.outline) r.outline.visible=debug;
    if(r.dots) r.dots.visible=scanning;
  }
  show(mode) {
    this.mode=mode;
    for(const r of this.items.values()) this.style(r);
  }
  create(source,isMesh,kind) {
    const g=isMesh?meshGeometry(source):planeGeometry(source);
    if(!g) return null;
    const debug=new THREE.MeshBasicMaterial({side:THREE.DoubleSide,color:COLOURS[kind],
      transparent:true,opacity:isMesh ? .14 : .28,depthWrite:false});
    const obj=new THREE.Mesh(g,this.mask);
    obj.userData={kind,isMesh,source,inverse:new THREE.Matrix4()};
    obj.renderOrder=-50;
    if(isMesh || g.index.count>1500) {
      try {
        g.boundsTree=new MeshBVH(g,{indirect:true,maxLeafTris:12});
        obj.raycast=acceleratedRaycast;
      } catch { g.boundsTree=null; }
    }
    const r={obj,debug,kind,isMesh,changed:source.lastChangedTime,
      baseline:new THREE.Matrix4(), active:false, dots:null,seen:-Infinity};
    if(!isMesh) {
      const loop=Array.from(source.polygon,p=>new THREE.Vector3(p.x,.002,p.z));
      r.outline=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(loop),
        new THREE.LineBasicMaterial({color:COLOURS[kind]}));
      obj.add(r.outline);
    }
    this.items.set(source,r); this.group.add(obj); this.style(r);
    this.dirty=true;
    return r;
  }
  updateOne(frame,ref,s,isMesh,ms) {
    let r=this.items.get(s);
    const pose=frame.getPose(isMesh?s.meshSpace:s.planeSpace,ref);
    if(!pose || pose.emulatedPosition)return;
    observed.copy(pose.transform.position);
    orientation.copy(pose.transform.orientation);
    if(!Number.isFinite(observed.lengthSq()) || !(Math.abs(orientation.lengthSq()-1)<.05))return;
    orientation.normalize();
    const kind=inferredKind(s,isMesh,observed,orientation);
    const changed=r && (r.kind!==kind || r.changed!==s.lastChangedTime);
    if(!r) r=this.create(s,isMesh,kind);
    if(!r || !stablePose(r,ms))return;
    if(changed){
      // Build the replacement before retiring the old polygon. Keep its
      // filtered transform. Crawlers can rebind by XR source identity.
      const old=r;
      const previous=old.seen;
      const replacement=this.create(s,isMesh,kind);
      if(replacement){
        this.items.set(s,old);this.remove(s);
        this.items.set(s,replacement);r=replacement;r.seen=previous;
        r.obj.position.copy(old.obj.position);r.obj.quaternion.copy(old.obj.quaternion);
      }else{old.seen=-Infinity;return;}
    }
    const o=r.obj;
    o.visible=true;o.updateMatrixWorld(true);
    o.userData.inverse.copy(o.matrixWorld).invert();
    const x=o.matrixWorld.elements, y=r.baseline.elements;
    if(!r.active || Math.hypot(x[12]-y[12],x[13]-y[13],x[14]-y[14])>.035 ||
        Math.abs(x[0]-y[0])+Math.abs(x[1]-y[1])+Math.abs(x[5]-y[5])+Math.abs(x[6]-y[6])+Math.abs(x[8]-y[8])>.05) {
      // Large pose changes must be inspected again at their new location.
      if(r.active && r.dots && (Math.hypot(x[12]-y[12],x[13]-y[13],x[14]-y[14])>.18 ||
        Math.abs(x[0]-y[0])+Math.abs(x[5]-y[5])+Math.abs(x[10]-y[10])>.3)) {
        r.dots.geometry.attributes.born.array.fill(-1);
        r.dots.geometry.attributes.born.needsUpdate=true;
      }
      r.baseline.copy(o.matrixWorld); this.dirty=true;
    }
    r.active=true;
  }
  sync(frame,ref,ms=performance.now()) {
    this.counts.fill(0);this.planes=this.meshes=this.reported=0;this.accessError=false;
    let planes,meshes;
    try{planes=frame.detectedPlanes;}catch{this.accessError=true;}
    try{meshes=frame.detectedMeshes;}catch{}
    for(const set of [planes,meshes]){
      if(!set)continue;
      for(const s of set){
        this.reported++;
        try{this.updateOne(frame,ref,s,set===meshes,ms);}
        catch{this.accessError=true;}
      }
    }
    for(const [s,r] of this.items){
      const set=r.isMesh?meshes:planes;
      const missing=!set?.has(s);
      // Keep a brief dropout even if other walls are still visible. If XR
      // issued a new identity for the same wall, retire its duplicate now.
      if(missing){
        let replaced=false;
        if(ms-r.seen<=grace && set?.size){
          for(const source of set){
            const next=this.items.get(source);
            if(next?.active && next.kind===r.kind &&
               r.obj.position.distanceToSquared(next.obj.position)<.0064 &&
               r.obj.quaternion.angleTo(next.obj.quaternion)<.08){replaced=true;break;}
          }
        }
        if(replaced || ms-r.seen>grace){this.remove(s);continue;}
      }
      if(ms-r.seen>grace && r.active){r.active=false;r.obj.visible=false;this.dirty=true;}
      if(!r.active)continue;
      if(r.isMesh)this.meshes++;else this.planes++;
      if(!r.isMesh || s.semanticLabel)this.counts[r.kind]++;
    }
    return this.planes+this.meshes;
  }
  targets() {
    // Let a nearer table or other mesh win when a wall is behind it.
    const active=[];
    for(const r of this.items.values()) if(r.active) active.push(r.obj);
    return active;
  }
  allocate(r,budget) {
    if(r.dots || this.allocated>=MAX_DOTS) return;
    const g=r.obj.geometry;
    if(!g.boundingBox) g.computeBoundingBox();
    const box=g.boundingBox.getSize(tmp);
    const projected=box.x*box.z+box.y*(box.x+box.z);
    const limit=Math.min(r.isMesh?17500:6200, budget, MAX_DOTS-this.allocated);
    if(limit<1) return;
    let spacing=Math.max(SIZE,Math.sqrt(projected/(limit*.88)));
    let p=surfaceSamples(g,spacing,limit);
    for(let i=0;i<4 && p.length>=3*limit;i++) {
      spacing*=1.45; p=surfaceSamples(g,spacing,limit);
    }
    r.dots=makeDots(p,this.material); r.obj.add(r.dots);
    this.allocated+=p.length/3;
    r.range=new Float32Array(p.length/3);
    r.cell=new Int32Array(p.length/3);
    r.usable=new Uint8Array(p.length/3);
  }
  // Avoid double brightness where the mesh overlaps a detected plane.
  rebuild(head) {
    this.centre.copy(head); this.depth.fill(Infinity);
    this.dirty=false;
    const taken=new Set();
    // Distribute the sample budget across surfaces so a large floor cannot
    // consume all the points before the walls and furniture are processed.
    const pending=[];
    let weight=0;
    for(const r of this.items.values()) {
      if(!r.active || r.dots) continue;
      const g=r.obj.geometry;
      if(!g.boundingBox) g.computeBoundingBox();
      const b=g.boundingBox.getSize(tmp);
      const area=Math.max(.12,b.x*b.z+b.y*(b.x+b.z));
      pending.push([r,area]); weight+=area;
    }
    const remaining=Math.max(0,MAX_DOTS-this.allocated);
    for(const [r,area] of pending) {
      this.allocate(r,Math.max(1,Math.floor(remaining*area/weight)));
    }
    for(const r of this.items.values()) {
      if(!r.active) continue;
      if(!r.dots) continue;
      const p=r.dots.geometry.attributes.position.array;
      for(let i=0;i<r.range.length;i++) {
        tmp.fromArray(p,3*i).applyMatrix4(r.obj.matrixWorld).sub(head);
        const d=tmp.length();
        r.range[i]=d; r.cell[i]=-1;
        if(d<.23 || d>12) continue;
        const x=Math.min(CELL_COLS-1,Math.floor((Math.atan2(tmp.x,-tmp.z)/(Math.PI*2)+.5)*CELL_COLS));
        const y=Math.min(CELL_ROWS-1,Math.floor((Math.asin(tmp.y/d)/Math.PI+.5)*CELL_ROWS));
        const cell=y*CELL_COLS+x;
        this.depth[cell]=Math.min(this.depth[cell],d); r.cell[i]=cell;
      }
    }
    for(const r of this.items.values()) {
      if(!r.active || !r.dots) continue;
      const p=r.dots.geometry.attributes.position.array;
      for(let i=0;i<r.range.length;i++) {
        const cell=r.cell[i], d=r.range[i];
        r.usable[i]=0;
        if(cell<0 || d>this.depth[cell]+.11+d*.02) continue;
        tmp.fromArray(p,3*i).applyMatrix4(r.obj.matrixWorld).sub(head);
        const key=(Math.round(tmp.x*18)*512+Math.round(tmp.y*18))*512+Math.round(tmp.z*18);
        if(taken.has(key)) continue;
        taken.add(key); r.usable[i]=1;
      }
    }
  }
  tick(head,orientation,seconds,pxPerRad) {
    const u=this.material.uniforms;
    u.uTime.value=seconds; u.uPixels.value=pxPerRad;

    if(!this.dirty && seconds-this.lastSample<.05) return;
    this.lastSample=seconds;
    if(this.dirty || this.centre.distanceToSquared(head)>.04) this.rebuild(head);

    // A forward head cone fits inside both eye views. Only points looked at in
    // this session get a birth time. The shader animates those points in place.
    inv.makeRotationFromQuaternion(orientation).setPosition(head).invert();
    for(const r of this.items.values()) {
      if(!r.active || !r.dots) continue;
      const g=r.dots.geometry, p=g.attributes.position.array, birth=g.attributes.born;
      const m=new THREE.Matrix4().multiplyMatrices(inv,r.obj.matrixWorld).elements;
      let changed=false;
      for(let i=0;i<r.usable.length;i++) {
        if(!r.usable[i]) continue;
        if(birth.array[i]>=0) continue;
        const a=p[3*i],b=p[3*i+1],c=p[3*i+2];
        const x=m[0]*a+m[4]*b+m[8]*c+m[12], y=m[1]*a+m[5]*b+m[9]*c+m[13];
        const z=m[2]*a+m[6]*b+m[10]*c+m[14];
        const radial=x*x+y*y;
        if(z<-.12 && radial<.39*z*z) {
          birth.array[i]=seconds;
          changed=true;
        }
      }
      if(changed) birth.needsUpdate=true;
    }
  }
}
