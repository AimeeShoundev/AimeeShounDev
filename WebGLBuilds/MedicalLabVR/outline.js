import * as T from 'three';

// Offset the final projected vertices, after skinning. Offsets are in
// viewport pixels, independent of imported units and controller distance.
export function stroke(parent,geometry,radius,skin=false){
 const edge=new T.Group();
 edge.name='Interaction outline';
 parent.add(edge);
 edge.visible=false;
 const viewport=new T.Vector4();
 for(let i=0;i<8;i++){
   const angle=i*Math.PI/4;
   const delta=new T.Vector2();
   const Material=skin?T.MeshBasicMaterial:T.LineBasicMaterial;
   const ink=new Material({color:0x008cff,toneMapped:false,depthWrite:false});
   ink.onBeforeCompile=shader=>{
     shader.uniforms.strokeShift={value:delta};
     shader.vertexShader='uniform vec2 strokeShift;\n'+shader.vertexShader.replace(
       '#include <project_vertex>',
       '#include <project_vertex>\ngl_Position.xy += strokeShift * gl_Position.w;');
   };
   const sample=skin?new T.SkinnedMesh(geometry,ink):new T.LineSegments(geometry,ink);
   if(skin){
     sample.bind(parent.skeleton,parent.bindMatrix);
     sample.frustumCulled=false;
     // Draw the original white surfaces over the translated silhouettes.
     ink.transparent=true;ink.depthTest=false;
     sample.renderOrder=6;
   }
   sample.onBeforeRender=renderer=>{
     renderer.getCurrentViewport(viewport);
     const width=radius*Math.min(1.6,Math.max(1,viewport.w/950));
     delta.set(2*width*Math.cos(angle)/viewport.z,2*width*Math.sin(angle)/viewport.w);
   };
   edge.add(sample);
 }
 if(skin){
   // The tube intersects the jaws in the export. Keep the white center legible.
   const face=new T.SkinnedMesh(geometry,new T.MeshBasicMaterial({
     color:0xffffff,transparent:true,depthTest:false,depthWrite:false,toneMapped:false
   }));
   face.bind(parent.skeleton,parent.bindMatrix);
   face.frustumCulled=false;face.renderOrder=7;edge.add(face);
 }
 return edge;
}
