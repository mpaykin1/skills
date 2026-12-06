import * as T from 'three';
import {Brush,Evaluator,SUBTRACTION} from 'three-bvh-csg';
import {MeshBVH} from 'three-mesh-bvh';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const dir=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
const outer=new T.Shape();outer.moveTo(-.71,0);outer.lineTo(.71,0);outer.lineTo(.71,.18);outer.lineTo(.46,.29);outer.lineTo(.39,.66);outer.lineTo(.63,.92);
for(let j=0;j<=72;j++){let a=-Math.PI/3+j/72*Math.PI*5/3,r=1.07+.035*Math.cos(12*a)+.016*Math.cos(24*a);outer.lineTo(r*Math.cos(a),1.92+r*Math.sin(a));}
outer.lineTo(-.63,.92);outer.lineTo(-.39,.66);outer.lineTo(-.46,.29);outer.lineTo(-.71,.18);outer.closePath();
const stone=new T.ExtrudeGeometry(outer,{depth:.36,bevelEnabled:true,bevelThickness:.045,bevelSize:.045,bevelSegments:2,steps:1,curveSegments:16});stone.translate(0,0,-.18);
function punch(shape){const g=new T.ExtrudeGeometry(shape,{depth:1.2,bevelEnabled:false,curveSegments:14});g.translate(0,0,-.6);return g;}
const cutters=[],centers=[];
const center=new T.Shape();center.absarc(0,1.92,.20,0,Math.PI*2,false);cutters.push(punch(center));centers.push([0,1.92]);
for(let k=0;k<6;k++){
 const a=k*Math.PI/3+Math.PI/6,rr=.61,x=rr*Math.cos(a),y=1.92+rr*Math.sin(a),shape=new T.Shape();
 for(let j=0;j<=32;j++){const t=j*Math.PI*2/32,u=.27*Math.cos(t),v=.145*Math.sin(t)*(0.65+.35*Math.abs(Math.sin(t))),px=x+u*Math.cos(a)-v*Math.sin(a),py=y+u*Math.sin(a)+v*Math.cos(a);if(j===0)shape.moveTo(px,py);else shape.lineTo(px,py);}
 shape.closePath();cutters.push(punch(shape));centers.push([x,y]);
}
const merged=mergeGeometries(cutters);if(!merged)throw Error('cutters merge');
const A=new Brush(stone),B=new Brush(merged);A.updateMatrixWorld(true);B.updateMatrixWorld(true);
const evaluator=new Evaluator();evaluator.attributes=['position','normal'];evaluator.useGroups=false;
const result=evaluator.evaluate(A,B,SUBTRACTION),g=result.geometry;
const raw=g.attributes.position,normal=g.attributes.normal,index=g.index,range=g.drawRange;
const limit=Math.min(index?index.count:raw.count,range.count),start=range.start||0;
const verts=new Float32Array((limit-start)*3),norms=new Float32Array(verts.length);
for(let k=start;k<limit;k++){let i=index?index.getX(k):k,j=(k-start)*3;verts.set([raw.getX(i),raw.getY(i),raw.getZ(i)],j);norms.set([normal.getX(i),normal.getY(i),normal.getZ(i)],j);}
const clean=new T.BufferGeometry();clean.setAttribute('position',new T.BufferAttribute(verts,3));clean.setAttribute('normal',new T.BufferAttribute(norms,3));
const bvh=new MeshBVH(clean);function hit(x,y){return bvh.raycastFirst(new T.Ray(new T.Vector3(x,y,2),new T.Vector3(0,0,-1)),T.DoubleSide);}
if(centers.some(([x,y])=>hit(x,y))||!hit(0,.15)||!hit(.91,1.92))throw Error('CSG aperture or solid failed');
const asset={positions:Buffer.from(verts.buffer).toString('base64'),normals:Buffer.from(norms.buffer).toString('base64'),triangles:verts.length/9,apertures:centers};
writeFileSync(path.join(dir,'assets/rose-window.csg.json'),JSON.stringify(asset));
console.log('CSG_READY',asset.triangles,'openings',centers.length);
