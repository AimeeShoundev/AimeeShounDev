import * as T from 'three';
import {findSurface} from './find-surface.js';

const areas=new WeakMap();
const tri=new T.Triangle(), tmp=new T.Vector3(), candidate=new T.Vector3();
const hit={point:new T.Vector3()};
function triangle(g,i){
  const idx=g.index.array, p=g.attributes.position;
  tri.a.fromBufferAttribute(p,idx[3*i]);
  tri.b.fromBufferAttribute(p,idx[3*i+1]);
  tri.c.fromBufferAttribute(p,idx[3*i+2]);
  return tri;
}
function distribution(g){
  let cdf=areas.get(g);
  if(!cdf){
    cdf=new Float64Array(g.index.count/3);
    let total=0;
    for(let i=0;i<cdf.length;i++)cdf[i]=total+=triangle(g,i).getArea();
    areas.set(g,cdf);
  }
  return cdf;
}

// The returned normal and point are both local to this surface. A fresh
// world pose then transports every crawler as one with its wall.
export function project(g,point,out,normal,max=.2){
  let face=-1;
  if(g.boundsTree){
    const r=g.boundsTree.closestPointToPoint(point,hit,0,max);
    if(!r)return false;
    face=r.faceIndex;out.copy(r.point);
  }else{
    let best=max*max;
    for(let i=0,n=g.index.count/3;i<n;i++){
      triangle(g,i).closestPointToPoint(point,tmp);
      const dist=tmp.distanceToSquared(point);
      if(dist<best){
        best=dist;face=i;out.copy(tmp);
        if(dist<1e-12)break;
      }
    }
    if(face===-1)return false;
  }
  triangle(g,face).getNormal(normal);
  return normal.lengthSq()>.5;
}
export function sample(obj,s,head){
  const g=obj.geometry, cdf=distribution(g);
  const a=Math.random()*cdf.at(-1);
  let i=0,j=cdf.length-1;
  while(i<j){const m=(i+j)>>1;if(cdf[m]>a)j=m;else i=m+1;}
  triangle(g,i);
  const u=Math.sqrt(Math.random()),v=Math.random();
  s.local.copy(tri.a).multiplyScalar(1-u).addScaledVector(tri.b,u*(1-v)).addScaledVector(tri.c,u*v);
  s.pos.copy(s.local).applyMatrix4(obj.matrixWorld);
  tri.getNormal(s.n);
  s.normal.copy(s.n).transformDirection(obj.matrixWorld);
  if(!obj.userData.isMesh || obj.userData.kind!==2){
    if(tmp.subVectors(head,s.pos).dot(s.normal)<0){s.n.negate();s.normal.negate();}
  }else if(s.normal.y<-.85 && s.pos.y<.17)return false;
  s.surface=obj;
  s.forward.randomDirection().projectOnPlane(s.n).normalize();
  return s.pos.distanceToSquared(head)>.38 && s.pos.y>-.15 && s.forward.lengthSq()>.9;
}

const oldF=new T.Vector3(),localN=new T.Vector3(),nearest=new T.Vector3(),newN=new T.Vector3();
export function rebind(s,surfaces,matching){
  // GraffitiMR keys marks to their XR source and stores local coordinates.
  // If its polygon was rebuilt, keep the contact on that same moving plane.
  if(matching && project(matching.geometry,s.local,nearest,localN,.045)){
    if(localN.dot(s.n)<0)localN.negate();
    if(localN.dot(s.n)>.85){
      s.surface=matching;s.local.copy(nearest);s.n.copy(localN);
      s.forward.projectOnPlane(s.n).normalize();
      return true;
    }
  }
  let best=.16,found=null;
  oldF.copy(s.forward).transformDirection(s.surface.matrixWorld);
  for(const o of surfaces){
    const same=o.userData.source===s.surface.userData.source;
    candidate.copy(s.pos).applyMatrix4(o.userData.inverse);
    if(!project(o.geometry,candidate,nearest,localN,same?.65:best))continue;
    const dot=tmp.copy(localN).transformDirection(o.matrixWorld).dot(s.normal);
    if(Math.abs(dot)<.82)continue;
    const d=candidate.distanceTo(nearest);
    if(same || d<best){
      found=o;best=d;
      s.local.copy(nearest);newN.copy(localN).multiplyScalar(dot<0?-1:1);
      if(same)break;
    }
  }
  if(!found)return false;
  s.n.copy(newN);s.surface=found;
  s.forward.copy(oldF).transformDirection(found.userData.inverse).projectOnPlane(s.n).normalize();
  return true;
}

