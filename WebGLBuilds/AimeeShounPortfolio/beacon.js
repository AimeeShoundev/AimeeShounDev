import * as T from './vendor/three.module.js'
import {mergeGeometries} from './vendor/BufferGeometryUtils.js'
export function tower(group){
 const pieces=[]
 function section(b,t,y,h,color){
  const g=new T.CylinderGeometry(t,b,h,8,1,false,Math.PI/8).translate(0,y+h/2,0)
  const c=new T.Color(color),colors=[]
  for(let i=0;i<g.attributes.position.count;i++)colors.push(c.r,c.g,c.b)
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));pieces.push(g)
 }
 section(.91,.91,-.38,.49,0x676579)
 section(.89,.76,.11,.16,0xb7b4be)
 section(.69,.64,.27,.12,0xe0d9ce)
 section(.51,.33,.39,1.21,0x9593a6)
 section(.44,.53,1.54,.13,0x625d74)
 section(.56,.49,1.67,.14,0xe0d8cf)
 section(.32,.34,1.81,.09,0xba6b39)
 section(.35,.48,1.90,.27,0x63637c)
 section(.52,.52,2.17,.09,0xe1ddd6)
 for(let i=0;i<4;i++){
  const a=Math.PI*i/2,g=new T.BoxGeometry(.12,1.19,.12).rotateX(-.14).translate(0,.97,.39).rotateY(a)
  g.setAttribute('color',new T.Float32BufferAttribute(Array(g.attributes.position.count).fill([.71,.68,.63]).flat(),3));pieces.push(g)
 }
 group.add(new T.Mesh(mergeGeometries(pieces),new T.MeshStandardMaterial({vertexColors:true,flatShading:true})))
 const cuts=[[.28,2.26],[.59,3.05],[.54,3.24],[0,3.84]]
 const gem=new T.LatheGeometry(cuts.map(p=>new T.Vector2(...p)),7).toNonIndexed()
 const colors=[],p=gem.attributes.position
 for(let i=0;i<p.count;i++){
  const y=p.getY(i),c=new T.Color(0xb6faff).lerp(new T.Color(0x146cff),Math.min(1,(y-2.26)/.87))
  if(y>3.24)c.lerp(new T.Color(0xe3c3ff),(y-3.24)/.6)
  c.multiplyScalar(.72+.28*Math.sin(Math.floor(i/3)*21));colors.push(c.r,c.g,c.b)
 }
 gem.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 group.add(new T.Mesh(gem,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})))
}
