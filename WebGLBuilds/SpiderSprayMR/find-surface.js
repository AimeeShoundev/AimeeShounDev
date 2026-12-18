// Exact hit selection from GraffitiMR_WebXR/paint.js.
export function findSurface(raycaster,surfaces) {
  raycaster.firstHitOnly=true;
  const hits=raycaster.intersectObjects(surfaces,false);
  let hit=hits.find(h=>h.object.visible && h.object.userData.paintable && h.face);
  if(!hit) return null;
  // A global scene mesh and a labelled wall can overlap. Prefer the planar
  // solution only if both surfaces agree to within three centimetres.
  if(hit.object.userData.isMesh) {
    const plane=hits.find(h=>h.object.visible && h.object.userData.paintable && !h.object.userData.isMesh &&
      h.face && h.distance<=hit.distance+.03);
    if(plane) hit=plane;
  }
  const n=hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
  if(n.dot(raycaster.ray.direction)>0) n.negate();
  return {object:hit.object,point:hit.point,normal:n,distance:hit.distance};
}
