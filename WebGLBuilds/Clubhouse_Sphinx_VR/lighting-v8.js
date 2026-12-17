import * as T from 'three';

// A calm late-evening lounge palette, with warm practical lamp light,
// a soft neutral pool for the ping-pong table and a gentle turquoise rim.
// No shadow maps, volumetrics or bloom passes: inexpensive for standalone VR.
export function addClubhouseLighting(scene){
 scene.background=new T.Color('#20282f');
 const ambient=new T.HemisphereLight(0xffe0bd,0x405b68,1.10);
 ambient.name='Warm lounge ambient';scene.add(ambient);
 const fill=new T.DirectionalLight(0xffe6cb,.60);
 fill.name='Soft window fill';fill.position.set(5,6,5);scene.add(fill);
 function practical(name,color,intensity,position,distance){
  const light=new T.PointLight(color,intensity,distance,2);
  light.name=name;light.position.set(...position);scene.add(light);return light;
 }
 practical('Golden floor lamp — sofa',0xffae64,5.8,[-2.51,1.52,-5.48],5.5);
 practical('Golden floor lamp — lounge',0xffc279,5.0,[4.33,1.52,.35],5.0);
 practical('Turquoise Sphinx accent',0x72bfc2,3.6,[2.20,1.78,-2.50],4.0);
 const table=new T.SpotLight(0xffe5c7,9,5,1.0,.88,2);
 table.name='Warm pool of light over the court';
 table.position.set(-.24,2.29,-1.32);
 table.target.position.set(-.24,.75,-1.32);
 scene.add(table,table.target);
}

export function illuminateLampShades(root){
 // Clone shade materials before adjustment: original meshes elsewhere may share them.
 for(const name of ['Lamp','Lamp.001']){
  const fixture=root.getObjectByName(name);
  fixture?.traverse(o=>{
   if(!o.isMesh||!o.material)return;
   const adapt=m=>{
    if(!m.name.startsWith('MI_Projectile')||!m.emissive)return m;
    const shade=m.clone();shade.emissive.setHex(0xffbd75);shade.emissiveIntensity=.24;
    return shade;
   };
   o.material=Array.isArray(o.material)?o.material.map(adapt):adapt(o.material);
  });
 }
}
