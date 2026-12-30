import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';import crypto from 'node:crypto';
const ctx=vm.createContext({window:{},Uint8Array,Uint16Array,Uint32Array,Int16Array,Int32Array,Float32Array,Float64Array,BigInt,DataView,ArrayBuffer,Math,Error,Set,Map,Number});
vm.runInContext(fs.readFileSync('bootstrap-w33.raw','utf8'),ctx);
const fz=ctx.window.W20decompress,recipe=fz(new Uint8Array(fs.readFileSync('vessel-recipe-w33.zst')));assert(Buffer.from(recipe).equals(fs.readFileSync('vessel-recipe-w33.raw')));
const restored=ctx.window.W33restoreVessels(recipe),wv=fz(restored),orig=fz(new Uint8Array(fs.readFileSync('seg-1-vessels.bin')));assert(Buffer.from(wv).equals(Buffer.from(orig))&&Buffer.from(wv).equals(fs.readFileSync('seg-1-vessels.bin.raw')));
// Actual prior runtime vessel decoder, unchanged source bytes.
const source=fs.readFileSync('runtime.js','utf8'),start=source.indexOf('function wc('),end=source.indexOf('function ru(',start);
vm.runInContext(source.slice(start,end)+';window.originalDecode=wc;',ctx);
const oldRecords=ctx.window.originalDecode(orig),newRecords=ctx.window.originalDecode(wv);assert(Buffer.from(newRecords).equals(Buffer.from(oldRecords))&&Buffer.from(newRecords).equals(fs.readFileSync('vessels-original-records.bin')));
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const result={actualOriginalBootstrapDecoder:true,actualOriginalRuntimeVesselDecoder:true,restoredWV19Bytes:wv.length,restoredWV19SHA:sha(wv),restoredVesselBytes:newRecords.length,restoredVesselSHA:sha(newRecords),sameOriginalMaterialInput:true,rawZstdBytes:restored.length,actualProof:ctx.window.__w33VesselProof};
fs.writeFileSync('w33-bootstrap-exact-receipt.json',JSON.stringify(result,null,2));console.log(result)
