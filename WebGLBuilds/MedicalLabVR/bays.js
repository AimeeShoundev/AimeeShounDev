import * as T from 'three';

export function installBays(scene,cart,targets){
 const V=T.Vector3;
 const center=o=>new T.Box3().setFromObject(o,true).getCenter(new V());
 const outline=o=>{
   const edge=new T.LineSegments(new T.EdgesGeometry(o.geometry,65),new T.LineBasicMaterial({color:0x159eff}));
   o.add(edge);return edge;
 };
 const meshes=[];
 cart.getObjectByName('Cart_Skeleton_StaticMesh').traverse(o=>{if(o.isMesh)meshes.push(o)});
 const frame=meshes.map(outline);
 const slots=[],items=[];
 let held=null,over=null,elapsed=0,filled=0;
 for(let i=1;i<=4;i++){
   const body=cart.getObjectByName('cell_placement'+i+'_StaticMesh');
   const source=cart.getObjectByName('Cell_Placement_Actor'+i+'_BoxStaticMesh');
   const ghost=body.material.clone();
   ghost.side=T.FrontSide;ghost.transparent=true;ghost.depthWrite=false;ghost.opacity=0;
   const solid=body.material.clone();
   solid.transparent=false;solid.opacity=1;solid.depthWrite=true;
   const slot={body,ghost,solid,edge:outline(body),local:cart.worldToLocal(center(body))};
   slots.push(slot);
   const group=new T.Group();group.position.copy(center(source));scene.add(group);group.attach(source);
   items.push({source,group,home:group.position.clone(),edge:outline(source)});
   source.userData.activate=()=>{};
   targets.push(source);
 }
 function reset(){
   held=over=null;elapsed=filled=0;frame.forEach(e=>e.visible=true);
   for(const s of slots){
     s.full=false;s.body.visible=s.edge.visible=false;s.body.material=s.ghost;
   }
   for(const i of items){
     i.group.position.copy(i.home);i.source.visible=i.edge.visible=true;
   }
 }
 reset();
 function begin(object,hand){
   const item=items.find(i=>i.source===object&&i.source.visible);
   if(!item||held)return false;
   held={item,hand};return true;
 }
 function move(ray){
   if(!held)return;
   const group=held.item.group;
   let best=.145;over=null;
   const p=ray.at(1.02,new V());
   for(const s of slots){
     const c=cart.localToWorld(s.local.clone());
     const distance=ray.distanceToPoint(c);
     if(distance<best&&ray.origin.distanceTo(c)<3){best=distance;over=s.full?null:s;}
   }
   if(over)p.copy(cart.localToWorld(over.local.clone())).add(new V(-.065,.055,0));
   p.y=Math.max(.34,p.y);group.position.copy(p);
 }
 function end(cancel=false){
   if(!held)return;
   const {item,hand}=held;
   if(over&&!cancel){
     item.source.visible=false;over.full=true;over.body.visible=true;
     over.body.material=over.solid;over.edge.visible=false;
     filled++;frame.forEach(e=>e.visible=filled<4);
     hand?.source?.gamepad?.hapticActuators?.[0]?.pulse(.55,65);
   }
   item.group.position.copy(item.home);held=over=null;
 }
 function update(dt){
   if(held?.hand){
     const r=held.hand;
     if(!r.connected)end(true);
     else move(new T.Ray(r.c.getWorldPosition(new V()),r.c.getWorldDirection(new V()).negate()));
   }
   if(filled)elapsed+=dt;
   for(const s of slots){
     if(s.full)continue;
     s.edge.visible=over===s;
     s.body.visible=s.edge.visible||elapsed>.13;
     s.ghost.opacity=s.edge.visible?.35:.065*T.MathUtils.smoothstep(elapsed,.13,.42);
   }
 }
 return {reset,begin,move,end,update,filled:i=>slots[i]?.full,get active(){return !!held},get hand(){return held?.hand}};
}
