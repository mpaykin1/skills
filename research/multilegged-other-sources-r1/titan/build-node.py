from pathlib import Path
p=Path.cwd();s=(p/'viewer.mjs').read_text();a=s.index('const cv=');b=s.index('const gltf=');c=s.index('function resize()')
core=s[:a]+"const scene=new T.Scene();const renderer={capabilities:{getMaxAnisotropy:()=>1}};\n"+s[b:c]
core=core.replace('if(geometries.length>1){const merged=mergeGeometries','if(false&&geometries.length>1){const merged=mergeGeometries')
header="""import fs from 'node:fs';import crypto from 'node:crypto';import {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js';
globalThis.self=globalThis;
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');const imageHashes=new Set(['4afb7e9f775519c8efb2182e0ef522a69b4b629cd37c0c8f7ab9f6f221ee207d','e4147e6d6875b6aca0efc2c8e19d88bb47bdf05668cf759c63c606028b866751','1af5f570c75424ff91374829fce041aae7ea9be5e4ccfd50dd6d5b2df3adaa37']);
globalThis.createImageBitmap=async blob=>{const bytes=Buffer.from(await blob.arrayBuffer());if(!imageHashes.has(sha(bytes)))throw Error('source image SHA mismatch: '+sha(bytes));return {width:512,height:512,bytes,close(){}}};
globalThis.OffscreenCanvas=class{constructor(w,h){this.width=w;this.height=h}getContext(){const o=this;return{translate(){throw Error('unexpected flip')},scale(){throw Error('unexpected scale')},drawImage(image,x,y,w,h){if(x||y||w!==image.width||h!==image.height||!image.bytes)throw Error('unexpected image transform');o.bytes=image.bytes}}}async convertToBlob(opts){if(!this.bytes||opts.type!=='image/jpeg')throw Error('unsupported image output '+opts.type);return new Blob([this.bytes],{type:'image/jpeg'})}};
globalThis.FileReader=class{readAsArrayBuffer(b){b.arrayBuffer().then(v=>{this.result=v;this.onloadend?.()})}readAsDataURL(b){b.arrayBuffer().then(v=>{this.result='data:'+b.type+';base64,'+Buffer.from(v).toString('base64');this.onloadend?.()})}};
"""
core=core.replace("(async()=>{",header+"\n(async()=>{")
end="""
const out=[];fs.writeFileSync('region-receipt.json',JSON.stringify(report,null,2));
for(const c of [4,6])for(const k of ['base','siege','scout']){
 count=c;variant=k;action='idle';const m=getModel(c,k),nodes=[m.body,m.neck,...m.legs.flatMap(l=>l.bones)];m.group.name='Titan_'+c+'_'+k;m.body.name='foundry_hull';m.neck.name='head';m.group.userData={source:'Industrial-Titan-original',legCount:c,variant:k,gait:'in-place; drive speed externally',walkSpeed:.16*m.pr.v.speed*m.pr.v.speed/1.48,runSpeed:.225*m.pr.v.speed*m.pr.v.speed/.77,attackContactWindow:[.48*1.48,.58*1.48],attack:'planted armored boot stomp'};
 const clips=[];let audits=[];for(const act of ['idle','walk','run','attack']){
  action=act;let dur=act==='attack'?1.48:(act==='run'?.77:1.48)/m.pr.v.speed,TIMES=[],data=nodes.map(()=>({p:[],q:[]}));let minSupport=c,minY=Infinity,maxStanceFloor=-Infinity,minStanceFloor=Infinity,maxSwingFloor=-Infinity,penetrations=0,checks=0,maxOverlapPairs=0,clearance=Infinity;
  for(let f=0;f<=60;f++){const t=f/60*dur;TIMES.push(t);const stats=pose(t);for(let i=0;i<nodes.length;i++){data[i].p.push(...nodes[i].position.toArray());data[i].q.push(...nodes[i].quaternion.toArray())}minSupport=Math.min(minSupport,stats.filter(s=>s.stance).length);
   if(f%4===0){m.group.updateMatrixWorld(true);const boxes=[];for(let q=0;q<m.legs.length;q++){const l=m.legs[q],pa=l.sk.geometry.attributes.position;let mn=Infinity,box=new T.Box3();for(let j=0;j<pa.count;j++){const p=V(pa.getX(j),pa.getY(j),pa.getZ(j));l.sk.applyBoneTransform(j,p);mn=Math.min(mn,p.y);if(pa.getY(j)/l.sy<.07)box.expandByPoint(p)}minY=Math.min(minY,mn);checks++;if(mn<-.003)penetrations++;if(stats[q].stance){maxStanceFloor=Math.max(maxStanceFloor,mn);minStanceFloor=Math.min(minStanceFloor,mn)}else maxSwingFloor=Math.max(maxSwingFloor,mn);boxes.push(box)}
    let overlaps=0;for(let a=0;a<boxes.length;a++)for(let b=a+1;b<boxes.length;b++){if(boxes[a].intersectsBox(boxes[b]))overlaps++;let p=boxes[b].getCenter(new T.Vector3());clearance=Math.min(clearance,boxes[a].distanceToPoint(p));}maxOverlapPairs=Math.max(maxOverlapPairs,overlaps);}
  }
  const tracks=[];for(let i=0;i<nodes.length;i++)tracks.push(new T.VectorKeyframeTrack(nodes[i].uuid+'.position',TIMES,data[i].p),new T.QuaternionKeyframeTrack(nodes[i].uuid+'.quaternion',TIMES,data[i].q));clips.push(new T.AnimationClip(act,dur,tracks));audits.push({act,duration:dur,poseSamples:61,meshContactChecks:checks,minSupport,minY,maxStanceFloor,minStanceFloor,maxSwingFloor:Number.isFinite(maxSwingFloor)?maxSwingFloor:null,penetrations,maxBootAABBOverlapPairs:maxOverlapPairs,minBootCenterBoxDistance:clearance});
 }
 action='idle';pose(0);m.group.updateMatrixWorld(true);
 const data=await new GLTFExporter().parseAsync(m.group,{binary:true,animations:clips,trs:true,onlyVisible:false,maxTextureSize:512});const bytes=Buffer.from(data);fs.writeFileSync('glb/Titan'+c+'-'+k+'.glb',bytes);out.push({count:c,key:k,bytes:bytes.length,sha:sha(bytes),audits});fs.writeFileSync('export-receipt.json',JSON.stringify(out,null,2));console.log(c,k,bytes.length,JSON.stringify(audits));
}
})().catch(e=>{console.error(e);process.exitCode=1});"""
(p/'node-export.mjs').write_text(core+end)
