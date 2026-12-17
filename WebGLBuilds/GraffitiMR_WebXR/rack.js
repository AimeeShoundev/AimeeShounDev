import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const centre=new THREE.Vector3();
const tmp=new THREE.Vector3(),dir=new THREE.Vector3();
const inverse=new THREE.Matrix4();
const slotBox=new THREE.Box3();
const targetPoint=new THREE.Vector3();

function colourOf(mesh) {
  // The supplied GLB uses byte vertex colours on all sixty cans. Reading only
  // material.color returns white for every one of these parts.
  const c=mesh.geometry.getAttribute('color');
  if(!c) return mesh.material.color.clone();
  const k=c.normalized || c.array instanceof Float32Array ? 1 : 1/255;
  return new THREE.Color().setRGB(c.getX(0)*k,c.getY(0)*k,c.getZ(0)*k,THREE.SRGBColorSpace);
}

function solid(geometry,color) {
  const g=geometry.index ? geometry.toNonIndexed() : geometry;
  for(const key of Object.keys(g.attributes)) if(key!=='position') g.deleteAttribute(key);
  g.computeVertexNormals();
  const n=g.attributes.position.count, rgb=new Float32Array(n*3);
  for(let i=0;i<n;i++) color.toArray(rgb,i*3);
  g.setAttribute('color',new THREE.BufferAttribute(rgb,3));
  return g;
}

function batch(parent,parts,offset,mat) {
  const list=[];
  for(const p of parts) {
    const g=p.g;
    g.translate(-offset.x,-offset.y,-offset.z);
    if(p.map) {
      // The sign artwork in this model uses the opposite V convention.
      const uv=g.getAttribute('uv');
      for(let i=0;i<uv.count;i++) uv.setY(i,1-uv.getY(i));
      const label=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:p.map,side:THREE.DoubleSide,toneMapped:false}));
      label.name=p.name; parent.add(label);
    } else list.push(solid(g,p.colour));
  }
  if(list.length) {
    const body=new THREE.Mesh(mergeGeometries(list),mat);
    body.name=parent.name+' paintwork';
    parent.add(body);
    for(const g of list) g.dispose();
  }
}

