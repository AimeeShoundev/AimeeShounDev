import * as T from './vendor/three.module.js'
// Keep source transforms available for the original obstacle and terrain tests.
// Split large habitats into cells so off-screen regions stay culled.
export function batch(scene,nodes,cell=16){
 const bins=new Map()
 for(const o of nodes){
  const m=o.material
  if(!o.visible||o.isSkinnedMesh||o.morphTargetInfluences||!m?.color||m.transparent)continue
  o.updateWorldMatrix(true,false)
  const p=o.matrixWorld.elements
  if(o.matrixWorld.determinant()<=0)continue
  const key=[o.geometry.id,m.type,m.map?.id,m.roughness,m.metalness,m.emissive?.getHex(),m.side,m.vertexColors,m.flatShading,Math.floor(p[12]/cell),Math.floor(p[14]/cell)].join('/')
  if(!bins.has(key))bins.set(key,[])
  bins.get(key).push(o)
 }
 for(const group of bins.values()){
  if(group.length<2)continue
  const a=group[0],mat=a.material.clone();mat.color.set(0xffffff)
  const mesh=new T.InstancedMesh(a.geometry,mat,group.length)
  group.forEach((o,i)=>{mesh.setMatrixAt(i,o.matrixWorld);mesh.setColorAt(i,o.material.color);o.visible=false})
  mesh.computeBoundingSphere();scene.add(mesh)
 }
}
