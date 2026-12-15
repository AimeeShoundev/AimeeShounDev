import * as T from './vendor/three.module.js'

// Intersect the swept eye position with the inner ellipse in portal-local space.
export function passage(){
 const previous=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3()
 let valid=false
 return (eye,gates)=>{
 if(!eye||!gates?.length){valid=false;return}
 let result
 if(valid&&previous.distanceToSquared(eye)<2.25){
 for(const gate of gates){
 if(gate.position.distanceToSquared(eye)>18)continue
 gate.worldToLocal(a.copy(previous));gate.worldToLocal(b.copy(eye))
 if(!((a.z>0&&b.z<=0)||(a.z<0&&b.z>=0)))continue
 const t=a.z/(a.z-b.z),x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t-1.6
 if((x/.88)**2+(y/1.32)**2<1){result=gate.userData.destination;break}
 }
 }
 previous.copy(eye);valid=!result
 return result
 }
}

export function curtain(){
 const opacity={value:0}
 const veil=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
 uniforms:{opacity},transparent:true,depthTest:false,depthWrite:false,
 vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:'uniform float opacity;void main(){gl_FragColor=vec4(.025,.055,.10,opacity);}'
 }))
 veil.renderOrder=10000;veil.frustumCulled=false
 let start=0,from=0,target=0,duration=1
 return {
 fade(scene,value,ms){
 scene.add(veil);veil.visible=true;start=performance.now();from=opacity.value;target=value;duration=ms
 },
 tick(){
 if(!veil.parent)return
 const t=T.MathUtils.clamp((performance.now()-start)/duration,0,1)
 opacity.value=T.MathUtils.lerp(from,target,t*t*(3-2*t))
 if(t===1&&!target)veil.removeFromParent()
 }
 }
}
