// Source-preserving viewer presentation. Camera fit uses all normalized AABB
// corners and the actual render canvas aspect, not a fixed landscape distance.
import * as T from 'three';
export const DEFAULT_VIEW=[.6,.22,1];
export const VIEWS=[
 ['hero',.6,.22,1],['north',0,.25,1],['east',Math.PI/2,.25,1],
 ['south',Math.PI,.25,1],['west',-Math.PI/2,.25,1],
 ['roof',.82,.67,1.12],['closeA',.6,.15,.57],['closeB',2.4,.29,.57],
 ['far',-1.2,.28,1.42]
];
export function placeSource(holder,gl){
 holder.clear();holder.scale.setScalar(1);holder.position.set(0,0,0);holder.add(gl.scene);holder.updateMatrixWorld(true);
 const box=new T.Box3().setFromObject(gl.scene,true),c=box.getCenter(new T.Vector3()),sz=box.getSize(new T.Vector3());
 const s=2.25/Math.max(sz.x,sz.y,sz.z);if(!Number.isFinite(s)||s<=0)throw Error('source bounds');
 holder.scale.setScalar(s);holder.position.copy(c).multiplyScalar(-s);holder.updateMatrixWorld(true);
 return {sourceMin:box.min.toArray(),sourceMax:box.max.toArray(),displayScale:s,half:sz.multiplyScalar(s/2).toArray()};
}
export function fitCamera(cam,half,yaw,pitch,zoom){
 const dir=new T.Vector3(Math.cos(pitch)*Math.sin(yaw),Math.sin(pitch),Math.cos(pitch)*Math.cos(yaw)),right=new T.Vector3().crossVectors(new T.Vector3(0,1,0),dir).normalize(),up=new T.Vector3().crossVectors(dir,right);
 const ty=Math.tan(T.MathUtils.degToRad(cam.fov/2))*.86,tx=ty*cam.aspect;
 let distance=0;for(const x of [-half[0],half[0]])for(const y of [-half[1],half[1]])for(const z of [-half[2],half[2]]){
  const p=new T.Vector3(x,y,z);distance=Math.max(distance,p.dot(dir)+Math.max(Math.abs(p.dot(right))/tx,Math.abs(p.dot(up))/ty));
 }
 distance=Math.max(.8,distance)*zoom;cam.position.copy(dir).multiplyScalar(distance);cam.lookAt(0,0,0);cam.updateMatrixWorld(true);cam.updateProjectionMatrix();return distance;
}
