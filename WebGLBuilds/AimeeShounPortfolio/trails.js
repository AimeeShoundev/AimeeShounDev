import * as T from './vendor/three.module.js'
const steps=[[-1,14,0],[-1,15,0],[-1,16,0],[-1,17,0],[0,12.5,0],[0,13.5,0],[0,14.5,0],[0,15.5,0],[0,16.5,0],[0,17.5,0],[0,18.5,0],[0,19.5,0],[-3.5,2,-1.571],[-4.5,2,-1.571],[-5.5,2,-1.571],[-6.5,2,-1.571],[-7.5,2,-1.571],[-8.5,1.5,-2.356],[-9.5,1.5,-1.571],[-10.5,1,-2.356],[-11.5,1,-1.571],[-12.5,1,-1.571],[-13.5,0.5,-2.356],[-14.5,0,-2.356],[-15.5,-1,-2.356],[-16.5,-1,-1.571],[-17.5,-2,-2.356],[-18.5,-2.5,-1.571],[-19.5,-2.5,-1.571],[-20.5,-2.5,-1.571],[-21.5,-1.5,-0.785],[-22.5,-0.5,-0.785],[-23.5,0.5,-0.785],[-24.5,1.5,-0.785],[-25.5,2,-1.571],[-26.5,2,-1.571],[-27.5,2,-1.571],[-28.5,3,-0.785],[-29.5,4,-0.785],[-30.5,4.5,-0.785],[-31.5,5.5,-0.785],[-31.5,6.5,0],[-31.5,7.5,0],[-31.5,8.5,0],[-31.5,9.5,0],[-31.5,10.5,0],[-7.5,1,-2.356],[-10.5,0,-2.356],[-11.5,-1,-2.356],[-12.5,-2,-2.356],[-13.5,-3,-2.356],[-14.5,-4,-2.356],[-15.5,-5,-2.356],[-16.5,-6,-2.356],[-17,-7,3.142],[-17.5,-8,-2.356],[-18,-9,3.142],[-18.5,-10,-2.356],[-18.5,-11,3.142],[-19.5,-12,-2.356],[1,18,0.785],[2,19,0.785],[3,20,0.785],[4,21,0.785],[5,22,0.785],[6,23,0.785],[7,24,0.785],[8,25,0.785],[9,26,0.785],[10,27,0.785],[11,27,1.571],[12,27,1.571],[13,27,1.571],[14,27,1.571],[15,27,1.571],[16,27,1.571],[17,27,1.571],[18,27,1.571],[19,27,1.571],[20,27,1.571],[21,27,1.571],[22,27,1.571],[23,26.5,2.356],[23.5,25.5,3.142],[23.5,24.5,3.142]]
export function jungle(scene,floor){
 let seed=4967
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const xyz=[],rgb=[]
 for(const [x,z,heading] of steps){
  const angle=heading+(rand()-.5)*.68,w=.36+rand()*.16,d=.25+rand()*.12,n=6+Math.floor(rand()*4)
  const tint=new T.Color([0x93898c,0x827e80,0xa99994,0x988e96,0x807779][Math.floor(rand()*5)])
  const top=[x,floor(x,z)+.052,z],ring=[]
  for(let i=0;i<n;i++){
   const a=(i+rand()*.43)*Math.PI*2/n,u=w*Math.cos(a)*(.74+rand()*.32),v=d*Math.sin(a)*(.8+rand()*.25)
   const X=x+u*Math.cos(angle)+v*Math.sin(angle),Z=z-u*Math.sin(angle)+v*Math.cos(angle)
   ring.push([X,(floor(X,Z)??top[1])+.033+rand()*.012,Z])
  }
  function tri(a,b,c,k){xyz.push(...a,...b,...c);for(let i=0;i<3;i++)rgb.push(tint.r*k,tint.g*k,tint.b*k)}
  const edge=([X,Y,Z])=>[x+1.05*(X-x),Y-.105,z+1.05*(Z-z)]
  ring.forEach((a,i)=>{const b=ring[(i+1)%n];tri(top,b,a,.9+.15*rand());tri(a,b,edge(b),.58);tri(a,edge(b),edge(a),.58)})
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals()
 const path=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide}))
 path.name='Meadow flagstones';scene.add(path)
}
export function fitGrotto(mesh,terrain){
 const g=mesh.geometry,p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const u=p.getX(i),v=p.getZ(i),x=24-u*.56,z=24-(v-2)*.46
  const base=Math.max(-2.85,Math.min(0,(4-v)*.23))
  let h=p.getY(i)-base
  if(Math.abs(u)<2.9&&v<25.8&&h>.55&&h<2.75)h=T.MathUtils.lerp(2.75,h,T.MathUtils.smoothstep(Math.abs(u),1.65,2.9))
  p.setXYZ(i,x,terrain(x,z)+(Math.abs(u)<2.9&&h<.4&&v>7?Math.max(.026,h-.08):h-.08),z)
 }
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
 mesh.material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 mesh.name='Jungle Amethyst Grotto';mesh.updateMatrixWorld(true)
}
