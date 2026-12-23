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
// Matching front and back crowns keep each silhouette readable as it spins.
function stone(name,outline,tones,step=false){
 const positions=[],colors=[],n=outline.length
 const swatch=tones.map(c=>new T.Color(c))
 function facet(a,b,c,index,shine=.1){
  const base=swatch[index]
  for(const [p,mix] of [[a,0],[b,shine],[c,.018]]){
   positions.push(...p)
   const tint=base.clone().lerp(swatch[5],mix)
   colors.push(tint.r,tint.g,tint.b)
  }
 }
 const ring=(scale,z)=>outline.map(([x,y])=>[scale*x,scale*y,z])
 const sides=[ring(1,-.072),ring(1,.072)]
 for(let i=0;i<n;i++){
  const j=(i+1)%n,a=sides[0],b=sides[1]
  facet(a[i],a[j],b[i],i%3)
  facet(b[i],a[j],b[j],(i+2)%4)
 }
 for(const sign of [-1,1]){
  const outer=sides[sign>0?1:0],mid=ring(.79,.195*sign),table=ring(step?.62:.48,.282*sign)
  const center=[0,0,.315*sign]
  for(let i=0;i<n;i++){
   const j=(i+1)%n,k=(i+(sign<0?3:0))%8
   const a=[4,2,0,1,3,0,2,3][k],b=[5,3,1,2,4,1,3,4][k]
   facet(outer[i],outer[j],mid[i],a)
   facet(mid[i],outer[j],mid[j],step?a:b)
   facet(mid[i],mid[j],table[j],step?b:[2,4,3,1,2,0,4,1][k])
   facet(mid[i],table[j],table[i],step?b:[3,5,2,4,1,3,2,4][k])
   facet(table[i],table[j],center,step?3:[4,3,3,2,3,4,3,3][k],.16)
  }
 }
 const geo=new T.BufferGeometry()
 geo.name=name
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 return geo
}
const mirror=half=>[...half,...half.slice(1,-1).reverse().map(([x,y])=>[-x,y])]
const oval=(x,y,n)=>Array.from({length:n},(_,i)=>{
 const a=i*2*Math.PI/n
 return [x*Math.sin(a),y*Math.cos(a)]
})
const rectangle=(x,y,c)=>[[-x+c,y],[x-c,y],[x,y-c],[x,-y+c],[x-c,-y],[-x+c,-y],[-x,-y+c],[-x,y-c]]
const rainbow=cut(true,3)
rainbow.name='Rainbow diamond'
const cuts=[
 stone('Ruby heart',mirror([[0,.288],[.14,.442],[.313,.453],[.466,.351],[.51,.155],[.429,-.082],[.245,-.31],[0,-.536]]),
 [0x810340,0xc30a46,0xff145b,0xff5488,0xff9db9,0xfff2ee]),
 stone('Emerald step',rectangle(.377,.51,.133),
 [0x004936,0x008456,0x04bc6e,0x37ec8e,0xaeff83,0xf5ffdf],true),
 stone('Sapphire pear',mirror([[0,.577],[.153,.39],[.293,.179],[.385,-.062],[.369,-.279],[.284,-.416],[.153,-.499],[0,-.52]]),
 [0x100d62,0x1824c4,0x1855f8,0x26aeff,0x91efff,0xf4ffff]),
 stone('Citrine brilliant',oval(.47,.47,12),
 [0xa53d04,0xe87204,0xff9e09,0xffce18,0xffef67,0xffffdc]),
 stone('Aquamarine marquise',mirror([[0,.584],[.193,.359],[.308,.145],[.316,-.117],[.208,-.349],[0,-.584]]),
 [0x053568,0x037ca7,0x03bbc7,0x21f4ed,0xb9fff6,0xfcffff]),
 stone('Amethyst oval',oval(.406,.538,14),
 [0x320761,0x6514b8,0x9d42fc,0xbf76ff,0xf6b5ff,0xfff1ff]),
 stone('Watermelon trillion',[[0,.405],[.324,.356],[.498,.21],[.411,-.108],[.19,-.4],[0,-.538],[-.19,-.4],[-.411,-.108],[-.498,.21],[-.324,.356]],
 [0x7e083d,0xce1839,0xff513c,0xff8476,0xffbd9e,0xfff8d9]),
 stone('Ice princess',rectangle(.421,.421,.054),
 [0x1f4fab,0x407fcf,0x75d3ff,0xbdedff,0xe7daff,0xffffff],true)
]
// Keep one classic rainbow diamond per drop. Rotate the other cuts across sources.
export function jewel(i=0,size=.45,set=0){
 const geo=i===0?rainbow:cuts[(set*3+i-1)%cuts.length]
 const o=new T.Mesh(geo,mat);o.scale.setScalar(size);return o
}
