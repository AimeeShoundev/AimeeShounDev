import * as THREE from './vendor/three.module.js';
export function createGardenInteractions({scene,camera,host,panel,animals,terrain,obstacles,groundAt,root}) {
 const ui=document.createElement('div');ui.className='garden-tools';
 ui.innerHTML='<div class="garden-actions"><button type="button" data-garden="pet" aria-pressed="true">♡ Pet animals</button><button type="button" data-garden="plant" aria-pressed="false">✿ Plant flowers</button></div><span class="garden-hint" role="status">Click a nearby animal to pet it. Stand still for a butterfly visit.</span>';
 panel.append(ui);const hint=ui.querySelector('.garden-hint');let mode='pet',time=0,still=0,nextVisit=7+Math.random()*5,visitor=null;
 const lastPosition=camera.position.clone(),lastQuaternion=camera.quaternion.clone();
 const ray=new THREE.Raycaster(),pointer=new THREE.Vector2(),hearts=[],plants=[],butterflies=[];
 root.traverse(node=>{if(/^Butterfly_\d+$/i.test(node.name))butterflies.push(node)});
 const terrainMeshes=terrain.map(i=>i.mesh),staticMeshes=obstacles.map(i=>i.mesh);
 let messageUntil=0;
 function say(text){hint.textContent=text;messageUntil=time+4;}
 ui.addEventListener('click',e=>{const button=e.target.closest('[data-garden]');if(!button)return;mode=button.dataset.garden;for(const b of ui.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b===button));say(mode==='pet'?'Click an animal within reach to give it some love.':'Click clear ground nearby to plant a surprise flower.');});
 const heartShape=new THREE.Shape();heartShape.moveTo(0,-.45);heartShape.bezierCurveTo(-.9,.1,-.55,.85,0,.4);heartShape.bezierCurveTo(.55,.85,.9,.1,0,-.45);
 const heartGeometry=new THREE.ShapeGeometry(heartShape),heartMaterial=new THREE.MeshBasicMaterial({color:0xff6595,side:THREE.DoubleSide,transparent:true,depthWrite:false});
 const stemGeometry=new THREE.CylinderGeometry(.025,.035,.42,5),petalGeometry=new THREE.SphereGeometry(.12,6,4),centerGeometry=new THREE.SphereGeometry(.085,6,4);
 const stemMaterial=new THREE.MeshStandardMaterial({color:0x438d42}),centerMaterial=new THREE.MeshStandardMaterial({color:0xffd35b});
 const petalMaterials=[0xff77af,0xffdb6e,0xae8bff,0x82dcff,0xffffff,0xff8b66].map(color=>new THREE.MeshStandardMaterial({color}));
 function pet(animal){
  if((animal.petUntil||0)>time)return;
  animal.petUntil=time+2.8;animal.brain.state='idle';animal.brain.wait=3.5;animal.brain.target=null;animal.brain.moving=false;
  const desired=Math.atan2(camera.position.x-animal.node.position.x,camera.position.z-animal.node.position.z);
  animal.petYaw=desired;
  const box=new THREE.Box3().setFromObject(animal.node),top=box.max.y;
  for(let i=0;i<4;i++){
   const material=heartMaterial.clone(),mesh=new THREE.Mesh(heartGeometry,material);mesh.scale.setScalar(.18+Math.random()*.08);
   mesh.position.set(animal.node.position.x+(Math.random()-.5)*.6,top+.18-i*.12,animal.node.position.z);scene.add(mesh);hearts.push({mesh,born:time+i*.12});
  }
  say('A little love! ♡');
 }
 function plant(point){
  if(plants.length>=60){say('Your garden is full of flowers! Enjoy your little meadow.');return false;}
  if(plants.some(p=>p.position.distanceTo(point)<.4)){say('Leave a little room for the flowers to grow.');return false;}
  if(animals.some(a=>Math.hypot(a.node.position.x-point.x,a.node.position.z-point.z)<a.radius+.5)){say('Choose a spot with a little more space.');return false;}
  // Check real geometry, not the broad boxes used by the chunked world.
  ray.set(point.clone().add(new THREE.Vector3(0,2,0)),new THREE.Vector3(0,-1,0));ray.near=0;ray.far=1.98;
  if(ray.intersectObjects(staticMeshes,false).length){say('Try an empty patch away from trees and decorations.');return false;}
  const flower=new THREE.Group();flower.position.copy(point);const stem=new THREE.Mesh(stemGeometry,stemMaterial);stem.position.y=.21;flower.add(stem);
  const mat=petalMaterials[Math.floor(Math.random()*petalMaterials.length)];
  for(let i=0;i<6;i++){const a=i*Math.PI/3,petal=new THREE.Mesh(petalGeometry,mat);petal.scale.set(1,.42,1);petal.position.set(Math.cos(a)*.13,.45,Math.sin(a)*.13);flower.add(petal);}
  const center=new THREE.Mesh(centerGeometry,centerMaterial);center.position.y=.46;center.scale.y=.55;flower.add(center);flower.scale.setScalar(.01);scene.add(flower);plants.push(flower);say('A new flower for your garden! ✿');return true;
 }
 function click(event){
  if(!document.body.classList.contains('is-exploring')||event.target!==host.querySelector('canvas'))return;
  pointer.set(event.clientX/innerWidth*2-1,-event.clientY/innerHeight*2+1);ray.setFromCamera(pointer,camera);ray.near=0;ray.far=12;
  const animalHits=ray.intersectObjects(animals.map(a=>a.node),true);
  const terrainHits=ray.intersectObjects(terrainMeshes,false),obstacleHits=ray.intersectObjects(staticMeshes,false);
  const animalHit=animalHits[0];
  if(animalHit&&(!obstacleHits[0]||animalHit.distance<obstacleHits[0].distance)&&(!terrainHits[0]||animalHit.distance<terrainHits[0].distance)){
   const animal=animals.find(a=>{for(let n=animalHit.object;n;n=n.parent)if(n===a.node)return true;return false});
   if(animalHit.distance>4){say('Walk a little closer to pet this animal.');return;}pet(animal);return;
  }
  if(mode!=='plant'){say('Try clicking a nearby animal, or select Plant flowers.');return;}
  const hit=terrainHits[0];
  if(!hit||hit.distance>9||obstacleHits[0]?.distance<hit.distance){say('Choose clear ground within a few steps of you.');return;}
  if(hit.face&&hit.face.normal.clone().transformDirection(hit.object.matrixWorld).y<.7){say('Plant on a flat patch of ground.');return;}
  plant(hit.point);
 }
 host.addEventListener('click',click);
 function depart(){if(visitor&&visitor.state!=='leaving'){visitor.state='leaving';visitor.elapsed=0;still=0;nextVisit=12+Math.random()*12;}}
 document.addEventListener('portfolio-mode-change',depart);
 function update(dt){
  time+=dt;const exploring=document.body.classList.contains('is-exploring');
  const moved=lastPosition.distanceToSquared(camera.position)>.000001||1-Math.abs(lastQuaternion.dot(camera.quaternion))>.000001;
  lastPosition.copy(camera.position);lastQuaternion.copy(camera.quaternion);
  if(!exploring||moved){still=0;depart();}else still+=dt;
  if(exploring&&!visitor&&still>nextVisit&&butterflies.length){
   const node=butterflies.reduce((a,b)=>a.position.distanceToSquared(camera.position)<b.position.distanceToSquared(camera.position)?a:b);
   const direction=camera.getWorldDirection(new THREE.Vector3());direction.y=0;direction.normalize();
   const target=camera.position.clone().addScaledVector(direction,1.3);target.x+=.45;
   const floor=groundAt(target.x,target.z);
   let clear=false;
   if(floor!==null){ray.set(new THREE.Vector3(target.x,floor+3,target.z),new THREE.Vector3(0,-1,0));ray.near=0;ray.far=2.8;clear=!ray.intersectObjects(staticMeshes,false).length;}
   if(floor!==null&&clear){target.y=floor+.18;visitor={node,position:node.position.clone(),target,state:'approaching',elapsed:0};say('A butterfly is coming to say hello. Stay still!');}
   else{still=0;nextVisit=8;}
  }
  if(visitor){
   const v=visitor;v.elapsed+=dt;
   if(v.state==='approaching'){
    const delta=v.target.clone().sub(v.position),distance=delta.length();v.position.addScaledVector(delta.normalize(),Math.min(distance,dt*5));
    if(distance<.06){v.state='landed';v.elapsed=0;say('A butterfly has landed nearby. Move to let it fly away.');}
   }else if(v.state==='landed'){v.position.copy(v.target);if(v.elapsed>9)depart();}
   else{v.position.lerp(v.node.position,Math.min(1,dt*2));if(v.elapsed>3){visitor=null;}}
   if(visitor){v.node.position.copy(v.position);if(v.state==='landed'){v.node.rotation.set(0,Math.atan2(camera.position.x-v.position.x,camera.position.z-v.position.z),0);v.node.traverse(n=>{if(/_Wing_/.test(n.name)&&!n.isMesh)n.rotation.z=n.name.endsWith('0')?.25:-.25;});}}
  }
  for(let i=hearts.length-1;i>=0;i--){const h=hearts[i],age=time-h.born;h.mesh.visible=age>=0;if(age>=0){h.mesh.position.y+=dt*.55;h.mesh.quaternion.copy(camera.quaternion);h.mesh.material.opacity=Math.max(0,1-age/1.8);}if(age>1.8){scene.remove(h.mesh);h.mesh.material.dispose();hearts.splice(i,1);}}
  for(const f of plants)if(f.scale.x<1)f.scale.setScalar(Math.min(1,f.scale.x+dt*2));
  if(time>messageUntil)hint.textContent=mode==='plant'?'Click clear ground to plant flowers · Flowers last for this visit.':'Click nearby animals to pet · Stand still for a butterfly visit.';
 }
 return {update,pet,plant,get time(){return time},get visitor(){return visitor},plants,hearts,butterflies};
}
