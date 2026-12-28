import * as T from 'three';
import {bounds,center} from './equipment.js?v=5';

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
 const header=new T.LineCurve3(vec(.12,0,0),vec(.12,0,length));
 const bar=new T.Mesh(new T.TubeGeometry(header,64,.019,12,false),hose);
 manifold.add(bar);
 // Link the four white fittings below the upper feed tube.
 const left=center(head.getObjectByName('StaticMesh17')).sub(port);
 const right=center(head.children.find(o=>o.name.startsWith('rope_connect_no_grabChildActor5'))).sub(port);
 const crossTube=new T.Mesh(new T.TubeGeometry(new T.LineCurve3(left,right),64,.012,12,false),hose);
 crossTube.name='Clamp crossover';
 manifold.add(crossTube);
 const stripe=new T.Mesh(new T.CylinderGeometry(.006,.006,length,12),rim);
 stripe.rotation.x=Math.PI/2;
 stripe.position.set(.103,0,length/2);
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
 function rackSocket(){return manifold.getWorldPosition(socketPosition);}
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
 // The supply has two visible free ends. The player can bring either
 // one to the other, and the other hose stays attached to its fitting.
 find('Clear_Connector_StaticMesh_StaticMesh1').visible=false;
 const pumpPort=bounds(find('Main_Bottom_Connector_StaticMesh'));
 const outlet=pumpPort.getCenter(vec());
 outlet.y=pumpPort.max.y;
 const reservoir=bounds(find('Liquid_Red_StaticMesh20'));
 const supplyLiquid=find('Red_StaticMesh19');
 supplyLiquid.scale.z*=.85;
 supplyLiquid.material=new T.MeshStandardMaterial({color:0xe14055,roughness:.45});
 const bottleShell=new T.MeshStandardMaterial({color:0xf1f5f8,transparent:true,opacity:.32,depthWrite:false});
 for(const name of ['Liquid_Red_StaticMesh20','White_StaticMesh20']){
   find(name).traverse(mesh=>{
     if(mesh.isMesh&&mesh.name.endsWith('_2'))mesh.material=bottleShell;
   });
 }
 const tank=reservoir.getCenter(vec());
 tank.y=reservoir.max.y;
 const red=new T.MeshStandardMaterial({color:0xd7283f,roughness:.45});
 const supply=new T.Group();
 supply.name='Red supply connection';
 scene.add(supply);
 function end(name,home,material){
   const connector=new T.Group();
   connector.name=name;
   connector.position.copy(home);
   supply.add(connector);
   const body=cylinder(connector,material,.033,.09,0);
   body.rotation.set(Math.PI/2,0,0);
   const cuff=cylinder(connector,hose,.038,.016,0);
   cuff.rotation.copy(body.rotation);
   const ring=new T.Mesh(new T.TorusGeometry(.06,.006,10,36),rim);
   connector.add(ring);
   const target=new T.Mesh(new T.BoxGeometry(.19,.19,.18),
     new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}));
   connector.add(target);
   const line=new T.Mesh(new T.BufferGeometry(),hose);
   supply.add(line);
   return {home,connector,target,line,ring};
 }
 const main=end('Main tube end',vec(-.93,.94,-1.51),hose);
 const liquid=end('Red tube end',vec(-.92,.94,-2.1),red);
 const ends=[main,liquid];
 // Reveal consecutive rings of the tube mesh, starting at the inlet.
 function flowPath(tube,reverse=false){
   const {path,tubularSegments,radius,radialSegments}=tube.geometry.parameters;
   const geometry=new T.TubeGeometry(path,tubularSegments,radius+.001,radialSegments,false);
   const stream=new T.Mesh(geometry,red);
   tube.add(stream);
   const stride=radialSegments*6;
   return (fraction,start=0)=>{
     const first=Math.round(T.MathUtils.clamp(start,0,1)*tubularSegments)*stride;
     const last=Math.round(T.MathUtils.clamp(fraction,0,1)*tubularSegments)*stride;
     geometry.setDrawRange(reverse?geometry.index.count-last:first,Math.max(0,last-first));
     stream.visible=last>first;
   };
 }
 const feedFlow=flowPath(bar);
 const crossoverFlow=flowPath(crossTube);
 function headerFlow(fraction){
   feedFlow(fraction);
   crossoverFlow(fraction);
 }
 const branchFlows=branches.map(line=>flowPath(line));
 const wasteTank=find('Liquid_Waste_StaticMesh20');
 const tankBounds=bounds(wasteTank);
 const tankCenter=tankBounds.getCenter(vec());
 const tankHeight=tankBounds.max.y;
 const wastePort=bounds(find('waste_Connector_StaticMesh_StaticMesh2'));
 const wasteOutlet=wastePort.getCenter(vec());
 wasteOutlet.z=wastePort.max.z;
 const wastePath=new T.CatmullRomCurve3([
   wasteOutlet,vec(-.62,.35,-1.58),vec(-.4,.22,-1.73),
   vec(-.18,.52,-2.18),vec(tankCenter.x,.64,tankCenter.z),
   vec(tankCenter.x,tankHeight,tankCenter.z)
 ]);
 const wasteHose=new T.Mesh(new T.TubeGeometry(wastePath,48,.014,12,false),hose);
 wasteHose.name='Waste hose';
 scene.add(wasteHose);
 const wasteFlow=flowPath(wasteHose);
 wasteTank.material=new T.MeshStandardMaterial({color:0xe6f2f7,transparent:true,opacity:.32,depthWrite:false});
 const originalFill=find('Waste_StaticMesh18');
 const fillLimit=bounds(originalFill).max.y;
 originalFill.visible=false;
 const collected=new T.Mesh(new T.CylinderGeometry(.104,.104,1,32),red);
 collected.name='Collected liquid';
 scene.add(collected);
 let drainLead;
 function drain(index,amount){
   const to=index===branches.length-1?1:(clamps[index].z-port.z)/length;
   const from=index===0?0:(clamps[index-1].z-port.z)/length;
   // Each horizontal branch empties before the shared vertical run.
   branchFlows[index](1-Math.min(1,amount*2));
   headerFlow(T.MathUtils.lerp(to,from,Math.max(0,amount*2-1)));
 }
 function flush(seconds){
   // Send the last liquid through the pump and into the waste bottle
   // only after the last branch and the vertical manifold are clear.
   const t=Math.min(1,seconds/2.4);
   drainLead(t*3,(t-.42)*3);
   wasteFlow((t-.33)*3,(t-.67)*3);
   const fraction=T.MathUtils.smoothstep(t,.55,1);
   collected.visible=fraction>0;
   collected.scale.y=(fillLimit-.005)*fraction;
   collected.position.set(tankCenter.x,.005+collected.scale.y/2,tankCenter.z);
   return t===1;
 }
 let inletFlows=[];
 const travelTime=2.2,branchTime=.55;
 function flow(index,elapsed){
   const inletTime=index===0?elapsed:travelTime;
   inletFlows[0](inletTime/.95);
   inletFlows[1]((inletTime-.95)/.45);
   inletFlows[2]((inletTime-1.4)/.8);
   const time=elapsed-(index===0?travelTime:0);
   const progress=T.MathUtils.clamp(time/branchTime,0,1);
   const from=index===0?0:clamps[index-1].z-port.z;
   const to=clamps[index].z-port.z;
   headerFlow(T.MathUtils.lerp(from,to,progress)/length);
   branchFlows[index]((time-branchTime)/branchTime);
   return Math.max(0,time-2*branchTime);
 }
 function route(line,points){
   line.geometry.dispose();
   line.geometry=new T.TubeGeometry(new T.CatmullRomCurve3(points),32,.014,12,false);
 }
 function positionEnd(end,position){
   end.connector.position.copy(position);
   if(end===main)route(main.line,[outlet,vec(-.68,.81,-1.61),vec(-.86,.73,-1.52),position]);
   else route(liquid.line,[tank,vec(.38,1,-2.7),vec(-.42,1.02,-2.33),vec(-.88,.81,-2.19),position]);
 }
 function snap(end,other){
   const offset=end===main ? .085 : -.085;
   return other.connector.position.clone().add(vec(0,0,offset));
 }
 function move(ray){
   const {target,grip,depth,offset}=drag;
   const point=grip?grip.getWorldPosition(vec()).add(offset):ray.at(depth,vec());
   const aimed=!grip&&ray.origin.distanceTo(target)<4&&ray.distanceToPoint(target)<.15;
   drag.snapped=point.distanceTo(target)<.18||aimed;
   drag.moved||=point.distanceTo(drag.start)>.04;
   rim.color.setHex(drag.snapped?0x00ec9e:0x159dff);
   const position=drag.snapped?target:point;
   if(drag.end)positionEnd(drag.end,position);
   else positionHandle(position);
 }
 function update(step,open){
   ready=(step===4&&open)||step===23;
   const connected=(step>=5&&step<=11)||(step>=24&&step<=28);
   handle.visible=lead.visible=manifold.visible=ready||connected;
   stripe.visible=leadStripe.visible=ready;
   blue.color.setHex(ready?0x0878db:0xf8faff);
   pick.visible=ring.visible=ready;
   for(const line of branches)line.visible=connected;
   if(drag?.hand)drag.hand.drag=null;
   drag=null;
   rim.color.setHex(0x159dff);
   if(ready||step===5||step===24)positionHandle(ready?home:rackSocket());
   if(step===1||step===12){
     lead.material=hose;
     headerFlow(0);
     for(const draw of branchFlows)draw(0);
     for(const line of [liquid.line,main.line,lead]){
       for(const child of line.children.slice()){child.geometry.dispose();line.remove(child);}
     }
     inletFlows=[];
   }
   if(step===1){
     collected.visible=false;
     wasteFlow(0);
   }
   wasteHose.visible=step>=26&&step<=28;
   if(step===26){
     drainLead=flowPath(lead);
     for(const draw of branchFlows)draw(1);
     headerFlow(1);
     drainLead(0);
     wasteFlow(0);
   }
   if(step===9){
     inletFlows=[flowPath(liquid.line),flowPath(main.line,true),flowPath(lead,true)];
     flow(0,0);
   }
   if(step===10){
     // The hose is full now. Its moving mesh can carry the final color.
     lead.material=red;
     const stream=lead.children[0];
     stream.geometry.dispose();
     lead.remove(stream);
   }
   supply.visible=step>=7&&step<=11;
   for(const end of ends){
     end.target.visible=end.ring.visible=step===7;
     if(step===7)positionEnd(end,end.home);
   }
 }
 return {
   targets:[pick,main.target,liquid.target],update,flow,drain,flush,
   get hand(){return drag?.hand},
   get active(){return !!drag},
   focus:()=>home.clone().lerp(rackSocket(),.5),
   supplyFocus:()=>main.home.clone().lerp(liquid.home,.5),
   follow(){if(handle.visible&&!ready)positionHandle(manifold.getWorldPosition(socketPosition));},
   begin(object,ray,hand,near){
     if(drag||!object?.visible)return false;
     const end=ends.find(e=>e.target===object);
     if(!end&&object!==pick)return false;
     const start=end?end.home:home;
     const target=end?snap(end,end===main?liquid:main):rackSocket().clone();
     const grip=near?(hand.grip?.visible?hand.grip:hand.c):null;
     const depth=ray.origin.distanceTo(start);
     drag={hand,grip,end,start:grip?start:ray.at(depth,vec()),target,depth,snapped:false,moved:false};
     if(grip)drag.offset=start.clone().sub(grip.getWorldPosition(vec()));
     if(hand)hand.drag={tube:true};
     return true;
   },
   move(ray){if(drag)move(ray);},
   release(cancel=false){
     if(!drag)return false;
     const {hand,end,snapped,moved,target}=drag;
     const connected=!cancel&&(snapped||(hand&&end&&!moved));
     if(hand)hand.drag=null;
     drag=null;
     rim.color.setHex(0x159dff);
     if(end)positionEnd(end,connected?target:end.home);
     else if(!connected)positionHandle(home);
     return !!connected;
   }
 };
}
