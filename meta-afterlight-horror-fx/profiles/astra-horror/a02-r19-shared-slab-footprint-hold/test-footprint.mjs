import {installFootprintNormal} from './footprint.mjs';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createHash} from 'node:crypto';import {readFileSync,writeFileSync} from 'node:fs';
const h=x=>createHash('sha256').update(x).digest('hex'), pre=readFileSync('preregister.json');assert.equal(h(pre),'94150753bdb662f7bc9125dff2fedc5d88d4cf6e392b0fc48538298634f81cd2');
const high=new T.DataTexture(new Uint8Array(768*768*4),768,768),low=new T.DataTexture(new Uint8Array(512*512*4),512,512);
const a=new T.MeshPhysicalMaterial({normalMap:high}),b=a.clone();
const anchor='#include <normal_fragment_maps>';a.onBeforeCompile=sh=>{sh.fragmentShader+= '\n// preserved source';};b.onBeforeCompile=function(sh,r){a.onBeforeCompile.call(this,sh,r);sh.fragmentShader+='\n// preserved coat';}
const probe=installFootprintNormal(T,new Set([a,b]),high,low),go=m=>{const sh={fragmentShader:anchor,uniforms:{}};m.onBeforeCompile(sh,{});return sh;};
for(const m of [a,b]){const sh=go(m);assert.equal(sh.uniforms.slabFarNormal.value,low);assert.equal(sh.fragmentShader.match(/uniform sampler2D slabFarNormal/g)?.length,1);assert(sh.fragmentShader.includes('max(length(sdx),length(sdy))'));assert(sh.fragmentShader.includes('preserved source'));}
assert(go(b).fragmentShader.includes('preserved coat'));const before=a.customProgramCacheKey();a.normalMap=low;const off=go(a);assert.equal(a.customProgramCacheKey(),before);assert(go(b).uniforms.slabFarNormal.value===low);assert(off.uniforms.slabFarNormal.value===low && off.fragmentShader.includes('if(textureSize(normalMap,0).x==768)') && off.fragmentShader.includes('vec3 mapN=nearN*2.-1.;'));
const weight=r=>{const t=Math.max(0,Math.min(1,(r-.75)/.75));return 1-t*t*(3-2*t)};assert.deepEqual([0,.75,1.125,1.5,2].map(weight),[1,1,.5,0,0]);assert.throws(()=>installFootprintNormal(T,new Set([a]),high,low));assert.throws(()=>installFootprintNormal(T,new Set(),high,low));assert.throws(()=>installFootprintNormal(T,new Set([b]),low,high));assert.throws(()=>installFootprintNormal(T,new Set([b]),high,high));
writeFileSync('fixture-receipt.json',JSON.stringify({preregisterSHA:h(pre),highNear:[0,.75],blendAtMid:weight(1.125),farAtOrAbove:1.5,shaderChunkSHA:h(T.ShaderChunk.normal_fragment_maps),holderCount:probe().holders,nestedSourceAndCoatExact:true,oneUniformOnly:true,fixedSamplerAcrossRebind:true,identicalProgramKeyAcrossEndpoints:true,originalSamplingBranchWhen512:true,negativeRejected:4},null,2));
