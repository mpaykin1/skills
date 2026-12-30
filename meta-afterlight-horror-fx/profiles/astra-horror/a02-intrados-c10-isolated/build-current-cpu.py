from pathlib import Path as P
import re,json,hashlib
q=P.cwd().parent/'a02-r18-water-r2-kiosk-k4-microprofile';p=P.cwd()
H=lambda n:hashlib.sha256(n.read_bytes()).hexdigest()
head=(q/'entry-head.mjs').read_text();tail=(q/'entry-tail.mjs').read_text()
sourcefiles={'entry-head.mjs':H(q/'entry-head.mjs'),'entry-tail.mjs':H(q/'entry-tail.mjs'),'art-kit.source.js':H(q/'art-kit.source.js'),'architecture-reference.mjs':H(q/'architecture-reference.mjs'),'arcade-masonry-layer.mjs':H(q/'arcade-masonry-layer.mjs'),'roof-rain.mjs':H(q/'roof-rain.mjs'),'water-optics.mjs':H(q/'water-optics.mjs'),'wholeCombinedCompact':H(q/'Drowned-City-Surface-Forge-compact.html')}
# Test-only full physical particle list; no production change. Excludes internal triangle IDs from comparison,
# includes actual source owner ID and physically computed stop/normal/time/phase. Production remains byte exact.
rain=(q/'roof-rain.mjs').read_text()
old='return{update,probe,setEnabled';new='return{update,probe,allContacts(){return qaExactPhysicalPaths;},setEnabled'
rel='for(let ix of indexes){ix.grid.clear();';snapshot='const qaExactPhysicalPaths=[...drops,...drips].map(d=>({x:d.x,z:d.z,j:d.j,stop:d.stop,top:d.top,contact:d.contact,object:d.object<0?null:[d.object,objects[d.object]?.name],roof:d.roof,speed:d.speed,len:d.len,phase:d.phase,cycle:d.cycle,anchor:d.anchor,panePoint:d.panePoint}));\n';assert rain.count(rel)==1;rain=rain.replace(rel,snapshot+rel)
assert rain.count(old)==1;(p/'roof-rain-test-only.mjs').write_text(rain.replace(old,new));head=head.replace("'./roof-rain.mjs'","'./roof-rain-test-only.mjs'")
stub="""
import fs from 'node:fs';import crypto from 'node:crypto';
import {installIntradosDepthSource} from './intrados-depth-source.mjs';
import {auditIntrados} from './audit-intrados-module.mjs';
globalThis.window=globalThis;globalThis.location={search:''};globalThis.innerWidth=844;globalThis.innerHeight=490;globalThis.document={createElement(){return {width:0,height:0,getContext(){return new Proxy({createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}}},{get(a,k){return k in a?a[k]:(()=>{})}})}}}};
const timeUniform={value:0},root=new T.Group(),scene=new T.Scene(),V=(x,y,z)=>new T.Vector3(x,y,z);scene.fog=new T.FogExp2(0x263745,.013);scene.add(root);root.name='Original rain-flooded arcaded tram terminal';let surf=[],colliders=[],motionObjects=[],pickRoots=[],cityBatchMeta=new WeakMap(),staticBatch={before:0,after:0,groups:0};const componentRoots=new Set(),state={},art=METAWorldKit.library(),camera=new T.PerspectiveCamera(57,844/490,.06,160);let water=null;
"""
s=head+'\n'+(q/'art-kit.source.js').read_text()+stub
s+=tail[tail.index('function caustic('):tail.index('function kelp(')]
s+=tail[tail.index('function collision('):tail.index('function mergeStaticRoot(')]
s+=tail[tail.index('function mergeStaticRoot('):tail.index('function cityOwner(')]
s+=tail[tail.index('function sampleRoute('):tail.index('function pickRoot(')]
s+=tail[tail.index('const N=window.DETAIL_SIZE'):tail.index(' const sampleRoot=new T.Group()')]
s+='\n'+tail[tail.index(' const referenceBounceCamera='):tail.index('const wetBounce=createWetBounce(')]
s+='\n'+(p/'current-cpu-tail.part').read_text()
(p/'test-current-combined.mjs').write_text(s);(p/'base-source-receipt.json').write_text(json.dumps(sourcefiles,indent=2))
