import * as T from 'three';
import {bounds,center} from './equipment.js';

export function installTubing(scene,find,head,clamps){
 const vec=(x,y,z)=>new T.Vector3(x,y,z);
 const hose=new T.MeshStandardMaterial({color:0xf8faff,roughness:.42});
 const blue=new T.MeshStandardMaterial({color:0x0878db,roughness:.38});
 const rim=new T.MeshBasicMaterial({color:0x159dff,toneMapped:false});
 // Use the exposed end of the upper pump fitting, separate from the
 // supply socket used in step 7.
 const fitting=bounds(find('Red_Connector_StaticMesh_StaticMesh'));
 const anchor=fitting.getCenter(vec());
 anchor.z=fitting.max.z;
 find('Grab_Sphere_2').visible=false;
 const home=vec(-.63,1.03,-1.56);
 const port=vec(-.17,1.135,-1.215);
 const handle=new T.Group();
 handle.name='Tube connector';
 scene.add(handle);
 const manifold=new T.Group();
 manifold.name='Four-clamp manifold';
 head.add(manifold);
 manifold.position.copy(head.worldToLocal(port.clone()));

 function cylinder(parent,material,radius,length,x){
   const mesh=new T.Mesh(new T.CylinderGeometry(radius,radius,length,32),material);
   mesh.rotation.z=Math.PI/2;
   mesh.position.x=x;
   parent.add(mesh);
   return mesh;
 }
 cylinder(handle,hose,.041,.15,-.02);
 cylinder(handle,blue,.049,.035,.045);
 cylinder(handle,blue,.045,.02,-.09);
 cylinder(handle,hose,.023,.05,.08);
 const pick=new T.Mesh(new T.BoxGeometry(.29,.19,.19),
   new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}));
 handle.add(pick);

 // The coupling and its four outlets move with the rack.
 cylinder(manifold,blue,.062,.055,.085);
 const ring=new T.Mesh(new T.TorusGeometry(.082,.009,12,48),rim);
 ring.rotation.y=Math.PI/2;
 ring.position.x=.047;
 manifold.add(ring);
 const length=.84;
 const bar=new T.Mesh(new T.CylinderGeometry(.019,.019,length,20),hose);
 bar.rotation.x=Math.PI/2;
 bar.position.set(.12,0,length/2);
 manifold.add(bar);
 const stripe=new T.Mesh(new T.CylinderGeometry(.006,.006,length,12),rim);
 stripe.rotation.copy(bar.rotation);
 stripe.position.copy(bar.position);
 stripe.position.x-=.017;
 manifold.add(stripe);
 const caps=head.children.filter(o=>o.name.startsWith('Blue_Caps_Top_')).sort((a,b)=>center(a).z-center(b).z);
 const branches=clamps.map((clamp,i)=>{
   const cap=center(caps[i]);
   const path=[vec(port.x+.12,port.y,clamp.z),vec(clamp.x-.035,clamp.y+.08,clamp.z),
     clamp,vec(cap.x,cap.y+.045,cap.z),cap];
   const curve=new T.CatmullRomCurve3(path.map(p=>p.clone().sub(port)));
   const line=new T.Mesh(new T.TubeGeometry(curve,32,.012,12,false),hose);
   line.name='Clamp tube '+(i+1);
   manifold.add(line);
   return line;
 });
 const lead=new T.Mesh(new T.BufferGeometry(),hose);
 lead.name='Supply hose';
 const leadStripe=new T.Mesh(new T.BufferGeometry(),rim);
 scene.add(lead,leadStripe);
 const socketPosition=vec(0,0,0);
 let drag=null,ready=false;
 function positionHandle(position){
   handle.position.copy(position);
   const start=handle.localToWorld(vec(-.096,0,0));
   const elbow=start.clone().add(vec(-.035,-.05,-.035));
   const bend=start.clone().lerp(anchor,.58);
   bend.y=Math.max(.1,Math.min(start.y,anchor.y)-.24);
   bend.x-=.09;
   const outlet=anchor.clone().add(vec(0,0,.065));
   const curve=new T.CatmullRomCurve3([start,elbow,bend,outlet,anchor]);
   lead.geometry.dispose();
   lead.geometry=new T.TubeGeometry(curve,32,.018,12,false);
   leadStripe.geometry.dispose();
   leadStripe.geometry=new T.TubeGeometry(curve,32,.006,8,false);
   leadStripe.position.x=-.016;
 }
 const left=find('Clear_Connector_StaticMesh_StaticMesh1');
 const socket=center(find('Main_Bottom_Connector_StaticMesh'));
 const leftHome=left.position.clone();
 const leftStart=center(left);
 const loose=vec(-.81,.63,-1.55);
 const reservoir=center(find('Liquid_Red_StaticMesh20'));
 reservoir.y=.88;
 function segment(){
   const mesh=new T.Mesh(new T.CylinderGeometry(.009,.009,1,12),hose);
   scene.add(mesh);return mesh;
 }
 function connect(mesh,a,b){
   mesh.position.lerpVectors(a,b,.5);
   const direction=b.clone().sub(a);
   mesh.scale.y=direction.length();
   mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),direction.normalize());
 }
 const feed=segment(),supply=segment();
 function move(ray){
   const distance=ray.origin.distanceTo(port);
   const point=drag.grip?drag.grip.getWorldPosition(vec()).add(drag.offset):ray.at(drag.depth,vec());
   const near=point.distanceTo(port)<.18;
   const aimed=!drag.grip&&distance<4&&ray.distanceToPoint(port)<.15;
   drag.snapped=near||aimed;
   rim.color.setHex(drag.snapped?0x00ec9e:0x159dff);
   positionHandle(drag.snapped?port:point);
 }
 function update(step,open){
   ready=step===4&&open;
   const connected=step>=5&&step<=11;
   handle.visible=lead.visible=manifold.visible=ready||connected;
   stripe.visible=leadStripe.visible=ready;
   blue.color.setHex(ready?0x0878db:0xf8faff);
   pick.visible=ready;
   ring.visible=ready;
   for(const line of branches)line.visible=connected;
   if(drag?.hand)drag.hand.drag=null;
   drag=null;
   rim.color.setHex(0x159dff);
   if(ready||connected)positionHandle(ready?home:manifold.getWorldPosition(socketPosition));
   left.visible=step>=7;
   feed.visible=step>=7;
   supply.visible=step>=8;
   if(step>=7){
     const end=step===7?loose:socket;
     left.position.copy(leftHome).add(left.parent.worldToLocal(end.clone()).sub(left.parent.worldToLocal(leftStart.clone())));
     const pumpPort=vec(-.64,.74,-1.74);
     connect(feed,pumpPort,end);
     connect(supply,pumpPort,reservoir);
   }
 }
 return {
   left,pick,update,
   get hand(){return drag?.hand},
   get active(){return !!drag},
   focus:()=>home.clone().lerp(port,.5),
   follow(){if(handle.visible&&!ready)positionHandle(manifold.getWorldPosition(socketPosition));},
   begin(ray,hand,near){
     if(!ready||drag)return false;
     const grip=near?(hand.grip?.visible?hand.grip:hand.c):null;
     drag={hand,grip,depth:ray.origin.distanceTo(home),snapped:false};
     if(grip)drag.offset=home.clone().sub(grip.getWorldPosition(vec()));
     if(hand)hand.drag={tube:true};
     return true;
   },
   move(ray){if(drag)move(ray);},
   release(cancel=false){
     if(!drag)return false;
     const connected=drag.snapped&&!cancel;
     if(drag.hand)drag.hand.drag=null;
     drag=null;
     if(!connected){
       rim.color.setHex(0x159dff);
       positionHandle(home);
     }
     return connected;
   }
 };
}
