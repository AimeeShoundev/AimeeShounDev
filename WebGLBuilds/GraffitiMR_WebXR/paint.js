import * as THREE from 'three';

const Z=new THREE.Vector3(0,0,1);
const rot=new THREE.Quaternion(), scale=new THREE.Vector3();
const hide=new THREE.Matrix4().makeScale(0,0,0);
const BATCH=384;
const matrixInverse=new THREE.Matrix4(), inkColour=new THREE.Color();
const temp=new THREE.Vector3(), tmpNormal=new THREE.Vector3();
const segment=new THREE.Line3(), closest=new THREE.Vector3();

// A fixed soft spray tip, shared by all colours and both controllers.
function makeTip() {
  const size=96,buf=new Uint8Array(4*size*size);
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    const d=Math.hypot(x+.5-size/2,y+.5-size/2)/(size/2);
    const grain=((x*9157 ^ y*13331 ^ x*y*47) & 255)/255;
    const a=Math.max(0,1-THREE.MathUtils.smoothstep(d,.33+.16*grain,.96));
    const i=(y*size+x)*4;
    buf[i]=buf[i+1]=buf[i+2]=255; buf[i+3]=Math.round(238*a);
  }
  const map=new THREE.DataTexture(buf,size,size,THREE.RGBAFormat);
  map.magFilter=map.minFilter=THREE.LinearFilter; map.needsUpdate=true;
  return map;
}

export function findSurface(raycaster,surfaces) {
  raycaster.firstHitOnly=true;
  const hits=raycaster.intersectObjects(surfaces,false);
  let hit=hits.find(h=>h.object.visible && h.object.userData.paintable && h.face);
  if(!hit) return null;
  // A global scene mesh and a labelled wall can overlap. Prefer the planar
  // solution only if both surfaces agree to within three centimetres.
  if(hit.object.userData.isMesh) {
    const plane=hits.find(h=>h.object.visible && h.object.userData.paintable && !h.object.userData.isMesh &&
      h.face && h.distance<=hit.distance+.03);
    if(plane) hit=plane;
  }
  const n=hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
  if(n.dot(raycaster.ray.direction)>0) n.negate();
  return {object:hit.object,point:hit.point,normal:n,distance:hit.distance};
}

function display(mark,visible) {
  mark.visible=visible;
  mark.batch.setMatrixAt(mark.slot,visible?mark.matrix:hide);
  mark.batch.instanceMatrix.needsUpdate=true;
}

