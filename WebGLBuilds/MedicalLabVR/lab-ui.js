import * as T from 'three';

export const steps=[
 'Four stacks loaded','Both safety latches closed','Cart docked','Clamps opened and tubing connected',
 'Stacks locked','Rack raised and turned','Main tube connected','Pump started',
 'Four stacks filled and clamped','Stacks unlocked','Rack lowered','Cart at incubator',
 'Left door opened','Cart inside incubator','Left door closed','Incubator on at 33°C',
 'Incubation complete','Left door reopened','Cart removed from incubator','Cart returned to manipulator',
 'Cart locked again','Rack raised and turned','Tubing reconnected','Shake started','Shake complete',
 'Green drain button pressed','Four stacks drained','Lower button pressed','Rack lowered','Empty cart removed'
];

export const topics={
 'VR Controls':[
   ['Teleport','Push the left stick forward. Aim at a clear spot and release over a cyan ring.'],
   ['Walk and turn','Move with the right stick. Flick the left stick sideways to turn 30°.'],
   ['Hover to highlight','Move the controller near a blue outline to find the active part.'],
   ['Use / activate','Point at the highlighted part and pull the trigger.'],
   ['Grab / move','Hold grip to pick up a stack. Hold trigger to pull a door, cart, or tube.'],
   ['Show checklist','Press X on the left controller to show or hide your checklist.']
 ],
 Interactions:[
   ['Load the cart','Grip a loose stack, aim at an empty bay, and release. Close both latches.'],
   ['Connect the tubing','Open all four clamps. Drag the hose to the ring and release when it turns green.'],
   ['Fill the stacks','Start the pump. When a stack fills, close its blue clamp to start the next fill.'],
   ['Incubate','Tap or pull the door. Slide the cart in, close the door, set 33°C, and press ON.'],
   ['Shake and drain','Lock the returned cart, reconnect the hose, and press the button beside the lock.'],
   ['Finish','Press green. Open clamps top to bottom. Press the blue button to lower the rack.']
 ],
 Checklist:[
   ['Current task','Read the instruction at the top. Look for the blue outline.'],
   ['Progress','A green check appears after each completed step. The bar tracks all '+steps.length+' steps.'],
   ['Restart','Select Restart Experiment to reset the lab and return to step 1.'],
   ['Return to work','Select Back to Checklist to resume. Your progress stays in place.'],
   ['Leave the lab','Select the portfolio button on the checklist or by the door.']
 ],
 'Lab Safety':[
   ['Secure the cart','Close both safety latches before docking. Wait for the rack to stop moving.'],
   ['Check connections','Open the clamps before attaching the hose. Join both tube ends before pumping.'],
   ['Keep clear','Stand back while the rack turns. Wait for it to lower before removing the cart.'],
   ['Incubator door','Open the left door to move the cart. Close it before starting the timer.']
 ],
 Tips:[
   ['Find the next part','Look for the blue outline. Press X to check the next action.'],
   ['Avoid a missed drop','Aim at the center of an empty bay. A missed drop returns the stack.'],
   ['Move the cart','Release your grip to stop, then grab again to continue.'],
   ['Connect the hose','If the ring stays blue, move the hose closer. Release when it turns green.'],
   ['Teleport','A red ring marks a blocked location. Squeeze grip to cancel the arc.'],
   ['Station information','Point at an information marker and pull the trigger. Select × to close.']
 ]
};

export function browserTopics(touch){
 const click=touch?'Tap':'Click';
 const drag=touch?'Swipe':'Drag';
 return {
   [touch?'Touch Controls':'Desktop Controls']:[
     ['Move',touch?'Hold the up or down arrow to walk. Use the side arrows to turn.':'Use WASD to walk and strafe. Turn with Q and E.'],
     ['Look around',drag+' empty space to look around. The camera frames each new step.'],
     ['Focus task',touch?'Tap Focus task to return to the highlighted equipment.':'Select Focus task or press F to center the highlighted equipment.'],
     ['Use equipment',click+' a blue clamp, latch, button, or door. Use the green pump button to start draining.'],
     ['Move objects','Drag a stack into a bay or a connector to its ring. '+click+' the cart to roll it.'],
     ['Checklist',touch?'Tap Checklist to see progress and instructions.':'Press C or select Checklist to review your progress.']
   ],
   Interactions:[
     ['Load the cart','Drag a stack to each empty bay. '+click+' both latches and then the cart.'],
     ['Connect the tubing',click+' each blue clamp. Drag the blue connector to the ring. Release when green.'],
     ['Fill the stacks','Join the two tube ends and start the pump. '+click+' each blue clamp as its stack fills.'],
     ['Incubate',click+' the cart and the left door. Move the cart inside, close the door, set 33°C and select ON.'],
     ['Shake and drain','Return the cart, lock it, reconnect the hose, and select the button beside the lock.'],
     ['Finish',click+' the green button. Open the clamps from top to bottom. Lower the rack and remove the cart.']
   ],
   Checklist:topics.Checklist,
   'Lab Safety':topics['Lab Safety'],
   Tips:[
     ['Placement','Aim at the middle of an empty bay. The stack returns if you miss.'],
     ['Tube connections','Move the connector to the ring. A green ring indicates a match.'],
     ['Station information',click+' an information marker to learn about a station. Select × to close.'],
     ['View the equipment',click+' Focus task to return to the current action.']
   ]
 };
}

