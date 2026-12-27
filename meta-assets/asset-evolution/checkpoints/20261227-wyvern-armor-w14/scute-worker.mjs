import{restoreScuteSpec}from'./spec_codec.mjs';
import{decodeScute14}from'./codec.mjs';import{decompress}from'../w8/tools/esbuild-local/node_modules/fzstd/esm/index.mjs';
async function get(url){const r=await fetch(url);if(!r.ok)throw Error('no W14 recipe');return new Uint8Array(await r.arrayBuffer())}
async function dec(url){const b=await get(url);return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())}
self.onmessage=async e=>{try{const t=performance.now(),n=e.data.name;const [old,s,m]=await Promise.all([get('recipes/'+n+'.scuteSpec.zst'),dec('recipes/'+n+'.extras.deflate'),get('recipes/'+n+'.scute14.zst')]);const r=decodeScute14(decompress(m),JSON.parse(new TextDecoder().decode(s)),restoreScuteSpec(decompress(old)));self.postMessage({a:r,ms:performance.now()-t},Object.values(r).map(v=>v.buffer))}catch(err){self.postMessage({error:err.message})}}
