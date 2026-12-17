import * as T from 'three';
import {PANEL_W,PANEL_H,buttonAt} from './sphinx-panel-v9.js';

// One allocation per controller; a straight spline/beam and endpoint follow the
// measured ray hit. No continuously rebuilt geometry or added texture dependencies.
export function createMenuPointer(target){
 const group=new T.Group();group.name='Menu laser and endpoint';group.visible=false;
 const material=()=>new T.MeshBasicMaterial({color:0xffeed1,toneMapped:false,transparent:true,depthWrite:false});
 const beam=new T.Mesh(new T.CylinderGeometry(.0028,.0028,1,8,1,true),material());
 beam.rotation.x=Math.PI/2;
 const ball=new T.Mesh(new T.SphereGeometry(.016,12,8),material());
 const halo=new T.Mesh(new T.SphereGeometry(.023,12,8),new T.MeshBasicMaterial({
  color:0xffeed1,transparent:true,opacity:.16,depthWrite:false,toneMapped:false
 }));
 beam.material.opacity=.85;ball.material.opacity=1;
 beam.renderOrder=10;halo.renderOrder=11;ball.renderOrder=12;
 group.add(beam,halo,ball);target.add(group);
 function update(distance,index=-1,pressed=false){
  if(!Number.isFinite(distance)||distance<=.025){group.visible=false;return}
  group.visible=true;
  const end=Math.max(.025,distance-.008);
  beam.scale.y=end;
  beam.position.z=-end/2;
  ball.position.z=halo.position.z=-end;
  const hot=index>=0;
  const color=pressed?0x94ffe0:hot?0xffdc83:0xffeed1;
  beam.material.color.setHex(color);ball.material.color.setHex(color);halo.material.color.setHex(color);
  ball.scale.setScalar(pressed?1.24:hot?1.12:1);
  halo.scale.setScalar(pressed?1.4:hot?1.16:1);
  halo.material.opacity=pressed?.34:hot?.25:.13;
 }
 return {group,beam,ball,halo,update,hide:()=>{group.visible=false}}
}

export function createMenuRay(board){
 const ray=new T.Raycaster(undefined,undefined,.025,5),p=new T.Vector3(),q=new T.Quaternion(),v=new T.Vector3();
 return function hitMenu(target){
  if(!target)return null;
  board.updateWorldMatrix(true,false);
  target.getWorldPosition(p);target.getWorldQuaternion(q);
  v.set(0,0,-1).applyQuaternion(q).normalize();ray.set(p,v);
  const hit=ray.intersectObject(board,false)[0];
  if(!hit?.uv)return null;
  return {distance:hit.distance,index:buttonAt(hit.uv.x*PANEL_W,(1-hit.uv.y)*PANEL_H)}
 };
}

// WebXR controllers differ in their haptic capabilities. Visual feedback is
// independent; unsupported or rejected pulses should never interrupt gameplay.
export function menuPulse(input,intensity,duration){
 try{
  const actuator=input?.gamepad?.hapticActuators?.[0];
  if(actuator?.pulse) Promise.resolve(actuator.pulse(intensity,duration)).catch(()=>{});
 }catch{}
}
