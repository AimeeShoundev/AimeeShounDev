import {installClamps} from './clamps.js?v=3';
import {installLatches} from './latches.js?v=2';
import {installBays} from './bays.js';
import {checklist} from './hands.js?v=3';
import {bounds,center,highlight,installLiquid,installThermostat,floorMarker} from './equipment.js';
import {installTubing} from './tubing.js?v=6';
import * as T from 'three';

export function installMotion(lab,scene,texture,obstacles){
 scene.updateMatrixWorld(true);
 const find=name=>lab.getObjectByName(name);
 const machine=find('Manipulator_Component_Bp_C_3');
 const parts=machine.children.slice();
 const panel=checklist(scene,texture);
 const targets=[],switches=[];
 let step=1,elapsed=0,owner=null,rolling=false,progress=0;
 const vec=(x,y,z)=>new T.Vector3(x,y,z);
 function pivot(parent,position,objects){
   const group=new T.Group();
   group.position.copy(position);
   scene.add(group);
   for(const part of objects)group.attach(part);
   if(parent!==scene)parent.attach(group);
   return group;
 }

 const cart=pivot(scene,vec(-.96,0,-.83),[find('Cell_Factories_BP_aimee_C_1')]);
 const home=cart.position.clone();
 const bays=installBays(scene,cart,targets);
 const latches=installLatches(cart,targets,()=>step===2);
 const wheels=cart.children[0].children.filter(o=>/^Wheel_StaticMesh\d*$/.test(o.name))
   .map(o=>pivot(cart,center(o),[o]));
 const redStacks=cart.children[0].children.filter(o=>o.name.startsWith('red_cell_placement'));

 const frame=find('Cart_Skeleton_Static_Mesh');
 const dock=vec(center(frame).x,0,home.z);
 const clampGroups=parts.filter(o=>/GEN_VARIABLE_Clamp_[1-4]_Bp/.test(o.name))
   .sort((a,b)=>center(a).z-center(b).z)
   .map(o=>pivot(scene,center(o),[o]));
 const stacks=parts.filter(o=>o.name.startsWith('Empty_Container_Cell_')).sort((a,b)=>center(a).z-center(b).z);
 const fitted=parts.filter(o=>/^(Blue_Caps_Top_|Empty_Container_Cell_|Cart_Skeleton_Static_Mesh\d*$|Cart_Base_StaticMesh001$|Wheel_base_StaticMesh|Wheel_[1-4]_StaticMesh|FootLatch_Manipulator_Right|Left_FootLatch_StaticMesh|StaticMesh17$|rope_connect_no_grabChildActor5)/.test(o.name));
 const head=pivot(scene,vec(.15,.62,-.83),[find('visible_Moving_head1'),find('visible_Moving_head2'),...fitted,...clampGroups]);
 // The exported liquid rigs are unposed. Use the tray geometry for the fill.
 for(const o of parts)if(o.name.startsWith('Liquid_Interaction_ChildActor'))o.visible=false;
 const fill=installLiquid(head,stacks);
 const fillSeconds=2.4;
 let fillElapsed=0;
 const jaws=installClamps(clampGroups);
 const clampsOpen=()=>jaws.opened===clampGroups.length;
 const tubing=installTubing(scene,find,head,jaws.ports);
 targets.push(...tubing.targets);
 const button=machine.getObjectByName('StaticMesh14');
 const buttonTop=button.children.find(o=>o.material.name==='MI_White_Plastic')||button.children[1];
 buttonTop.material=new T.MeshStandardMaterial({color:0x168cf4,roughness:.4});
 const buttonRest=button.position.clone();
 const standOutlines=parts.filter(o=>/^Manipulator_RightSide_(Base_StaticMesh\d*|Front_Panel_StaticMesh3)$/.test(o.name)).map(highlight);
 const pump=find('Manipulator_Pump_Base_StaticMesh1');
 const doorPart=find('Incubator_Left_Door');
 const door=pivot(scene,vec(-2.35,.7,2.4),[doorPart]);
 // Clear the receiving bay while keeping the other incubator shelves loaded.
 const incubator=find('Incubator_BP_C_3');
 for(const part of incubator.children){
   if(/^Cell_Factory_(Stack|Connector)_(9|10|11|12)(_|$)/.test(part.name)||
      /^Safety_Latch_(Left|Right)2$/.test(part.name))part.visible=false;
 }
 find('Cell_Factory_Housing_3').visible=false;
 const thermostat=installThermostat(scene,find,texture);
 const marker=floorMarker(scene);
 const centerStop=center(find('Move_Cart_Middle')).setY(0);
 const secondCircle=center(find('Move_Cart_Incuba')).setY(0);
 // The left door is slightly offset from the floor circle. Keep the
 // cart centered on its opening with the circle under the wheels.
 const incubatorStop=secondCircle.clone().setX(center(doorPart).x);
 for(const name of ['Move_Cart_Mani','Move_Cart_Middle','Move_Cart_Incuba'])find(name).visible=false;
 const spare=find('Cell_Factories_to_Incubator_BP_C_1');
 const transfer=pivot(scene,vec(-2.655,0,-.848),[spare]);
 const outlineCart=highlight(spare.getObjectByName('Cart_Housing'));
 const outlineStacks=spare.children.filter(o=>/^Cell_Factory_Stack(_\d+)?$/.test(o.name)).map(highlight);
 const interior=vec(incubatorStop.x,bounds(find('Incubator_Body_2')).max.y,3.01);
 for(let i=obstacles.length-1;i>=0;i--){
   const x=obstacles[i].getCenter(vec()).x;
   if(Math.abs(x+.96)<.06||Math.abs(x+2.65)<.06)obstacles.splice(i,1);
 }
 const cartBox=new T.Box3();
 obstacles.push(cartBox);
 function setCart(position){
   cart.position.copy(position);
   const distance=position.x-home.x;
   for(const wheel of wheels)wheel.rotation.z=-distance/.05;
   const pos=step>=13?transfer.position:position;
   const size=step>=13?vec(.81,1,.38):vec(.39,1,1);
   if(step===13){
     const angle=Math.abs(transfer.rotation.y);
     const width=transfer.scale.z;
     size.x=.39*Math.cos(angle)+width*Math.sin(angle);
     size.z=width*Math.cos(angle)+.39*Math.sin(angle);
   }
   cartBox.setFromCenterAndSize(pos.clone().add(vec(0,.5,0)),size);
 }

 function showDocked(value){
   cart.visible=!value;
   for(const part of fitted)part.visible=value;
 }
 function rotateRack(t){
   const lift=Math.min(1,t*2.1),turn=Math.max(0,(t-.34)/.66);
   head.position.y=.62+.46*lift*(2-lift);
   head.rotation.x=-Math.PI*.5*turn*turn*(3-2*turn);
   head.updateMatrixWorld(true);
 }
 function switchTarget(part,enabled,activate,size){
   const outline=highlight(part);
   const pick=new T.Mesh(new T.BoxGeometry(...size),new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}));
   pick.position.copy(center(part));
   scene.add(pick);
   pick.userData.activate=()=>{if(enabled())activate()};
   targets.push(pick);
   switches.push(()=>{
     pick.visible=enabled();
     if(pick.visible&&part===doorPart){
       pick.position.copy(center(part));
       pick.rotation.y=door.rotation.y;
     }
     outline(pick.visible);
   });
   return pick;
 }
 function advance(){
   step++;
   elapsed=progress=0;
   rolling=false;
   if(owner){owner.drag=null;owner=null;}
   if(step===4){
     showDocked(true);
     jaws.update(0,true);
   }
   if(step===12){
     showDocked(false);
     for(let i=0;i<stacks.length;i++)fill(i,0);
     for(const stack of redStacks)stack.visible=true;
   }
   if(step===13){
     cart.visible=false;
     transfer.visible=true;
     transfer.position.copy(centerStop);
     transfer.rotation.y=0;
     transfer.scale.set(1,1,1);
     setCart(cart.position);
   }
   tubing.update(step,clampsOpen());
 }
 const buttonTarget=switchTarget(button,()=>step===5||step===10,advance,[.18,.2,.19]);
 const cue=new T.Mesh(new T.ConeGeometry(.028,.06,24),new T.MeshBasicMaterial({color:0x008cff,toneMapped:false}));
 cue.rotation.z=Math.PI;
 cue.position.copy(buttonTarget.position).add(vec(0,.085,0));
 scene.add(cue);
 const pumpTarget=switchTarget(pump,()=>step===8,advance,[.41,.27,.44]);
 const pumpBounds=bounds(pump).expandByScalar(.045);
 const pumpButton=new T.Mesh(new T.BoxGeometry(.025,.06,.075),new T.MeshBasicMaterial({color:0x168cff,toneMapped:false}));
 pumpButton.position.copy(center(find('Button_Scene_9_Button_StaticMesh_button')));
 pumpButton.position.x=bounds(pump).min.x-.012;
 scene.add(pumpButton);
 const previousTips=new WeakMap();
 function checkButton(hands){
   for(const r of hands){
     if(r.drag||(!r.grip?.visible&&!r.c))continue;
     const tip=r.grip?.visible?r.grip.localToWorld(vec(0,.04,-.095)):r.c.getWorldPosition(vec());
     const previous=previousTips.get(r);
     previousTips.set(r,tip);
     if(!previous)continue;
     const press=tip.clone().sub(buttonTarget.position);
     const standPressed=step===5||step===10;
     const pushingStand=standPressed&&previous.y>buttonTarget.position.y+.055&&
       press.y<=.055&&press.y>-.05&&Math.abs(press.x)<.085&&Math.abs(press.z)<.09;
     const pushingPump=step===8&&!pumpBounds.containsPoint(previous)&&pumpBounds.containsPoint(tip);
     if(pushingStand||pushingPump){
       (pushingPump?pumpTarget:buttonTarget).userData.activate();
       r.source?.gamepad?.hapticActuators?.[0]?.pulse(.45,50);
     }
   }
 }
 switchTarget(doorPart,()=>!rolling&&(step===14||step===16),()=>{rolling=true},[.82,1.1,.18]);
 switchTarget(thermostat.up,()=>step===17,()=>thermostat.adjust(1),[.072,.029,.045]);
 switchTarget(thermostat.down,()=>step===17,()=>thermostat.adjust(-1),[.072,.029,.045]);
 switchTarget(thermostat.power,()=>step===17&&thermostat.temperature===33,()=>{
   if(thermostat.start())advance();
 },[.045,.044,.045]);
 const routes={
   3:{from:home,to:dock,part:cart},
   12:{from:dock,to:centerStop,part:cart},
   13:{from:centerStop,to:incubatorStop,part:transfer},
   15:{from:incubatorStop,to:interior,part:transfer}
 };
 const pushTarget=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}));
 scene.add(pushTarget);
 targets.push(pushTarget);
 function startRolling(){if(!owner&&routes[step])rolling=true;}
 pushTarget.userData.activate=startRolling;
 function dragToCircle(position){
   position.x=T.MathUtils.clamp(position.x,incubatorStop.x,centerStop.x);
   position.z=T.MathUtils.clamp(position.z,centerStop.z,incubatorStop.z);
   const arrived=position.distanceTo(incubatorStop)<=.27;
   if(arrived)position.copy(incubatorStop);
   transfer.position.copy(position);
   const alignment=(position.z-centerStop.z)/(incubatorStop.z-centerStop.z);
   transfer.rotation.y=-alignment*Math.PI/2;
   transfer.scale.set(1,1-.09*alignment,1-.21*alignment);
   setCart(cart.position);
   if(arrived)advance();
 }
 function move(value){
   const route=routes[step];
   if(!route)return;
   progress=T.MathUtils.clamp(value,0,1);
   const point=route.from.clone().lerp(route.to,progress);
   if(route.part===cart)setCart(point);
   if(step===13){dragToCircle(point);return;}
   if(step===15){
     transfer.position.copy(point);
     const rise=T.MathUtils.smoothstep(point.z,incubatorStop.z,2.19);
     transfer.position.y=interior.y*rise;
     setCart(cart.position);
   }
   if(progress===1)advance();
 }
 function updateTargets(){
   const route=routes[step];
   pushTarget.visible=!!route&&!rolling&&!owner;
   if(route){
     const b=bounds(route.part===cart?cart:route.part);
     b.getCenter(pushTarget.position);
     b.getSize(pushTarget.scale);
     pushTarget.scale.y=Math.max(.85,pushTarget.scale.y);
   }
   bays.outlineCart(step===1||step===3||step===12);
   outlineCart(step===13||step===15);
   for(const outline of outlineStacks)outline(step===15);
   marker.visible=step===12||step===13;
   if(marker.visible)marker.position.copy(step===13?secondCircle:route.to);
   for(const refresh of switches)refresh();
   cue.visible=buttonTarget.visible;
   pumpButton.visible=step===8||step===9;
   pumpButton.material.color.setHex(step===8?0x168cff:0x14c581);
   const pressing=(step===6||step===11)&&elapsed<.3;
   for(const outline of standOutlines)outline(buttonTarget.visible||pressing);
 }
 function instruction(desktop=false){
   switch(step){
     case 1:return 'Load all four stacks ('+bays.count+'/4).\n'+(desktop?'Drag each stack to an empty bay.':'Grip a stack and release over a bay.');
     case 2:return 'Close both blue safety latches.\n'+(desktop?'Click or drag each latch down.':'Hold trigger and pull down.');
     case 3:return 'Hold trigger on the cart.\nPush it toward the manipulator.';
     case 4:
       if(!clampsOpen())return 'Open all four clamps ('+jaws.opened+'/4).\n'+(desktop?'Click each blue clamp.':'Pull the trigger on each blue clamp.');
       return (desktop?'Drag the blue connector':'Hold trigger on the blue connector')+'\nto the ring. Release when green.';
     case 5:return 'Use the blue button on the right.\n'+(desktop?'Click to lock the stacks.':'Press it or pull the trigger to lock.');
     case 6:return 'The rack is lifting and turning.';
     case 7:return 'Join the white and red tubes.\nDrag one end to the other.';
     case 8:return 'Press the blue button on the\nleft pump to start the flow.';
     case 9:
       if(fillElapsed===0)return 'Liquid flowing to stack '+(jaws.closed+1)+' of 4.\nWait for the stack to fill.';
       if(fillElapsed<fillSeconds)return 'Filling stack '+(jaws.closed+1)+' of 4.\nWait for the clamp to turn blue.';
       return 'Close blue clamp '+(jaws.closed+1)+' of 4.\n'+(desktop?'Click the highlighted clamp.':'Point at it and pull the trigger.');
     case 10:return 'Press the blue button again\nto unlock the stacks.';
     case 11:return 'The rack is lowering.';
     case 12:return 'Hold trigger and pull the cart back.\nTap trigger to roll to the circle.';
     case 13:return 'Hold trigger and drag the cart\nto the second white circle.';
     case 14:return 'Open the incubator’s left door.';
     case 15:return 'Hold trigger on the cart.\nSlide it sideways into the incubator.';
     case 16:return 'Close the incubator’s left door.';
     case 17:return thermostat.temperature===33?'33°C reached. Press ON.':'Set the incubator to 33°C.\nCurrent setting '+thermostat.temperature+'°C.';
     default:return 'Incubator on at 33°C.\nAll 17 steps complete.';
   }
 }
 function reset(){
   if(owner)owner.drag=null;
   if(bays.hand)bays.hand.drag=null;
   step=1;elapsed=progress=fillElapsed=0;owner=null;rolling=false;
   panel.reset();latches.reset();bays.reset();jaws.reset();thermostat.reset();
   rotateRack(0);
   door.rotation.y=0;
   button.position.copy(buttonRest);
   transfer.visible=false;
   transfer.scale.set(1,1,1);
   transfer.rotation.y=0;
   transfer.position.copy(centerStop);
   setCart(home);
   showDocked(false);
   for(const stack of redStacks)stack.visible=false;
   for(let i=0;i<stacks.length;i++)fill(i,0);
   tubing.update(step,false);
   updateTargets();
 }
 reset();

 function point(r){
   if(r.drag.near)return (r.grip?.visible?r.grip:r.c).getWorldPosition(vec());
   return r.c.localToWorld(vec(0,0,-r.drag.depth));
 }
 function nearby(ray,grip,available){
   if(!routes[step]&&step!==2&&step!==4&&step!==5&&step!==7&&step!==8&&step!==10)return;
   const origin=ray.ray.origin;
   const tip=grip?.localToWorld(vec(0,.04,-.095))??origin;
   const center=grip?.getWorldPosition(vec())??origin;
   const box=new T.Box3();
   for(const object of available){
     box.setFromObject(object);
     if(object===pushTarget){
       box.expandByScalar(.12);
       // The docked cart sits inside the machine's collision footprint.
       if(step===12)box.min.x-=.38;
     }
     if(box.containsPoint(tip)||box.containsPoint(center)||box.containsPoint(origin)){
       return {object,distance:0};
     }
   }
 }
 function release(r){
   if(latches.release(r))return;
   if(r&&bays.hand===r){bays.end(!r.connected);r.drag=null;return;}
   if(r&&tubing.hand===r){
     updateTube(r);
     if(tubing.release(!r.connected))advance();
     return;
   }
   if(!r||r!==owner)return;
   if((step===12||step===13||step===15)&&r.connected){
     const drag=r.drag;
     moveCart(r);
     if(step===12&&drag.trigger&&elapsed-drag.started<.4&&drag.movement<.035)rolling=true;
   }
   r.drag=null;owner=null;
 }
 function moveCart(r){
   const route=routes[step];
   const displacement=point(r).sub(r.drag.origin);
   const direction=route.to.clone().sub(route.from);
   if(step===13){
     displacement.y=0;
     dragToCircle(r.drag.cartStart.clone().addScaledVector(displacement,2.5));
     return;
   }
   if(step===15){
     const slide=Math.max(displacement.z,Math.abs(displacement.x));
     move(r.drag.start+slide/.42);
     return;
   }
   if(step===12){
     const pull=Math.max(-displacement.x,displacement.dot(r.drag.towardPlayer));
     r.drag.movement=Math.max(r.drag.movement,displacement.length());
     const next=r.drag.start+pull/.32;
     move(next>=.88?1:next);
     return;
   }
   const gain=step===3?3.6:2.5;
   const next=r.drag.start+gain*displacement.dot(direction)/direction.lengthSq();
   move(step===3&&next>=.88?1:next);
 }
 function updateTube(r){
   const origin=r.c.getWorldPosition(vec());
   tubing.move(new T.Ray(origin,r.c.getWorldDirection(vec()).negate()));
 }
 function animate(dt){
   elapsed+=dt;
   if(step===4&&!clampsOpen()){
     jaws.update(dt,true);
     if(clampsOpen())tubing.update(step,true);
   }
   if(step===6||step===11){
     const t=Math.min(1,elapsed/3.2);
     const ease=t*t*(3-2*t);
     rotateRack(step===6?ease:1-ease);
     tubing.follow();
     button.position.copy(buttonRest);
     button.translateZ(.006*Math.sin(Math.PI*Math.min(1,elapsed/.22)));
     if(t===1)advance();
   }
   if(step===9){
     const before=jaws.closed;
     fillElapsed=tubing.flow(before,elapsed);
     fill(before,Math.min(1,fillElapsed/fillSeconds));
     jaws.update(dt,false,fillElapsed>=fillSeconds);
     if(jaws.closed!==before)elapsed=fillElapsed=0;
     if(jaws.closed===4)advance();
   }
   if(rolling&&(step===14||step===16)){
     const t=Math.min(1,progress+dt/1.05);
     progress=t;
     const ease=t*t*(3-2*t);
     door.rotation.y=-1.55*(step===14?ease:1-ease);
     if(t===1)advance();
   }
   if(routes[step]){
     const route=routes[step];
     if(rolling)move(progress+dt/route.from.distanceTo(route.to));
     if(owner)moveCart(owner);
   }
 }
 return {
   bays,reset,release,
   get step(){return step},
   get desktopInstruction(){
     if(step===3)return 'Click the cart or drag up to dock it.';
     if(step===12)return 'Click the cart or drag up to move it to the center circle.';
     if(step===13)return 'Drag the cart to the second white circle by the incubator.';
     if(step===15)return 'Drag the whole cart sideways into the incubator.';
     return instruction(true);
   },
   focus(){
     if(step===1)return vec(-1.46,.63,-.49);
     if(step===2||step===3||step===12)return cart.position.clone().setY(.74);
     if(step===4)return clampsOpen()?tubing.focus():vec(-.04,.97,-.82);
     if(step===7)return tubing.supplyFocus();
     if(step===6||step===9||step===11)return vec(-.05,1.1,-1.16);
     if(step===13)return transfer.position.clone().lerp(incubatorStop,.5).setY(.5);
     if(step===15)return transfer.position.clone().lerp(interior,.5).setY(.68);
     if(step===17)return vec(-2.79,1.39,2.36);
     if(step>=14)return vec(-2.81,.8,2.4);
     return targets.find(o=>o.visible)?.position.clone();
   },
   startLatch:hit=>latches.begin(hit),
   startTube(hit,ray){
     if(!tubing.begin(hit?.object,ray))return null;
     return (pointer,end=false,cancel=false)=>{
       if(pointer)tubing.move(pointer);
       if(end&&tubing.release(cancel))advance();
     };
   },
   startPush(hit,ray){
     if(hit?.object!==pushTarget||!routes[step]||owner)return null;
     const start=progress,current=step;
     const startCart=transfer.position.clone();
     const plane=new T.Plane(vec(0,1,0),0);
     const origin=ray?.intersectPlane(plane,vec());
     return (delta,end=false,pointer,side=0)=>{
       if(current!==step)return;
       if(current===13&&pointer&&origin){
         const point=pointer.intersectPlane(plane,vec());
         if(pointer.distanceToPoint(secondCircle)<.27)dragToCircle(incubatorStop.clone());
         else if(point)dragToCircle(startCart.clone().add(point.sub(origin)));
         return;
       }
       if(current===15){
         move(start+Math.max(delta,Math.abs(side)));
         return;
       }
       if(end&&Math.abs(delta)<.02)startRolling();
       else move(start+delta);
     };
   },
   hit(ray,grip){
     const available=targets.filter(o=>o.visible&&(!tubing.active||!tubing.targets.includes(o)));
     const h=jaws.hit(ray,grip)??nearby(ray,grip,available)??ray.intersectObjects(available,false)[0];
     if(h&&h.distance<6)return {kind:'motion',object:h.object,dist:h.distance,activate:h.object.userData.activate};
   },
   grab(r,a,trigger=false){
     if(r.drag||owner||a?.kind!=='motion'||rolling)return false;
     if(!trigger&&step===1&&bays.begin(a.object,r)){r.drag={bay:true};return true;}
     if(step===2&&latches.begin(a,r))return true;
     if((a.object===buttonTarget||a.object===pumpTarget)&&!trigger){
       a.activate();
       return true;
     }
     if(tubing.targets.includes(a.object)){
       return tubing.begin(a.object,new T.Ray(r.c.getWorldPosition(vec()),r.c.getWorldDirection(vec()).negate()),r,a.dist===0);
     }
     if(a.object!==pushTarget||!routes[step])return false;
     owner=r;
     r.drag={near:a.dist===0,depth:a.dist,start:progress};
     r.drag.origin=point(r);
     if(step===13)r.drag.cartStart=transfer.position.clone();
     if(step===12){
       const towardPlayer=r.c.getWorldPosition(vec()).sub(pushTarget.position);
       towardPlayer.y=0;
       r.drag.towardPlayer=towardPlayer.normalize();
       r.drag.started=elapsed;
       r.drag.movement=0;
       r.drag.trigger=trigger;
     }
     return true;
   },
   update(dt,vr=false,hands=[]){
     const active=vr?hands.filter(r=>r.connected):[];
     checkButton(active);
     if(owner&&!active.includes(owner))release(owner);
     if(tubing.hand){
       if(active.includes(tubing.hand))updateTube(tubing.hand);
       else release(tubing.hand);
     }
     bays.update(dt);
     if(step===1&&bays.full)advance();
     latches.update(dt,active);
     if(step===2&&latches.closed)advance();
     animate(dt);
     updateTargets();
     panel.update(active.find(r=>r.source?.handedness==='left'),step,instruction());
   }
 };
}
