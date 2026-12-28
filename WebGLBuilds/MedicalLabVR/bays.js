import {stroke} from './outline.js';
import * as T from 'three';

export function installBays(scene,cart,targets,shadow){
 const V=T.Vector3;
 const center=o=>new T.Box3().setFromObject(o,true).getCenter(new V());
 const outline=o=>{
   const edge=new T.LineSegments(new T.EdgesGeometry(o.geometry,65),new T.LineBasicMaterial({color:0x159eff}));
   o.add(edge);return edge;
 };
 const meshes=[];
 cart.getObjectByName('Cart_Skeleton_StaticMesh').traverse(o=>{if(o.isMesh)meshes.push(o)});
 const frame=meshes.map(o=>stroke(o,new T.EdgesGeometry(o.geometry,65),1.05));
 const slots=[],items=[];
 let held=null,over=null;
 for(let i=1;i<=4;i++){
   const body=cart.getObjectByName('cell_placement'+i+'_StaticMesh');
   const source=cart.getObjectByName('Cell_Placement_Actor'+i+'_BoxStaticMesh');
   const slot={body,local:cart.worldToLocal(center(body))};
   slots.push(slot);
   const group=new T.Group();group.position.copy(center(source));scene.add(group);group.attach(source);
   items.push({index:i,source,group,home:group.position.clone(),edge:outline(source)});
   source.userData.activate=()=>{};
   targets.push(source);
 }
 function reset(){
   held=over=null;frame.forEach(e=>e.visible=false);
   for(const s of slots){
     s.full=false;s.body.visible=false;
   }
   for(const i of items){
     i.group.position.copy(i.home);i.source.visible=true;i.edge.visible=true;
     i.edge.material.color.setHex(0x159eff);
     shadow(i.index,i.home);
   }
 }
 reset();
 function begin(object,hand){
   const item=items.find(i=>i.source===object&&i.source.visible);
   if(!item||held)return false;
   held={item,hand};item.edge.visible=true;
   if(!hand)item.edge.material.color.setHex(0x00ae80);
   return true;
 }
 function move(ray,tolerance=.145){
   if(!held)return;
   const group=held.item.group;
   let best=tolerance;over=null;
   const p=ray.at(1.02,new V());
   for(const s of slots){
     const c=cart.localToWorld(s.local.clone());
     const distance=ray.distanceToPoint(c);
     if(distance<best&&ray.origin.distanceTo(c)<5){best=distance;over=s.full?null:s;}
   }
   if(over)p.copy(cart.localToWorld(over.local.clone())).add(new V(-.065,.055,0));
   p.y=Math.max(.34,p.y);group.position.copy(p);
   shadow(held.item.index,p);
 }
 function end(cancel=false){
   if(!held)return;
   const {item,hand}=held;
   if(over&&!cancel){
     item.source.visible=false;over.full=true;over.body.visible=true;

     hand?.source?.gamepad?.hapticActuators?.[0]?.pulse(.55,65);
   }
   item.edge.material.color.setHex(0x159eff);
   item.edge.visible=item.source.visible;item.group.position.copy(item.home);
   shadow(item.index,item.home,0,item.source.visible);
   held=over=null;
 }
 function update(dt){
   if(held?.hand){
     const r=held.hand;
     if(!r.connected)end(true);
     else move(new T.Ray(r.c.getWorldPosition(new V()),r.c.getWorldDirection(new V()).negate()));
   }
 }
 return {outlineCart(on){frame.forEach(e=>e.visible=on)},reset,begin,move,end,update,
   get count(){return slots.filter(s=>s.full).length},get full(){return slots.every(s=>s.full)},get active(){return !!held},get hand(){return held?.hand}};
}