const art=new Image();
art.src='./assets/lab-ui.png';
const navy='#062e5d',ink='#0b1c37',blue='#006cc3',green='#079346',pale='#e4f4ff';
const width=1440,height=960;
const font='system-ui, sans-serif';

export function labPanel(scene,texture,kind,station){
 const wrist=kind==='checklist';
 const map=texture(width,height,()=>{});
 const w=wrist ? .51 : 1.32;
 const mesh=new T.Mesh(new T.PlaneGeometry(w,w*height/width),new T.MeshBasicMaterial({
   map,transparent:true,blending:T.NoBlending,opacity:1,toneMapped:false,depthTest:false,depthWrite:false
 }));
 mesh.renderOrder=wrist?90:105;
 mesh.visible=false;
 scene.add(mesh);
 const g=map.image.getContext('2d');
 let buttons=[],topic='VR Controls',current=0,prompt='',hover=null,artReady=false;
 function rect(x,y,w,h,color,r=0,stroke=null){
   g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=color;g.fill();
   if(stroke){g.strokeStyle=stroke;g.lineWidth=3;g.stroke();}
 }
 function text(s,x,y,size=35,color=ink,align='left',limit=width,weight=700){
   g.textAlign=align;g.textBaseline='middle';g.fillStyle=color;
   g.font=weight+' '+size+'px '+font;g.fillText(s,x,y,limit);
 }
 function wrap(s,x,y,limit,size=32){
   g.font='500 '+size+'px '+font;
   let line='';
   for(const word of s.split(' ')){
     if(g.measureText(line+' '+word).width>limit&&line){
       text(line,x,y,size,ink,'left',limit,500);line='';y+=size*1.25;
     }
     line+=(line?' ':'')+word;
   }
   text(line,x,y,size,ink,'left',limit,500);
 }
 function button(action,label,x,y,w,h,primary=false){
   buttons.push({action,x,y,w,h});
   const active=hover===action;
   rect(x,y,w,h,active?blue:primary?navy:'#fff',20,active?'#32cfff':navy);
   text(label,x+w/2,y+h/2,label==='×'?85:36,active||primary?'#fff':navy,'center',w-30);
 }
 function header(title){
   const gradient=g.createLinearGradient(0,0,0,height);
   gradient.addColorStop(0,'#cce9ff');gradient.addColorStop(.35,'#fff');gradient.addColorStop(1,'#e5f4ff');
   rect(0,0,width,height,gradient);
   rect(0,0,width,108,navy);
   if(artReady&&kind!=='checklist'&&kind!=='station'){
     g.drawImage(art,86,12,68,49,38,18,96,70);
     g.drawImage(art,753,14,85,46,1272,20,122,66);
   }
   text(title,kind==='checklist'?36:720,56,kind==='checklist'?45:54,'#fff',kind==='checklist'?'left':'center',1070);
 }
 function checklist(){
   header('Experiment Checklist');
   const count=Math.min(steps.length,current-1);
   text('Progress: '+count+' of '+steps.length,820,34,30,'#fff','center');
   rect(610,64,420,20,'#b4d7f3',10);
   if(count)rect(610,64,420*count/steps.length,20,green,10);
   button('instructions','Instructions',1093,18,315,72);
   rect(25,125,1390,102,pale,15,blue);
   text(current>steps.length?'Complete':'Step '+current,53,176,35,navy);
   prompt.split('\n').forEach((line,i)=>text(line,252,155+42*i,35,ink,'left',1130));
   rect(25,244,1390,603,'#fff',16,'#abc9e0');
   const rows=Math.ceil(steps.length/2);
   for(let i=0;i<steps.length;i++){
     const x=46+Math.floor(i/rows)*690,y=272+(i%rows)*(582/rows);
     const done=i<count,active=i===count;
     if(active)rect(x-8,y-17,665,34,'#d7efff',6);
     rect(x,y-14,28,28,done?green:'#fff',5,done?green:active?blue:'#afc5d6');
     if(done)text('✓',x+14,y,25,'#fff','center');
     text((i+1)+'.',x+43,y,29,navy);
     text(steps[i],x+101,y,29,active?blue:ink,'left',555,active?800:600);
   }
   button('replay','↻  Restart Experiment',90,869,568,69,true);
   button('portfolio','Back to Aimee’s Portfolio',700,869,650,69);
 }
 function stationInfo(){
   header('Lab Station');
   button('dismiss','×',1249,18,155,120);
   rect(60,165,1320,685,'#fff',26,navy);
   text(station.title,118,285,64,navy,'left',1200);
   wrap(station.text,118,415,1190,49);
   text('Point at × and pull the trigger to close.',720,775,36,blue,'center');
 }
 function intro(){
   header('Medical Lab VR Experience');
   if(artReady)g.drawImage(art,30,85,86,482,0,108,131,735);
   text('Welcome to the Medical Lab',767,175,59,ink,'center');
   text('Load four stacks, fill and incubate them at 33°C, then shake and drain.',767,252,34,ink,'center',1190,600);
   rect(155,310,1240,487,'#fff',26,navy);
   rect(205,280,460,70,navy,30);
   text('VR Instructions',435,316,40,'#fff','center');
   const rows=[
     ['Move and turn','Right stick to walk. Flick the left stick sideways to turn.'],
     ['Teleport','Push the left stick forward to aim. Release over a cyan ring.'],
     ['Select','Point at a blue outline and pull the trigger.'],
     ['Grab and move','Hold grip to move stacks. Use grip or trigger to drag the cart.'],
     ['Checklist','Press X to show or hide the checklist on your left hand.']
   ];
   rows.forEach(([name,desc],i)=>{
     const y=397+i*84;
     if(i)rect(195,y-43,1160,2,'#c2d6e6');
     text(name,200,y,35,navy);
     text(desc,505,y,30,ink,'left',846,500);
   });
   button('dismiss','▶  Start Lab Experiment',65,837,630,88,true);
   button('portfolio','Back to Aimee’s Portfolio',745,837,630,88);
 }
 function complete(){
   header('Medical Lab VR Experience');
   if(artReady){
     g.drawImage(art,883,120,76,118,0,108,173,269);
     g.drawImage(art,1400,107,107,133,1224,108,216,269);
   }
   rect(614,151,212,212,green,106);
   text('✓',720,262,154,'#fff','center');
   text('Experiment Complete!',720,451,73,ink,'center');
   text('You did it! You completed the experiment.',720,552,46,ink,'center');
   rect(158,634,1124,115,pale,23,blue);
   text('All '+steps.length+' steps complete. The empty cart is off the machine.',720,691,35,navy,'center',1050);
   button('replay','↻  Replay Experiment',65,815,630,88,true);
   button('portfolio','Back to Aimee’s Portfolio',745,815,630,88);
 }
 function instructions(){
   header('Experiment Instructions');
   const entries=topics[topic];
   Object.keys(topics).forEach((name,i)=>button(name,name,32,162+112*i,304,90,name===topic));
   rect(360,138,1048,78,navy,20);
   text(topic==='VR Controls'?'VR Controls & Interaction Guide':topic,884,177,40,'#fff','center');
   entries.forEach(([title,desc],i)=>{
     const x=360+i%2*532,y=236+Math.floor(i/2)*192;
     rect(x,y,516,178,'#fff',18,'#7aa9cf');
     text(title,x+23,y+38,35,navy,'left',467);
     wrap(desc,x+23,y+81,466,28);
   });
   button('dismiss','←  Back to Checklist',418,843,610,84,true);
 }
 function draw(){
   buttons=[];
   artReady=art.naturalWidth>0;
   if(wrist)checklist();
   else if(kind==='station')stationInfo();
   else if(kind==='intro')intro();
   else if(kind==='complete')complete();
   else instructions();
   map.needsUpdate=true;
 }
 draw();
 return {
   mesh,
   update(step,next){
     if(kind==='station')return;
     if(current!==step||prompt!==next||(!artReady&&art.naturalWidth)){
       current=step;prompt=next;draw();
     }
   },
   select(name){if(Object.hasOwn(topics,name)){topic=name;draw();return true;}return false;},
   hit(ray){
     if(!mesh.visible)return;
     const h=ray.intersectObject(mesh,false)[0];
     if(!h)return;
     const x=h.uv.x*width,y=(1-h.uv.y)*height;
     const target=buttons.find(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h);
     return {kind:target?.action??'panel',dist:h.distance};
   },
   hover(action){
     if(hover!==action){hover=action;draw();}
   },
   dispose(){mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();map.dispose();}
 };
}
