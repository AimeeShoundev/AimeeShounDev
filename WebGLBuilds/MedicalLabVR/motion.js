import {movingShadows} from './lighting.js?v=2';
import {installDoor} from './doors.js?v=2';
import {installClamps} from './clamps.js?v=6';
import {installLatches} from './latches.js?v=2';
import {installBays} from './bays.js?v=4';
import {checklist,stepCount} from './hands.js?v=10';
import {bounds,center,highlight,fitStack,installLiquid,installThermostat,floorMarker} from './equipment.js?v=5';
import {installTubing} from './tubing.js?v=14';
import * as T from 'three';

export function installMotion(lab,scene,texture,obstacles){
 scene.updateMatrixWorld(true);
 const find=name=>lab.getObjectByName(name);
 const machine=find('Manipulator_Component_Bp_C_3');
 const parts=machine.children.slice();
 const panel=checklist(scene,texture);
 const targets=[],switches=[];
 let step=1,elapsed=0,owner=null,rolling=false,progress=0;
 let drained=0,drainTime=0;
 const drainSeconds=2;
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
 const cartRail=bounds(cart.getObjectByName('Cart_Skeleton_StaticMesh')).max.y;
 for(const part of cart.children[0].children){
   if(/^(red_)?cell_placement\d+_StaticMesh/.test(part.name))fitStack(part,cartRail);
   if(part.name.startsWith('blue_cap'))seatConnector(part,cartRail);
 }
 const shadow=movingShadows(scene);
 const bays=installBays(scene,cart,targets,shadow);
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
 const rackRail=bounds(frame).max.y;
 for(const stack of stacks)fitStack(stack,rackRail);
 const caps=parts.filter(o=>o.name.startsWith('Blue_Caps_Top_')).sort((a,b)=>center(a).z-center(b).z);
 // Place the clamped inlet on the left and the separate angled port on
 // the right of each stack, using the two existing mounting positions.
 for(const [i,cap] of caps.entries()){
   seatConnector(cap,rackRail);
   const inlet=clampGroups[i];
   const offset=center(inlet).z-center(cap).z;
   inlet.position.z-=offset;
   const position=cap.getWorldPosition(vec());
   position.z+=offset;
   cap.position.copy(cap.parent.worldToLocal(position));
 }
 function seatConnector(part,rail){
   const position=part.getWorldPosition(vec());
   position.y+=rail-bounds(part).min.y;
   part.position.copy(part.parent.worldToLocal(position));
 }
 const fitted=parts.filter(o=>/^(Blue_Caps_Top_|Empty_Container_Cell_|Cart_Skeleton_Static_Mesh\d*$|Cart_Base_StaticMesh001$|Wheel_base_StaticMesh|Wheel_[1-4]_StaticMesh)/.test(o.name));
 // The exported end fittings belong to the old straight pipe.
 for(const part of parts){
   if(part.name==='StaticMesh17'||part.name.startsWith('rope_connect_no_grabChildActor5'))part.visible=false;
 }
 const upper=pivot(scene,vec(0,0,0),[find('visible_Moving_head2'),...clampGroups]);
 const head=pivot(scene,vec(.15,.62,-.83),[find('visible_Moving_head1'),upper,...fitted]);
 const raisedY=upper.position.y;
 const drop=Math.min(...clampGroups.map(o=>bounds(o).min.y))-rackRail;
 const dockSeconds=.8;
 // The imported pins have remote pivots. Seat their tips in the two bore
 // centers on the moving head and retract them along the same axes.
 const locks=['Left_FootLatch_StaticMesh','FootLatch_Manipulator_Right_StaticMesh'].map((name,i)=>{
   const part=find(name);
   const box=bounds(part);
   const side=i===0?-1:1;
   const joint=pivot(head,center(part),[part]);
   const seat=vec(-.054,.188,i===0?-1.008:-.638);
   seat.z-=side*(box.max.z-box.min.z)/2;
   part.material=new T.MeshStandardMaterial({color:0x435261,metalness:.45,roughness:.42});
   fitted.push(joint);
   return {joint,seat:head.worldToLocal(seat),side};
 });
 function seatDock(amount){
   const t=T.MathUtils.smoothstep(amount,0,1);
   upper.position.y=raisedY-drop*t;
   for(const {joint,seat,side} of locks){
     joint.position.copy(seat);
     joint.position.z-=side*.09*(1-t);
   }
   upper.updateMatrixWorld(true);
 }
 // The exported liquid rigs are unposed. Use the tray geometry for the fill.
 for(const o of parts)if(o.name.startsWith('Liquid_Interaction_ChildActor'))o.visible=false;
 const fill=installLiquid(head,stacks);
 const fillSeconds=2.4;
 let fillElapsed=0;
 const jaws=installClamps(clampGroups);
 const clampsOpen=()=>jaws.opened===clampGroups.length;
 const tubing=installTubing(scene,find,upper,jaws.ports);
 targets.push(...tubing.targets);
 const button=machine.getObjectByName('StaticMesh14');
 const buttonTop=button.children.find(o=>o.material.name==='MI_White_Plastic')||button.children[1];
 buttonTop.material=new T.MeshStandardMaterial({color:0x168cf4,roughness:.4});
 const buttonRest=button.position.clone();
 const shakeButton=machine.getObjectByName('StaticMesh15');
 const shakeRest=shakeButton.position.clone();
 const shakeTop=shakeButton.children[1];
 const shakeMaterial=shakeTop.material;
 const pump=find('Manipulator_Pump_Base_StaticMesh1');
 const doorPart=find('Incubator_Left_Door');
 const door=installDoor(scene,doorPart,1);
 const doors=[door,installDoor(scene,find('Incubator_Right_Door'),-1)];
 targets.push(...doors.map(d=>d.pick));
 // Clear the receiving bay while keeping the other incubator shelves loaded.
 const incubator=find('Incubator_BP_C_3');
 for(const part of incubator.children){
   if(/^Cell_Factory_(Stack|Connector)_(9|10|11|12)(_|$)/.test(part.name)||
      /^Safety_Latch_(Left|Right)2$/.test(part.name))part.visible=false;
 }
 find('Cell_Factory_Housing_3').visible=false;
 const shelfRail=bounds(find('Cell_Factory_Housing_1')).max.y;
 for(const part of incubator.children){
   if(part.name.startsWith('Cell_Factory_Stack_'))fitStack(part,shelfRail);
   if(part.name.startsWith('Cell_Factory_Connector_'))seatConnector(part,shelfRail);
 }
 const thermostat=installThermostat(scene,find,texture);
 const marker=floorMarker(scene);
 const opening=center(doorPart);
 // Park beyond the entire swing arc, leaving room for the player at the handle.
 const incubatorStop=vec(opening.x-.38,0,bounds(doorPart).min.z-1.4);
 const approach=vec(-1.7,0,dock.z);
 for(const name of ['Move_Cart_Mani','Move_Cart_Middle','Move_Cart_Incuba'])find(name).visible=false;
 const spare=find('Cell_Factories_to_Incubator_BP_C_1');
 const transferRail=bounds(spare.getObjectByName('Cart_Housing')).max.y;
 for(const part of spare.children){
   if(part.name.startsWith('Cell_Factory_Stack'))fitStack(part,transferRail);
   if(part.name.startsWith('Tube_Connector_'))seatConnector(part,transferRail);
 }
 const transfer=pivot(scene,vec(-2.655,0,-.848),[spare]);
 const outlineCart=highlight(spare.getObjectByName('Cart_Housing'));
 const outlineStacks=spare.children.filter(o=>/^Cell_Factory_Stack(_\d+)?$/.test(o.name)).map(highlight);
 const interior=vec(opening.x,bounds(find('Incubator_Body_2')).max.y,3.01);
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
   const transferring=transfer.visible;
   const pos=transferring?transfer.position:position;
   shadow(0,pos,transferring?transfer.rotation.y:0,transferring?pos.y<.1:cart.visible);
   const size=transferring?vec(.81,1,.38):vec(.39,1,1);
   if(transferring){
     const angle=Math.abs(transfer.rotation.y);
     const width=transfer.scale.z;
     size.x=.39*Math.cos(angle)+width*Math.sin(angle);
     size.z=width*Math.cos(angle)+.39*Math.sin(angle);
   }
   cartBox.setFromCenterAndSize(pos.clone().add(vec(0,.5,0)),size);
 }

 function showDocked(value){
   cart.visible=!value;
   shadow(0,cart.position,0,!value);
   for(const part of fitted)part.visible=value;
 }
 function rotateRack(t){
   const lift=Math.min(1,t*2.1),turn=Math.max(0,(t-.34)/.66);
   head.position.y=.62+.46*lift*(2-lift);
   head.rotation.x=-Math.PI*.5*turn*turn*(3-2*turn);
   head.updateMatrixWorld(true);
 }
 function switchTarget(part,enabled,activate,size,showOutline=true){
   const outline=showOutline?highlight(part):null;
   const pick=new T.Mesh(new T.BoxGeometry(...size),new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}));
   pick.position.copy(center(part));
   scene.add(pick);
   pick.userData.activate=()=>{if(enabled())activate()};
   targets.push(pick);
   switches.push(()=>{
     pick.visible=enabled();
     outline?.(pick.visible);
   });
   return pick;
 }
 function advance(){
   step++;
   elapsed=progress=0;
   rolling=false;
   if(owner){owner.drag=null;owner=null;}
   if(step===5||step===22)seatDock(1);
   if(step===4){
     seatDock(0);
     showDocked(true);
   }
   if(step===12||step===30){
     showDocked(false);
     for(let i=0;i<stacks.length;i++)fill(i,0);
     if(step===30)jaws.reset();
   }
   if(step===12){
     cart.visible=false;
     transfer.visible=true;
     transfer.position.copy(dock);
     transfer.rotation.y=0;
     transfer.scale.set(1,1,1);
     setCart(cart.position);
   }
   if(step===21){
     seatDock(0);
     transfer.visible=false;
     showDocked(true);
     for(let i=0;i<stacks.length;i++)fill(i,1);
     setCart(dock);
   }
   tubing.update(step,clampsOpen());
 }
 const buttonTarget=switchTarget(button,()=>step===5||step===10||(step===21&&elapsed>=dockSeconds)||step===28,advance,[.18,.2,.19]);
 const shakeTarget=switchTarget(shakeButton,()=>step===24,advance,[.18,.2,.19]);
 const shakeColor=new T.MeshStandardMaterial({color:0x168cf4,roughness:.4});
 const cue=new T.Mesh(new T.ConeGeometry(.028,.06,24),new T.MeshBasicMaterial({color:0x008cff,toneMapped:false}));
 cue.rotation.z=Math.PI;
 cue.position.copy(buttonTarget.position).add(vec(0,.085,0));
 scene.add(cue);

 const pumpBounds=bounds(pump).expandByScalar(.045);
 const pumpButton=new T.Mesh(new T.BoxGeometry(.025,.06,.075),new T.MeshBasicMaterial({color:0x168cff,toneMapped:false}));
 pumpButton.position.copy(center(find('Button_Scene_9_Button_StaticMesh_button')));
 pumpButton.position.x=bounds(pump).min.x-.012;
 scene.add(pumpButton);
 const pumpTarget=switchTarget(pumpButton,()=>step===8,advance,[.14,.13,.15],false);
 const drainTarget=switchTarget(pumpButton,()=>step===26,advance,[.14,.13,.15],false);
 const drainBounds=bounds(pumpButton).expandByScalar(.035);

 const previousTips=new WeakMap();
 function checkButton(hands){
   for(const r of hands){
     if(r.drag||(!r.grip?.visible&&!r.c))continue;
     const tip=r.grip?.visible?r.grip.localToWorld(vec(0,.04,-.095)):r.c.getWorldPosition(vec());
     const previous=previousTips.get(r);
     previousTips.set(r,tip);
     if(!previous)continue;
     const stand=step===24?shakeTarget:buttonTarget;
     const press=tip.clone().sub(stand.position);
     const pushingStand=stand.visible&&previous.y>stand.position.y+.055&&
       press.y<=.055&&press.y>-.05&&Math.abs(press.x)<.085&&Math.abs(press.z)<.09;
     const pressingDrain=step===26&&!drainBounds.containsPoint(previous)&&drainBounds.containsPoint(tip);
     const pushingPump=step===8&&!pumpBounds.containsPoint(previous)&&pumpBounds.containsPoint(tip);
     const pressingPanel=step===16&&previous.z<thermostat.surfaceZ-.03&&tip.z>=thermostat.surfaceZ-.03&&tip.z<thermostat.surfaceZ+.04;
     const target=pressingPanel?thermostatContact(tip):pressingDrain?drainTarget:pushingPump?pumpTarget:pushingStand?stand:null;
     if(target){
       target.userData.activate();
       r.source?.gamepad?.hapticActuators?.[0]?.pulse(.45,50);
     }
   }
 }
 const up=switchTarget(thermostat.up,()=>step===16&&door.closed,()=>thermostat.adjust(1),[.072,.032,.09]);
 const down=switchTarget(thermostat.down,()=>step===16&&door.closed,()=>thermostat.adjust(-1),[.072,.032,.09]);
 const power=switchTarget(thermostat.power,()=>step===16&&door.closed&&thermostat.temperature===33,()=>{
   if(thermostat.start())advance();
 },[.05,.05,.09]);
 function thermostatContact(point){
   let closest=null,best=.055;
   for(const key of [up,down,power]){
     const d=Math.hypot(point.x-key.position.x,point.y-key.position.y);
     if(key.visible&&d<best){closest=key;best=d;}
   }
   return closest;
 }
 const routes={
   3:{from:home,to:dock,part:cart},
   12:{from:dock,to:incubatorStop,part:transfer},
   14:{from:incubatorStop,to:interior,part:transfer},
   19:{from:interior,to:incubatorStop,part:transfer},
   20:{from:incubatorStop,to:dock,part:transfer},
   30:{from:dock,to:home,part:cart}
 };
 const pushTarget=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}));
 scene.add(pushTarget);
 targets.push(pushTarget);
 const canMove=()=>routes[step]&&((step!==14&&step!==19)||door.open);
 function startRolling(){if(!owner&&canMove())rolling=true;}
 pushTarget.userData.activate=startRolling;
 // The cart clears the right-hand stand before turning toward the incubator.
 // The turn is continuous, with no intermediate stop or second grab.
 const turnAt=dock.distanceTo(approach)/(dock.distanceTo(approach)+approach.distanceTo(incubatorStop));
 function travel(t){
   const alignment=T.MathUtils.clamp((t-turnAt)/(1-turnAt),0,1);
   if(t<turnAt)transfer.position.lerpVectors(dock,approach,t/turnAt);
   else transfer.position.lerpVectors(approach,incubatorStop,alignment);
   transfer.rotation.y=-alignment*Math.PI/2;
   transfer.scale.set(1,1-.09*alignment,1-.21*alignment);
 }
 function move(value){
   const route=routes[step];
   if(!canMove())return;
   progress=T.MathUtils.clamp(value,0,1);
   if(route.part===cart)setCart(route.from.clone().lerp(route.to,progress));
   else{
     if(step===12||step===20)travel(step===12?progress:1-progress);
     else{
       const t=step===14?progress:1-progress;
       transfer.position.lerpVectors(incubatorStop,interior,t);
       transfer.position.x=T.MathUtils.lerp(incubatorStop.x,interior.x,T.MathUtils.smoothstep(t,0,.32));
       transfer.position.y=interior.y*T.MathUtils.smoothstep(transfer.position.z,1.75,2.19);
     }
     setCart(cart.position);
   }
   if(progress===1)advance();
 }
 function updateTargets(){
   const route=routes[step];
   pushTarget.visible=!!canMove()&&!rolling&&!owner;
   if(route){
     const b=bounds(route.part);
     b.getCenter(pushTarget.position);
     b.getSize(pushTarget.scale);
     pushTarget.scale.y=Math.max(.85,pushTarget.scale.y);
   }
   bays.outlineCart(step===1||step===3||step===30);
   outlineCart(step===12||step===20||((step===14||step===19)&&door.open));
   for(const outline of outlineStacks)outline((step===14||step===19)&&door.open);
   marker.visible=step===12||step===20;
   if(marker.visible)marker.position.copy(route.to);
   for(const refresh of switches)refresh();
   const activeButton=pumpTarget.visible?pumpTarget:drainTarget.visible?drainTarget:shakeTarget.visible?shakeTarget:buttonTarget;
   cue.visible=activeButton.visible;
   if(cue.visible){
     cue.position.copy(activeButton.position);
     cue.position.y+=.085;
     if(pumpTarget.visible||drainTarget.visible)cue.position.x-=.025;
   }
   shakeTop.material=shakeTarget.visible?shakeColor:shakeMaterial;

   pumpButton.visible=step===8||step===9||step===26||step===27;
   pumpButton.material.color.setHex(step===8?0x168cff:0x09bd68);
 }
 function instruction(desktop=false){
   if((step===4||step===21)&&elapsed<dockSeconds)return 'The cart is locking into place.\nWait for the top to connect.';
   if((step===14||step===19)&&!door.open)return 'Open the left door before moving the cart.';
   if(step===16&&!door.closed)return 'Close the left door to use the controls.';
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
     case 12:return 'Move the cart to the incubator.\nTap trigger to roll or hold and drag.';
     case 13:return 'Open the incubator’s left door.\n'+(desktop?'Click or drag the door.':'Tap trigger or hold and pull.');
     case 14:return 'Hold trigger on the cart.\nSlide it sideways into the incubator.';
     case 15:return 'Close the incubator’s left door.\n'+(desktop?'Click or drag the door.':'Tap trigger or hold and push.');
     case 16:return thermostat.temperature===33?'33°C reached. Press ON.':'Set the incubator to 33°C.\nCurrent setting '+thermostat.temperature+'°C.';
     case 17:return 'Incubating at 33°C.\n'+Math.ceil(thermostat.duration-elapsed)+' seconds remaining.';
     case 18:return 'Timer complete. Open the\nincubator’s left door.';
     case 19:return 'Pull the whole cart out\nclear of the incubator door.';
     case 20:return 'Drag the cart back to\nthe manipulator.';
     case 21:return 'Press the blue button on the\nright stand to lock the cart.';
     case 22:return 'The rack is lifting and turning.';
     case 23:return 'Reconnect the pump hose.\nRelease at the green ring.';
     case 24:return 'Press the highlighted button beside\nthe blue lock button to shake the rack.';
     case 25:return 'The rack is shaking.';
     case 26:return 'Press the green button on the left pump.\nThen open the clamps from top to bottom.';
     case 27:
       if(drained===stacks.length)return 'All four stacks are empty.\nLiquid is flowing into the waste bottle.';
       return jaws.opened>drained?'Draining stack '+(drained+1)+' of 4.\nWait for the next blue clamp.':
       'Open the blue clamp on stack '+(drained+1)+' of 4.\nStart at the top and work down.';
     case 28:return 'Press the blue button on the right stand\nto lower the empty rack.';
     case 29:return 'The rack is lowering.';
     case 30:return 'Pull the empty cart off the machine.\nOr tap trigger to roll it out.';
     default:return 'You did it!\nYou completed the experiment.';
   }
 }
 function reset(){
   if(owner)owner.drag=null;
   if(bays.hand)bays.hand.drag=null;
   step=1;elapsed=progress=fillElapsed=0;owner=null;rolling=false;
   panel.reset();latches.reset();bays.reset();jaws.reset();thermostat.reset();
   rotateRack(0);
   seatDock(0);
   head.rotation.z=0;
   shakeButton.position.copy(shakeRest);
   for(const d of doors)d.reset();
   drained=drainTime=0;
   button.position.copy(buttonRest);
   transfer.visible=false;
   transfer.scale.set(1,1,1);
   transfer.rotation.y=0;
   transfer.position.copy(dock);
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
   const origin=ray.ray.origin;
   const tip=grip?.localToWorld(vec(0,.04,-.095))??origin;
   const center=grip?.getWorldPosition(vec())??origin;
   if(step===16&&door.closed){
     for(const p of [tip,center,origin]){
       if(Math.abs(p.z-power.position.z)>.13)continue;
       const key=thermostatContact(p);
       if(key)return {object:key,distance:0};
     }
   }
   const box=new T.Box3();
   for(const object of available){
     if(doors.some(d=>d.pick===object)){
       if([tip,center,origin].some(p=>object.geometry.boundingBox.containsPoint(object.worldToLocal(p.clone())))){
         return {object,distance:0};
       }
       continue;
     }
     box.setFromObject(object);
     if(object===pushTarget){
       box.expandByScalar(.12);
       // The docked cart sits inside the machine's collision footprint.
       if(step===30||(step===12&&progress<.2))box.min.x-=.38;
     }
     if(box.containsPoint(tip)||box.containsPoint(center)||box.containsPoint(origin)){
       return {object,distance:0};
     }
   }
 }
 function release(r){
   const heldDoor=doors.find(d=>r&&d.hand===r);
   if(heldDoor){
     if(r.connected)heldDoor.move(point(r));
     heldDoor.release(!r.connected);
     return;
   }
   if(latches.release(r))return;
   if(r&&bays.hand===r){bays.end(!r.connected);r.drag=null;return;}
   if(r&&tubing.hand===r){
     updateTube(r);
     if(tubing.release(!r.connected))advance();
     return;
   }
   if(!r||r!==owner)return;
   if(step>=12&&r.connected&&canMove()){
     const drag=r.drag;
     moveCart(r);
     if(r.drag&&(step===12||step===30)&&drag.trigger&&elapsed-drag.started<.4&&drag.movement<.035)rolling=true;
   }
   r.drag=null;owner=null;
 }
 function moveCart(r){
   const route=routes[step];
   const displacement=point(r).sub(r.drag.origin);
   const direction=route.to.clone().sub(route.from);
   if(step===14||step===19){
     const slide=Math.max(step===19?-displacement.z:displacement.z,Math.abs(displacement.x));
     move(r.drag.start+slide/.42);
     return;
   }
   if(step===20){
     const pull=Math.max(displacement.x,-displacement.z);
     move(r.drag.start+pull/1.1);
     return;
   }
   if(step===12||step===30){
     const pull=Math.max(-displacement.x,displacement.dot(r.drag.towardPlayer),step===12?displacement.z:0);
     r.drag.movement=Math.max(r.drag.movement,displacement.length());
     const next=r.drag.start+pull/(step===12 ? .85 : .32);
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
 // Time, turn angle and tilt angle from the reference clip. Between
 // the two large turns the upright rack rocks about its horizontal axis.
 const shakePoses=[
   [0,-90,0],[1,-70,-9],[3,-90,0],[4,-90,0],[5,-76,-12],
   [6,-27,-25],[7,-5,-24],[8,0,-18],[10,0,0],
   [23,0,0],[24,0,-17],[25,0,-26],[26,-35,-22],[27,-79,-8],
   [28,-90,0],[29,-90,0],[30,-73,-8],[32,-65,-12],[33,-90,0]
 ];
 function shake(time){
   const end=shakePoses.findIndex(p=>p[0]>=time);
   const a=shakePoses[Math.max(0,end-1)],b=shakePoses[end];
   const t=T.MathUtils.smoothstep(time,a[0],b[0]);
   const rock=time>10&&time<23?14*Math.sin((time-10)*Math.PI*12/13):0;
   head.rotation.x=T.MathUtils.degToRad(T.MathUtils.lerp(a[1],b[1],t));
   head.rotation.z=T.MathUtils.degToRad(T.MathUtils.lerp(a[2],b[2],t)+rock);
   head.updateMatrixWorld(true);
   tubing.follow();
 }
 function animate(dt){
   elapsed+=dt;
   if((step===4||step===21)&&elapsed<dockSeconds+dt)seatDock(elapsed/dockSeconds);
   if(step===17&&thermostat.tick(elapsed)===0)advance();
   if(step===25){
     const duration=shakePoses[shakePoses.length-1][0];
     shake(Math.min(elapsed,duration));
     shakeButton.position.copy(shakeRest);
     shakeButton.translateZ(.006*Math.sin(Math.PI*Math.min(1,elapsed/.22)));
     if(elapsed>=duration)advance();
   }
   if(step===27&&drained===stacks.length){
     drainTime+=dt;
     if(tubing.flush(drainTime))advance();
   }else if(step===27){
     const index=stacks.length-1-drained;
     jaws.update(dt,false,false,index);
     if(jaws.opened>drained){
       drainTime+=dt;
       const amount=Math.min(1,drainTime/drainSeconds);
       fill(index,1-amount);
       tubing.drain(index,amount);
       if(amount===1){
         drained++;
         drainTime=0;
         if(drained<stacks.length)jaws.update(0,false,false,index-1);
       }
     }
   }
   if(step===4&&elapsed>=dockSeconds&&!clampsOpen()){
     jaws.update(dt,true);
     if(clampsOpen())tubing.update(step,true);
   }
   if(step===6||step===11||step===22||step===29){
     const t=Math.min(1,elapsed/3.2);
     const ease=t*t*(3-2*t);
     rotateRack(step===11||step===29?1-ease:ease);
     if(step===11||step===29)seatDock((3.2-elapsed)/dockSeconds);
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
   if(((step===13||step===18)&&door.open)||(step===15&&door.closed))advance();
   if(canMove()){
     const route=routes[step];
     if(rolling)move(progress+dt/route.from.distanceTo(route.to));
     if(owner)moveCart(owner);
   }
 }
 return {
   bays,reset,release,menu:panel.menu,
   get step(){return step},
   stepCount,
   get viewKey(){
     if(step===4&&clampsOpen())return 'connect';
     if(step===21&&elapsed<dockSeconds)return 'docking';
     return step;
   },
   get desktopInstruction(){
     if(step===1)return 'Load all four stacks ('+bays.count+'/4). Drag a stack to an empty bay or click the stack, then the bay.';
     if(step===4&&clampsOpen())return 'Drag the blue connector to the ring or select the connector, then the ring.';
     if(step===7)return 'Drag one tube end to the other or select both ends.';
     if(step===23)return 'Reconnect the blue hose. Drag it to the ring or select both.';
     if(step===16)return thermostat.temperature===33?'Click ON to start the timer.':'Use the arrows to set 33°C. Current setting '+thermostat.temperature+'°C.';
     if(step===3)return 'Click the cart or drag up to dock it.';
     if(step===12)return 'Click or drag the cart to the incubator.';
     if((step===14||step===19)&&!door.open)return instruction(true);
     if(step===14)return 'Click the cart or drag it into the incubator.';
     if(step===19)return 'Click or drag the cart out of the incubator.';
     if(step===20)return 'Click or drag the cart back to the manipulator.';
     if(step===30)return 'Click or drag the empty cart off the machine.';
     return instruction(true);
   },
   focus(){
     if(step===1)return vec(-1.46,.63,-.49);
     if(step===2||step===3||step>=30)return cart.position.clone().setY(.74);
     if(step===4)return clampsOpen()?tubing.focus():vec(-.04,.87,-.82);
     if(step===7)return tubing.supplyFocus();
     if(step===26)return drainTarget.position.clone();
     if(step===28)return buttonTarget.position.clone();
     if(step===27)return jaws.focus(Math.max(0,stacks.length-1-drained));
     if(step===6||step===9||step===11||step===22||step>=25)return vec(-.05,1.1,-1.16);
     if(step===23)return tubing.focus();
     if(step===21&&elapsed<dockSeconds)return vec(-.04,.65,-.82);
     if(step===21||step===24)return (step===21?buttonTarget:shakeTarget).position.clone();
     if(step===12||step===20)return dock.clone().lerp(incubatorStop,.5).setY(.65);
     if((step===14||step===19)&&door.open)return transfer.position.clone().setY(.65);
     if((step===16&&door.closed)||step===17)return vec(-2.694,1.395,thermostat.surfaceZ);
     if(step>=13)return vec(-2.81,.8,2.4);
     return targets.find(o=>o.visible&&!doors.some(d=>d.pick===o))?.position.clone();
   },
   startLatch:hit=>latches.begin(hit),
   startDoor(hit,ray){
     const selected=doors.find(d=>d.pick===hit?.object);
     if(!selected)return null;
     const origin=ray.at(hit.dist,vec());
     if(!selected.begin(origin))return null;
     return (dx,end=false,cancel=false)=>{
       selected.slide(dx);
       if(end)selected.release(cancel);
     };
   },
   startTube(hit,ray){
     if(!tubing.begin(hit?.object,ray))return null;
     return (pointer,end=false,cancel=false)=>{
       if(pointer)tubing.move(pointer);
       if(end&&tubing.release(cancel))advance();
     };
   },
   startPush(hit){
     if(hit?.object!==pushTarget||!canMove()||owner)return null;
     const start=progress,current=step;
     return (delta,end=false,side=0)=>{
       if(current!==step)return;
       const distance=Math.max(Math.abs(delta),Math.abs(side));
       if(end&&distance<.035){startRolling();return;}
       if(current===12||current===14||current===19||current===20||current===30){
         move(start+distance);
         if(end&&current===30&&step===30&&distance>.15)startRolling();
         return;
       }
       move(start+delta);
     };
   },
   hit(ray,grip){
     const available=targets.filter(o=>o.visible&&(!tubing.active||!tubing.targets.includes(o)));
     const h=jaws.hit(ray,grip)??(grip&&nearby(ray,grip,available))??ray.intersectObjects(available,false)[0];
     if(h&&h.distance<6)return {kind:'motion',object:h.object,dist:h.distance,activate:h.object.userData.activate};
   },
   pointerHit(ray,px){
     const hit=this.hit(ray);
     if(hit||!px)return hit;
     // A small screen-space tolerance keeps the narrow controls usable on touch screens.
     const candidates=targets.filter(o=>o.visible);
     if(step===4||step===9||step===27)candidates.push(...jaws.activeTargets());
     const origin=ray.ray.origin;
     let closest=null,best=px;
     for(const object of candidates){
       if(!object.userData.activate&&!tubing.targets.includes(object))continue;
       const pos=object.getWorldPosition(vec());
       const depth=pos.clone().sub(origin).dot(ray.ray.direction);
       if(depth<=0||depth>6)continue;
       const distance=ray.ray.distanceToPoint(pos)/depth;
       if(distance<best){closest=object;best=distance;}
     }
     if(closest)return {kind:'motion',object:closest,dist:origin.distanceTo(closest.getWorldPosition(vec())),activate:closest.userData.activate};
   },
   grab(r,a,trigger=false){
     if(r.drag||a?.kind!=='motion')return false;
     const selected=doors.find(d=>d.pick===a.object);
     if(selected&&trigger){
       r.drag={near:a.dist===0,depth:a.dist};
       if(selected.begin(point(r),r))return true;
       r.drag=null;
       return false;
     }
     if(owner||rolling)return false;
     if(!trigger&&step===1&&bays.begin(a.object,r)){r.drag={bay:true};return true;}
     if(step===2&&latches.begin(a,r))return true;
     if([buttonTarget,shakeTarget,pumpTarget,drainTarget,up,down,power].includes(a.object)&&!trigger){
       a.activate();
       return true;
     }
     if(tubing.targets.includes(a.object)){
       return tubing.begin(a.object,new T.Ray(r.c.getWorldPosition(vec()),r.c.getWorldDirection(vec()).negate()),r,a.dist===0);
     }
     if(a.object!==pushTarget||!canMove())return false;
     owner=r;
     r.drag={near:a.dist===0,depth:a.dist,start:progress};
     r.drag.origin=point(r);
     if(step===12||step===30){
       const towardPlayer=r.c.getWorldPosition(vec()).sub(pushTarget.position);
       towardPlayer.y=0;
       r.drag.towardPlayer=towardPlayer.normalize();
       r.drag.started=elapsed;
       r.drag.movement=0;
       r.drag.trigger=trigger;
     }
     return true;
   },
   update(dt,vr=false,hands=[],viewer){
     const active=vr?hands.filter(r=>r.connected):[];
     for(const d of doors){
       if(d.hand){
         if(active.includes(d.hand))d.move(point(d.hand));
         else d.release(true);
       }
       d.update(dt,active.some(r=>r.hover===d.pick)||d===door&&(step===13||step===15||step===18||
         ((step===14||step===19)&&!door.open)||(step===16&&!door.closed)));
     }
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
     panel.update(active.find(r=>r.source?.handedness==='left'),step,instruction(),viewer);
   }
 };
}
