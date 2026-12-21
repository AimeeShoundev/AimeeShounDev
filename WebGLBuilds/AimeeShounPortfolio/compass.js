import {reverseFace} from './panels.js'
import * as T from './vendor/three.module.js'
const art=new Image()
art.src=new URL('./assets/signs/compass.webp',import.meta.url).href
const ready=art.decode()
export function compass(title,width=2.2,depth=.32){
 const canvas=document.createElement('canvas');canvas.width=800;canvas.height=576
 const c=canvas.getContext('2d'),map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const sign=new T.Mesh(new T.PlaneGeometry(width,width*.72),new T.MeshBasicMaterial({map,alphaTest:.48,toneMapped:false,side:T.DoubleSide}))
 let seen=false
 function draw(){
  c.setTransform(.8,0,0,.8,0,0);c.clearRect(0,0,1000,720)
  const y=seen?626:0
  // Extend only the unlettered cream strip to leave room under the compass.
  c.drawImage(art,130,y,1000,230,0,0,1000,230)
  c.drawImage(art,130,y+230,1000,30,0,230,1000,150)
  c.drawImage(art,130,y+260,1000,340,0,380,1000,340)
  c.textAlign='center';c.textBaseline='middle'
  function text(s,x,y,size,w,color){
   do{c.font='900 '+size--+'px Lato, Arial, sans-serif'}while(c.measureText(s).width>w&&size>36)
   c.fillStyle=color;c.fillText(s,x,y,w)
  }
  c.shadowColor='#60210065';c.shadowOffsetY=2;c.shadowBlur=2
  text(title,500,298,106,820,'#391a11')
  c.shadowColor='transparent'
  text('Explore',461,449,76,296,'#fff1d1')
  c.strokeStyle='#fff1d1';c.lineWidth=10;c.beginPath();c.moveTo(635,452);c.lineTo(698,452);c.moveTo(675,428);c.lineTo(699,452);c.lineTo(675,476);c.stroke()
  if(seen){
   c.strokeStyle='#fffbea';c.lineWidth=13;c.beginPath();c.moveTo(167,614);c.lineTo(188,635);c.lineTo(229,589);c.stroke()
   text('Project Discovered',551,614,61,590,'#fffbea')
  }else text('Not Yet Explored',500,614,62,750,'#49220f')
  map.needsUpdate=true
 }
 sign.userData.markSeen=()=>{seen=true;if(art.naturalWidth)draw()}
 ready.then(draw)
 document.fonts.ready.then(()=>ready).then(draw)
 return reverseFace(sign,depth)
}
