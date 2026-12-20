import * as T from './vendor/three.module.js';

// Static GLB collision surfaces. Store triangle references in every XZ cell
// their bounds touch. Vertical rays only need to visit one cell.
export function verticalIndex(meshes) {
 const cells = new Map();
 const cell = n => Math.floor(n / 2);
 for (const mesh of meshes) {
  const {attributes, index} = mesh.geometry;
  const vertices = Array.from({length: attributes.position.count}, (_, i) =>
   new T.Vector3().fromBufferAttribute(attributes.position, i).applyMatrix4(mesh.matrixWorld));
  const at = i => vertices[index ? index.getX(i) : i];
  const side = mesh.material.side;
  const flip = (side === T.BackSide) !== (mesh.matrixWorld.determinant() < 0);
  for (let i = 0; i < (index?.count ?? vertices.length); i += 3) {
   const a = at(i), b = at(i+1), c = at(i+2);
   const tri = {a, b:flip ? c : b, c:flip ? b : c, cull:side !== T.DoubleSide};
   const x1 = cell(Math.max(a.x,b.x,c.x)), z1 = cell(Math.max(a.z,b.z,c.z));
   for (let x = cell(Math.min(a.x,b.x,c.x)); x <= x1; x++) {
    if (!cells.has(x)) cells.set(x, new Map());
    const column = cells.get(x);
    for (let z = cell(Math.min(a.z,b.z,c.z)); z <= z1; z++) {
     if (!column.has(z)) column.set(z, []);
     column.get(z).push(tri);
    }
   }
  }
 }
 const ray = new T.Ray(), hit = new T.Vector3();
 
 const height = (x,z,top,depth) => {
  const list = cells.get(cell(x))?.get(cell(z));
  if (!list) return null;
  ray.direction.set(0,-1,0);ray.origin.set(x,top,z);
  let highest = null;
  for (const tri of list) {
   if (ray.intersectTriangle(tri.a,tri.b,tri.c,tri.cull,hit) &&
       hit.y >= top-depth && (highest === null || hit.y > highest)) highest = hit.y;
  }
  return highest;
 };

 // Movement and teleport probes have a finite length. Restrict the scan
 // to the rectangle swept by the probe and stop at the first blocker.
 height.blocked = (origin, direction, length) => {
  const x0=cell(origin.x), z0=cell(origin.z);
  const x1=cell(origin.x+direction.x*length), z1=cell(origin.z+direction.z*length);
  ray.set(origin,direction);
  for(let x=Math.min(x0,x1);x<=Math.max(x0,x1);x++){
   const column=cells.get(x);
   if(!column)continue;
   for(let z=Math.min(z0,z1);z<=Math.max(z0,z1);z++){
    const list=column.get(z);
    if(!list)continue;
    for(const tri of list){
     if(ray.intersectTriangle(tri.a,tri.b,tri.c,tri.cull,hit)&&
        origin.distanceToSquared(hit)<=length*length)return true;
    }
   }
  }
  return false;
 };
 return height;
}