const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),hits=[];
ray.firstHitOnly=true;
export class Room{
  constructor(){
    this.list=[];this.active=new Set();this.bySource=new Map();this.pools=[];this.floors=[];
  }
  sync(list){
    this.list=list;
    // The scanner has already updated matrixWorld from the current XRFrame.
    // Refresh the inverse even if the set of surface IDs did not change.
    let dirty=list.length!==this.active.size;
    for(const o of list){
      const data=o.userData;
      (data.inverse??=new T.Matrix4()).copy(o.matrixWorld).invert();
      const horizontal=!data.isMesh && Math.abs(o.matrixWorld.elements[5])>.95;
      const height=o.matrixWorld.elements[13];
      const unknown=!data.source.semanticLabel || /^(other|unknown)$/i.test(data.source.semanticLabel);
      const floor=data.kind===1 || (unknown && horizontal && Math.abs(height)<.22);
      const ceiling=horizontal && height>1.8;
      if(!this.active.has(o)||floor!==data.floor||ceiling!==data.ceiling)dirty=true;
      data.floor=floor;data.ceiling=ceiling;
    }
    if(!dirty)return;
    this.active=new Set(list);
    this.bySource=new Map(list.map(o=>[o.userData.source,o]));
    this.floors=list.filter(o=>o.userData.floor);
    const planes=list.filter(o=>!o.userData.isMesh);
    const hasCeiling=planes.some(o=>o.userData.ceiling);
    const picks=list.filter(o=>!o.userData.isMesh || o.userData.kind===2 || !hasCeiling ||
      !this.floors.length || planes.length<4);
    this.pools=[];this.weight=0;
    for(const o of picks){
      const area=distribution(o.geometry).at(-1);
      if(area<.055)continue;
      // Balance walls and floor against detailed furniture and whole-room meshes.
      this.weight+=Math.min(Math.sqrt(area),5);
      this.pools.push([o,this.weight]);
    }
  }
  pick(){
    const a=this.weight*Math.random();
    for(const [obj,total] of this.pools)if(a<=total)return obj;
  }
  range(origin,dir,max){
    ray.set(origin,dir);ray.near=.003;ray.far=max;hits.length=0;
    return findSurface(ray,this.list)?.distance??max;
  }
  floor(pos){
    tmp.set(pos.x,Math.max(pos.y+.18,.5),pos.z);
    ray.set(tmp,down);ray.near=0;ray.far=tmp.y+2;hits.length=0;
    const floor=findSurface(ray,this.floors);
    if(floor)return floor.point.y;
    // A seam at a wall can put a falling body just outside the floor polygon.
    // Extend its measured plane a short way. Ignore table and cabinet tops.
    for(const o of this.floors){
      if(o.userData.isMesh)continue;
      candidate.copy(pos).applyMatrix4(o.userData.inverse);candidate.y=0;
      if(project(o.geometry,candidate,nearest,localN,.35))return nearest.applyMatrix4(o.matrixWorld).y;
    }
    if(!this.floors.length){
      tmp.set(pos.x,.25,pos.z);ray.set(tmp,down);ray.far=.55;hits.length=0;
      for(const r of ray.intersectObjects(this.list,false,hits)){
        if(r.object.userData.kind!==2 && Math.abs(localN.copy(r.face.normal).transformDirection(r.object.matrixWorld).y)>.9)return r.point.y;
      }
    }
    return 0;
  }
}
