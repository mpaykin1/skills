/* Generic synthetic instanced shader fixture; no project data. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),T=require(process.env.META_THREE_MODULE||'three'),A=require('./three-family-prefix-instancing.js');
const shapes=[.5,.8,1.0].map((w,i)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,0,0,-w,.4,.12+i*.03,0,.6,.18+i*.05,w,.4,.05,0,1,.02],3));g.setAttribute('uv',new T.Float32BufferAttribute([.5,0,0,.4,.5,.6,1,.4,.5,1],2));g.setIndex([0,2,1,0,3,2,1,2,4,2,3,4]);g.computeVertexNormals();return g;});
const fam=[2,3,4].map((n,f)=>Array.from({length:n},(_,j)=>{const k=[0,2,5][f]+j;return {identity:k,matrix:new T.Matrix4().compose(new T.Vector3(-.64+(k%3)*.64,-.86+Math.floor(k/3)*.61,0),new T.Quaternion(),new T.Vector3(.23,.31,.20)),color:new T.Color(.55+j*.05,.77-j*.04,.63)}}));
const colors=[[.34,.66,.20],[.68,.33,.22],[.22,.42,.77]],mat=new T.MeshStandardMaterial();const batch=A.create(T,{families:fam,geometries:shapes,baseMaterial:mat,familyColors:colors,maxLocalDisplacement:[0,0,0]});
const colorVarying=T.REVISION==='185'?'vec4':'vec3',colorAssignment=colorVarying==='vec4'?'vec4(instanceColor,1.)':'instanceColor';
const vert=`#version 300 es
precision highp float;
#define attribute in
#define varying out
in vec3 position;in vec3 normal;in vec2 uv;in mat4 instanceMatrix;in vec3 instanceColor;
out vec3 vNorm;out ${colorVarying} vColor;
void main(){
#include <beginnormal_vertex>
#include <begin_vertex>
vNorm=objectNormal;vColor=${colorAssignment};
gl_Position=instanceMatrix*vec4(transformed,1.);
}`;
const frag=`#version 300 es
precision highp float;
#define varying in
#define gl_FragColor outColor
#define USE_COLOR
in vec3 vNorm;in ${colorVarying} vColor;uniform vec3 baseColor;out vec4 outColor;
void main(){vec4 diffuseColor=vec4(baseColor,1.);
#include <color_fragment>
float n=.6+.4*abs(normalize(vNorm).z);gl_FragColor=vec4(diffuseColor.rgb*n,1.);
}`;
const src={vertexShader:vert,fragmentShader:frag,uniforms:{}};
const patch={vertexShader:vert,fragmentShader:frag,uniforms:{}};A.patchFamilyShader(patch,colors.map(x=>new T.Color(...x)));
// Actual Three chunks, standalone minimal program (not full PBR render).
function expand(x){const version=x.match(/^#version 300 es\n/);if(!version){const first=x.indexOf('#version 300 es\n');x='#version 300 es\n'+x.slice(0,first)+x.slice(first+16);} // fix prefix declaration ordering
 return x.replace(/#include <(\w+)>/g,(_,key)=>T.ShaderChunk[key]);}
function fix(x){const marker='#version 300 es\n',i=x.indexOf(marker);let before=x.slice(0,i),after=x.slice(i+marker.length);
 if(before){const p=after.indexOf('in vec3 position'),q=after.indexOf('in vec3 vNorm');const j=p>=0?p:q;after=after.slice(0,j)+before+after.slice(j);}
 return marker+after;}
const attrs=geo=>Object.fromEntries(Object.entries(geo.attributes).map(([k,a])=>[k,{size:a.itemSize,array:Array.from(a.array)}]));
const source=fam.map((arr,f)=>{const mesh=new T.InstancedMesh(shapes[f],mat,arr.length);arr.forEach((q,j)=>{mesh.setMatrixAt(j,q.matrix);mesh.setColorAt(j,q.color);});const x={attrs:attrs(mesh.geometry),index:Array.from(mesh.geometry.index.array),matrix:Array.from(mesh.instanceMatrix.array),color:Array.from(mesh.instanceColor.array),baseColor:colors[f]};mesh.dispose();return x;});
const data={revision:T.REVISION,merged:{attrs:attrs(batch.mesh.geometry),index:Array.from(batch.mesh.geometry.index.array),matrix:Array.from(batch.mesh.instanceMatrix.array),color:Array.from(batch.mesh.instanceColor.array),baseColor:colors[0],familyColors:colors.slice(1)},source,counts:batch.summary.counts,familyCounts:batch.summary.familyCounts,shaders:{baseline:{vertex:expand(vert),fragment:expand(frag)},merged:{vertex:expand(fix(patch.vertexShader)),fragment:expand(fix(patch.fragmentShader))}}};
fs.writeFileSync(path.join(__dirname,'gles-fixture-generated.json'),JSON.stringify(data));batch.dispose();mat.dispose();shapes.forEach(x=>x.dispose());
