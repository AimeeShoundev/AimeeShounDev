import * as T from './vendor/three.module.js';
import {layouts} from './layout.js?v=22';

export function guide(id){
 const plan=layouts[id],canvas=document.createElement('canvas');
 canvas.width=1280;canvas.height=640;
 const c=canvas.getContext('2d');
 c.fillStyle='#102539';c.fillRect(0,0,1280,640);
 c.fillStyle='#193b51';c.beginPath();c.roundRect(20,20,600,600,28);c.fill();
 const dot=(x,y,color,r=15)=>{
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
 };
 const mark=([x,z],color,r)=>dot(320+x*7.5,320+z*7.5,color,r);
 const titles={forest:'Forest',ocean:'Ocean',planet:'Alien Planet'};
 const names={range:'Archery & darts',bubbles:'Orbit Bubble Club'};
 c.fillStyle='white';c.font='bold 66px sans-serif';c.fillText(titles[id],680,100);
 c.fillStyle='#bcd6e4';c.font='36px sans-serif';c.fillText('Top faces forward at entry',680,163);
 let row=247;
 function key(color,label,points){
  dot(701,row-13,color,17);
  c.fillStyle='white';c.font='bold 43px sans-serif';c.fillText(label,748,row);
  points.forEach(p=>mark(p,color,points===plan.portals?10:14));row+=72;
 }
 key('#ffffff','Start',[plan.spawn]);
 key('#69e5ff','Portals',plan.portals);
 key('#ffd179','Project signs',[]);
 key('#56ed82','Visited',[]);
 Object.entries(plan.stations).forEach(([name,p],i)=>key(i?'#93ef95':'#ff8ca8',names[name],[p]));
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 function refresh(){
  const progress=window.portfolioDiscovery;
  plan.signs.forEach((pt,i)=>{
   const seen=progress.seen(progress.worlds[id][i]);
   mark(pt,seen?'#56ed82':'#ffd179',14);
  });
  map.needsUpdate=true;
 }
 refresh();
 window.addEventListener('project-visited',refresh);
 return new T.Mesh(new T.PlaneGeometry(3.2,1.6),new T.MeshBasicMaterial({map,toneMapped:false}));
}
