export function step(state,dt){
 if(state.phase!=='battle')return;
 const units=state.units; state.shots??=[]; state.shotSeq??=0;
 for(const u of units){
 if(u.hp<=0){u.anim='Defeat';continue;}
 let target=null,best=Infinity;
 for(const v of units){if(v.team===u.team||v.hp<=0)continue;const d=Math.hypot(v.x-u.x,v.z-u.z);if(d<best){best=d;target=v;}}
 if(!target){u.anim='Idle';continue;}
 const dx=target.x-u.x,dz=target.z-u.z;u.yaw=Math.atan2(dx,dz);
 const shooter=u.kind==='shooter',reach=shooter?u.size*4:(u.size+target.size)*.43;
 if(best>reach){u.anim='Walk';const travel=Math.min(best-reach,dt*u.size*1.5);if(best>0){u.x+=dx/best*travel;u.z+=dz/best*travel;}}
 else{u.anim='Attack';u.cool=(u.cool||0)-dt;if(u.cool<=0){u.cool=shooter?.38:.26;if(shooter){const f=Math.min(u.size*.28,best*.2);state.shots.push({id:++state.shotSeq,team:u.team,target:target.id,x:u.x+Math.sin(u.yaw)*f,z:u.z+Math.cos(u.yaw)*f,y:u.size*.68,size:u.size,ttl:2});}else{target.hp=Math.max(0,target.hp-12);if(!target.hp)target.anim='Defeat';}}}
 }
 state.shots=state.shots.filter(s=>{const v=units.find(u=>u.id===s.target&&u.hp>0&&u.team!==s.team);s.ttl-=dt;if(!v||s.ttl<=0)return false;const dx=v.x-s.x,dz=v.z-s.z,dy=v.size*.6-s.y,d=Math.hypot(dx,dy,dz),travel=dt*s.size*12;if(d<=travel+v.size*.12){v.shotHits=(v.shotHits||0)+1;v.hp=Math.max(0,v.hp-25);if(!v.hp)v.anim='Defeat';return false;}s.x+=dx/d*travel;s.y+=dy/d*travel;s.z+=dz/d*travel;return true;});
 const living=new Set(units.filter(u=>u.hp>0).map(u=>u.team));if(living.size<=1){state.phase='ended';state.shots=[];state.winner=[...living][0]??null;for(const u of units)if(u.hp>0)u.anim='Idle';}
}
export function makeUnit(id,team,x,z,size,yaw=0,kind='soldier'){return {id,team,x,z,size,yaw,kind:kind==='shooter'?'shooter':'soldier',hp:100,anim:'Idle',cool:0,shotHits:0};}
export function resetUnits(units){return units.map(u=>({...u,hp:100,anim:'Idle',cool:0,shotHits:0}));}
