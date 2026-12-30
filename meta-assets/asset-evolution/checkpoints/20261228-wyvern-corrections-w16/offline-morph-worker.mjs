import{decodeMorph16}from'./morph16.mjs';
async function spec(b){return JSON.parse(new TextDecoder().decode(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()))}
self.onmessage=async e=>{try{const t=performance.now(),s=await spec(e.data.spec),arrays=decodeMorph16(new Uint8Array(e.data.map),s,new Uint32Array(e.data.mapping));self.postMessage({arrays,ms:performance.now()-t},arrays.map(x=>x.buffer))}catch(err){self.postMessage({error:err.message})}}
