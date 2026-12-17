import {V,Q,X,Y,Z,W,L,R,H,clamp,dt,ball,plan,Rules,fly,predict,impact,bounce,inside} from './flight.js';
const tmp=V(),normal=V(),local=V(),offset=V(),vel=V(),rot=Q(),inv=Q(),zero=V(),old=V(),end=V(),center=V();
export function paddle(){return {p:V(),q:Q(),prev:V(),prior:Q(),v:V(),omega:V(),active:false}}
export function move(bat,p,q){
 const {prev,prior,v,omega}=bat;
 prev.copy(bat.p);prior.copy(bat.q);bat.p.copy(p);bat.q.copy(q);
 if(!bat.active||prev.distanceTo(p)>.105||prior.angleTo(q)>.62){
  prev.copy(p);prior.copy(q);bat.active=true
 }
 v.subVectors(p,prev).divideScalar(dt).clampLength(0,12);
 rot.copy(q).multiply(inv.copy(prior).invert());omega.set(rot.x,rot.y,rot.z);
 if(omega.lengthSq()>1e-12)omega.setLength((rot.w<0?-1:1)*Math.min(32,2*Math.atan2(omega.length(),Math.abs(rot.w))/dt));
}
// Sweep in the moving blade frame. Subdivide relative translation and rim rotation
// into < 7 mm increments, then measure distance to the solid rubber and handle.
function contact(b,bat,f){
 if(!bat.active)return false;
 center.lerpVectors(bat.prev,bat.p,f);
 if(center.distanceToSquared(b.p)>.058)return false;
 rot.slerpQuaternions(bat.prior,bat.q,f);
 local.subVectors(b.p,center).applyQuaternion(inv.copy(rot).invert());
 const r=Math.hypot(local.x/.084,local.y/.091);
 offset.set(local.x/Math.max(1,r),local.y/Math.max(1,r),clamp(local.z,-.0043,.0043));
 normal.subVectors(local,offset);
 if(normal.lengthSq()>R*R){
  offset.set(clamp(local.x,-.016,.016),clamp(local.y,-.17,-.062),clamp(local.z,-.013,.013));
  normal.subVectors(local,offset);if(normal.lengthSq()>R*R)return false
 }
 const d=normal.length();if(!d)return false;
 normal.divideScalar(d).applyQuaternion(rot);
 vel.crossVectors(bat.omega,offset.applyQuaternion(rot)).add(bat.v).clampLength(0,12);
 if(!impact(b,normal,vel))return false;
 b.p.addScaledVector(normal,R-d+.00001);return true
}
function box(b,x,y,z,a,h,c,e){
 const p=b.p;
 normal.set(p.x-clamp(p.x,x-a,x+a),p.y-clamp(p.y,y-h,y+h),p.z-clamp(p.z,z-c,z+c));
 const d=normal.length();if(d>=R||d===0)return false;
 normal.divideScalar(d);if(!impact(b,normal,zero,e,.38))return false;
 p.addScaledVector(normal,R-d+.00001);return true
}
export class Court extends Rules{
 constructor(sound=()=>{},room=()=>false){
  super();this.sound=sound;this.room=room;this.b=ball();this.goal=plan();this.ai=paddle();this.hands=[paddle(),paddle()];
  this.ai.p.set(X-.25,1.09,Z-L-.08);this.ai.active=true;
  this.from=V();this.initial=Q();this.rest=V();this.target=V();this.orientation=Q();this.neutral=Q();this.clock=0;this.age=0;this.winner=null;this.shots=0;this.pending=false;this.follow=0;this.visible=false;this.delay=0
 }
 start(practice){this.reset(practice);this.pending=this.visible=false;this.follow=this.shots=0;this.delay=1.4;this.winner=null;this.age=0}
 toss(x=X+.14){
  this.begin();this.visible=true;this.age=0;this.winner=null;this.lock=-1;this.timer=0;
  this.b.p.set(this.server?X+.14:clamp(x,X-.55,X+.55),Y+.28,Z+(this.server?-1:1)*(L+.18));
  this.b.v.set(0,2.15,0);this.b.w.set(0,0,0);
  if(this.server)this.aim(true)
 }
 aim(serve=false){
  const a=this.ai,g=this.goal;
  this.pending=predict(this.b,g,serve,this.phase==='ready',this.practice,++this.shots*(this.practice?.46:1.67));
  if(!this.pending)return;
  this.from.copy(a.p);this.initial.copy(a.q);this.elapsed=0;
  this.pending=g.time>.038&&g.p.distanceTo(a.p)<g.time*7.5+.03&&g.p.z>Z-L-.76;
 }
 swing(){
  const a=this.ai,g=this.goal,p=this.target,q=this.orientation;
  if(this.pending){
   this.elapsed+=dt;
   const left=g.time-this.elapsed,wind=Math.min(.038,g.time*.22);
   const t=clamp(this.elapsed/(g.time-wind),0,1);
   p.copy(g.p).addScaledVector(g.v,-wind);
   p.lerpVectors(this.from,p,t*t*(3-2*t));
   if(left<wind)p.copy(g.p).addScaledVector(g.v,-Math.max(-.045,left));
   q.slerpQuaternions(this.initial,g.q,t*t*(3-2*t));
   if(left<-.05)this.pending=false
  }else if(this.follow>0){
   p.copy(a.p).addScaledVector(g.v,dt*this.follow/.078);q.copy(a.q);this.follow-=dt
  }else{
   this.rest.set(X-.25,1.105+.014*Math.sin(this.clock*3),Z-L-.095);
   p.copy(a.p).lerp(this.rest,dt*6);q.copy(a.q).slerp(this.neutral,dt*6)
  }
  move(a,p,q)
 }
 point(w,s){
  if(!this.live)return;
  super.point(w,s);this.pending=false;this.delay=1.85;this.age=0
 }
 strike(side,id){
  this.lock=id;this.timer=.042;this.sound('bat',id);this.hit(side);
  if(!this.live)return;
  if(side){this.pending=false;this.follow=.078}
  else if(this.phase==='receive')this.aim()
 }
 step(){
  this.clock+=dt;this.age+=dt;this.swing();
  if(!this.visible)return;
  const b=this.b,p=b.p;this.timer-=dt;
  old.copy(p);fly(b,dt);end.copy(p);
  const count=Math.max(1,Math.ceil((old.distanceTo(end)+Math.max(this.ai.v.length(),this.hands[0].v.length(),this.hands[1].v.length())*dt+.17*dt*Math.max(this.ai.omega.length(),this.hands[0].omega.length(),this.hands[1].omega.length()))/.0065));
  for(let i=1;i<=count;i++){
   const f=i/count;p.lerpVectors(old,end,f);
   if(this.live){
    let struck=false;
    for(let j=0;j<2;j++)if((this.timer<=0||this.lock!==j)&&contact(b,this.hands[j],f)){this.strike(0,j);struck=true;break}
    if(struck)break;
    if((this.timer<=0||this.lock!==2)&&contact(b,this.ai,f)){this.strike(1,2);break}
   }
   if(Math.abs(p.z-Z)<.05&&box(b,X,Y+H/2,Z,.779,H/2,.005,.22)){
    this.sound('net');this.net=true;
    if(this.live&&this.last===0&&this.phase==='receive')this.aim();
    break
   }
   if(p.y<=Y+R&&old.y>=Y+R&&b.v.y<0&&inside(p)){
    bounce(b);this.sound('table');
    if(this.live){
     this.table(p.z<Z?1:0);
     if(this.live&&this.last===0&&this.phase==='ready'&&!this.pending)this.aim()
    }break
   }
   if(p.y<Y+R&&box(b,X,Y-.0304,Z,W,.0304,L,.58)){if(this.live)this.miss();break}
   if(p.y<R){p.y=R;normal.set(0,1,0);impact(b,normal,zero,.56,.35);if(this.live)this.miss();break}
  }
  if(this.room(old,b)&&this.live)this.miss();
  if(this.live&&(p.y<Y-.12||this.age>6||this.phase==='toss'&&this.age>.62))this.miss();
  if(!this.live&&this.age>.48)this.visible=false
 }
}