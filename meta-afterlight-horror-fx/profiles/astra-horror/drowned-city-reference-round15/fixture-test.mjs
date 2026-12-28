import * as T from '../abyss-recovery/triage/deps/node_modules/three/build/three.module.js';
import {installHangingCableSource} from './hanging-cable-source.mjs';
const V=(x,y,z)=>new T.Vector3(x,y,z),root=new T.Group(),m=new T.MeshStandardMaterial(),tex=new T.Texture(),set={map:tex,roughnessMap:tex,normalMap:tex};
const spanX=12.02,centreX=1.12,baseY=7.85,topY=10.2,toPoint=(a,z,outer=false)=>V(centreX+spanX*.5*Math.cos(a),baseY+(topY-baseY)*Math.sin(a)+(outer?.72:0),z),n=14;
function beam(g,a,b,w,d,name){let dx=b.clone().sub(a),o=new T.Mesh(new T.BoxGeometry(w,dx.length()+.01,d),m);o.name=name;g.add(o);o.position.copy(a).addScaledVector(dx,.5);o.quaternion.setFromUnitVectors(V(0,1,0),dx.normalize());}
for(let bay=0;bay<4;bay++){const z=6.15-bay*6.25+(bay===2?.55:0),g=new T.Group();root.add(g);g.name='riveted steel roof truss '+(bay+1);for(let k=0;k<n;k++){const a=Math.PI*k/n,b=Math.PI*(k+1)/n;beam(g,toPoint(a,z),toPoint(b,z),.30,.30,'lower curved chord');beam(g,toPoint(a,z,true),toPoint(b,z,true),.20,.20,'upper curved chord');beam(g,toPoint(a,z),toPoint(a,z,true),.115,.12,'riveted radial compression web');beam(g,toPoint(a,z),toPoint(b,z,true),.105,.115,'heavy diagonal truss web');}}
const o=installHangingCableSource(T,root,{pipe:m,grille:m},{legacy:{sets:new Map(['roof-iron','rail-fastener','rail-web'].map(k=>[k,set]))},addProp(){},colliders:[]});
console.log(JSON.stringify(o.probe(),null,2));if(o.probe().accepted!==4)process.exitCode=1;