export class PaintBook {
  constructor(scene) {
    this.group=new THREE.Group(); this.group.name='Surface paint'; scene.add(this.group);
    this.tip=makeTip(); this.geo=new THREE.PlaneGeometry(2,2);
    this.mat=new THREE.MeshBasicMaterial({map:this.tip,transparent:true,depthWrite:false,alphaTest:.004,
      side:THREE.DoubleSide,toneMapped:false});
    this.mat.forceSinglePass=true;
    this.layers=new Map(); this.actions=[]; this.redoLog=[]; this.active=new Map();
    this.serial=0;
  }
  layerFor(surface) {
    const key=surface.userData.source || surface;
    let layer=this.layers.get(key);
    if(!layer) {
      const group=new THREE.Group();
      group.matrixAutoUpdate=false;
      group.matrix.copy(surface.matrixWorld); group.matrixWorldNeedsUpdate=true;
      this.group.add(group);
      layer={key,group,marks:[],batch:null};
      this.layers.set(key,layer);
    }
    return layer;
  }
  sync(field) {
    for(const l of this.layers.values()) {
      const row=field.items.get(l.key);
      l.group.visible=!!row?.active;
      if(row?.active && !l.group.matrix.equals(row.obj.matrixWorld)) {
        l.group.matrix.copy(row.obj.matrixWorld);
        l.group.matrixWorldNeedsUpdate=true;
      }
    }
  }
  stamp(layer,p,n,radius,colour,ops) {
    let batch=layer.batch;
    if(!batch || batch.count===BATCH) {
      batch=new THREE.InstancedMesh(this.geo,this.mat,BATCH);
      batch.count=0; batch.frustumCulled=false;
      batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      batch.renderOrder=20+(this.serial++%2048)/2048;
      layer.group.add(batch); layer.batch=batch;
    }
    const slot=batch.count++;
    rot.setFromUnitVectors(Z,n);
    const matrix=new THREE.Matrix4().compose(temp.copy(p).addScaledVector(n,.0028),
      rot,scale.set(radius,radius,1));
    const mark={slot,batch,matrix,p:p.clone(),radius,visible:true};
    batch.setColorAt(slot,inkColour.setHex(colour)); batch.instanceColor.needsUpdate=true;
    display(mark,true);
    layer.marks.push(mark);
    ops.push({mark,paint:true});
  }
  stroke(hand,can,hit,radius) {
    if(!can || !hit) { this.gap(hand); return; }
    const layer=this.layerFor(hit.object);
    matrixInverse.copy(hit.object.matrixWorld).invert();
    const p=hit.point.clone().applyMatrix4(matrixInverse);
    const n=hit.normal.clone().transformDirection(matrixInverse);
    let stroke=this.active.get(hand);
    if(!stroke) {
      stroke={ops:[],prev:null}; this.active.set(hand,stroke);
    }
    const prev=stroke.prev, erasing=can.userData.isEraser;
    const dist=prev?p.distanceTo(prev.p):Infinity;
    const connect=prev && prev.layer===layer && prev.can===can &&
      dist<Math.max(.35,9*radius) && prev.n.dot(n)>.93 && Math.abs(temp.subVectors(p,prev.p).dot(n))<.025;
    if(connect && dist<Math.max(.0015,radius*.13)) return;
    const initial=stroke.ops.length;
    if(erasing) {
      segment.set(connect?prev.p:p,p);
      for(const mark of layer.marks) {
        if(!mark.visible) continue;
        if(connect && dist>1e-5) segment.closestPointToPoint(mark.p,true,closest);
        else closest.copy(p);
        if(closest.distanceToSquared(mark.p) < (radius*1.65+mark.radius*.38)**2) {
          display(mark,false); stroke.ops.push({mark,paint:false});
        }
      }
    } else {
      // Interpolate on one continuous surface. A missed ray always breaks the line.
      const count=connect ? Math.min(36,Math.ceil(dist/(radius*.43))) : 1;
      for(let i=1;i<=count;i++) {
        const pos=connect?closest.lerpVectors(prev.p,p,i/count):p;
        const normal=connect?tmpNormal.lerpVectors(prev.n,n,i/count).normalize():n;
        this.stamp(layer,pos,normal,radius,can.userData.color,stroke.ops);
      }
    }
    if(!initial && stroke.ops.length) { this.actions.push(stroke.ops); this.redoLog.length=0; }
    stroke.prev={p,n,layer,can};
  }
  gap(hand) { const stroke=this.active.get(hand); if(stroke) stroke.prev=null; }
  end(hand) { this.active.delete(hand); }
  undo() {
    this.active.clear();
    const ops=this.actions.pop(); if(!ops) return;
    for(let i=ops.length-1;i>=0;i--) display(ops[i].mark,!ops[i].paint);
    this.redoLog.push(ops);
  }
  redo() {
    const ops=this.redoLog.pop(); if(!ops) return;
    for(const op of ops) display(op.mark,op.paint);
    this.actions.push(ops);
  }
  clear() {
    for(const l of this.layers.values()) for(const b of l.group.children) b.dispose();
    this.group.clear(); this.layers.clear(); this.active.clear();
    this.actions.length=this.redoLog.length=this.serial=0;
  }
  dispose() {
    this.clear(); this.group.removeFromParent(); this.geo.dispose(); this.mat.dispose(); this.tip.dispose();
  }
}
