import {jewel,rainbowColors} from './jewels.js?v=31'
import * as T from './vendor/three.module.js';
export function createCrystals(scene,floor,clear,rocks,extra=[]){
 const colors=rainbowColors;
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
 const clusters=[starter];
 for(const [x,z] of rocks){
   const root=starter.clone();
   root.position.set(x,floor(x,z)+.06,z);
   root.rotation.y=clusters.length*2.4;
   scene.add(root);clusters.push(root);
 }
 for(const root of clusters)root.name='Prism_cluster';
 // One draw per crystal cluster, with a shared faceted prism shape.
 for(const root of clusters){
   const batch=new T.InstancedMesh(prism,ice,root.children.length);
   root.children.forEach((part,i)=>{part.updateMatrix();batch.setMatrixAt(i,part.matrix)});
   batch.computeBoundingSphere();root.clear();root.add(batch);
 }
 clusters.push(...extra);
 const roots=new Set(clusters),shards=new Map(),sparks=[];
 const tiny=new T.OctahedronGeometry(.035);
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
   caption('Shoot red • Click shards',starter.position.clone().add(new T.Vector3(0,1.87,0)));
   tag.scale.set(2.55,.48,1);until=7;
   try{localStorage.setItem(hintKey,'1');}catch{}
 }
 function burst(p,n){
   for(let i=0;i<n;i++){
     const m=new T.Mesh(tiny,mats[i%mats.length]);m.position.copy(p);scene.add(m);
     const v=new T.Vector3(Math.random()-.5,Math.random()-.22,Math.random()-.5).normalize().multiplyScalar(1+Math.random()*3);
     sparks.push({m,v,life:.42+Math.random()*.36});
   }
 }
 function activate(root){
   if(shards.has(root)){
     if(!shards.get(root).ready)return;
     shards.delete(root);root.removeFromParent();burst(root.position,16);
     const source=root.userData.source;
     if(--source.userData.left===0)source.userData.returnAt=time+18;
     return;
   }
   if(!roots.delete(root))return;
   const p=new T.Box3().setFromObject(root).getCenter(new T.Vector3());
   root.visible=false;root.userData.left=5;burst(p,24);
   tag.visible=false;until=0;
   const sign=extra.includes(root)?root.parent:null;
   for(let i=0;i<5;i++){
     const m=jewel(i,.38,clusters.indexOf(root));m.name='Prism_shard';m.userData.source=root;m.position.copy(p);scene.add(m);
     const end=p.clone();
     if(sign){
       // Scatter toward the viewing side and keep clear of every sign's pick volume.
       const origin=sign.position,angle=sign.rotation.y+(i-2)*.56
       for(let j=0;j<240;j++){
         const a=angle+((j%40)%2?1:-1)*Math.ceil((j%40)/2)*.15
         const r=3.45+.42*Math.floor(j/40)
         const x=origin.x+Math.sin(a)*r,z=origin.z+Math.cos(a)*r
         if(!clear(x,z)||extra.some(c=>Math.hypot(c.parent.position.x-x,c.parent.position.z-z)<3.25))continue
         if([...shards.values()].some(s=>Math.hypot(s.end.x-x,s.end.z-z)<.95))continue
         end.set(x,0,z);break
       }
     }else for(let j=0;j<20;j++){
       const angle=i*2*Math.PI/5+j*.29,r=1.12+j*.035;
       end.set(p.x+Math.cos(angle)*r,0,p.z+Math.sin(angle)*r);
       if(clear(end.x,end.z)&&![...shards.values()].some(s=>Math.hypot(s.end.x-end.x,s.end.z-end.z)<.6))break;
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
     const point=ray.ray.intersectSphere(new T.Sphere(center,.27),new T.Vector3());
     const h=point&&{distance:point.distanceTo(ray.ray.origin)};
     if(h&&h.distance>Math.min(12,ray.far))return;
     if(h&&(!best||h.distance<best.distance))best={distance:h.distance,action:()=>activate(root)};
   }
   
   for(const [m,s] of shards)if(s.ready)test(m);
   return best;
 }
 const sweep=new T.Raycaster()
 function strike(ray){
   sweep.ray.copy(ray);sweep.far=55;
   let best=null;
   for(const root of roots){
     root.updateWorldMatrix(true,true);
     const box=new T.Box3().setFromObject(root);if(box.isEmpty()||!ray.intersectsBox(box))continue;
     root.updateWorldMatrix(true,true);
     const hit=sweep.intersectObject(root,true)[0];
     if(hit&&(!best||hit.distance<best.distance))
       best={distance:hit.distance,point:hit.point,impact(){activate(root)}};
   }
   return best;
 }
 function update(dt){
   time+=dt;
   for(const root of clusters)if(root.userData.returnAt<=time){
     delete root.userData.returnAt;root.visible=true;roots.add(root);
   }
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
