import assert from 'node:assert/strict';
const smooth=(a,b,x)=>{const y=Math.max(0,Math.min(1,(x-a)/(b-a)));return y*y*(3-2*y)};
const crest=(h,x,z,s)=>.48*smooth(.0008,.005,h)*smooth(.003,.027,Math.hypot(x,z))*Math.max(0,Math.min(1,s));
let n=0;const check=v=>{assert(v);n++};
for(let a=-30;a<=30;a++)for(let b=0;b<=30;b++)for(let s of [0,.25,.5,1]){
 const h=a*.00025,g=b*.001,v=crest(h,g,0,s);check(Number.isFinite(v)&&v>=0&&v<=.48*s+1e-15);
 if(h<=.0008||g<=.003||s===0)check(v===0);
 check(crest(h,g,0,s)===crest(h,-g,0,s));
 if(a<30)check(crest(h+.00025,g,0,s)>=v-1e-15);
}
console.log(JSON.stringify({checks:n,max:crest(.12,.18,.18,1),flat:crest(.012,0,0,1),trough:crest(-.012,.08,.08,1),dry:crest(.012,.08,.08,0)}));
