import * as T from './vendor/three.module.js'

// Both animated parts and the static preview are in the same export.
// Render only one copy of the skin and retain its modeled joint pivots.
export function jungleWildlife(root,scene,floor){
 const wildlife=root.getObjectByName('Wildlife')
 if(!wildlife)return
 const creatures=[]
 function animate(node,phase,route=null){
  const limbs=[]
  node.traverse(part=>{
   if(/^Static_model/.test(part.name))part.visible=false
   if(/^(Leg_|Head|Left_wing|Right_wing)/.test(part.name))
    limbs.push({part,rest:part.quaternion.clone()})
  })
  creatures.push({node,limbs,phase,route,base:node.position.clone()})
 }
 wildlife.children.forEach((node,i)=>animate(node,i*1.7))
 const point=new T.Vector3(),q=new T.Quaternion(),euler=new T.Euler()
 function copy(name,scale,phase,route){
  const model=root.getObjectByName(name).clone(true)
  const holder=new T.Group()
  model.position.set(0,0,0)
  model.rotation.set(Math.PI/2,0,0)
  model.scale.setScalar(scale)
  holder.name=name+'_'+phase
  scene.add(holder);holder.add(model)
  animate(holder,phase,route)
 }
 for(const [x,z,phase] of [[1.7,-6,0],[-1.25,4,1.2],[-3.6,16,2.6],[2.7,-17,3.3]]){
  copy('Trail_frog',.012,phase,{x,z})
 }
 for(const [z,phase] of [[-7,0],[7,3.14]])copy('Scarlet_macaw',.013,phase,{flight:true,z})
 let time=0
 return (dt,camera)=>{
  time+=dt
  for(const {node,limbs,phase,route,base} of creatures){
   const t=time+phase
   if(route?.flight){
    const a=.55*t, x=(route.z<0?1.1:-.35)+1.45*Math.sin(a)
    node.position.set(x,3.45+.48*Math.sin(a*2)+.07*Math.sin(t*12),route.z+4.6*Math.cos(a))
    node.rotation.set(-.98,Math.atan2(-1.45*Math.cos(a),4.6*Math.sin(a)),.16*Math.cos(a),'YXZ')
   }else if(route){
    const n=Math.floor(t/2.6),u=Math.min(1,(t%2.6)/.46),dir=n%2?-1:1
    const x=route.x+dir*(u-.5)*.74,z=route.z+dir*(u-.5)*.33
    node.position.set(x,floor(x,z)+.105+.32*4*u*(1-u),z)
    node.rotation.y=Math.atan2(-dir*.74,-dir*.33)
   }else if(/frog/.test(node.name)){
    const u=Math.min(1,(t%4.3)/.48)
    node.position.y=base.y+.085*4*u*(1-u)
   }
   if(route)node.visible=node.position.distanceToSquared(camera.position)<38*38
   if(!node.visible)continue
   for(const {part,rest} of limbs){
    const wing=part.name.includes('wing'),leg=part.name.startsWith('Leg')
    const cycle=route?2.6:4.3
    const bend=Math.sin(Math.PI*Math.min(1,(t%cycle)/.46))
    if(wing)euler.set(0,(part.name.startsWith('Left')?1:-1)*(route?1.1+.75*Math.sin(t*12):.15+.12*Math.sin(t*3)),0)
    else if(leg)euler.set(.45*bend,0,.05*Math.sin(t*4))
    else euler.set(.08*Math.sin(t*3),0,.42*Math.sin(t*1.6))
    part.quaternion.copy(rest).multiply(q.setFromEuler(euler))
   }
  }
 }
}
