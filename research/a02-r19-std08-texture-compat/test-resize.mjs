// Run with a separately installed pinned MIT three@0.160.0 package.
import assert from 'node:assert/strict';
const T=await import(process.env.THREE_MODULE_URL||'three');
import {resizeRGBA8DataTexture} from './resize-rgba8-data-texture.mjs';
assert.equal(T.REVISION,'160');
const tex=new T.DataTexture(new Uint8Array(128*128*4),128,128,T.RGBAFormat,T.UnsignedByteType);
tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;tex.colorSpace=T.SRGBColorSpace;tex.needsUpdate=true;
const material=new T.MeshStandardMaterial({map:tex,roughnessMap:tex});const clone=material.clone(),id=tex.uuid,src=tex.source,oldVersion=tex.version;let dispose=0;tex.addEventListener('dispose',()=>dispose++);
const options={sourceTextures:[tex],rgbaFormat:T.RGBAFormat,unsignedByteType:T.UnsignedByteType};const payload=new Uint8Array(768*768*4);
const a=resizeRGBA8DataTexture(tex,payload,768,768,options);assert(a.resized&&dispose===1&&tex.image.data===payload&&tex.source===src&&tex.uuid===id&&tex.version===oldVersion+1&&material.map===tex&&clone.roughnessMap===tex);
const b=resizeRGBA8DataTexture(tex,payload,768,768,options);assert(!b.resized&&dispose===1&&tex.version===oldVersion+2);
const alias=tex.clone();assert(alias.source===src);
let rejected=0;for(const f of [()=>resizeRGBA8DataTexture(tex,payload,768,768,{...options,sourceTextures:[tex,alias]}),()=>resizeRGBA8DataTexture(tex,payload,768,768,{...options,sourceTextures:[]}),()=>resizeRGBA8DataTexture(tex,new Uint8Array(4),768,768,options),()=>resizeRGBA8DataTexture(tex,payload,0,768,options),()=>resizeRGBA8DataTexture(tex,payload,768,768,{...options,rgbaFormat:T.RGBFormat}),()=>resizeRGBA8DataTexture(tex,payload,768,768,{...options,maxTextureSize:NaN})]){assert.throws(f);rejected++}
assert.equal(dispose,1);console.log(JSON.stringify({status:'PASS_REAL_THREE160_SOURCE_LIFECYCLE_ONLY',resizeDisposals:1,sameSizeDisposals:0,materialAliasesExact:true,sourceIdentityExact:true,payloadExact:true,malformedRejected:rejected}));
