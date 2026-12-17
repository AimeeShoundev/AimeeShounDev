// Keep the original opening eye/face pose, but freeze the authored rotational
// tracks that repeatedly move the head, wings and their parent body.
// Clone the asset clip so both characters can play independently.
export function calmIdle(clip){
 if(!clip)return null;
 const calm=clip.clone();
 calm.name='Calm_Idle';
 const fixed=new Set(['Body','Head','Wing_L','Wing_R']);
 for(const track of calm.tracks){
  const separator=track.name.lastIndexOf('.');
  const node=track.name.slice(0,separator);
  const property=track.name.slice(separator+1);
  if(!fixed.has(node)||property!=='quaternion')continue;
  const n=track.getValueSize(),first=track.values.slice(0,n);
  for(let offset=0;offset<track.values.length;offset+=n)track.values.set(first,offset);
 }
 return calm;
}
