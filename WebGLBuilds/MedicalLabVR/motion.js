import {installClamps} from './clamps.js';
import {installLatches} from './latches.js';
import {installBays} from './bays.js';
import {checklist} from './hands.js';
import * as T from 'three';

// The export contains several poses of the same equipment. Keep the moving
// parts in world-space pivot groups to preserve their imported transforms.
export function installMotion(lab,scene,texture,obstacles){
 const objects=[];
 lab.traverse(o=>objects.push(o));
 const find=name=>lab.getObjectByName(name);
 function pivot(parent,x,y,z,parts){
   const group=new T.Group();
   group.position.set(x,y,z);
   scene.add(group);
   for(const part of parts) group.attach(part);
   if(parent!==scene) parent.attach(group);
   return group;
 }
 const targets=[],motions=[];
 const panel=checklist(scene,texture);
 const complete=panel.complete;
 function control(labels,position,parts,seconds,apply,width=.48,completedLabel){
   const maps=labels.map((label,i)=>texture(512,128,(g,w,h)=>{
     g.fillStyle=i?'#8df5da':'#103444';
     g.beginPath();g.roundRect(4,4,w-8,h-8,32);g.fill();
     g.strokeStyle='#76e9da';g.lineWidth=6;g.stroke();
     g.fillStyle=i?'#103444':'#f6ffff';g.font='bold 49px system-ui';
     g.textAlign='center';g.textBaseline='middle';g.fillText(label,256,63,460);
   }));
   const tag=new T.Sprite(new T.SpriteMaterial({map:maps[0],transparent:true,depthWrite:false,toneMapped:false}));
   tag.scale.set(width,width/4,1);tag.position.set(...position);scene.add(tag);
   let progress=0,goal=0;
   function set(value){goal=value;tag.material.map=maps[goal];}
   function finish(){
     if(goal===1&&completedLabel)complete(completedLabel);
   }
   const select=()=>{
     if(tag===cartControl.tag){if(ready()&&!owner)rolling=true;return;}
     if(tag===rackControl.tag&&(!docked||!jaws.done))return;
     if(!owner&&!bays.active)set(1-goal);
   };
   for(const part of [tag,...parts])part.traverse(o=>{
     if(o.isMesh||o.isSprite){o.userData.activate=select;targets.push(o);}
   });
   const action={tag,select,apply,
     get finished(){return panel.has(completedLabel)},
     snap(value){set(value);progress=value;apply(value);finish()},
     reset(){set(0);progress=0;apply(0);},
     update(dt){
       if(progress===goal)return;
       progress=T.MathUtils.clamp(progress+(goal?1:-1)*dt/seconds,0,1);
       apply(progress*progress*(3-2*progress));
       if(progress===goal)finish();
     }
   };
   motions.push(action);
   return action;
 }
 const doors=[pivot(scene,-2.35,.7,2.4,[find('Incubator_Left_Door')]),
              pivot(scene,-4.2,.7,2.4,[find('Incubator_Right_Door')])];
 const doorControl=control(['Open doors','Close doors'],[-3.26,1.46,2.23],doors,.95,t=>{
   doors[0].rotation.y=-t*1.48;doors[1].rotation.y=t*1.48;
 },.67,'Incubator doors opened');

 const cart=pivot(scene,-.96,0,-.83,[find('Cell_Factories_BP_aimee_C_1')]);
 const bays=installBays(scene,cart,targets,complete);
 const wheels=objects.filter(o=>/^Wheel_StaticMesh\d*$/.test(o.name)&&o.parent===cart.children[0])
   .map(o=>pivot(cart,...new T.Box3().setFromObject(o,true).getCenter(new T.Vector3()).toArray(),[o]));
 const boxes=obstacles.filter(b=>Math.abs(b.getCenter(new T.Vector3()).x+.96)<.06);
 const dockFrame=find('Cart_Skeleton_Static_Mesh');
 const destination=new T.Box3().setFromObject(dockFrame,true).getCenter(new T.Vector3());
 const travel=destination.x-cart.position.x;
 let docked=false,rolling=false,distance=0;
 const loadedCart=()=>!docked&&bays.full;
 const ready=()=>loadedCart()&&latches.closed;
 const cartControl=control(['Dock cart','Docked'],[-1.18,1.01,-.83],[cart],1.25,t=>{
   const x=distance=travel*t;
   for(const box of boxes)box.translate(new T.Vector3(x-.96-cart.position.x,0,0));
   cart.position.x=x-.96;cartControl.tag.position.x=x-1.18;
   for(const wheel of wheels)wheel.rotation.z=-x/.05;
 },.39);
 const latches=installLatches(cart,targets,loadedCart,complete);

 const clamps=objects.filter(o=>/GEN_VARIABLE_Clamp_[1-4]_Bp/.test(o.name))
   .sort((a,b)=>a.name.match(/Clamp_(\d)/)[1]-b.name.match(/Clamp_(\d)/)[1])
   .map(o=>{
   const c=new T.Box3().setFromObject(o,true).getCenter(new T.Vector3());
   return pivot(scene,c.x,1.06,c.z,[o]);
 });
 const moving=objects.filter(o=>/^(visible_Moving_head[12]$|Blue_Caps_Top_|Empty_Container_Cell_|Cart_Skeleton_Static_Mesh\d*$|Cart_Base_StaticMesh001$|Wheel_base_StaticMesh|Liquid_rig_liquid_group48)/.test(o.name));
 const extra=objects.filter(o=>/^(Wheel_[1-4]_StaticMesh|Cell_(red|white)_[1-4]_Placement|FootLatch_Manipulator_Right|Left_FootLatch_StaticMesh|rope_connect_no_grabChildActor5)/.test(o.name)
   &&Math.abs(new T.Box3().setFromObject(o,true).getCenter(new T.Vector3()).x-.12)<.35);
 const head=pivot(scene,.15,.62,-.83,[...moving,...clamps,...extra]);
 const fitted=[...moving.filter(o=>!o.name.startsWith('visible_Moving_head')),...extra];
 function swap(value){
   docked=value;rolling=false;cart.visible=!value;cartControl.tag.visible=false;
   for(const part of fitted)part.visible=value;
 }
 swap(false);
 function push(x){
   if(!ready())return;
   cartControl.apply(T.MathUtils.clamp(x/travel,0,1));
   if(x>=travel){
     swap(true);
     complete('Cart docked');
     if(owner?.drag.action===cartControl)release(owner);
   }
 }

 const jaws=installClamps(clamps,()=>docked,complete);
 const button=find('Manipulator_button');
 const press=button.position.clone();
 const rackControl=control(['Lift & turn','Lower rack'],[-.14,1.51,-.13],[button,head.getObjectByName('visible_Moving_head2')],3.2,t=>{
   const lift=Math.min(1,t*2.1),turn=Math.max(0,(t-.34)/.66);
   head.position.y=.62+.46*lift*(2-lift);
   head.rotation.x=-Math.PI*.5*turn*turn*(3-2*turn);
   button.position.copy(press);
   button.translateX(.008*Math.sin(Math.PI*t));
 },.48,'Rack lifted and turned');
 const plug=pivot(scene,-.65,.57,-1.72,[find('Clear_Connector_StaticMesh_StaticMesh1')]);
 const cord=new T.Mesh(new T.BufferGeometry(),new T.MeshStandardMaterial({color:0x48b9cd,roughness:.38}));
 scene.add(cord);
 function cable(t,free=false){
   if(!free)plug.position.set(-.65-.22*t,.57+.19*t,-1.72+.23*t+.08*Math.sin(Math.PI*t));
   const points=[new T.Vector3(-.64,.8,-1.72),new T.Vector3(-.7,.76,-1.52),
     new T.Vector3(-.74-.15*t,.44+.11*t,-1.47+.18*t),plug.position.clone().add(new T.Vector3(0,0,.04))];
   cord.geometry.dispose();
   cord.geometry=new T.TubeGeometry(new T.CatmullRomCurve3(points),24,.009,8);
 }
 cable(0);
 const plugControl=control(['Release plug','Snap plug'],[-.86,1.08,-1.7],[plug,cord],.7,cable,.42,'Connector released');
 // Hide alternate export poses, including their old collision volumes.
 const spare=find('Cell_Factories_to_Incubator_BP_C_1');
 if(spare)spare.visible=false;
 for(let i=obstacles.length-1;i>=0;i--){
   if(Math.abs(obstacles[i].getCenter(new T.Vector3()).x+2.65)<.06)obstacles.splice(i,1);
 }
 let owner=null;
 function instruction(){
   if(!bays.full)return 'Hold grip on a loose stack.\nAim at an empty bay and release.';
   if(!latches.closed)return 'Close both blue latches.\nPull the trigger on each latch.';
   if(!docked)return 'Hold grip on the cart.\nSlide it toward the machine.';
   if(!jaws.done)return 'Aim at each blue clamp.\nPull the trigger to close it.';
   if(!rackControl.finished)return 'Point at the manipulator button.\nPull the trigger to lift and turn.';
   if(!plugControl.finished)return 'Point at the connector.\nPull the trigger to release it.';
   if(!doorControl.finished)return 'Point at the incubator doors.\nPull the trigger to open them.';
   return 'All steps complete';
 }
 const sockets=[plug.position.clone(),new T.Vector3(-.87,.76,-1.49)];
 const guides=sockets.map(p=>{
   const guide=new T.Mesh(new T.TorusGeometry(.047,.004,8,40),new T.MeshBasicMaterial({color:0x138aff}));
   scene.add(guide);guide.position.copy(p);guide.visible=false;return guide;
 });
 const point=r=>r.c.localToWorld(new T.Vector3(0,0,-r.drag.depth));
 function release(r){
   if(latches.release(r))return;
   if(r&&bays.hand===r){bays.end(!r.connected);r.drag=null;return;}
   if(!r||r!==owner)return;
   if(r.drag.action===plugControl){
     const near=sockets.findIndex(p=>plug.position.distanceTo(p)<.115);
     plugControl.snap(near<0?r.drag.start:near);
     guides.forEach(g=>g.visible=false);
   }
   r.drag=null;owner=null;
   r.source?.gamepad?.hapticActuators?.[0]?.pulse(.48,55);
 }
 return {
   bays,
   startLatch:hit=>latches.begin(hit),
   startPush(hit){
     if(!ready()||owner||hit?.activate!==cartControl.select||hit.object===cartControl.tag)return null;
     rolling=false;
     const start=distance;
     return delta=>push(start+delta*travel);
   },
   hit(ray,grip){
     const h=jaws.hit(ray,grip)??ray.intersectObjects(targets,false).find(({object})=>{
       for(let o=object;o;o=o.parent)if(!o.visible)return false;
       return true;
     });
     if(h&&h.distance<6)return {kind:'motion',object:h.object,dist:h.distance,activate:h.object.userData.activate};
   },
   grab(r,a){
     if(owner||a?.kind!=='motion')return;
     if(bays.begin(a.object,r)){r.drag={bay:true};return;}
     if(bays.active)return;
     if(latches.begin(a,r))return;
     const action=motions.find(m=>m.select===a.activate);
     if(action!==cartControl&&action!==plugControl)return;
     if(action===cartControl){
       if(!ready())return;
       rolling=false;
     }
     owner=r;
     r.drag={action,initial:distance,depth:a.dist,start:plug.position.distanceTo(sockets[0])<.2?0:1};
     r.drag.offset=(action===cartControl?cart:plug).position.clone().sub(point(r));
     guides.forEach(g=>g.visible=action===plugControl);
   },
   release,
   update(dt,vr=false,hands=[]){
     latches.update(dt);
     bays.outlineCart(ready()&&!rolling);
     bays.update(dt);
     const active=vr?hands.filter(r=>r.connected):[];
     if(owner&&!active.includes(owner))release(owner);
     for(const m of motions){
       m.tag.visible=!vr&&!bays.active;
       if(m===cartControl){
         if(rolling)push(distance+dt*travel/1.25);
         m.tag.visible=m.tag.visible&&ready()&&!rolling&&!owner;
         continue;
       }
       if(m.tag===rackControl.tag)m.tag.visible&&=docked&&jaws.done;
       if(owner?.drag.action!==m)m.update(dt);
     }
     if(owner){
       const p=point(owner).add(owner.drag.offset);
       if(owner.drag.action===cartControl)push(owner.drag.initial+2.5*(p.x+.96-owner.drag.initial));
       else {
         plug.position.copy(p.sub(sockets[0]).clampLength(0,.51).add(sockets[0]));
         cable(0,true);
         guides.forEach(g=>g.material.color.set(g.position.distanceTo(plug.position)<.115?0x18edac:0x138aff));
       }
     }
     jaws.update(dt);
     panel.update(active.find(r=>r.source?.handedness==='left'),instruction());
   },
   reset(){latches.reset();if(bays.hand)bays.hand.drag=null;bays.reset();release(owner);swap(false);jaws.reset();panel.reset();for(const m of motions)m.reset();}
 };
}
