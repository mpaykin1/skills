import assert from 'node:assert/strict';
import {rotationCoverageCertificate,shaderCoverageF32} from './rotation-coverage.mjs';
// Separate simple no-roll synthetic perspective fixture; owner source points not included.
const I=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
const mul=(a,b)=>{let c=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)c[i*4+j]+=a[k*4+j]*b[i*4+k];return c};
function inv(a){let z=Array.from({length:4},(_,i)=>Array.from({length:8},(_,j)=>j<4?a[j*4+i]:+(i===j-4)));for(let i=0;i<4;i++){let pivot=z.map((r,k)=>k>=i?Math.abs(r[i]):-1).reduce((j,x,k,v)=>x>v[j]?k:j,i);[z[i],z[pivot]]=[z[pivot],z[i]];let d=z[i][i];z[i]=z[i].map(v=>v/d);for(let j=0;j<4;j++)if(j!==i){let k=z[j][i];z[j]=z[j].map((v,l)=>v-k*z[i][l]);}}return new Float32Array(Array.from({length:16},(_,i)=>z[i%4][4+(i>>2)]))}
function cam(w,h,deg,overscan){const a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a),view=I(),p=new Float32Array([1.3*h/w,0,0,0,0,1.3,0,0,0,0,-1.0005,-1,0,0,-.20005,0]);view[0]=c;view[8]=s;view[2]=-s;view[10]=c;p[0]/=overscan;p[5]/=overscan;const vp=mul(p,view);return{eye:[0,0,0],projection:p,view,vp,inverseVP:inv(vp)};}
let cases=0,pixels=0,rejected=0;
for(const [w,h]of [[128,72],[72,128]])for(const [deg,over]of [[0,1.12],[2,1.12],[-2,1.12],[4,1],[-4,1],[4,1.04]]){
 const old=cam(w,h,deg,over),camera=cam(w,h,0,1),q=rotationCoverageCertificate({old,camera,width:w,height:h,overscan:over,angleDeg:Math.abs(deg)});
 assert.ok(q.eligible);assert.equal(q.positiveBypass,false);let holes=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){holes+=Number(!shaderCoverageF32(old,camera,w,h,x,y).inside);pixels++;}
 if(q.earlyReject){assert.ok(holes);rejected++;}cases++;
}
const c=cam(128,72,0,1),o=cam(128,72,2,1.12),base={old:o,camera:c,width:128,height:72,overscan:1.12,angleDeg:2};
let negatives=0;for(const v of [{camera:{...c,eye:[1e-9,0,0]}},{old:{...o,view:null}},{highpBits:16},{overscan:1.04},{old:cam(128,72,9,1.12)}]){const q=rotationCoverageCertificate({...base,...v});assert.ok(!q.eligible&&!q.earlyReject&&!q.positiveBypass);negatives++;}
console.log(JSON.stringify({fixtureCases:cases,exhaustivePixels:pixels,earlyRejectCases:rejected,negativeCases:negatives,positiveBypass:false}));
