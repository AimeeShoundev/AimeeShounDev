import * as T from './vendor/three.module.js';
export function createCrystals(scene,floor,clear,rocks){
 const colors=[0x83fbff,0xfe63ce,0xab79ff,0x62ffbc,0xffcc5d];
 const mats=colors.map(color=>new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.58,flatShading:true,roughness:.18}));
 const starter=new T.Group();
 starter.position.set(-1.65,floor(-1.65,-4)+.06,-4);scene.add(starter);
 const points=[new T.Vector2(.09,-.12),new T.Vector2(.23,.82),new T.Vector2(0,1.23)];
 const prism=new T.LatheGeometry(points,6);
 const attr=prism.attributes.position,shades=[];
 for(let i=0;i<attr.count;i++){
   const y=attr.getY(i),color=new T.Color(y>1?0xeaffff:y>.3?0x9876ff:0xff23b9);
   shades.push(color.r,color.g,color.b);
 }
 prism.setAttribute('color',new T.Float32BufferAttribute(shades,3));
 const ice=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide,emissive:0x49187f,roughness:.16});
 for(let i=0;i<7;i++){
   const crystal=new T.Mesh(prism,ice),a=i*Math.PI/3;
   if(i){crystal.rotation.order='YXZ';crystal.rotation.y=a;crystal.rotation.x=.5;crystal.scale.setScalar(i%2?.84:.62);crystal.position.set(.22*Math.sin(a),0,.22*Math.cos(a));}
   else crystal.scale.setScalar(1.23);
   starter.add(crystal);
 }
 const roots=new Set([starter,...rocks]),shards=new Map(),sparks=[];
 const gem=new T.OctahedronGeometry(.155),tiny=new T.OctahedronGeometry(.035);
 let time=0;
 const label=document.createElement('canvas');label.width=512;label.height=96;
 const ctx=label.getContext('2d'),tex=new T.CanvasTexture(label);tex.colorSpace=T.SRGBColorSpace;
 const tag=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false}));
 tag.scale.set(1.65,.31,1);scene.add(tag);
 let until=0;
 function caption(text,pos){
   ctx.clearRect(0,0,512,96);ctx.fillStyle='#200e40ed';ctx.beginPath();ctx.roundRect(3,3,506,90,45);ctx.fill();
   ctx.strokeStyle='#91faff';ctx.lineWidth=4;ctx.stroke();ctx.font='bold 36px sans-serif';ctx.textAlign='center';ctx.fillStyle='white';ctx.fillText(text,256,60,450);
   tex.needsUpdate=true;tag.position.copy(pos);tag.visible=true;
 }
 tag.visible=false;
 const hintKey='shoun-crystal-hint-v1';
 let seen=false;
 try{seen=localStorage.getItem(hintKey)==='1';}catch{}
 if(!seen){
   caption('Break crystals • Collect shards',starter.position.clone().add(new T.Vector3(0,1.87,0)));
   tag.scale.set(2.55,.48,1);until=7;
   try{localStorage.setItem(hintKey,'1');}catch{}
 }
 function burst(p,n){
   for(let i=0;i<n;i++){
     const m=new T.Mesh(tiny,mats[i%5]);m.position.copy(p);scene.add(m);
     const v=new T.Vector3(Math.random()-.5,Math.random()-.22,Math.random()-.5).normalize().multiplyScalar(1+Math.random()*3);
     sparks.push({m,v,life:.42+Math.random()*.36});
   }
 }
 function activate(root){
   if(shards.has(root)){
     if(!shards.get(root).ready)return;
     shards.delete(root);root.removeFromParent();burst(root.position,16);
     return;
   }
   if(!roots.delete(root))return;
   const p=new T.Box3().setFromObject(root).getCenter(new T.Vector3());
   root.visible=false;burst(p,36);
   tag.visible=false;until=0;
   for(let i=0;i<5;i++){
     const m=new T.Mesh(gem,mats[i]);m.scale.y=1.55;m.position.copy(p);scene.add(m);
     const end=p.clone();
     for(let j=0;j<20;j++){
       const angle=i*2*Math.PI/5+j*.29,r=(root===starter?1:2.2)+j*.1;
       end.set(p.x+Math.cos(angle)*r,0,p.z+Math.sin(angle)*r);
       if(clear(end.x,end.z)&&![...shards.values()].some(s=>s.end.distanceToSquared(end)<.36))break;
     }
     end.y=floor(end.x,end.z)+.31;
     shards.set(m,{start:p,end,age:0,duration:.68+i*.055,ready:false});
   }
 }
 const center=new T.Vector3();
 function pick(ray){
   let best=null;
   function test(root){
     root.getWorldPosition(center);
     if(center.distanceTo(ray.ray.origin)>ray.far+4||ray.ray.distanceSqToPoint(center)>(shards.has(root)?.085:20))return;
     root.updateWorldMatrix(true,true);
     const h=ray.intersectObject(root,true)[0];
     if(h&&(!best||h.distance<best.distance))best={distance:h.distance,action:()=>activate(root)};
   }
   for(const root of roots)test(root);
   for(const [m,s] of shards)if(s.ready)test(m);
   return best;
 }
 const sweep=new T.Raycaster()
 function strike(p,d,length,fx){
 sweep.set(p,d);sweep.far=length+.13
 let closest=null,chosen
 for(const root of roots){
 root.getWorldPosition(center)
 if(center.distanceToSquared(p)>(length+5)**2)continue
 root.updateWorldMatrix(true,true)
 const h=sweep.intersectObject(root,true)[0]
 if(h&&(!closest||h.distance<closest.distance)){closest=h;chosen=root}
 }
 if(!chosen)return false
 const color=chosen===starter?0xab79ff:closest.object.material?.color||0x83fbff
 roots.delete(chosen);chosen.visible=false;tag.visible=false
 fx.burst(closest.point,color,34,2.6);fx.sound(closest.point,'glass')
 fx.later(7,()=>{chosen.visible=true;roots.add(chosen)})
 return true
 }
 function update(dt){
   time+=dt;
   if(until&&time>until){until=0;tag.visible=false;}
   if(starter.visible){starter.rotation.y+=dt*.35;ice.emissiveIntensity=1+.38*Math.sin(time*3);}
   for(const [m,s] of shards){
     s.age+=dt;const t=Math.min(1,s.age/s.duration);
     m.position.lerpVectors(s.start,s.end,t);m.position.y+=4.8*t*(1-t);
     m.rotation.y+=dt*2.8;m.rotation.z=(1-t)*6.28;
     if(t===1){s.ready=true;const u=s.age-s.duration;m.position.y+=.32*Math.abs(Math.sin(u*11))*Math.exp(-4*u)+.045*Math.sin(u*3);}
   }
   for(let i=sparks.length-1;i>=0;i--){
     const s=sparks[i];s.life-=dt;s.v.y-=5*dt;s.m.position.addScaledVector(s.v,dt);s.m.scale.setScalar(Math.max(0,s.life*2));
     if(s.life<=0){s.m.removeFromParent();sparks.splice(i,1);}
   }
 }
 return {pick,update,strike};
}
