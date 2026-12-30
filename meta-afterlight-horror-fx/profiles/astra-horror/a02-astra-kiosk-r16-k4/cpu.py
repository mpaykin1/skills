from pathlib import Path
p=Path(__file__).resolve().parent;b=p.parent/'drowned-city-reference-round16';head=(b/'entry-head.mjs').read_text();tail=(b/'entry-tail.mjs').read_text()
s=head+"\n"+(b/'art-kit.source.js').read_text()+"""
import fs from 'node:fs';import crypto from 'node:crypto';import {createKioskStudy} from './kiosk-study.mjs';
globalThis.window=globalThis;globalThis.location={search:''};globalThis.document={createElement(){return {width:0,height:0,getContext(){return new Proxy({createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}}},{get(a,k){return k in a?a[k]:(()=>{})}})}}}};
const timeUniform={value:0},root=new T.Group(),scene=new T.Scene();scene.add(root);const state={},surf=[],colliders=[],motionObjects=[],pickRoots=[],componentRoots=new Set(),V=(x,y,z)=>new T.Vector3(x,y,z),art=METAWorldKit.library();let water=null;
"""
s+=tail[tail.index('function caustic('):tail.index('function kelp(')]
s+='\nconst N=512;\n'+tail[tail.index('const N=window.DETAIL_SIZE'):tail.index(' const sampleRoot=new T.Group()')].replace('const N=window.DETAIL_SIZE||512,materials={},replacements={};','const materials={},replacements={};')
s+=tail[tail.index(' const referenceBounceCamera='):tail.index(' const weathered=')].split('window.semanticSource')[0]
s+=(p/'cpu-proof-tail.mjs').read_text();(p/'cpu-scene.mjs').write_text(s)
