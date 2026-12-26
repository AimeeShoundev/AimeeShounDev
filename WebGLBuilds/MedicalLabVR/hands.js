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

export function checklist(scene,texture){
 const width=960,height=1200;
 const map=texture(width,height,()=>{});
 const panel=new T.Mesh(new T.PlaneGeometry(.32,.4),new T.MeshBasicMaterial({
   map,toneMapped:false,depthTest:false,depthWrite:false
 }));
 panel.renderOrder=10;
 panel.visible=false;
 scene.add(panel);
 const completed=new Set();
 let prompt='',shown=true,held=false,dirty=true;

 function draw(){
   const g=map.image.getContext('2d');
   const rows=completed.size;
   const used=244+rows*64;
   g.fillStyle='#0c2436';
   g.fillRect(0,0,width,used);
   g.fillStyle='#83dfff';
   g.font='bold 36px system-ui';
   g.fillText('LAB CHECKLIST',42,59);
   g.fillStyle='#153f63';
   g.fillRect(24,82,912,134);
   g.fillStyle='#ffffff';
   g.font='bold 44px system-ui';
   prompt.split('\n').forEach((line,i)=>g.fillText(line,46,137+i*55,866));
   g.font='42px system-ui';
   let y=272;
   for(const label of completed){
     g.lineWidth=6;
     g.strokeStyle='#6ce5bc';
     g.beginPath();
     g.moveTo(45,y-14);g.lineTo(57,y-2);g.lineTo(82,y-31);g.stroke();
     g.fillStyle='#e4f5f8';
     g.fillText(label,112,y);
     y+=64;
   }
   map.repeat.y=used/height;
   map.offset.y=1-map.repeat.y;
   panel.scale.y=map.repeat.y;
   map.needsUpdate=true;
   dirty=false;
 }

 return {
   has(label){return completed.has(label);},
   complete(label){
     if(!completed.has(label)){completed.add(label);dirty=true;}
   },
   reset(){completed.clear();shown=true;held=false;dirty=true;},
   update(left,next){
     const down=!!left?.source.gamepad?.buttons[4]?.pressed;
     if(down&&!held)shown=!shown;
     held=down;
     panel.visible=!!left&&shown;
     if(!panel.visible)return;
     if(prompt!==next){prompt=next;dirty=true;}
     if(dirty)draw();
     panel.position.copy(left.grip.localToWorld(new T.Vector3(0,.12,-.15)));
     left.grip.getWorldQuaternion(panel.quaternion);
     panel.rotateX(-.65);
   }
 };
}
