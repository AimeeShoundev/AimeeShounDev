import {Court,move} from './court-v4.js';
import {Rules,V,Q,X,Y,Z,L,dt} from './flight.js';
function check(condition,message){if(!condition)throw Error(message)}
export function verify(){
 const idle=new Court();
 idle.swing();
 check(Number.isFinite(idle.age)&&idle.age===0,'Lobby animation timer');
 const r=new Rules();
 for(let i=0;i<20;i++){
  check(r.server===1-Math.floor(i/2)%2,'Service order');
  r.begin();r.point(i%2,'test');r.point(i%2,'duplicate')
 }
 check(r.score.join()==='10,10'&&!r.done,'Deuce or duplicate score');
 r.begin();r.point(0,'test');check(!r.done&&r.server===0,'First deuce point');
 r.begin();r.point(0,'test');check(r.done&&r.score.join()==='12,10','Two-point lead');
 r.reset(false);r.begin();r.hit(1);r.table(1);r.net=true;r.table(0);
 check(!r.live&&r.score.join()==='0,0'&&r.server===1,'Let');
 r.begin();r.hit(1);r.table(1);r.table(0);r.hit(0);r.net=true;r.table(1);
 check(r.live&&r.phase==='ready','Net return');
 r.table(1);check(r.score.join()==='1,0','Double bounce');
 r.begin();r.hit(1);r.hit(0);check(r.score.join()==='1,1','Volley');
 r.reset(true);r.begin();r.miss();check(r.score.join()==='0,0','Practice');
 for(const kind of ['net','blade','table','floor']){
  const c=new Court();c.start(false);c.begin();c.visible=true;c.phase='ready';c.last=1;c.timer=0;
  const b=c.b;
  if(kind==='net'){b.p.set(X,Y+.09,Z-.056);b.v.set(0,0,27)}
  if(kind==='blade'){b.p.set(X,1.1,Z+L-.06);b.v.set(0,0,27);move(c.hands[0],V(X,1.1,Z+L),Q())}
  if(kind==='table'||kind==='floor'){b.p.set(X,kind==='table'?Y+.065:.06,Z+.7);b.v.set(0,-27,0)}
  c.step();check(kind==='net'||kind==='blade'?b.v.z<0:b.v.y>0,'High speed '+kind)
 }
 let serves=0,legal=0,returns=0;
 for(let i=0;i<400;i++){
  const c=new Court();c.start(i>=200);c.shots=i%200;c.toss();
  for(let j=0;j<690&&c.live&&c.phase!=='ready';j++)c.step();
  check(c.live&&c.phase==='ready'&&c.rally===1,'Serve '+i);serves++
 }
 for(let i=0;i<1200;i++){
  const c=new Court();c.start(i%2);c.shots=i;c.begin();c.visible=true;c.timer=0;
  c.phase='receive';c.last=0;
  c.b.p.set(X+.49*Math.sin(i),1.15+.25*Math.cos(i),Z+L+.15);
  c.b.v.set(1.25*Math.sin(1.4*i),1.38+1.55*Math.sin(i*.789),-5.5-2.9*Math.sin(i*.21));
  c.b.w.set(92*Math.cos(i),82*Math.sin(i),0);c.aim();
  let received=false;
  for(let j=0;j<700&&c.live;j++){
   c.step();
   if(c.last===0&&c.phase==='ready'&&!received){received=true;legal++}
   if(c.last===1&&c.phase==='ready'){check(received,'Early return');returns++;break}
  }
 }
 check(legal>300&&returns/legal>.95,'Return reliability');
 return 'Scoring and high-speed contact checks passed. Legal serves '+serves+'/400. Legal returns '+returns+'/'+legal+' from 1,200 incoming trajectories.'
}