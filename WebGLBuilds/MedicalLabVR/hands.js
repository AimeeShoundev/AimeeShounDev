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

const steps=[
 'Four stacks loaded','Both safety latches closed','Cart docked','Clamps opened and tubing connected',
 'Stacks locked','Rack raised and turned','Main tube connected','Pump started',
 'Four stacks filled and clamped','Stacks unlocked','Rack lowered','Cart at center circle',
 'Cart at second circle','Left door opened','Cart inside incubator','Left door closed','Incubator on at 33°C'
];

export function checklist(scene,texture){
 const width=960,height=1280;
 const map=texture(width,height,()=>{});
 const panel=new T.Mesh(new T.PlaneGeometry(.32,.427),new T.MeshBasicMaterial({
   map,toneMapped:false,depthTest:false,depthWrite:false
 }));
 panel.renderOrder=10;
 panel.visible=false;
 scene.add(panel);
 let prompt='',current=0,shown=true,held=false;

 function draw(step,next){
   const g=map.image.getContext('2d');
   const used=234+(step-1)*60;
   g.fillStyle='#f6f9fc';
   g.fillRect(0,0,width,used);
   g.fillStyle='#b71f35';
   g.fillRect(0,0,width,78);
   g.fillStyle='white';
   g.font='bold 40px system-ui';
   g.fillText('Cell Factory Handbook',36,53);
   g.textAlign='right';
   g.fillText(step>steps.length?'Complete':step+' / '+steps.length,924,53);
   g.textAlign='left';
   g.fillStyle='#dbeeff';
   g.fillRect(22,94,916,126);
   g.fillStyle='#123757';
   g.font='bold 43px system-ui';
   next.split('\n').forEach((line,i)=>g.fillText(line,44,148+i*51,872));
   g.font='40px system-ui';
   for(let i=0;i<step-1;i++){
     const y=274+i*60;
     g.lineWidth=6;
     g.strokeStyle='#008358';
     g.beginPath();
     g.moveTo(45,y-14);g.lineTo(57,y-2);g.lineTo(82,y-31);g.stroke();
     g.fillStyle='#253448';
     g.fillText(steps[i],112,y);
   }
   map.repeat.y=used/height;
   map.offset.y=1-map.repeat.y;
   panel.scale.y=map.repeat.y;
   map.needsUpdate=true;
 }

 return {
   reset(){shown=true;held=false;current=0;},
   update(left,step,next){
     const down=!!left?.source.gamepad?.buttons[4]?.pressed;
     if(down&&!held)shown=!shown;
     held=down;
     panel.visible=!!left&&shown;
     if(!panel.visible)return;
     if(current!==step||prompt!==next){
       draw(step,next);
       current=step;prompt=next;
     }
     panel.position.copy(left.grip.localToWorld(new T.Vector3(0,.12,-.15)));
     left.grip.getWorldQuaternion(panel.quaternion);
     panel.rotateX(-.65);
   }
 };
}
