const assert=require('node:assert/strict'),crypto=require('node:crypto'),{createWinterInfiniteTerrain}=require('./route-core.js');
const H=(x,z)=>.15*Math.sin(x*.3)*Math.cos(z*.12),N=(x,z)=>{const v=[H(x-.05,z)-H(x+.05,z),.1,H(x,z-.05)-H(x,z+.05)],n=Math.hypot(...v);return v.map(t=>t/n)},C=z=>.4*Math.sin(z*.075);
const config={sourceHeight:H,sourceNormal:N,sourceRoad:C,gateZ:10,left:-22,rightOpen:22,dx:.32};
const digest=a=>crypto.createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex');
const c=createWinterInfiniteTerrain(config);let checks=0,pairs=0,triangles=0,placements=0;function eq(a,b){assert.equal(a,b);checks++}
const q=c.makeChunk(0n);for(let i=0;i<c.cols;i++){const v=[c.xs[i],H(c.xs[i],10),...N(c.xs[i],10)].map(Math.fround);for(let [k,k2] of [[0,0],[1,1],[3,2],[4,3],[5,4]])eq(q.verts[i*8+k],v[k2]);}
for(const n of [0n,1n,63n,64n,10000000000000n,1n<<100n]){
 const a=c.makeChunk(n),b=c.makeChunk(n+1n);eq(digest(a.verts),digest(c.makeChunk(n).verts));eq(a.id,(-n-1n).toString());for(let j=0;j<c.cols;j++){const i=(c.ROWS*c.cols+j)*8,k=j*8;for(let p of [0,1,3,4,5,6])eq(a.verts[i+p],b.verts[k+p]);eq(a.verts[i+7]%1792,b.verts[k+7]%1792);pairs++;}
 for(let i=0;i<a.indices.length;i+=3){let [x,y,z]=[...a.indices.slice(i,i+3)].map(j=>j*8),det=(a.verts[y+2]-a.verts[x+2])*(a.verts[z]-a.verts[x])-(a.verts[y]-a.verts[x])*(a.verts[z+2]-a.verts[x+2]);assert(det>0);triangles++}
}
let t=c.newTraveller();for(let d of [25,5,-5,600,-500,100000,-100000,35]){c.moveTraveller(t,d);assert(c.cache.size<=7);assert(Number.isFinite(c.cameraPoint(t)[1]));placements++;}
assert.throws(()=>c.canonical(0n,Infinity));assert.throws(()=>c.canonical(0n,1e100));assert.throws(()=>c.makeChunk(-1n));assert.throws(()=>createWinterInfiniteTerrain({...config,dx:0}));assert.throws(()=>createWinterInfiniteTerrain({...config,dx:.00001}));
console.log(JSON.stringify({assertions:checks,sharedEdgePairs:pairs,triangles,travelSteps:placements,negativeControls:5,scope:'synthetic CPU only'}));
