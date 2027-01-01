import {preflightEmission} from './source-emission-preflight.mjs';
let checks=0,rejects=0;
for(let w=7;w<32;w+=4)for(let h=3;h<25;h+=5){
 const n=w*h,rgba=new Float32Array(n*4),mask=new Uint8Array(n),emitter=new Uint8Array(n);
 for(let i=0;i<n;i++){rgba[4*i+3]=1;if(i%5===0)mask[i]=1}
 const call=(over={})=>preflightEmission({rgba,mask,emitter,width:w,height:h,...over});
 if(!call().accepted)throw Error('valid footprint rejected');checks++;
 for(let x of [0,1,2,3]){
  rgba[x]=x===3?0:.01;if(call().accepted)throw Error('unsafe color or alpha accepted');rgba[x]=x===3?1:0;checks++;
 }
 emitter[0]=1;if(call().accepted)throw Error('emitter accepted');emitter[0]=0;checks++;
 rgba[1]=NaN;try{call();throw Error('nonfinite accepted')}catch(e){if(e.message==='nonfinite accepted')throw e;rejects++}rgba[1]=0;
 if(call({mask:new Uint8Array(n)}).accepted||!call({mask:new Uint8Array(n),allowEmpty:true}).accepted)throw Error('empty semantics');checks+=2;
 for(let over of [{width:w+1},{rgba:new Float32Array(4)},{mask:new Uint8Array(n).fill(2)}])try{call(over);throw Error('bad accepted')}catch(e){if(e.message==='bad accepted')throw e;rejects++}
}
console.log(JSON.stringify({checks,rejects,scope:'synthetic fail-closed mask math only, no physical occlusion or native acceptance'}));
