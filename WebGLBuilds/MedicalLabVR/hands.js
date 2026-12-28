import * as T from 'three';
import {labPanel,steps} from './lab-ui.js?v=5';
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
 dot.renderOrder=110;c.add(dot);
 return {grip,shell,dot};
}

export const stepCount=steps.length;

export function checklist(scene,texture){
 const menu=labPanel(scene,texture,'checklist');
 const {mesh}=menu;
 let shown=true,held=false;
 return {
   menu,
   reset(){shown=true;held=false;mesh.visible=false;},
   update(left,step,next,viewer){
     const down=!!left?.source.gamepad?.buttons[4]?.pressed;
     if(down&&!held)shown=!shown;
     held=down;
     mesh.visible=!!left&&shown;
     if(!mesh.visible)return;
     menu.update(step,next);
     const grip=left.grip.visible?left.grip:left.c;
     mesh.position.copy(grip.getWorldPosition(new T.Vector3()));
     if(viewer){
       // Keep the panel facing the player even when the wrist turns.
       const toward=viewer.clone().sub(mesh.position);
       const distance=toward.length();
       if(distance<.01)return;
       mesh.position.addScaledVector(toward.normalize(),Math.min(0,distance-.47));
       mesh.position.y+=.13;
       mesh.lookAt(viewer);
     }else{
       mesh.position.copy(grip.localToWorld(new T.Vector3(0,.12,-.15)));
       grip.getWorldQuaternion(mesh.quaternion);
       mesh.rotateX(-.65);
     }
     mesh.updateMatrixWorld(true);
   }
 };
}
