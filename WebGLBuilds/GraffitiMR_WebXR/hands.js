import * as THREE from 'three';
import {XRControllerModelFactory} from 'three/addons/webxr/XRControllerModelFactory.js';
import {findSurface} from './paint.js';

const FORWARD=new THREE.Vector3(0,0,-1), Z=new THREE.Vector3(0,0,1);
const at=new THREE.Vector3(),direction=new THREE.Vector3(),gripPos=new THREE.Vector3();
const controllerFactory=new XRControllerModelFactory();
const ballGeo=new THREE.SphereGeometry(.009,12,8);
const dotGeo=new THREE.RingGeometry(.81,1,44),edgeGeo=new THREE.RingGeometry(1,1.09,44);
const flat=colour=>new THREE.MeshBasicMaterial({color:colour,toneMapped:false,
  side:THREE.DoubleSide,transparent:true,depthWrite:false});

function indicator(scene) {
  const point=new THREE.Mesh(ballGeo,flat(0x9efbff));
  const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3()]),
    new THREE.LineBasicMaterial({color:0x65eafa,transparent:true,opacity:.64,depthWrite:false}));
  line.frustumCulled=false;
  const ring=new THREE.Mesh(dotGeo,flat(0xffffff));
  const edge=new THREE.Mesh(edgeGeo,flat(0x171528)); ring.add(edge);
  point.renderOrder=ring.renderOrder=edge.renderOrder=82;
  // A small mist at the nozzle provides feedback without a full-screen effect.
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(48*3),3).setUsage(THREE.DynamicDrawUsage));
  const mist=new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:.004,transparent:true,opacity:.55,
    depthWrite:false,toneMapped:false}));
  mist.frustumCulled=false; mist.renderOrder=73;
  scene.add(point,line,ring,mist);
  point.visible=line.visible=ring.visible=mist.visible=false;
  return {point,line,ring,mist};
}
function hide(h) {
  h.point.visible=h.line.visible=h.ring.visible=h.mist.visible=false;
}
function pickupGuide(h,choice) {
  choice.can.userData.highlight.visible=true;
  if(choice.near) return;
  h.point.visible=h.line.visible=true;
  h.point.position.copy(choice.point);
  const p=h.line.geometry.attributes.position;
  p.setXYZ(0,at.x,at.y,at.z);
  p.setXYZ(1,choice.point.x,choice.point.y,choice.point.z);
  p.needsUpdate=true;
}
function sprayGuide(h,hit,radius,active,ms) {
  const data=h.held.userData;
  const colour=data.isEraser?0xfff6e6:data.color;
  h.ring.position.copy(hit.point).addScaledVector(hit.normal,.006);
  h.ring.quaternion.setFromUnitVectors(Z,hit.normal);
  h.ring.scale.setScalar(radius*(data.isEraser?1.65:1));
  h.ring.material.color.setHex(colour);
  h.ring.visible=true;
  if(!active) return;
  h.mist.visible=true;
  h.mist.position.copy(at); h.mist.quaternion.copy(h.aimQ);
  h.mist.material.color.setHex(colour);
  const attr=h.mist.geometry.attributes.position;
  const span=Math.min(.24,hit.distance);
  for(let i=0;i<attr.count;i++) {
    const t=(ms*.0035+i*.618034)%1, a=i*2.4;
    const r=(.0008+t*.013)*(1+(i%7))*.119;
    attr.setXYZ(i,r*Math.cos(a),r*Math.sin(a),-span*t);
  }
  attr.needsUpdate=true;
}

