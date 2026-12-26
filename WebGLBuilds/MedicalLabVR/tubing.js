import * as T from 'three';
import {center,highlight} from './equipment.js';

export function installTubing(scene,find,head){
 const right=find('Grab_Sphere_2');
 const left=find('Clear_Connector_StaticMesh_StaticMesh1');
 const socket=center(find('Main_Bottom_Connector_StaticMesh'));
 const anchor=center(right);
 const caps=head.children.filter(o=>o.name.startsWith('Blue_Caps_Top_'));
 const ends=caps.map(cap=>head.worldToLocal(center(cap)));
 const manifold=head.worldToLocal(new T.Vector3(-.09,1.09,-.82));
 const hose=new T.MeshStandardMaterial({color:0xf4fafb,roughness:.5});
 function segment(){
   const mesh=new T.Mesh(new T.CylinderGeometry(.009,.009,1,12),hose);
   scene.add(mesh);return mesh;
 }
 function connect(mesh,a,b){
   mesh.position.lerpVectors(a,b,.5);
   const direction=b.clone().sub(a);
   mesh.scale.y=direction.length();
   mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),direction.normalize());
 }
 const branches=ends.map(()=>segment());
 const lead=segment(),feed=segment(),supply=segment();
 const reservoir=center(find('Liquid_Red_StaticMesh20'));
 reservoir.y=.88;
 const leftHome=left.position.clone();
 const leftStart=center(left);
 const rightOutline=highlight(right),leftOutline=highlight(left);
 const loose=new T.Vector3(-.81,.63,-1.55);
 function update(step){
   const connected=step>=5&&step<=11;
   rightOutline(step===4);
   leftOutline(step===7);
   right.visible=step<=4;
   left.visible=step>=7;
   lead.visible=connected;
   for(const line of branches)line.visible=connected;
   feed.visible=step>=7;
   supply.visible=step>=8;
   if(connected){
     const junction=head.localToWorld(manifold.clone());
     connect(lead,anchor,junction);
     for(let i=0;i<branches.length;i++){
       connect(branches[i],junction,head.localToWorld(ends[i].clone()));
     }
   }
   if(step>=7){
     const end=step===7?loose:socket;
     left.position.copy(leftHome).add(left.parent.worldToLocal(end.clone()).sub(left.parent.worldToLocal(leftStart.clone())));
     const pumpPort=new T.Vector3(-.64,.74,-1.74);
     connect(feed,pumpPort,end);
     connect(supply,pumpPort,reservoir);
   }
 }
 return {right,left,update};
}
