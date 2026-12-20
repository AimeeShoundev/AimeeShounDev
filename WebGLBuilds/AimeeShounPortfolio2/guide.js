import * as T from './vendor/three.module.js'
import {layouts} from './layout.js?v=26'
import {art,reverseFace} from './panels.js'
export function guide(id){
 const plan=layouts[id],canvas=document.createElement('canvas')
 canvas.width=canvas.height=1254
 const c=canvas.getContext('2d'),map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const mesh=reverseFace(new T.Mesh(new T.PlaneGeometry(3.48,3.48),new T.MeshBasicMaterial({map,toneMapped:false,alphaTest:.45})),.23)
 Promise.all([art('atlas'),art('instructions')]).then(([blank,top])=>{
  function refresh(){
   c.clearRect(0,0,1254,1254);c.drawImage(blank,0,0)
   c.drawImage(top,50,187,1150,529,50,187,1150,529)
   function dot(x,y,r,color){
    c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=color;c.fill();c.strokeStyle='#341d12';c.lineWidth=3;c.stroke()
   }
   const mark=([x,z],color,r)=>dot(362+x*7.35,968+z*5.35,r,color)
   c.fillStyle='#993605';c.font='900 65px Lato,Arial';c.fillText({forest:'Forest',ocean:'Ocean',planet:'Alien Planet'}[id],711,815,463)
   c.font='800 32px Lato,Arial';c.fillStyle='#291a13';c.fillText('Top faces forward at entry',711,861,465)
   const keys=[['Start','#60595a'],['Portals','#007985'],['Project signs','#eb7408'],['Visited','#087020']]
   mark(plan.spawn,keys[0][1],11)
   plan.portals.forEach(p=>mark(p,keys[1][1],10))
   plan.signs.forEach((p,i)=>mark(p,keys[window.portfolioDiscovery.seen(window.portfolioDiscovery.worlds[id][i])?3:2][1],12))
   for(const [name,p] of Object.entries(plan.stations)){
    keys.push([name==='range'?'Archery & darts':'Orbit Bubble Club','#ce2312']);mark(p,'#ce2312',12)
   }
   keys.forEach(([name,color],i)=>{dot(739,906+i*56,18,color);c.fillStyle='#291a13';c.font='900 41px Lato,Arial';c.fillText(name,783,920+i*56,389)})
   map.needsUpdate=true
  }
  refresh();window.addEventListener('project-visited',refresh)
 })
 return mesh
}