export class SprayHands {
  constructor(scene,renderer,rack,state) {
    this.rack=rack; this.state=state;
    this.hands=[];
    for(let i=0;i<2;i++) {
      const ctrl=renderer.xr.getController(i),grip=renderer.xr.getControllerGrip(i);
      const model=controllerFactory.createControllerModel(grip);
      grip.add(model); scene.add(ctrl,grip);
      const h={ctrl,grip,model,gripQ:new THREE.Quaternion(),aimQ:new THREE.Quaternion(),caster:new THREE.Raycaster(),
        source:null,held:null,trigger:false,tap:false,pendingGrip:false,gripDown:false,menuDown:false,clickAt:-Infinity,
        ...indicator(scene)};
      h.caster.far=10; h.caster.near=.012;
      this.hands.push(h);
      ctrl.addEventListener('connected',e=>{h.source=e.data; h.manual=false;});
      ctrl.addEventListener('disconnected',()=>{
        const returned=!!h.held;
        this.drop(h); h.source=null; h.gripDown=h.menuDown=false;
        if(returned && this.state.scan?.ready) this.state.showRack();
      });
      ctrl.addEventListener('squeezestart',()=>{
        if(this.state.scan?.ready) this.queueGrip(h);
        else this.state.scan?.grip();
      });
      ctrl.addEventListener('selectstart',()=>{
        if(!this.state.scan?.ready) { this.state.scan?.press(); return; }
        if(!h.held) return;
        h.trigger=h.tap=true;
      });
      ctrl.addEventListener('selectend',()=>{
        h.trigger=false; if(!h.tap) this.state.book?.end(h);
      });
    }
  }
  queueGrip(h,origin='event') {
    const t=performance.now();
    // Some controllers send both a squeeze event and a gamepad edge for one press.
    if(h.pendingGrip || (origin!==h.origin && t-h.clickAt<160)) return;
    h.origin=origin;
    h.pendingGrip=true; h.clickAt=t;
  }
  stop(h) {
    h.pendingGrip=h.trigger=h.tap=false;
    this.state.book?.end(h); hide(h);
  }
  drop(h) {
    this.stop(h);
    this.rack.returnCan(h);
  }
  lock() {
    this.rack.clearHighlights();
    for(const h of this.hands) {this.drop(h);h.clickAt=-Infinity;}
    this.rack.root.visible=false;
  }
  pause() {
    this.rack.clearHighlights();
    for(const h of this.hands) this.stop(h);
  }
  tick(ms,frame) {
    this.rack.clearHighlights();
    const {scan,book}=this.state;
    if(!scan?.ready || !book) {this.pause();return;}
    const surfaces=scan.field.targets();
    const sources=Array.from(frame.session.inputSources);
    for(const [i,h] of this.hands.entries()) {
      hide(h);
      // Handle already-connected devices in browsers which deliver the input
      // sources before Three installs its session listener.
      if(!h.source && sources[i]?.gripSpace && !this.hands.some(o=>o.source===sources[i])) {
        h.source=sources[i]; h.manual=true;
      }
      const source=h.source;
      if(!source || !sources.includes(source)) {
        if(h.held) {this.drop(h);this.state.showRack();}
        h.source=null; h.manual=false; continue;
      }
      if(h.manual) {
        for(const [node,space] of [[h.ctrl,source.targetRaySpace],[h.grip,source.gripSpace]]) {
          let pose=null;
          try { if(space) pose=frame.getPose(space,scan.ref); } catch {}
          node.visible=!!pose;
          if(pose) {
            node.matrix.fromArray(pose.transform.matrix);
            node.matrix.decompose(node.position,node.quaternion,node.scale); node.matrixWorldNeedsUpdate=true;
          }
        }
      }
      const buttons=source.gamepad?.buttons;
      const gripDown=!!buttons?.[1]?.pressed, menu=!!buttons?.[5]?.pressed;
      if(gripDown && !h.gripDown) this.queueGrip(h,'gamepad');
      h.gripDown=gripDown;
      if(menu && !h.menuDown) {
        if(this.rack.root.visible) this.rack.root.visible=false;
        else this.state.showRack();
      }
      h.menuDown=menu;
      if(!h.grip.visible || !h.ctrl.visible || !source.gripSpace) {
        this.stop(h); continue;
      }
      if(h.manual) {
        const pressed=!!buttons?.[0]?.pressed;
        if(!pressed && h.trigger) book.end(h);
        h.trigger=pressed && !!h.held;
      }
      const click=h.pendingGrip; h.pendingGrip=false;
      if(click && h.held) {
        this.drop(h); this.state.showRack();
        continue;
      }
      if(!h.held) {
        h.ctrl.getWorldPosition(at); h.ctrl.getWorldQuaternion(h.aimQ);
        direction.copy(FORWARD).applyQuaternion(h.aimQ);
        h.caster.set(at,direction);
        h.grip.getWorldPosition(gripPos);
        const choice=this.rack.pick(h.caster.ray,gripPos);
        if(!choice) {
          if(click && !this.rack.root.visible) this.state.showRack();
          continue;
        }
        if(!click) {pickupGuide(h,choice);continue;}
        if(!this.rack.snap(choice.can,h)) continue;
        this.rack.root.visible=false;
        this.rack.clearHighlights();
        for(const other of this.hands) if(!other.held) hide(other);
        this.state.picked(choice.can);
      }
      this.rack.orient(h);
      at.copy(h.held.userData.nozzle).applyMatrix4(h.held.matrixWorld);
      direction.copy(FORWARD).applyQuaternion(h.aimQ);
      h.caster.set(at,direction);
      const hit=findSurface(h.caster,surfaces);
      const active=h.trigger||h.tap;
      const radius=this.state.radius;
      if(hit) sprayGuide(h,hit,radius,active,ms);
      if(active) book.stroke(h,h.held,hit,radius);
      if(h.tap && !h.trigger) book.end(h);
      h.tap=false;
    }
  }
}
