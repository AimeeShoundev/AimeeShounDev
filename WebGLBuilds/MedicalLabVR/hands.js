import * as T from 'three';
export function hand(rig,grip,c){
 rig.add(grip);
 const shell=new T.Group();grip.add(shell);
 function part(geometry,x,y,z,color=0xf8fafc){
   const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color}));
   mesh.position.set(x,y,z);shell.add(mesh);return mesh;
 }
 part(new T.CapsuleGeometry(.022,.085),0,-.025,.018).rotation.x=-.48;
 part(new T.CylinderGeometry(.037,.03,.03,32),0,.028,-.012);
 part(new T.CylinderGeometry(.031,.031,.005,32),0,.045,-.012,0x253448);
 part(new T.SphereGeometry(.011),0,.05,-.02,0x46546a);
 part(new T.TorusGeometry(.058,.005,10,48),0,.038,-.035).rotation.x=1.15;
 const dot=new T.Mesh(new T.RingGeometry(.007,.011,32),new T.MeshBasicMaterial({color:0x008aff,side:T.DoubleSide,depthTest:false}));
 dot.renderOrder=12;c.add(dot);
 return {grip,shell,dot};
}

export function remote(scene,texture,commands){
 const panel=new T.Group();scene.add(panel);
 const keys=[];
 function add(geometry,x,y,z,color){
   const m=new T.Mesh(geometry,new T.MeshBasicMaterial({color}));
   m.position.set(x,y,z);panel.add(m);return m;
 }
 add(new T.BoxGeometry(.144,.232,.026),0,0,0,0xf4f6fa);
 function label(text,x,y,z,w,h,color='#12304a'){
   const m=add(new T.PlaneGeometry(w,h),x,y,z,0xffffff);
   m.material.transparent=true;
   m.material.map=texture(512,128,g=>{
     g.fillStyle=color;g.textAlign='center';g.font='bold 78px sans-serif';g.fillText(text,256,91,490);
   });return m;
 }
 const status=label('CONTROLS',-.014,.088,.014,.095,.024);
 let paused=false,showHelp=false,shown=true,held=false;
 function key(mesh,callback,caption){
   const rest=mesh.position.z;
   let time=0;
   mesh.userData.activate=()=>{
     if(time>0)return;
     time=.19;callback();
   };
   mesh.userData.tick=(dt,hover)=>{
     time=Math.max(0,time-dt);
     mesh.position.z=rest-.005*Math.sin(Math.PI*time/.19);
     if(caption){
       caption.position.z=mesh.position.z+.0052;
       mesh.material.color.set(time||hover?0x369cff:0xc5d1dc);
     }
   };
   keys.push(mesh);
 }
 const names=['Doors','Cart','Clamps','Rack','Plug','Tint'];
 names.forEach((name,i)=>{
   const x=i%2?.032:-.032,y=.049-.04*Math.floor(i/2);
   key(add(new T.BoxGeometry(.056,.03,.01),x,y,.018,0xc5d1dc),
       ()=>{if(!paused)commands[i]()},label(name,x,y,.024,.052,.017));
 });
 function disk(x,y,z,r,color){
   const m=add(new T.CylinderGeometry(r,r,.012,32),x,y,z,color);
   m.rotation.x=Math.PI/2;return m;
 }
 disk(0,-.081,.018,.028,0xffce22);
 const stop=disk(0,-.081,.032,.021,0xda2437);
 key(stop,()=>{paused=!paused;stop.material.color.set(paused?0x22ad76:0xda2437);status.visible=!paused});
 const resume=label('PAUSED',-.014,.088,.014,.094,.024,'#cc2135');
 const help=disk(.049,.089,.018,.016,0xffffff);
 const mark=label('?',.049,.089,.025,.029,.029,'#dc2036');
 key(help,()=>showHelp=!showHelp);
 const tips=add(new T.PlaneGeometry(.248,.113),.205,.04,0,0xffffff);
 tips.material.map=texture(768,350,g=>{
   g.fillStyle='#132c45';g.fillRect(0,0,768,350);g.fillStyle='white';g.font='bold 37px sans-serif';
   ['Trigger   Select or teleport','Grip       Drag cart or plug','X            Show or hide panel','Red        Pause motion','Green    Resume motion'].forEach((s,i)=>g.fillText(s,32,58+i*61));
 });
 panel.visible=false;
 return {keys,get paused(){return paused},reset(){paused=showHelp=false;shown=true;stop.material.color.set(0xda2437);status.visible=true},
 update(dt,left,hover,right){
   const down=!!left?.source.gamepad?.buttons[4]?.pressed;
   if(down&&!held)shown=!shown;
   held=down;panel.visible=!!left&&shown;
   if(left){
     left.shell.visible=!shown;
     panel.position.copy(left.grip.localToWorld(new T.Vector3(0,.09,-.08)));
     left.grip.getWorldQuaternion(panel.quaternion);
     panel.rotateX(-.65);panel.updateMatrixWorld();
   }
   if(right){
     const tip=panel.worldToLocal(right.grip.localToWorld(new T.Vector3(0,.04,-.095)));
     const contact=panel.visible&&keys.find(k=>{
       const d=tip.clone().sub(k.position);
       return Math.abs(d.z)<.016 && (k.geometry.type==='BoxGeometry'
         ? Math.abs(d.x)<.028&&Math.abs(d.y)<.015 : Math.hypot(d.x,d.y)<k.geometry.parameters.radiusTop);
     });
     if(contact && contact!==right.contact){
       contact.userData.activate();
       right.source.gamepad?.hapticActuators?.[0]?.pulse(.4,45);
     }
     right.contact=contact;
   }
   tips.visible=showHelp;resume.visible=paused;
   for(const k of keys)k.userData.tick(dt,hover.has(k));
   mark.position.z=help.position.z+.0062;
 }};
}
