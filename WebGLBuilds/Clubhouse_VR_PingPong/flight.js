import {Vector3,Quaternion} from 'three';
export const V=(...a)=>new Vector3(...a), Q=()=>new Quaternion();
export const X=-.24385,Y=.7798,Z=-1.3208,L=1.3716,W=.76215,R=.02,H=.1528,dt=1/240;
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const ball=()=>({p:V(),v:V(),w:V()});
export function copy(b,a){b.p.copy(a.p);b.v.copy(a.v);b.w.copy(a.w);return b}
const lift=V(),slip=V(),moment=V(),up=V(0,1,0),zero=V();
// SI units. Drag coefficient .47, air density 1.2, 2.7 g hollow ball.
const drag=.5*1.2*.47*Math.PI*R*R/.0027;
export function fly({p,v,w},h){
 lift.crossVectors(w,v).multiplyScalar(.00165).clampLength(0,13);
 v.multiplyScalar(1/(1+drag*v.length()*h)).addScaledVector(lift,h);
 v.y-=9.81*h; p.addScaledVector(v,h);w.multiplyScalar(1-.32*h)
}
// Tangential impulse for a thin spherical shell I=2mr?/3, capped by Coulomb friction.
export function impact(b,n,u=zero,e=.82,mu=.52){
 const approach=u.dot(n)-b.v.dot(n);if(approach<=0)return false;
 const j=(1+e)*approach;
 slip.crossVectors(b.w,n).multiplyScalar(R).add(u).sub(b.v).addScaledVector(n,-approach).multiplyScalar(.4).clampLength(0,j*mu);
 b.v.addScaledVector(n,j).add(slip).clampLength(0,28);
 b.w.addScaledVector(moment.crossVectors(n,slip),-1.5/R).clampLength(0,650);return true
}
export function bounce(b){b.p.y=Y+R;impact(b,up,zero,.89,.19)}
export const inside=p=>Math.abs(p.x-X)<=W&&Math.abs(p.z-Z)<=L;
const sim=ball(),trial=ball(),diff=V(),tangent=V(),surface=V(),desired=V();
export const plan=()=>({p:V(),v:V(),n:V(),q:Q(),time:0,land:V(),bounce:V(),cost:Infinity});
const axis=V(0,0,1),roll=Q(),speeds=[0,-.7,.65,-1.3];
// Solve the moving face velocity that produces the requested normal and shear impulses.
// Only the prediction copy receives a trial impulse. Live contacts use the swept paddle.
function solve(a,t,out,serve,practice,variation){
 const targetX=X+Math.sin(variation*2.4)*(practice?Math.min(.26,.09+.008*variation):.52);
 const depth=serve?1.1:(practice?.83:.94)+.12*Math.cos(variation);
 const vz=serve?6.1:(practice?3.95:4.65)+.42*Math.sin(variation);
 const spin=.24*Math.sin(variation*1.8);
 out.cost=Infinity;
 for(let k=0;k<4;k++){
  const speed=vz+speeds[k];
  const distance=Z+depth-a.p.z;
  const duration=Math.max(.22,distance/speed*1.12);
  const base=serve?-1.35:(Y+R-a.p.y)/duration+5.1*duration;
  for(let i=0;i<19;i++){
   const vy=base+(i%2?-1:1)*Math.ceil(i/2)*(serve?.16:.105);
   desired.set((targetX-a.p.x)*speed/distance,vy,speed);
   diff.subVectors(desired,a.v);
   tangent.set(.13*Math.cos(variation),spin,0).projectOnPlane(diff);
   const n=surface.copy(diff).sub(tangent).normalize();
   const j=diff.dot(n);if(j<=0)continue;
   tangent.copy(diff).addScaledVector(n,-j);
   const u=moment.crossVectors(a.w,n).multiplyScalar(-R).add(a.v).addScaledVector(n,j/1.82).addScaledVector(tangent,2.5);
   copy(trial,a); const ux=u.x,uy=u.y,uz=u.z;
   if(!impact(trial,n,u))continue;
   let first=!serve,cleared=false;const p=trial.p;
   for(let s=0;s<300;s++){
    fly(trial,dt);
    if(!cleared&&p.z>=Z-.012){
     if(!first||p.y<Y+H+R+.035)break;
     cleared=true;
    }
    if(p.y<Y+R&&trial.v.y<0){
     if(!inside(p))break;
     if(!first&&p.z<Z-.12){first=true;bounce(trial);continue}
     if(cleared&&p.z>Z+.24&&p.z<Z+L-.065&&Math.abs(p.x-X)<W-.045){
      const cost=Math.abs(p.z-Z-depth)+Math.abs(p.x-targetX)*.6+k*.06;
      if(cost<out.cost){
       out.cost=cost;out.land.copy(p);out.n.copy(n);out.q.setFromUnitVectors(axis,n);
       if(a.p.y<Y+.23&&a.p.z>Z-L-.1)out.q.multiply(roll.setFromAxisAngle(axis,-1.35));
       out.v.set(ux,uy,uz);out.p.copy(a.p).addScaledVector(n,-.0243);out.time=t;
      }
     }break
    }
   }
   if(out.cost<.065)return true
  }
  if(out.cost<.21)break
 }
 return isFinite(out.cost)
}
export function predict(b,out,serve,received,practice,variation){
 copy(sim,b);let bounced=received;
 for(let s=1;s<=450;s++){
  fly(sim,dt);const p=sim.p;
  if(serve){
   if(sim.v.y<0&&p.y<=Y+.32)return solve(sim,s*dt,out,true,practice,variation);
   continue
  }
  if(p.y<Y+R&&sim.v.y<0&&inside(p)){
   if(bounced||p.z>=Z)break;
   out.bounce.copy(p);bounce(sim);bounced=true;continue
  }
  if(bounced&&p.y>Y+.058&&Math.abs(p.x-X)<1.55&&p.y<2.04&&
   (p.z<=Z-L-.09||sim.v.y<0&&p.y<Y+.17&&p.z<Z-.57)){
   return solve(sim,s*dt,out,false,practice,variation)
  }
  if(p.y<Y-.05||p.z<Z-L-.65)break
 }
 return false
}
export class Rules{
 constructor(){this.reset(false)}
 reset(practice){this.practice=practice;this.score=[0,0];this.server=1;this.best=this.rally=0;this.done=false;this.live=false;this.note='Ready'}
 begin(){this.live=true;this.rally=0;this.phase='toss';this.last=this.server;this.net=false;this.note=this.server?'Serving':'Your serve'}
 point(winner,reason){
  if(!this.live)return;
  this.live=false;this.note=reason;this.winner=winner;
  if(this.practice||winner===null)return;
  this.score[winner]++;
  const [a,b]=this.score,total=a+b;
  this.done=Math.max(a,b)>=11&&Math.abs(a-b)>=2;
  if(this.done)this.note=winner?'Opponent wins':'You win!';
  else if(total>=20||total%2===0)this.server=1-this.server;
 }
 miss(){this.point(this.phase==='ready'?this.last:1-this.last,this.phase==='ready'?'Miss':'Out')}
 hit(who){
  if(!this.live)return;
  if(this.phase==='toss'&&who===this.server)this.phase='own';
  else if(this.phase==='ready'&&who!==this.last)this.phase='receive';
  else {this.point(1-who,'Early or double hit');return}
  this.last=who;this.net=false;this.rally++;this.best=Math.max(this.best,this.rally);this.note='In play'
 }
 table(side){
  if(this.phase==='ready')return this.point(this.last,'Second bounce');
  if(this.phase==='own'&&side===this.last){this.phase='serve';return}
  if((this.phase==='serve'||this.phase==='receive')&&side!==this.last){
   if(this.phase==='serve'&&this.net)return this.point(null,'Let | replay');
   this.phase='ready';return
  }
  this.point(1-this.last,'Wrong side')
 }
}
