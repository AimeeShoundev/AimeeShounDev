import * as T from 'three';
import {Room,project,sample,rebind} from './surfaces.js';
import {findSurface} from './find-surface.js';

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
  constructor(renderer,onBite,scene,sound){this.sound=sound;this.scene=scene;this.balls=[];this.warn=new T.Mesh(new T.TorusGeometry(.21,.012,6,40),new T.MeshBasicMaterial({color:0xff7624}));scene.add(this.warn);
    this.batch=renderer;this.onBite=onBite;
    this.room=new Room();this.reset();
  }
  reset(endless=true){
    this.clear();this.wait=1;this.serving=null;this.warn.visible=false;this.endless=endless;this.over=false;this.health=100;this.kills=0;
    this.spiders=[];this.round=0;this.clock=0;this.empty=0;
    this.remaining=0;this.credit=0;this.immune=0;this.time=0;this.live=0;
  }
  kill(s){
    if(!s.alive)return;
    if(!s.baby)this.live--;this.kills++;s.alive=false;s.elapsed=0;s.age=0;s.anim='Killed';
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
  clear(){for(const b of this.balls)this.scene.remove(b.mesh);this.balls=[];}
  relocalize(){this.reset(this.endless)}
  add(head,view){
    const s=fresh();s.size=.27;s.anim='Idle';
    for(let i=0;i<65;i++){
      const o=this.room.pick();
      if(!o||!sample(o,s,head))continue;
      const d=s.pos.clone().sub(head),len=d.length();
      if(len<1.15||d.normalize().dot(view)<(i<45?.77:.15))continue;
      if(this.room.range(head,d,len)<len-.08)continue;
      if(this.spiders.some(a=>a.alive&&a.pos.distanceTo(s.pos)<.55))continue;
      s.forward.copy(d).negate().transformDirection(o.userData.inverse).projectOnPlane(s.n).normalize();
      if(s.forward.lengthSq()<.5)continue;
      pose(s);this.spiders.push(s);this.live++;return true;
    }
    return false;
  }
  launch(s,head,view){
    const mesh=new T.Mesh(shell,white),p=mesh.position;
    p.copy(s.pos).addScaledVector(s.normal,.13);
    const target=head.clone().addScaledVector(up,-.32).addScaledVector(v().crossVectors(view,up).normalize(),rand(-.17,.17));
    const t=T.MathUtils.clamp(p.distanceTo(target)/(4.7+.19*Math.min(9,this.round)),.37,.79);
    const vel=target.sub(p).divideScalar(t);vel.y+=gravity*t/2;
    this.balls.push({mesh,p,vel,age:0,bank:0,lock:0});this.scene.add(mesh);this.sound.ping(385);
  }
  hatch(b){
    const o=b.ground;
    let slots=16-this.spiders.filter(s=>s.baby&&s.alive).length;
    const angle=rand(0,6.28);
    for(let i=0;i<2&&slots>0;i++,slots--){
      const s=fresh();s.baby=true;s.size=.092;s.life=12;s.surface=o;
      s.local.copy(b.anchor);s.n.copy(b.axis);
      s.forward.set(Math.cos(angle+i*Math.PI),0,Math.sin(angle+i*Math.PI))
        .transformDirection(o.userData.inverse).projectOnPlane(s.n).normalize();
      s.turn=.6;pose(s);this.spiders.push(s);
    }
    this.sound.ping(1100);this.sound.ping(1480,.065);
  }
  roam(s,dt,head){
    if(this.serving===s)return;
    const o=s.surface;s.turn-=dt;
    if(s.turn<=0){
      if(s.baby){
        const target=head.clone().applyMatrix4(o.userData.inverse).sub(s.local).projectOnPlane(s.n);
        if(target.lengthSq()>.001)s.forward.copy(target.normalize());
      }
      s.forward.applyAxisAngle(s.n,rand(-1,1)*(s.baby?.28:1));
      s.turn=rand(.55,1.8);
    }
    const stride=dt*(s.baby?.43:.23)*s.rate;
    const probe=s.local.clone().addScaledVector(s.forward,stride+(s.baby?.035:.11));
    const pt=v(),n=v();
    if(!project(o.geometry,probe,pt,n,.024)||Math.abs(n.dot(s.n))<.93||
       (!s.baby&&probe.clone().applyMatrix4(o.matrixWorld).distanceTo(head)<1.05)){
      s.forward.applyAxisAngle(s.n,rand(2.3,3.95));s.turn=.7;return;
    }
    const dest=s.local.clone().addScaledVector(s.forward,stride);
    if(project(o.geometry,dest,pt,n,.012)){
      if(n.dot(s.n)<0)n.negate();
      s.local.copy(pt);s.n.copy(n);s.forward.projectOnPlane(n).normalize();
    }
    s.anim=s.baby?'Running':'Walking';
  }
  step(b,h,pad,start,end,body,q0=pad.quaternion,q1=pad.quaternion){
    const {p,vel}=b;
    if(b.ground){
      if(!this.room.active.has(b.ground))return true;
      b.timer-=h;
      p.copy(b.anchor).applyMatrix4(b.ground.matrixWorld).addScaledVector(up,.0335);
      p.x+=.005*Math.sin(b.timer*36)*Math.max(0,1-b.timer);
      if(b.timer<=0){this.hatch(b);return true;}
      return false;
    }
    b.age+=h;b.lock-=h;vel.y-=gravity*h;
    const step=vel.clone().multiplyScalar(h),dist=step.length();
    ray.set(p,step.clone().normalize());ray.near=.001;ray.far=dist+.034;
    const wall=findSurface(ray,this.room.list);
    if(wall){
      p.copy(wall.point).addScaledVector(wall.normal,.0345);
      const data=wall.object.userData;
      if(wall.normal.y>.86 && (data.floor||(data.kind!==2&&Math.abs(wall.point.y)<.12))){
        const speed=-vel.dot(wall.normal);
        if(speed>1.1||vel.length()>1.65){
          // Normal restitution and tangential friction on each floor bounce.
          vel.addScaledVector(wall.normal,speed).multiplyScalar(.69)
             .addScaledVector(wall.normal,.72*speed);
          this.sound.ping(460,0,.012);
          return false;
        }
        b.ground=wall.object;b.timer=2;
        b.anchor=wall.point.clone().applyMatrix4(data.inverse);
        b.axis=wall.normal.clone().transformDirection(data.inverse);
        vel.set(0,0,0);p.copy(wall.point).addScaledVector(up,.0335);
        b.mesh.material=white;this.sound.ping(345);return false;
      }
      vel.reflect(wall.normal).multiplyScalar(.77);b.bank++;this.sound.ping(570,0,.012);
    }else p.add(step);
    if(pad.visible&&b.lock<=0){
      // Transform the ball into the moving blade frame. Contact is with the
      // closest point on a finite elliptical string bed, including its rounded ball offset.
      const local=p.clone().sub(end).applyQuaternion(q1.clone().invert());
      const r=Math.hypot(local.x/.143,local.y/.175),scale=1/Math.max(1,r);
      const point=v(local.x*scale,local.y*scale,T.MathUtils.clamp(local.z,-.006,.006));
      const sep=local.clone().sub(point),gap=sep.length();
      if(gap<.0335){
        const before=point.clone().applyQuaternion(q0).add(start);
        const after=point.clone().applyQuaternion(q1).add(end);
        const swing=after.sub(before).divideScalar(h).clampLength(0,10);
        const side=(gap>1e-6?sep.normalize():v(0,0,local.z<0?-1:1)).applyQuaternion(q1);
        const relative=vel.clone().sub(swing),closing=relative.dot(side);
        p.addScaledVector(side,.034-gap);
        if(closing<0){
          const tangent=relative.addScaledVector(side,-closing);
          const rebound=r>.9?.48:.86-.14*r*r;
          vel.copy(swing).addScaledVector(tangent,.82).addScaledVector(side,-closing*rebound);
        b.lock=.16;b.returned=true;b.bank=0;b.age=0;
        this.sound.ping(960);pad.pulse();
        }
      }
    }
    if(b.returned){
      for(const s of this.spiders)if(s.alive&&p.distanceTo(s.pos.clone().addScaledVector(s.normal,s.baby?.032:.09))<(s.baby?.082:.137)){
        this.kill(s);this.sound.ping(730);this.sound.ping(1250,.07);return true;
      }
    }else if(p.distanceTo(body)<.235){
      if(this.immune<=0){this.immune=.45;this.health=Math.max(0,this.health-10);this.onBite();
        if(this.health<=0){if(this.endless)this.health=100;else this.over=true;}}
      return true;
    }
    return b.age>12||b.bank>20;
  }
  tick(dt,head,surfaces,view,pad){
    this.room.sync(surfaces);
    if(!this.room.pools.length||this.over){this.clear();this.warn.visible=false;return;}
    this.immune-=dt;
    this.spiders=this.spiders.filter(s=>{
      if(!s.alive){this.fall(s,dt);return s.age<4;}
      if(!this.room.active.has(s.surface)){if(!s.baby)this.live--;s.alive=false;return false;}
      this.roam(s,dt,head);pose(s);s.elapsed+=dt;
      if(s.baby){
        s.life-=dt;
        if(s.life<=0)return false;
        if(Math.hypot(s.pos.x-head.x,s.pos.z-head.z)<.23){
          if(this.immune<=0){
            this.health=Math.max(0,this.health-5);this.immune=.45;this.onBite();
            if(!this.health){if(this.endless)this.health=100;else this.over=true}
          }
          return false;
        }
      }
      return true;
    });
    if(!this.live&&!this.remaining){
      this.round++;this.remaining=Math.min(8,this.round+1);this.wait=1.25;
    }
    if(this.remaining&&this.add(head,view))this.remaining--;
    else if(this.live)this.remaining=0;
    this.wait-=dt;
    if(this.serving&&!this.serving.alive)this.serving=null;
    this.warn.visible=false;
    if(this.serving){
      const s=this.serving;
      this.warn.visible=true;this.warn.position.copy(s.pos).addScaledVector(s.normal,.09);
      this.warn.lookAt(head);this.warn.scale.setScalar(.7+this.wait);
      if(this.wait<=0){
        this.launch(s,head,view);s.anim='Idle';this.serving=null;
        this.wait=Math.max(.44,1.65-this.round*.14)*rand(.85,1.15);
      }
    }else if(this.wait<=0&&this.live){
      const pool=this.spiders.filter(s=>s.alive&&!s.baby);
      const s=this.serving=pool[Math.floor(Math.random()*pool.length)];
      s.anim='Attack';s.elapsed=0;this.wait=.54;this.sound.ping(260);
    }
    const body=head.clone().addScaledVector(up,-.32);
    const count=Math.max(1,Math.ceil(dt*400),Math.ceil(pad.prev.distanceTo(pad.position)/.012)),a=v(),z=v();
    const q0=new T.Quaternion(),q1=new T.Quaternion();
    for(let i=0;i<count&&dt>0;i++){
      q0.slerpQuaternions(pad.oldQ,pad.quaternion,i/count);
      q1.slerpQuaternions(pad.oldQ,pad.quaternion,(i+1)/count);
      a.lerpVectors(pad.prev,pad.position,i/count);z.lerpVectors(pad.prev,pad.position,(i+1)/count);
      for(let j=this.balls.length-1;j>=0;j--){
        const b=this.balls[j];
        if(this.step(b,dt/count,pad,a,z,body,q0,q1)){this.scene.remove(b.mesh);this.balls.splice(j,1);}
      }
    }
  }
}
const gravity=9.81,ray=new T.Raycaster(),shell=new T.SphereGeometry(.0335,24,18);
const white=new T.MeshStandardMaterial({color:0xffffff,roughness:.83,emissive:0x333333});