export class PaintRack {
  constructor(scene) {
    this.root=new THREE.Group();
    this.root.name='Spray rack';
    scene.add(this.root);
    this.cans=[]; this.loaded=false;
    this.frame=new THREE.Group(); this.frame.name='Shelves';
    this.root.add(this.frame);
    const canvas=document.createElement('canvas');
    canvas.width=1280;canvas.height=104;
    const ctx=canvas.getContext('2d');
    ctx.beginPath();ctx.roundRect(2,2,1276,100,34);ctx.fillStyle='#0e1223';ctx.fill();
    ctx.lineWidth=4;ctx.strokeStyle='#7ae6fc';ctx.stroke();
    ctx.font='bold 45px Arial, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle='#f4fcff';ctx.fillText('Grip to hold   •   Trigger to spray   •   Grip to return',640,53,1200);
    const tex=new THREE.CanvasTexture(canvas);
    tex.colorSpace=THREE.SRGBColorSpace;
    this.instructions=new THREE.Mesh(new THREE.PlaneGeometry(1.61,1.61*104/1280),
      new THREE.MeshBasicMaterial({map:tex,transparent:true,toneMapped:false}));
    this.instructions.position.set(.05,2.045,.085);
    this.instructions.visible=false; this.root.add(this.instructions);
    this.mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.54,metalness:.09,side:THREE.DoubleSide});
    this.highlightMaterial=new THREE.MeshBasicMaterial({color:0x79faff,transparent:true,opacity:.9,
      depthWrite:false,depthTest:false,side:THREE.DoubleSide,toneMapped:false});
    this.ringGeometry=new THREE.TorusGeometry(.05,.003,5,32);
  }
  async load() {
    const {scene:model}=await new GLTFLoader().loadAsync('./assets/rack.glb');
    model.rotation.x=-Math.PI/2;
    model.updateMatrixWorld(true);
    const groups=new Map(),shelves=[];
    model.traverse(mesh=>{
      if(!mesh.isMesh) return;
      const name=mesh.name;
      const g=mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
      g.computeBoundingBox(); const pos=g.boundingBox.getCenter(new THREE.Vector3());
      const part={g,name,pos,colour:colourOf(mesh),map:mesh.material.map};
      const match=name.match(/^(can_\d\d_\d\d|eraser_can)_/);
      if(match) {
        if(!groups.has(match[1])) groups.set(match[1],[]);
        groups.get(match[1]).push(part);
      } else {
        // Face the wire back and tall shelf rails away from the player while
        // leaving the eraser holder and original sign on their labelled side.
        if(/^(back_wire|rear_crossbar|shelf_back_rail|shelf_front_lip)/.test(name))
          g.translate(0,0,-2*pos.z);
        if(name==='eraser_spray_sign') g.translate(.025,0,.205);
        shelves.push(part);
      }
    });
    batch(this.frame,shelves,new THREE.Vector3(),this.mat);
    for(const [name,parts] of groups) {
      const body=parts.find(p=>p.name.endsWith('_body'));
      const tip=parts.find(p=>p.name.endsWith('_nozzle'));
      if(!body || !tip) continue;
      const eraser=name==='eraser_can';
      // Mesh coordinates are baked in rack space. Rebase every part to the
      // centre of its own cylinder before the group ever leaves the shelf.
      const pivot=body.pos.clone();
      const home=pivot.clone();
      if(!eraser) home.z=.067;
      const nozzle=tip.pos.clone().sub(pivot);
      for(const part of parts) if(part.name.endsWith('_color_chip')) part.g.translate(0,0,2*(pivot.z-part.pos.z));
      const can=new THREE.Group(); can.name=name;
      batch(can,parts,pivot,this.mat);
      const nozzleDepth=eraser ? .022 : .016;
      const spout=new THREE.Mesh(new THREE.CylinderGeometry(.005,.006,.012,10),
        new THREE.MeshBasicMaterial({color:eraser?0x333846:0xecf1fb}));
      spout.rotation.x=Math.PI/2;
      spout.position.copy(nozzle); spout.position.z-=nozzleDepth-.005;
      can.add(spout); nozzle.z-=nozzleDepth+.002;
      const highlight=new THREE.Group();
      for(const y of [-1,1]) {
        const ring=new THREE.Mesh(this.ringGeometry,this.highlightMaterial);
        ring.rotation.x=Math.PI/2;
        ring.position.y=eraser ? .111*y : .077*y;
        if(eraser) ring.scale.setScalar(1.3);
        ring.renderOrder=72;
        highlight.add(ring);
      }
      highlight.visible=false; can.add(highlight);
      can.userData={isCan:true,isEraser:eraser,color:body.colour.getHex(),home,nozzle,highlight,
        half:eraser?new THREE.Vector3(.078,.16,.086):new THREE.Vector3(.057,.124,.062),
        owner:null};
      can.position.copy(home); this.root.add(can); this.cans.push(can);
    }
    model.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose();}});
    if(this.cans.length!==61) throw new Error('Rack is missing spray cans');
    this.loaded=true;
    this.root.updateMatrixWorld(true);
    return this.cans;
  }
  place(head,rot) {
    dir.set(0,0,-1).applyQuaternion(rot); dir.y=0;
    if(dir.lengthSq()<.0001) dir.set(0,0,-1);
    dir.normalize();
    const scale=THREE.MathUtils.clamp((head.y-.08)/1.36,.56,.625);
    this.instructions.visible=true;
    this.root.scale.setScalar(scale);
    this.root.position.copy(head).addScaledVector(dir,1.13);
    this.root.position.y=Math.max(.008,head.y-.095-scale*1.04);
    this.root.position.x+=dir.z*.10; this.root.position.z-=dir.x*.10;
    this.root.rotation.set(0,Math.atan2(-dir.x,-dir.z),0);
    this.root.updateMatrixWorld(true);
  }
  clearHighlights() {
    for(const c of this.cans) c.userData.highlight.visible=false;
  }
  // Both a near squeeze and a distance pick are supported. Rack slots are
  // slightly wider than the cylinder for forgiving, stable selection.
  pick(ray,gripPosition=null,desktop=false) {
    if(!this.root.visible || !this.loaded) return null;
    this.root.updateWorldMatrix(true,false);
    inverse.copy(this.root.matrixWorld).invert();
    const localRay=ray.clone().applyMatrix4(inverse);
    let choice=null,nearest=Infinity,nearCan=null,nearDist=Infinity;
    if(gripPosition) centre.copy(gripPosition).applyMatrix4(inverse);
    for(const c of this.cans) {
      const {owner,home,half}=c.userData;
      if(owner) continue;
      slotBox.min.copy(home).sub(half);
      slotBox.max.copy(home).add(half);
      if(gripPosition) {
        slotBox.clampPoint(centre,tmp);
        const dist=centre.distanceTo(tmp)*this.root.scale.x;
        const rank=dist+centre.distanceTo(home)*.2;
        if(dist<.102 && rank<nearDist) {nearDist=rank;nearCan=c;}
      }
      // Evaluate aim at the can centre plane. A thick box can inadvertently
      // steal the neighbouring colour on angled rays from the other hand.
      const dz=localRay.direction.z;
      if(Math.abs(dz)<1e-6) continue;
      const t=(home.z-localRay.origin.z)/dz;
      if(t<0) continue;
      localRay.at(t,tmp);
      if(Math.abs(tmp.x-home.x)<=half.x && Math.abs(tmp.y-home.y)<=half.y) {
        tmp.z+=dz<0 ? half.z : -half.z;
        tmp.applyMatrix4(this.root.matrixWorld);
        const d=tmp.distanceTo(ray.origin);
        if(d<nearest && d<(desktop?15:4.5)) {
          targetPoint.copy(tmp); nearest=d; choice=c;
        }
      }
    }
    if(nearCan) return {can:nearCan,near:true,point:nearCan.getWorldPosition(new THREE.Vector3())};
    return choice?{can:choice,near:false,point:targetPoint.clone()}:null;
  }
  snap(can,hand) {
    if(!can || can.userData.owner || hand.held || !hand.grip.visible) return false;
    can.userData.owner=hand; can.userData.highlight.visible=false; hand.held=can;
    // A physical grip is the parent. The pointing pose determines aim only.
    hand.grip.add(can);
    can.position.set(0,0,0); can.scale.setScalar(1);
    hand.model.visible=false;
    this.orient(hand);
    return true;
  }
  orient(hand) {
    if(!hand.held) return;
    const can=hand.held;
    if(hand.ctrl.visible) {
      hand.grip.getWorldQuaternion(hand.gripQ);
      hand.ctrl.getWorldQuaternion(hand.aimQ);
      can.quaternion.copy(hand.gripQ).invert().multiply(hand.aimQ);
    }
    can.updateWorldMatrix(true,false);
  }
  returnCan(hand) {
    const can=hand.held;
    if(!can) return;
    this.root.add(can);
    can.position.copy(can.userData.home); can.quaternion.identity(); can.scale.setScalar(1);
    can.userData.owner=null; can.userData.highlight.visible=false;
    hand.held=null; hand.model.visible=true;
    can.updateWorldMatrix(true,true);
  }
}
