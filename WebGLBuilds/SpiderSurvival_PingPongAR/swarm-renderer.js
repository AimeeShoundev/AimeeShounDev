import * as T from 'three';

export const clips = ['Walking','Running','Idle','Attack','Killed','Dead'];
const sampleCounts = [24,20,24,24,30,1];
const up = new T.Vector3(0,1,0);
import {fitLegs} from './gait.js';
const half = T.DataUtils.toHalfFloat;

// Sample the original skin once at startup. All instances then share each
// vertex animation texture. Interpolation happens on the GPU, per spider.
function bake(asset, animations, capacity) {
  let skin;
  asset.scene.traverse(n=>{if(n.isSkinnedMesh) skin=n;});
  if(!skin) throw Error('Missing spider rig');
  const geo=skin.geometry;
  const {position:p,normal:n,skinIndex:b,skinWeight:w}=geo.attributes;
  const mixer=new T.AnimationMixer(asset.scene);
  const width=1024, rows=Math.ceil(p.count/width)*2;
  const total=sampleCounts.reduce((s,k)=>s+k+1,0);
  const pixels=new Uint16Array(total*rows*width*4);
  const timeline={}, poses=new Float32Array(total), adjust=fitLegs(skin);
  let frame=0;
  for(let i=0;i<clips.length;i++){
    const name=clips[i], clip=animations[i], steps=sampleCounts[i];
    const action=mixer.clipAction(clip);
    action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;
    action.reset().play();
    timeline[name]={first:frame,steps,duration:clip.duration};
    for(let k=0;k<=steps;k++,frame++){
      action.paused=false;action.time=clip.duration*k/steps;mixer.update(0);
      adjust(name,k/steps);
      asset.scene.updateMatrixWorld(true);
      skin.skeleton.update();
      const bones=skin.skeleton.boneMatrices;
      let low=Infinity;
      for(let v=0;v<p.count;v++){
        const x=p.getX(v),y=p.getY(v),z=p.getZ(v);
        const u=n.getX(v),t=n.getY(v),l=n.getZ(v);
        let X=0,Y=0,Z=0,U=0,V=0,W=0;
        for(let r=4*v;r<4*v+4;r++){
          const wt=w.array[r]; if(!wt)continue;
          const h=b.array[r]*16;
          X+=wt*(bones[h]*x+bones[h+4]*y+bones[h+8]*z+bones[h+12]);
          Y+=wt*(bones[h+1]*x+bones[h+5]*y+bones[h+9]*z+bones[h+13]);
          Z+=wt*(bones[h+2]*x+bones[h+6]*y+bones[h+10]*z+bones[h+14]);
          U+=wt*(bones[h]*u+bones[h+4]*t+bones[h+8]*l);
          V+=wt*(bones[h+1]*u+bones[h+5]*t+bones[h+9]*l);
          W+=wt*(bones[h+2]*u+bones[h+6]*t+bones[h+10]*l);
        }
        Y-=.42; // rotate about the body, not about the surface
        const a=4*(frame*rows*width+v),d=a+rows*width*2;
        pixels[a]=half(X);pixels[a+1]=half(Y);pixels[a+2]=half(Z);
        pixels[d]=half(U);pixels[d+1]=half(V);pixels[d+2]=half(W);
        low=Math.min(low,name==='Dead'?-Y:Y);
      }
      poses[frame]=low;
    }
    action.stop();
  }
  mixer.stopAllAction();mixer.uncacheRoot(asset.scene);
  const tex=new T.DataTexture(pixels,width,total*rows,T.RGBAFormat,T.HalfFloatType);
  tex.needsUpdate=true;
  const phase=new T.InstancedBufferAttribute(new Float32Array(capacity),1).setUsage(T.DynamicDrawUsage);
  const blend=new T.InstancedBufferAttribute(new Float32Array(capacity*2),2).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('blendFrom',blend);
  geo.setAttribute('pose',phase);
  const material=new T.ShaderMaterial({
    uniforms:{atlas:{value:tex}},
    vertexShader:`
      uniform highp sampler2D atlas;
      attribute float pose;
      attribute vec2 blendFrom;
      varying vec3 N;
      varying vec3 eyeDir;
      vec3 readPose(int row,float f){
        ivec2 at=ivec2(gl_VertexID % 1024,gl_VertexID / 1024+row);
        return mix(texelFetch(atlas,at,0).xyz,texelFetch(atlas,at+ivec2(0,${rows}),0).xyz,f);
      }
      void main(){
        float f=fract(pose);
        int offset=int(floor(pose))*${rows};
        vec3 point=readPose(offset,f);
        vec3 norm=readPose(offset+${rows/2},f);
        if(blendFrom.y>0.){
          int start=int(floor(blendFrom.x))*${rows};
          point=mix(point,readPose(start,fract(blendFrom.x)),blendFrom.y);
          norm=mix(norm,readPose(start+${rows/2},fract(blendFrom.x)),blendFrom.y);
        }
        vec4 wp=modelMatrix*instanceMatrix*vec4(point,1.);
        N=mat3(modelMatrix)*mat3(instanceMatrix)*norm;
        eyeDir=cameraPosition-wp.xyz;
        gl_Position=projectionMatrix*viewMatrix*wp;
      }`,
    fragmentShader:`
      varying vec3 N;
      varying vec3 eyeDir;
      void main(){
        vec3 normal=normalize(N), eye=normalize(eyeDir);
        vec3 key=normalize(vec3(.4,1.,.32));
        float diff=max(dot(normal,key),0.);
        float rim=pow(1.-clamp(dot(eye,normal),0.,1.),3.);
        float glint=pow(max(dot(normal,normalize(key+eye)),0.),38.);
        vec3 color=vec3(.0035,.004,.005)+vec3(.010,.012,.014)*diff
          +vec3(.022,.029,.032)*rim+vec3(.11,.12,.13)*glint;
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.InstancedMesh(geo,material,capacity);
  mesh.frustumCulled=false;mesh.count=0;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  return {mesh,phase,poses,timeline,blend};
}

const mat=new T.Matrix4(),base=new T.Vector3(),scale=new T.Vector3(),view=new T.Vector3();
function contactShadows(capacity){
  const geo=new T.PlaneGeometry(1.56,1.47);
  geo.rotateX(-Math.PI/2);
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 v;void main(){vec2 r=v-.5;gl_FragColor=vec4(0.,0.,0.,.37*exp(-dot(r,r)*19.));}'
  });
  mat.forceSinglePass=true;
  const shadow=new T.InstancedMesh(geo,mat,capacity);
  shadow.count=0;shadow.frustumCulled=false;shadow.instanceMatrix.setUsage(T.DynamicDrawUsage);
  return shadow;
}
export class SwarmRenderer{
  constructor(parent,models,capacity){
    const clipsInOrder=clips.map(name=>models[name].animations.find(a=>a.name===name));
    this.groups=['Walking','Distance'].map(key=>bake(models[key],clipsInOrder,capacity));
    for(const g of this.groups) parent.add(g.mesh);
    this.shadow=contactShadows(capacity);parent.add(this.shadow);
    this.timeline=this.groups[0].timeline;
    this.deadLift=-this.groups[0].poses[this.groups[0].timeline.Dead.first];
  }
  draw(spiders,head,forward=null){
    this.shadow.count=0;
    for(const g of this.groups)g.mesh.count=0;
    for(const s of spiders){
      if(s.hidden)continue;
      if(forward){
        view.subVectors(s.pos,head);
        if(view.dot(forward)<-.2*view.length()-.22)continue;
      }
      const far=s.pos.distanceToSquared(head)>3.24;
      const g=this.groups[far?1:0],info=g.timeline[s.anim];
      const x=s.elapsed/info.duration;
      const cursor=info.first+Math.min(.99999,s.anim==='Killed'?x:s.anim==='Dead'?0:x%1)*info.steps;
      const idx=g.mesh.count++;
      const w=s.anim==='Killed' && s.previous!==undefined ? Math.max(0,1-s.age/.092) : 0;
      g.blend.setXY(idx,s.previous??0,w);s.renderPose=cursor;
      if((s.alive||s.landed)&&s.size<.2){
        base.copy(s.pos).addScaledVector(s.landed?up:s.normal,.002);
        mat.compose(base,s.q,scale.setScalar(s.size));
        this.shadow.setMatrixAt(this.shadow.count++,mat);
      }
      base.copy(s.pos);
      if(s.alive || s.landed){
        const height=T.MathUtils.lerp(g.poses[Math.floor(cursor)],g.poses[Math.floor(cursor)+1],cursor%1);
        base.addScaledVector(s.landed?up:s.normal,.002-height*s.size);
      }
      mat.compose(base,s.q,scale.setScalar(s.size));
      g.mesh.setMatrixAt(idx,mat);g.phase.setX(idx,cursor);
    }
    this.shadow.instanceMatrix.needsUpdate=true;
    for(const g of this.groups){
      g.blend.needsUpdate=true;
      if(!g.mesh.count)continue;
      g.mesh.instanceMatrix.needsUpdate=true;g.phase.needsUpdate=true;
    }
  }
}
