import{decodeEyes}from'./codec.mjs';
async function spec(b){return JSON.parse(new TextDecoder().decode(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()))}
self.onmessage=async e=>{try{const t=performance.now(),out={};for(let i=0;i<2;i++)out[['Iris','Cornea'][i]]=decodeEyes(new Uint8Array(e.data.maps[i]),await spec(e.data.specs[i]));self.postMessage({a:out,ms:performance.now()-t},Object.values(out).flatMap(x=>Object.values(x).map(v=>v.buffer)))}catch(err){self.postMessage({error:err.message})}}
