import * as T from 'three';

const fixtures=[];
for(const x of [-3.9,0,3.9])for(const z of [-5.6,0,5.6])fixtures.push([x,z]);

export function installLighting(scene){
  scene.environmentIntensity=.62;
  scene.add(new T.HemisphereLight(0xeaf5ff,0xd9bfa7,1.35));
  const key=new T.DirectionalLight(0xfff4e3,1.65);
  key.position.set(-3,8,4);
  const fill=new T.DirectionalLight(0xd0e7ff,.65);
  fill.position.set(5,4,-5);
  scene.add(key,fill);

  // One draw for the housings and one for the luminous panels.
  function batch(size,y,material){
    const mesh=new T.InstancedMesh(new T.BoxGeometry(...size),material,fixtures.length);
    fixtures.forEach(([x,z],i)=>mesh.setMatrixAt(i,new T.Matrix4().makeTranslation(x,y,z)));
    scene.add(mesh);
  }
  batch([1.42,.055,.63],2.865,new T.MeshStandardMaterial({color:0x95a6ae,roughness:.7}));
  batch([1.32,.018,.53],2.829,new T.MeshBasicMaterial({color:0xfffefa,toneMapped:false}));
}

// Place the three floor sections on one atlas. Their original UV islands
// have different orientations, so use room coordinates for the light pools.
export function bakeFloor(lab,wood){
  const floor=lab.getObjectByName('Floor1');
  const room=new T.Box3().setFromObject(floor);
  const size=room.getSize(new T.Vector3());
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1024;
  const g=canvas.getContext('2d');
  const px=x=>(x-room.min.x)*canvas.width/size.x;
  const py=z=>(z-room.min.z)*canvas.height/size.z;
  for(let x=0;x<canvas.width;x+=320)for(let y=0;y<canvas.height;y+=384){
    g.drawImage(wood.image,x,y,320,384);
  }
  for(const [x,z] of fixtures){
    const light=g.createRadialGradient(px(x),py(z),0,px(x),py(z),205);
    light.addColorStop(0,'rgba(255,248,228,.24)');
    light.addColorStop(1,'rgba(255,248,228,0)');
    g.fillStyle=light;
    g.fillRect(0,0,canvas.width,canvas.height);
  }
  const box=new T.Box3();
  function contact(object){
    box.setFromObject(object);
    if(box.min.y>.13||box.max.y<.12)return;
    const x=px(box.min.x),y=py(box.min.z);
    const w=px(box.max.x)-x,h=py(box.max.z)-y;
    // Cast only the blurred silhouette. The solid source sits outside the atlas.
    const inset=Math.min(w,h,14)*.18;
    g.fillStyle='#000';
    g.shadowColor='rgba(23,27,41,.46)';
    g.shadowBlur=22;
    g.shadowOffsetX=canvas.width+5;
    g.shadowOffsetY=-5;
    g.fillRect(x-canvas.width+inset,y+inset,w-2*inset,h-2*inset);
    g.shadowColor='rgba(23,27,41,.50)';
    g.shadowBlur=10;
    g.shadowOffsetX=canvas.width;
    g.shadowOffsetY=0;
    g.fillRect(x-canvas.width+inset,y+inset,w-2*inset,h-2*inset);
  }
  // Furniture, machines and the fixed pump stand. Moving carts get their
  // own shadow, so the floor stays clear when the player moves them.
  for(const part of lab.children){
    if(part.name.startsWith('StaticMeshActor_'))contact(part);
  }
  for(const name of ['Incubator_Body','Manipulator_body','Manipulator_Pump_Base_StaticMesh',
    'Manipulator_RightSide_Base_StaticMesh','Liquid_Red_StaticMesh20','Liquid_Waste_StaticMesh20',
    'Liquid_White_StaticMesh21'])contact(lab.getObjectByName(name));
  const point=new T.Vector3();
  floor.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const {position,uv}=mesh.geometry.attributes;
    for(let i=0;i<position.count;i++){
      point.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);
      uv.setXY(i,px(point.x)/canvas.width,1-py(point.z)/canvas.height);
    }
  });
  wood.image=canvas;
  wood.repeat.set(1,1);
  wood.wrapS=wood.wrapT=T.ClampToEdgeWrapping;
  wood.needsUpdate=true;
}

export function movingShadows(scene){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=64;
  const g=canvas.getContext('2d');
  const gradient=g.createRadialGradient(32,32,5,32,32,32);
  gradient.addColorStop(0,'rgba(22,26,35,.62)');
  gradient.addColorStop(.6,'rgba(22,26,35,.42)');
  gradient.addColorStop(1,'rgba(22,26,35,0)');
  g.fillStyle=gradient;
  g.fillRect(0,0,64,64);
  const shadows=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false,toneMapped:false
  }),5);
  shadows.frustumCulled=false;
  shadows.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(shadows);
  const plane=new T.Object3D();
  plane.rotation.order='YXZ';
  plane.rotation.x=-Math.PI/2;
  // The cart and the four loose stacks share a single draw.
  return (index,position,angle=0,visible=true)=>{
    plane.position.copy(position).setY(.004);
    plane.rotation.y=angle;
    if(!visible)plane.scale.set(0,0,0);
    else if(index===0)plane.scale.set(.84,1.5,1);
    else plane.scale.set(.66,.48,1);
    plane.updateMatrix();
    shadows.setMatrixAt(index,plane.matrix);
    shadows.instanceMatrix.needsUpdate=true;
  };
}
