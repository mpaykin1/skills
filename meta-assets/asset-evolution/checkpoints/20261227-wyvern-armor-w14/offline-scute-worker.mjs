import{restoreScuteSpec}from'./spec_codec.mjs';
import{decodeScute14}from'./codec.mjs';
async function dec(b){return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())}
self.onmessage=async e=>{try{const t=performance.now();const [old,s]=[restoreScuteSpec(new Uint8Array(e.data.spec)),await dec(e.data.extra)];const r=decodeScute14(new Uint8Array(e.data.map),JSON.parse(new TextDecoder().decode(s)),old);self.postMessage({a:r,ms:performance.now()-t},Object.values(r).map(v=>v.buffer))}catch(err){self.postMessage({error:err.message})}}
