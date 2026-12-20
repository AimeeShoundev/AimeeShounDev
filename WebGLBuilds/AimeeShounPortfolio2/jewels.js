import * as T from './vendor/three.module.js'
const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})
const palette=[0xffefb0,0xffffff,0xff8cd4,0x8042ff,0x381c98,0x58ebfa,0x207dfe,0xff5680,0xffc849,0xcebeff,0xe5ffff,0x522295]
export const rainbowColors=[0xff5486,0xffad42,0xffef79,0x6bffc1,0x58dfff,0x8372ff,0xe68bff];
function cut(long,variant){
 const p=[],rgb=[],n=10
 function ring(r,y,turn){return Array.from({length:n},(_,i)=>{const a=(i+turn)*Math.PI*2/n;return [r*Math.cos(a),y,r*Math.sin(a)]})}
 const layers=[ring(0,-.5,0),ring(.48,.08,0),ring(.48,.13,0),ring(.36,.32,.5),ring(.24,.4,0),ring(0,.4,0)]
 function facet(a,b,c,k){
  const col=new T.Color(palette[(k+variant*3)%palette.length])
  ;[a,b,c].forEach((v,j)=>{p.push(v[0]*(long?.72+variant*.035:1),v[1]*(long?1.22+variant*.045:1),v[2]*(long?.72+variant*.035:1));const tint=col.clone().lerp(new T.Color(0xffffff),[.02,.36,.1][j]);rgb.push(tint.r,tint.g,tint.b)})
 }
 for(let l=1;l<layers.length;l++)for(let i=0;i<n;i++){
  const a=layers[l-1],b=layers[l],j=(i+1)%n,k=i*5+l*7
  if(l>1)facet(a[i],a[j],b[i],k)
  if(l<5)facet(a[j],b[j],b[i],k+3)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 return geo
}
const cuts=Array.from({length:6},(_,i)=>cut(true,i))
export function jewel(i=0,size=.45){
 const o=new T.Mesh(cuts[i%cuts.length],mat);o.scale.setScalar(size);return o
}
