import {generateMaterial} from './replay-q16.mjs';
let inputs;
async function getInputs(){if(!inputs){const [r,b]=await Promise.all([fetch(new URL('recipes.json',import.meta.url)),fetch(new URL('vessels.q16.deflate',import.meta.url))]);if(!r.ok||!b.ok)throw Error('recipe unavailable');const seg=new Uint8Array(await new Response(b.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());inputs=[await r.json(),seg]}return inputs}
self.onmessage=async e=>{try{const [r,s]=await getInputs();const i=e.data.index,start=performance.now(),t=generateMaterial(i,r,s);self.postMessage({index:i,...t,ms:performance.now()-start},[t.albedo.buffer,t.normal.buffer,t.rough.buffer]);}catch(err){self.postMessage({error:err.message,index:e.data.index})}}
