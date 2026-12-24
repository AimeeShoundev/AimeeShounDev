import {installClamps} from './clamps.js';
import {installLatches} from './latches.js';
import {installBays} from './bays.js';
import {remote} from './hands.js';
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
 function control(labels,position,parts,seconds,apply,width=.48){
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
   const select=()=>{
     if(tag===cartTag){if(ready()&&!owner&&!panel.paused)rolling=true;return;}
     if(tag===motions[2].tag){jaws.next();return;}
     if(tag===motions[3].tag&&(!docked||!jaws.done))return;
     if(!owner&&!panel.paused&&!bays.active)set(1-goal)};
   for(const part of [tag,...parts])part.traverse(o=>{
     if(o.isMesh||o.isSprite){o.userData.activate=select;targets.push(o);}
   });
   motions.push({tag,select,apply,snap(value){progress=goal=value;tag.material.map=maps[value];apply(value)},reset(){set(0);progress=0;apply(0);},update(dt){
     if(progress===goal)return;
     progress=T.MathUtils.clamp(progress+(goal?1:-1)*dt/seconds,0,1);
     apply(progress*progress*(3-2*progress));
   }});
   return tag;
 }
 const doors=[pivot(scene,-2.35,.7,2.4,[find('Incubator_Left_Door')]),
              pivot(scene,-4.2,.7,2.4,[find('Incubator_Right_Door')])];
 control(['Open doors','Close doors'],[-3.26,1.46,2.23],doors,.95,t=>{
   doors[0].rotation.y=-t*1.48;doors[1].rotation.y=t*1.48;
 },.67);

 const cart=pivot(scene,-.96,0,-.83,[find('Cell_Factories_BP_aimee_C_1')]);
 const bays=installBays(scene,cart,targets);
 const wheels=objects.filter(o=>/^Wheel_StaticMesh\d*$/.test(o.name)&&o.parent===cart.children[0])
   .map(o=>pivot(cart,...new T.Box3().setFromObject(o,true).getCenter(new T.Vector3()).toArray(),[o]));
 const boxes=obstacles.filter(b=>Math.abs(b.getCenter(new T.Vector3()).x+.96)<.06);
 const dockFrame=find('Cart_Skeleton_Static_Mesh');
 const destination=new T.Box3().setFromObject(dockFrame,true).getCenter(new T.Vector3());
 const travel=destination.x-cart.position.x;
 let docked=false,rolling=false,distance=0;
 const loadedCart=()=>!docked&&[0,1,2,3].every(bays.filled);
 const ready=()=>loadedCart()&&latches.closed;
 const cartTag=control(['Dock cart','Docked'],[-1.18,1.01,-.83],[cart],1.25,t=>{
   const x=distance=travel*t;
   for(const box of boxes)box.translate(new T.Vector3(x-.96-cart.position.x,0,0));
   cart.position.x=x-.96;cartTag.position.x=x-1.18;
   for(const wheel of wheels)wheel.rotation.z=-x/.05;
 },.39);
 const latches=installLatches(cart,targets,()=>loadedCart()&&!panel.paused);

 const clamps=objects.filter(o=>/GEN_VARIABLE_Clamp_[1-4]_Bp/.test(o.name)).map(o=>{
   const c=new T.Box3().setFromObject(o,true).getCenter(new T.Vector3());
   return pivot(scene,c.x,1.06,c.z,[o]);
 });
 const moving=objects.filter(o=>/^(visible_Moving_head[12]$|Blue_Caps_Top_|Empty_Container_Cell_|Cart_Skeleton_Static_Mesh\d*$|Cart_Base_StaticMesh001$|Wheel_base_StaticMesh|Liquid_rig_liquid_group48)/.test(o.name));
 const extra=objects.filter(o=>/^(Wheel_[1-4]_StaticMesh|Cell_(red|white)_[1-4]_Placement|FootLatch_Manipulator_Right|Left_FootLatch_StaticMesh|rope_connect_no_grabChildActor5)/.test(o.name)
   &&Math.abs(new T.Box3().setFromObject(o,true).getCenter(new T.Vector3()).x-.12)<.35);
 const head=pivot(scene,.15,.62,-.83,[...moving,...clamps,...extra]);
 const fitted=[...moving.filter(o=>!o.name.startsWith('visible_Moving_head')),...extra];
 function swap(value){
   docked=value;rolling=false;cart.visible=!value;cartTag.visible=false;
   for(const part of fitted)part.visible=value;
 }
 swap(false);
 function push(x){
   if(!ready()||panel.paused)return;
   motions[1].apply(T.MathUtils.clamp(x/travel,0,1));
   if(x>=travel){
     swap(true);
     if(owner?.drag.index===1)release(owner);
   }
 }

 const jaws=installClamps(clamps,targets,()=>docked&&!panel.paused);
 control(['Open next clamp','Open next clamp'],[-.19,1.51,-1.52],[],.38,()=>{});
 const button=find('Manipulator_button');
 const press=button.position.clone();
 control(['Lift & turn','Lower rack'],[-.14,1.51,-.13],[button,head.getObjectByName('visible_Moving_head2')],3.2,t=>{
   const lift=Math.min(1,t*2.1),turn=Math.max(0,(t-.34)/.66);
   head.position.y=.62+.46*lift*(2-lift);
   head.rotation.x=-Math.PI*.5*turn*turn*(3-2*turn);
   button.position.copy(press);
   button.translateX(.008*Math.sin(Math.PI*t));
 });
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
 control(['Release plug','Snap plug'],[-.86,1.08,-1.7],[plug,cord],.7,cable,.42);
 // Hide alternate export poses, including their old collision volumes.
 const spare=find('Cell_Factories_to_Incubator_BP_C_1');
 if(spare)spare.visible=false;
 for(let i=obstacles.length-1;i>=0;i--){
   if(Math.abs(obstacles[i].getCenter(new T.Vector3()).x+2.65)<.06)obstacles.splice(i,1);
 }
 const tint=objects.filter(o=>/^red_cell_placement/.test(o.name));
 let colored=false,owner=null;
 function shade(value){
   colored=value;
   for(const o of tint)o.visible=value&&bays.filled(Number(o.name.match(/[0-9]/)[0])-1);
 }
 shade(false);
 const panel=remote(scene,texture,[...motions.map(m=>m.select),()=>shade(!colored)]);
 targets.push(...panel.keys);
 const sockets=[plug.position.clone(),new T.Vector3(-.87,.76,-1.49)];
 const guides=sockets.map(p=>{
   const guide=new T.Mesh(new T.TorusGeometry(.047,.004,8,40),new T.MeshBasicMaterial({color:0x138aff}));
   scene.add(guide);guide.position.copy(p);guide.visible=false;return guide;
 });
 const outlines=new Map();
 function highlight(mesh,on){
   if(mesh?.material?.colorWrite===false||!mesh?.isMesh||panel.keys.includes(mesh))return;
   if(!outlines.has(mesh)){
     const edge=new T.LineSegments(new T.EdgesGeometry(mesh.geometry,43),new T.LineBasicMaterial({color:0x008aff}));
     mesh.add(edge);outlines.set(mesh,edge);
   }
   outlines.get(mesh).visible=on;
 }
 let hover=new Set();
 const point=r=>r.c.localToWorld(new T.Vector3(0,0,-r.drag.depth));
 function release(r){
   if(latches.release(r))return;
   if(r&&bays.hand===r){bays.end(!r.connected);r.drag=null;return;}
   if(!r||r!==owner)return;
   if(r.drag.index===4){
     const near=sockets.findIndex(p=>plug.position.distanceTo(p)<.115);
     motions[4].snap(near<0?r.drag.start:near);
     guides.forEach(g=>g.visible=false);
   }
   r.drag=null;owner=null;
   r.source?.gamepad?.hapticActuators?.[0]?.pulse(.48,55);
 }
 return {
   bays,
   startLatch:hit=>latches.begin(hit),
   startPush(hit){
     if(!ready()||panel.paused||owner||hit?.activate!==motions[1].select||hit.object===cartTag)return null;
     rolling=false;
     const start=distance;
     return delta=>push(start+delta*travel);
   },
   hit(ray,skipPanel=false){
     const h=ray.intersectObjects(targets,false).find(({object})=>{
       if(skipPanel&&panel.keys.includes(object))return false;
       for(let o=object;o;o=o.parent)if(!o.visible)return false;
       return true;
     });
     if(h&&h.distance<6)return {kind:'motion',object:h.object,dist:h.distance,activate:h.object.userData.activate};
   },
   grab(r,a){
     if(owner||panel.paused||a?.kind!=='motion')return;
     if(bays.begin(a.object,r)){r.drag={bay:true};return;}
     if(bays.active)return;
     if(latches.begin(a,r))return;
     const index=motions.findIndex(m=>m.select===a.activate);
     if(index!==1&&index!==4)return;
     if(index===1){
       if(!ready())return;
       rolling=false;
     }
     owner=r;
     r.drag={index,initial:distance,depth:a.dist,start:plug.position.distanceTo(sockets[0])<.2?0:1};
     r.drag.offset=(index===1?cart:plug).position.clone().sub(point(r));
     guides.forEach(g=>g.visible=index===4);
   },
   release,
   update(dt,vr=false,hands=[]){
     if(!panel.paused)latches.update(dt);
     bays.outlineCart(ready());jaws.update(dt);
     bays.update(dt);if(colored)shade(true);
     const active=vr?hands.filter(r=>r.connected):[];
     const next=new Set(active.map(r=>r.hover).filter(Boolean));
     for(const o of hover)if(!next.has(o))highlight(o,false);
     for(const o of next)if(!hover.has(o))highlight(o,true);
     hover=next;
     panel.update(dt,active.find(r=>r.source?.handedness==='left'),hover,active.find(r=>r.source?.handedness==='right'));
     if(owner&&(!active.includes(owner)||panel.paused))release(owner);
     for(const m of motions){
       m.tag.visible=!vr&&!bays.active;
       if(m===motions[1]){
         if(rolling)push(distance+dt*travel/1.25);
         m.tag.visible=m.tag.visible&&ready()&&!rolling&&!owner;
         continue;
       }
       if(m===motions[2])m.tag.visible&&=docked&&!jaws.done;
       if(m===motions[3])m.tag.visible&&=docked&&jaws.done;
       if(!panel.paused&&owner?.drag.index!==motions.indexOf(m))m.update(dt);
     }
     if(owner){
       const p=point(owner).add(owner.drag.offset);
       if(owner.drag.index===1)push(owner.drag.initial+2.5*(p.x+.96-owner.drag.initial));
       else {
         plug.position.copy(p.sub(sockets[0]).clampLength(0,.51).add(sockets[0]));
         cable(0,true);
         guides.forEach(g=>g.material.color.set(g.position.distanceTo(plug.position)<.115?0x18edac:0x138aff));
       }
     }
   },
   reset(){latches.reset();if(bays.hand)bays.hand.drag=null;bays.reset();release(owner);swap(false);jaws.reset();panel.reset();shade(false);for(const m of motions)m.reset();}
 };
}
