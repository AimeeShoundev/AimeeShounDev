import * as T from './vendor/three.module.js'
export function reverseFace(mesh,depth=0){
 mesh.material.side=T.FrontSide
 const back=new T.Mesh(mesh.geometry,mesh.material)
 back.rotation.y=Math.PI;back.position.z=-depth
 mesh.add(back);return mesh
}
export function art(name){
 const img=new Image()
 img.src=new URL('./assets/signs/'+name+'.webp',import.meta.url).href
 return img.decode().then(()=>img)
}
const plate=art('activity')
export function board(parent,x,y,z,width,height){
 const large=width>2
 const c=document.createElement('canvas');c.width=large?1536:768;c.height=large?702:226
 const ctx=c.getContext('2d'),map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const o=reverseFace(new T.Mesh(new T.PlaneGeometry(width,large?width*.457:height),new T.MeshBasicMaterial({map,alphaTest:.46,toneMapped:false})),large?.345:0)
 o.position.set(x,y,z);parent.add(o)
 let frame,args
 function draw(){
  if(!frame||!args)return
  const [title,...lines]=args
  ctx.clearRect(0,0,c.width,c.height);ctx.textBaseline='middle';ctx.textAlign='center'
  if(large){
   ctx.drawImage(frame,0,0,1536,702,0,0,1536,702)
   ctx.font='900 80px Lato,Arial';ctx.fillStyle='#872900';ctx.fillText(title,768,266,1260)
   ctx.textAlign='left'
   lines.forEach((s,i)=>{
    const y=355+i*78
    ctx.fillStyle='#9b3609';ctx.font='900 62px Lato,Arial';ctx.fillText((i+1)+'.',139,y)
    const line=s.replace(/^\d+\.\s*/,'')
    let size=59
    do{ctx.font='900 '+size--+'px Lato,Arial'}while(ctx.measureText(line).width>1190&&size>25)
    let left=220
    for(const word of line.split(/(\bred\b|\bblue\b)/i)){
     ctx.fillStyle=word.toLowerCase()==='red'?'#c4180e':word.toLowerCase()==='blue'?'#075dca':'#3b1c11'
     ctx.fillText(word,left,y);left+=ctx.measureText(word).width
    }
   })
  }else{
   ctx.drawImage(frame,384,779,768,226,0,0,768,226)
   ctx.fillStyle='#fff1ce';ctx.font='900 103px Lato,Arial';ctx.fillText(title,384,117,606)
  }
  map.needsUpdate=true
 }
 o.write=(...a)=>{args=a;draw();return o}
 plate.then(img=>{frame=img;draw()})
 return o
}
