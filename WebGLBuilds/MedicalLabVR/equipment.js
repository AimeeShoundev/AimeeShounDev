import * as T from 'three';
import {stroke} from './outline.js';

export const bounds=object=>new T.Box3().setFromObject(object,true);
export const center=object=>bounds(object).getCenter(new T.Vector3());

// Use the imported geometry for the outline and a slightly larger target for
// small switches. Keep the target outside the outline's geometry.
export function highlight(part){
 const meshes=[];
 part.traverse(o=>{if(o.isMesh)meshes.push(o)});
 const edges=meshes.map(o=>stroke(o,new T.EdgesGeometry(o.geometry,50),1.8));
 return visible=>edges.forEach(edge=>edge.visible=visible);
}

// The GLB uses local -Z for stack height, with the origin at the base.
export function fitStack(part,railTop){
 const box=bounds(part);
 part.scale.z*=(railTop-box.min.y)/(box.max.y-box.min.y);
}

export function installLiquid(head,stacks){
 const red=new T.MeshStandardMaterial({color:0xf16670,roughness:.42});

 const levels=stacks.map(stack=>{
   const box=bounds(stack);
   const mid=box.getCenter(new T.Vector3());
   const spacing=(box.max.y-box.min.y)/11;
   const layer=new T.BoxGeometry(.28,spacing*.89,.18);
   const group=new T.Group();
   group.position.copy(mid);
   head.attach(group);
   // The export has eleven horizontal trays per stack.
   for(let i=0;i<11;i++){
     const mesh=new T.Mesh(layer,red);
     mesh.position.y=(i-5)*spacing;
     group.add(mesh);
   }
   return group;
 });
 return (index,fraction)=>{
   const group=levels[index];
   group.visible=fraction>0;
   for(const mesh of group.children){
     // When the rack turns -90° about X, its local +Z points up.
     // Keep the lower edge fixed as the liquid rises or drains.
     mesh.scale.z=fraction;
     mesh.position.z=(fraction-1)*.09;
   }
 };
}

export function installThermostat(scene,find,texture){
 const duration=10;
 let audio,temperature,remaining=null;
 const panel=find('Control_Panel');
 const surface=bounds(find('Control_Panel_5'));
 const mount=new T.Group();
 mount.position.copy(surface.getCenter(new T.Vector3()));
 mount.position.x=center(find('Temp_UP_Button')).x+.068;
 mount.position.z=surface.min.z;
 scene.add(mount);
 panel.attach(mount);
 // Recess the housing into the fascia so the screen and buttons have a
 // solid backing even when viewed from the side.
 const bezel=new T.Mesh(new T.BoxGeometry(.254,.09,.022),
   new T.MeshStandardMaterial({color:0x334553,roughness:.6}));
 bezel.position.z=.008;
 mount.add(bezel);
 const display=texture(960,320,()=>{});
 const screen=new T.Mesh(new T.PlaneGeometry(.24,.08),new T.MeshBasicMaterial({map:display,toneMapped:false}));
 screen.position.z=-.0035;
 screen.rotation.y=Math.PI;
 mount.add(screen);
 const power=new T.Mesh(new T.BoxGeometry(.04,.035,.008),new T.MeshBasicMaterial({color:0xe9f4fa}));
 power.position.set(.002,.011,-.007);
 const label=texture(160,120,g=>{
   g.fillStyle='#16364b';g.font='bold 72px system-ui';g.textAlign='center';
   g.fillText('ON',80,86);
 });
 const face=new T.Mesh(new T.PlaneGeometry(.036,.027),new T.MeshBasicMaterial({map:label,transparent:true,toneMapped:false}));
 face.position.z=-.0045;
 face.rotation.y=Math.PI;
 power.add(face);
 mount.add(power);
 function temperatureButton(name,sign){
   const button=find(name);
   const arrow=new T.Mesh(new T.ConeGeometry(.007,.011,3),new T.MeshBasicMaterial({color:0x135891,toneMapped:false}));
   arrow.position.set(-.068,sign*.016,-.013);
   arrow.rotation.z=sign===1?0:Math.PI;
   mount.add(arrow);
   const plate=new T.Mesh(new T.BoxGeometry(.063,.023,.007),new T.MeshBasicMaterial({color:0xf7fbff}));
   plate.position.copy(arrow.position);
   plate.position.z=-.007;
   mount.add(plate);
   button.visible=false;
   return plate;
 }
 const light=find('Control_Panel_4');
 light.material=light.material.clone();
 function draw(){
   const g=display.image.getContext('2d');
   g.fillStyle='#c7e4f2';g.fillRect(0,0,960,320);
   g.fillStyle='#131c22';g.fillRect(20,42,386,145);
   g.fillStyle='#effc7a';g.font='bold 82px monospace';
   g.fillText(temperature.toFixed(1)+' °C',40,142);
   const counting=remaining!==null&&remaining>0;
   g.fillStyle=counting?'#ba1226':'#184465';
   g.font=counting?'bold 96px monospace':'bold 44px system-ui';
   g.fillText(remaining===null?'Target 33°C':counting?'00:'+String(remaining).padStart(2,'0'):'READY',42,counting?289:265);
   display.needsUpdate=true;
 }
 return {
   duration, surfaceZ:surface.min.z-.003,
   up:temperatureButton('Temp_UP_Button',1),down:temperatureButton('Temp_DOWN_Button',-1),power,
   get temperature(){return temperature},
   adjust(delta){
     temperature=T.MathUtils.clamp(temperature+delta,20,40);
     draw();
   },
   start(){
     if(temperature!==33)return false;
     if(typeof AudioContext!=='undefined'){
       audio??=new AudioContext();
       audio.resume().catch(()=>{});
     }
     remaining=duration;
     draw();
     power.material.color.set(0x21ce85);
     light.material.color.set(0x00ee88);
     light.material.emissive?.set(0x00aa55);
     return true;
   },
   tick(elapsed){
     const seconds=Math.max(0,Math.ceil(duration-elapsed));
     if(remaining!==seconds){
       remaining=seconds;
       draw();
       if(seconds===0){
         power.material.color.set(0xf2ba35);
         light.material.color.set(0xf2ba35);
         if(audio?.state==='running'){
           const tone=audio.createOscillator(),gain=audio.createGain();
           tone.frequency.value=880;
           gain.gain.setValueAtTime(.09,audio.currentTime);
           gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.4);
           tone.connect(gain).connect(audio.destination);
           tone.start();tone.stop(audio.currentTime+.4);
         }
       }
     }
     return seconds;
   },
   reset(){
     remaining=null;
     temperature=30;
     power.material.color.set(0xe9f4fa);
     light.material.color.set(0x324544);
     light.material.emissive?.set(0);
     draw();
   }
 };
}

export function floorMarker(scene){
 const group=new T.Group();
 for(const [radius,color] of [[.27,0x158cff],[.246,0xffffff]]){
   const disk=new T.Mesh(new T.CircleGeometry(radius,64),new T.MeshBasicMaterial({color,toneMapped:false}));
   disk.rotation.x=-Math.PI/2;
   disk.position.y=radius===.27?.012:.014;
   group.add(disk);
 }
 scene.add(group);
 return group;
}
