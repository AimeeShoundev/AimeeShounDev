import * as T from 'three';

// One cycle advances this many model units. The game measures travel in
// surface-local coordinates so a tracking correction never causes a footstep.
export const STRIDE={Walking:.86, Running:1.06};
const v=(...a)=>new T.Vector3(...a);
const up=v(0,1,0), TAU=Math.PI*2;
const feet=[
  [-.509,.20,-.697],[-.852,.15,.119],[-.958,.181,.22],[-.415,0,.928],
  [.717,.175,-.661],[.96,.183,-.034],[.732,.17,.847],[.438,.036,.902]
];

// Work from the original eight pairs of bones. This is evaluated only
// while building the shared animation atlas, independent of population.
export function fitLegs(skin){
  const [body,...bones]=skin.skeleton.bones;
  const limbs=feet.map((p,i)=>{
    const thigh=bones[i*2],shin=bones[i*2+1];
    const hip=thigh.position.clone(),upper=shin.position.clone();
    const lower=v(...p).sub(body.position).sub(hip).sub(upper);
    const side=i<4?-1:1, pair=i%4;
    const neutral=v(side*[.58,.84,.83,.47][pair],-.325,[-.695,-.13,.279,.79][pair]);
    const tucked=v(side*[.068,.047,.056,.075][pair],-.565,[-.26,-.091,.086,.238][pair]);
    const bend=v(side*.48,.88,[-.94,-.44,.43,.94][pair]).normalize();
    const offset=(pair+(i<4?0:1))%2*.5;
    return {hip,thigh,shin,upper,lower,side,neutral,tucked,bend,offset};
  });
  return (name,phase)=>{
    if(name==='Attack')return;
    const curl=name==='Dead'?1:name==='Killed'?T.MathUtils.smoothstep(phase,.04,.94):0;
    body.position.set(0,.42,0);body.quaternion.identity();
    const length=STRIDE[name]||0;
    for(const leg of limbs){
      const {thigh,shin,upper,lower,hip,bend,neutral,tucked,offset}=leg;
      const toe=neutral.clone();
      if(length){
        const step=(phase+offset)%1;
        // A planted toe travels backwards exactly as far as the body moved.
        // Lift the alternating quartet on the return stroke.
        const t=Math.max(0,(step-.5)*2);
        toe.z+=length*(step<.5?step-.25:.25-.5*T.MathUtils.smoothstep(t,0,1));
        toe.y+=(name==='Running'?.153:.106)*Math.sin(t*Math.PI);
      }else if(name==='Idle'){
        toe.y+=.008*Math.sin(phase*TAU);
      }
      toe.lerp(tucked,curl);
      const axis=toe.sub(hip),a=upper.length(),b=lower.length();
      const d=T.MathUtils.clamp(axis.length(),Math.abs(a-b)+.001,a+b-.001);
      axis.normalize();
      const m=(a*a-b*b+d*d)/(2*d);
      const knee=up.clone().lerp(bend,curl).projectOnPlane(axis).normalize()
        .multiplyScalar(Math.sqrt(Math.max(0,a*a-m*m))).addScaledVector(axis,m);
      thigh.quaternion.setFromUnitVectors(upper.clone().normalize(),knee.clone().normalize());
      const calf=axis.multiplyScalar(d).sub(knee).applyQuaternion(thigh.quaternion.clone().invert());
      shin.quaternion.setFromUnitVectors(lower.clone().normalize(),calf.normalize());
    }
  };
}
