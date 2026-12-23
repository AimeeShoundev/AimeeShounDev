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
   const select=()=>set(1-goal);
   for(const part of [tag,...parts])part.traverse(o=>{
     if(o.isMesh||o.isSprite){o.userData.activate=select;targets.push(o);}
   });
   motions.push({reset(){set(0);progress=0;apply(0);},update(dt){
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
 const wheels=objects.filter(o=>/^Wheel_StaticMesh\d*$/.test(o.name)&&o.parent===cart.children[0])
   .map(o=>pivot(cart,...new T.Box3().setFromObject(o,true).getCenter(new T.Vector3()).toArray(),[o]));
 const boxes=obstacles.filter(b=>Math.abs(b.getCenter(new T.Vector3()).x+.96)<.06);
 const cartTag=control(['Move cart','Return cart'],[-1.18,1.01,-.83],[cart],1.25,t=>{
   const x=.52*t;
   for(const box of boxes)box.translate(new T.Vector3(x-.96-cart.position.x,0,0));
   cart.position.x=x-.96;cartTag.position.x=x-1.18;
   for(const wheel of wheels)wheel.rotation.z=-x/.05;
 },.39);

 const clamps=objects.filter(o=>/GEN_VARIABLE_Clamp_[1-4]_Bp/.test(o.name)).map(o=>{
   const c=new T.Box3().setFromObject(o,true).getCenter(new T.Vector3());
   return pivot(scene,c.x,1.06,c.z,[o]);
 });
 const moving=objects.filter(o=>/^(visible_Moving_head[12]$|Blue_Caps_Top_|Empty_Container_Cell_|Cart_Skeleton_Static_Mesh\d*$|Cart_Base_StaticMesh001$|Wheel_base_StaticMesh|Liquid_rig_liquid_group48)/.test(o.name));
 const head=pivot(scene,.15,.62,-.83,[...moving,...clamps]);
 control(['Swing clamps','Restore clamps'],[-.19,1.51,-1.52],clamps,.55,t=>{
   for(const c of clamps)c.rotation.z=-t*1.13;
 });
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
 function cable(t){
   plug.position.set(-.65-.22*t,.57+.19*t,-1.72+.23*t+.08*Math.sin(Math.PI*t));
   const points=[new T.Vector3(-.64,.8,-1.72),new T.Vector3(-.7,.76,-1.52),
     new T.Vector3(-.74-.15*t,.44+.11*t,-1.47+.18*t),plug.position.clone().add(new T.Vector3(0,0,.04))];
   cord.geometry.dispose();
   cord.geometry=new T.TubeGeometry(new T.CatmullRomCurve3(points),24,.009,8);
 }
 cable(0);
 control(['Release plug','Snap plug'],[-.86,1.08,-1.7],[plug,cord],.7,cable,.42);
 return {
   hit(ray){
     const h=ray.intersectObjects(targets,false).find(h=>h.object.visible);
     if(h&&h.distance<6)return {kind:'motion',dist:h.distance,activate:h.object.userData.activate};
   },
   update(dt){for(const m of motions)m.update(dt);},
   reset(){for(const m of motions)m.reset();}
 };
}
