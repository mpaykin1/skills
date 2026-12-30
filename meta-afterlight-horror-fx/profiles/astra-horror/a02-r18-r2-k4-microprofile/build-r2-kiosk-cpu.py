"""Build exact R18 source CPU fixture (no render/web). Test-only receiver map access, never production."""
from pathlib import Path
p=Path(__file__).resolve().parent;b=p.parent/'a02-r18-sol-clock-roof-water-r2-cpu'
head=(p/'entry-head.mjs').read_text();tail=(b/'entry-tail.mjs').read_text();sol=(p/'sol-vegetation.mjs').read_text();a='    set, bindReceivers, syncMaterials,\n';assert sol.count(a)==1
# Only test access to clear receiver registrations; sampler, attachment mesh generation, fitting, shaders untouched.
sol=sol.replace('  const sampled = [];','  const sampled = [], qaGrowthMap = [];')
blade="        fitContact(geometry, countContacts, support, .75, size * .55, 'adjustedMossBlades', neighboringSurface);"
root="        fitContact(geometry, countContacts, hit, .74, .07, 'adjustedRoots', neighboringSurface);"
assert sol.count(blade)==sol.count(root)==1
sol=sol.replace(blade,blade+'\n        qaGrowthMap.push({role:"moss",ordinal:parts.moss.length-1,sampleIndex:sampled.length-1});').replace(root,root+'\n        qaGrowthMap.push({role:"stems",ordinal:parts.stems.length-1,sampleIndex:sampled.length-1});')
qaAudit=(p/'sol-collision-audit.mjs').read_text();(p/'sol-collision-audit-test.mjs').write_text(qaAudit.replace('report.examples.length < 32','report.examples.length < 6000'));sol=sol.replace('./sol-collision-audit.mjs','./sol-collision-audit-test.mjs');(p/'sol-vegetation-test.mjs').write_text(sol.replace(a,a+"    __qaGrowthMap(){return qaGrowthMap;},\n"))
head=head.replace('"./sol-vegetation.mjs"','"./sol-vegetation-test.mjs"');assert 'sol-vegetation-test.mjs' in head
s=head+'\n'+(b/'art-kit.source.js').read_text()+"""
import fs from 'node:fs';import crypto from 'node:crypto';import assert from 'node:assert/strict';
globalThis.window=globalThis;globalThis.location={search:''};globalThis.innerWidth=844;globalThis.innerHeight=490;globalThis.document={createElement(){return {width:0,height:0,getContext(){return new Proxy({createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}}},{get(a,k){return k in a?a[k]:(()=>{})}})}}}};
const timeUniform={value:0},root=new T.Group(),scene=new T.Scene(),V=(x,y,z)=>new T.Vector3(x,y,z);scene.fog=new T.FogExp2(0x263745,.013);scene.add(root);root.name='Original rain-flooded arcaded tram terminal';let surf=[],colliders=[],motionObjects=[],pickRoots=[],cityBatchMeta=new WeakMap(),staticBatch={before:0,after:0,groups:0};const componentRoots=new Set(),state={},art=METAWorldKit.library(),camera=new T.PerspectiveCamera(57,844/490,.06,160);let water=null;
"""
s+=tail[tail.index('function caustic('):tail.index('function kelp(')]
s+=tail[tail.index('function mergeStaticRoot('):tail.index('function cityOwner(')]
s+='\nconst N=512;\n'+tail[tail.index('const N=window.DETAIL_SIZE'):tail.index(' const sampleRoot=new T.Group()')].replace('const N=window.DETAIL_SIZE||512,materials={},replacements={};','const materials={},replacements={};')
s+=tail[tail.index(' const referenceBounceCamera='):tail.index(' water=createFloodWater(')]
s+="\nconsole.log('actual prebatch R18 source',JSON.stringify(guardK4WetSource(wetBounce.receipt)));\nwater=new T.Group();water.position.y=.225;water.userData.waterState={waveEnvelopeM:.01651};\n"
s+=tail[tail.index(' const sol=installSolVegetation('):tail.index(' motionObjects.push(sol);')]
s+=tail[tail.index(' const fogSource=installHeightDepthFog('):tail.index(' state.weatherIntegration=')]
s+=(p/'r2-kiosk-source-tail.mjs').read_text();(p/'r2-kiosk-cpu.mjs').write_text(s)
