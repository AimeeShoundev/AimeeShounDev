export function step(state,dt){
 if(state.phase!=='battle')return;
 const units=state.units;
 for(const u of units){if(u.hp<=0){u.anim='Defeat';continue;}let target=null,best=Infinity;for(const v of units){if(v.team===u.team||v.hp<=0)continue;const d=Math.hypot(v.x-u.x,v.z-u.z);if(d<best){best=d;target=v;}}if(!target){u.anim='Idle';continue;}let dx=target.x-u.x,dz=target.z-u.z;u.yaw=Math.atan2(dx,dz);const reach=(u.size+target.size)*0.43;if(best>reach){u.anim='Walk';const travel=Math.min(best-reach,dt*u.size*1.5);if(best>0){u.x+=dx/best*travel;u.z+=dz/best*travel;}}else{u.anim='Attack';u.cool=(u.cool||0)-dt;if(u.cool<=0){target.hp=Math.max(0,target.hp-12);u.cool=.26;if(target.hp===0)target.anim='Defeat';}}}
 const living=new Set(units.filter(u=>u.hp>0).map(u=>u.team));if(living.size<=1){state.phase='ended';state.winner=[...living][0]??null;for(const u of units)if(u.hp>0)u.anim='Idle';}
}
export function makeUnit(id,team,x,z,size,yaw=0){return {id,team,x,z,size,yaw,hp:100,anim:'Idle',cool:0};}
export function resetUnits(units){return units.map(u=>({...u,hp:100,anim:'Idle',cool:0}));}
