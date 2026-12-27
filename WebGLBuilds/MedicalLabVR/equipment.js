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

export function installLiquid(head,stacks){
 const red=new T.MeshStandardMaterial({color:0xf16670,roughness:.42});
 const layer=new T.BoxGeometry(1,.049,.18);
 const levels=stacks.map(stack=>{
   const box=bounds(stack);
   const mid=box.getCenter(new T.Vector3());
   const group=new T.Group();
   group.position.copy(mid);
   head.attach(group);
   // The export has eleven horizontal trays per stack.
   for(let i=0;i<11;i++){
     const mesh=new T.Mesh(layer,red);
     mesh.position.y=(i-5)*.055;
     group.add(mesh);
   }
   return group;
 });
 return (index,fraction)=>{
   const group=levels[index];
   group.visible=fraction>0;
   for(const mesh of group.children){
     mesh.scale.x=.28*fraction;
     mesh.position.x=.14-mesh.scale.x/2;
   }
 };
}

export function installThermostat(scene,find,texture){
 const duration=10;
 let audio,temperature,remaining=null;
 const display=texture(960,320,()=>{});
 const screen=new T.Mesh(new T.PlaneGeometry(.24,.08),new T.MeshBasicMaterial({map:display,toneMapped:false}));
 screen.position.set(-2.787,1.378,2.33);
 screen.rotation.y=Math.PI;
 scene.add(screen);
 const power=new T.Mesh(new T.BoxGeometry(.04,.035,.008),new T.MeshBasicMaterial({color:0xe9f4fa}));
 power.position.set(-2.785,1.39,2.325);
 const label=texture(160,120,g=>{
   g.fillStyle='#16364b';g.font='bold 72px system-ui';g.textAlign='center';
   g.fillText('ON',80,86);
 });
 const face=new T.Mesh(new T.PlaneGeometry(.036,.027),new T.MeshBasicMaterial({map:label,transparent:true,toneMapped:false}));
 face.position.z=-.0045;
 face.rotation.y=Math.PI;
 power.add(face);
 scene.add(power);
 function temperatureButton(name,sign){
   const button=find(name);
   const arrow=new T.Mesh(new T.ConeGeometry(.007,.011,3),new T.MeshBasicMaterial({color:0x135891,toneMapped:false}));
   arrow.position.copy(center(button));
   arrow.position.x=-2.854;
   arrow.position.z=2.317;
   arrow.rotation.z=sign===1?0:Math.PI;
   scene.add(arrow);
   const plate=new T.Mesh(new T.BoxGeometry(.063,.023,.007),new T.MeshBasicMaterial({color:0xf7fbff}));
   plate.position.copy(arrow.position);
   plate.position.z=2.325;
   scene.add(plate);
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
   g.fillStyle='#184465';g.font='bold 44px system-ui';
   g.fillText(remaining===null?'Target 33°C':remaining>0?'00:'+String(remaining).padStart(2,'0'):'READY',42,265);
   display.needsUpdate=true;
 }
 return {
   duration,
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
