import * as T from 'three';
import {Room,project,sample,rebind} from './surfaces.js';
import {STRIDE} from './gait.js';

export const RULES={interval:18,clearBreak:2.2,limit:320,capacity:448,remains:45,first:36};
const v=(...a)=>new T.Vector3(...a),rand=(lo,hi)=>lo+(hi-lo)*Math.random();
const aim=v(),next=v(),foot=v(),n=v(),across=v(),back=v(),delta=v(),axis=v(),focus=v();
const rollAxis=v(1,0,0);
const up=v(0,1,0),down=v(0,-1,0),basis=new T.Matrix4();
const flip=new T.Quaternion().setFromAxisAngle(v(0,0,1),Math.PI),spin=new T.Quaternion();

function pose(s){
  const m=s.surface.matrixWorld;
  s.pos.copy(s.local).applyMatrix4(m);
  s.normal.copy(s.n).transformDirection(m);
  back.copy(s.forward).negate().transformDirection(m);
  across.crossVectors(s.normal,back).normalize();
  s.q.setFromRotationMatrix(basis.makeBasis(across,s.normal,back)).normalize();
}
function fresh(){
  return {pos:v(),normal:v(),local:v(),n:v(),forward:v(),q:new T.Quaternion(),
    alive:true,landed:false,hidden:false,elapsed:0,anim:'Walking',phase:Math.random(),
    size:rand(.099,.145),attack:0,delay:rand(.6,3),idle:0,turn:rand(.3,1.4),
    avoid:0,steer:0,missing:0,dose:0,run:0,rate:rand(.79,1.15)};
}
export class Infestation{
  constructor(renderer,onBite=()=>{}){
    this.batch=renderer;this.onBite=onBite;
    this.room=new Room();this.reset();
  }
  reset(endless=true){
    this.endless=endless;this.over=false;this.health=100;this.kills=0;
    this.spiders=[];this.round=0;this.clock=0;this.empty=0;
    this.remaining=0;this.credit=0;this.immune=0;this.time=0;this.live=0;
  }
  relocalize(){
    // Reference-space reset invalidates world-space trajectories. Living
    // spiders retain local contact coordinates on matching XR sources.
    this.spiders=this.spiders.filter(s=>s.alive);
    for(const s of this.spiders)s.recenter=true;
    this.room.sync([]);
  }
  populate(s,head){
    let best=0,choice;
    for(let pass=0;pass<7;pass++){
      const o=this.room.pick();
      if(!o || !sample(o,s,head))continue;
      let score=1;
      for(const other of this.spiders)if(other!==s&&other.alive&&!other.hidden)
        score=Math.min(score,s.pos.distanceToSquared(other.pos));
      if(score>.075){pose(s);return true;}
      if(score>best){
        best=score;choice={surface:o,local:s.local.clone(),n:s.n.clone(),forward:s.forward.clone()};
      }
    }
    if(!choice)return false;
    Object.assign(s,choice);pose(s);return true;
  }
  wave(){
    this.round++;this.clock=0;this.empty=0;
    const i=this.round-1;
    this.remaining=Math.min(RULES.limit,RULES.first+i*22+i*i*3);
    this.credit=this.round===1?16:6;
  }
  spawn(dt,head){
    this.clock+=dt;
    this.empty=this.live===0 && !this.remaining?this.empty+dt:0;
    if(!this.round || this.clock>=RULES.interval || this.empty>=RULES.clearBreak)this.wave();
    this.credit=Math.min(18,this.credit+dt*Math.min(22,6+this.round*1.6));
    if(this.live>=RULES.limit)this.credit=Math.min(1,this.credit);
    while(this.remaining>0 && this.credit>=1 && this.live<RULES.limit && this.spiders.length<RULES.capacity){
      const s=fresh(),type=Math.random();
      s.hunter=type<Math.min(.48,.135+this.round*.028);
      s.fierce=type<Math.min(.19,.026+this.round*.016);
      s.shy=type>.79;
      if(!this.populate(s,head))break;
      this.spiders.push(s);this.live++;this.remaining--;this.credit--;
    }
  }
  separate(){
    // Recheck neighbours at 10 Hz. Only steer on a shared surface, never
    // away from a spider through a wall or underneath a desk.
    for(let i=0;i<this.spiders.length;i++){
      const a=this.spiders[i];
      if(!a.alive||a.hidden||a.attack>0)continue;
      for(let j=i+1;j<this.spiders.length;j++){
        const b=this.spiders[j];
        if(b.surface!==a.surface||!b.alive||b.hidden||b.attack>0)continue;
        delta.subVectors(b.local,a.local);
        const gap=(a.size+b.size)*1.02;
        if(delta.lengthSq()>gap*gap)continue;
        for(const s of [a,b]){
          const sign=s===a?1:-1;
          if(s.avoid>0||delta.dot(s.forward)*sign<0)continue;
          const side=axis.crossVectors(s.forward,delta).dot(s.n)*sign;
          s.steer=side<0?1.04:-1.04;s.avoid=.2;
        }
      }
    }
  }
  crawl(s,dt,head){
    if(!this.room.active.has(s.surface)){
      const updated=s.recenter && this.room.list.find(o=>o.userData.source===s.surface.userData.source);
      if(updated){
        s.surface=updated;pose(s);
      }
      s.recenter=false;
      if(!rebind(s,this.room.list)){
        s.hidden=true;s.missing+=dt;
        if(s.missing<.55||!this.populate(s,head))return;
      }
    }
    s.hidden=false;s.missing=0;
    pose(s);
    s.avoid-=dt;s.delay-=dt;s.run-=dt;s.turn-=dt;s.idle-=dt;
    focus.copy(head);
    focus.y=T.MathUtils.clamp(s.pos.y,.09,head.y);
    const dist=focus.distanceTo(s.pos);
    if(s.attack>0){
      s.elapsed+=dt;s.attack-=dt;
      if(s.attack<=0){s.delay=rand(1.6,3.8);s.forward.negate();s.run=.42;s.turn=.6;}
      return;
    }
    if(s.hunter && dist<.4 && s.delay<=0){
      s.anim='Attack';s.elapsed=0;s.attack=.6;
      if(this.immune<=0){
        this.health=Math.max(0,this.health-(s.fierce?12:6));this.immune=1.35;
        this.onBite();
        if(!this.health){
          if(this.endless){this.health=100;this.immune=4;}
          else this.over=true;
        }
      }
      return;
    }
    const chase=s.hunter && s.delay<=0 && dist<(s.fierce?4.8:2.65);
    const flee=s.shy && dist<1.38;
    if(s.avoid<=0 && (chase||flee)){
      aim.subVectors(focus,s.pos).transformDirection(s.surface.userData.inverse).projectOnPlane(s.n);
      if(aim.lengthSq()>.003){
        aim.normalize();if(flee)aim.negate();
        const angle=Math.atan2(axis.crossVectors(s.forward,aim).dot(s.n),s.forward.dot(aim));
        s.forward.applyAxisAngle(s.n,T.MathUtils.clamp(angle,-dt*6,dt*6));
        s.run=.35;s.idle=0;s.steer=0;
      }else if(dist>.48){s.steer=rand(-1.5,1.5);s.delay=rand(2.4,5.6);}
    }else if(s.turn<=0&&s.avoid<=0){
      s.steer=rand(-1.22,1.22);
      s.turn=rand(.62,2.6);
      if(Math.random()<.2)s.idle=rand(.22,.82);
      else if(Math.random()<.16)s.run=rand(.35,1.2);
    }
    if(s.idle>0){
      if(s.anim!=='Idle'){s.anim='Idle';s.elapsed=0;}
      s.elapsed+=dt;return;
    }
    const part=T.MathUtils.clamp(s.steer,-dt*6.1,dt*6.1);
    if(part){s.forward.applyAxisAngle(s.n,part);s.steer-=part;}
    const running=s.run>0||s.fierce;
    const speed=(running?(s.fierce?3.7:2.85):1.16)*s.size*s.rate;
    const distance=speed*dt;
    next.copy(s.local).addScaledVector(s.forward,distance);
    const ok=project(s.surface.geometry,next,foot,n,.08);
    if(!ok || foot.distanceToSquared(next)>distance*distance*.28 || Math.abs(n.dot(s.n))<.5){
      s.forward.applyAxisAngle(s.n,rand(2.25,4.03));s.steer=0;s.turn=.55;s.delay=Math.max(.55,s.delay);
      pose(s);return;
    }
    if(n.dot(s.n)<0)n.negate();
    // Foot speed follows actual tangential travel. Keep phase on a change
    // of pace and exclude pose corrections, pauses and blocked steps.
    s.anim=running?'Running':'Walking';
    s.phase=(s.phase+foot.distanceTo(s.local)/(s.size*STRIDE[s.anim]))%1;
    s.elapsed=s.phase*this.batch.timeline[s.anim].duration;
    s.local.copy(foot);s.n.copy(n);
    s.forward.projectOnPlane(n).normalize();pose(s);
  }
  kill(s){
    if(!s.alive)return;
    this.live--;this.kills++;s.alive=false;s.elapsed=0;s.age=0;s.anim='Killed';
    s.pos.addScaledVector(s.normal,s.size*.34+.004);
    s.previous=s.renderPose;
    s.from=s.q.clone();s.tumble=s.normal.y<-.8?1.02:.26;s.velocity=s.normal.clone().multiplyScalar(.23);
    s.velocity.y=Math.max(.15,s.normal.y*.84);
    s.final=new T.Quaternion().setFromAxisAngle(up,rand(-Math.PI,Math.PI)).multiply(flip);
    s.floor=this.room.floor(s.pos);
    s.timeToLand=(s.velocity.y+Math.sqrt(s.velocity.y**2+19.62*Math.max(0,s.pos.y-s.floor)))/9.81;
    s.duration=Math.max(.30,s.timeToLand);
    s.spin=rand(-.53,.53);
    s.surface=null;
  }
  fall(s,dt){
    s.age+=dt;
    if(s.landed){
      if(s.age>=s.check){s.pos.y=this.room.floor(s.pos);s.check=s.age+.42;}
      return;
    }
    const t=Math.min(1,s.age/s.duration);
    s.elapsed=Math.min(1,s.age/.30)*this.batch.timeline.Killed.duration;
    const curl=Math.min(1,s.age/.30);
    s.pos.addScaledVector(s.velocity,dt);
    s.pos.y-=4.905*dt*dt;s.velocity.y-=9.81*dt;
    s.q.copy(s.from).slerp(s.final,T.MathUtils.smoothstep(t,0,.96));
    s.q.multiply(spin.setFromAxisAngle(up,s.spin*Math.sin(t*Math.PI)));
    s.q.multiply(spin.setFromAxisAngle(rollAxis,s.tumble*Math.sin(t*Math.PI)));
    const clearance=s.size*T.MathUtils.lerp(.34,this.batch.deadLift,curl)+.002;
    if(s.pos.y<=s.floor+clearance+.04)s.floor=this.room.floor(s.pos);
    s.pos.y=Math.max(s.pos.y,s.floor+clearance);
    if(t>=1 && s.pos.y<=s.floor+clearance+.001){
      s.landed=true;s.check=s.age+.42;s.q.copy(s.final);s.anim='Dead';s.elapsed=0;
      s.pos.y=s.floor;s.normal.copy(down);
    }
  }
  tick(dt,head,surfaces){
    this.room.sync(surfaces);
    if(!this.room.pools.length||this.over)return;
    if(Math.floor(this.time*10)!==Math.floor((this.time+dt)*10))this.separate();
    this.time+=dt;this.immune-=dt;
    this.spawn(dt,head);
    let settled=0;
    for(let i=this.spiders.length-1;i>=0;i--){
      const s=this.spiders[i];
      if(s.alive)this.crawl(s,dt,head);
      else{
        this.fall(s,dt);
        if(s.landed && (++settled>RULES.remains||s.age>19))this.spiders.splice(i,1);
      }
    }
  }
  fire(origin,direction,gun,active,dt){
    let length=this.room.range(origin,direction,gun?12:3.75),victim=null;
    if(this.over)return length;
    for(const s of this.spiders){
      if(!s.alive || s.hidden)continue;
      delta.subVectors(s.pos,origin).addScaledVector(s.normal,.42*s.size);
      const d=delta.dot(direction);
      if(d<.01||d>length+.045)continue;
      const radius=s.size*(gun?.79:.91)+(gun?0:d*.131);
      const sq=delta.lengthSq()-d*d;
      if(sq>radius*radius)continue;
      if(gun){
        const t=Math.max(.01,d-Math.sqrt(Math.max(0,radius*radius-sq)));
        if(t<length){victim=s;length=t;}
      }else if(active){
        s.dose+=dt;s.run=.75;
        if(s.dose>=(s.fierce?.23:.115))this.kill(s);
      }
    }
    if(active&&victim)this.kill(victim);
    return length;
  }
}
