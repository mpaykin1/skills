from pathlib import Path
p=Path.cwd();s=(p/'viewer.mjs').read_text();a=s.index('const cv=');b=s.index('const gltf=');c=s.index('function resize()')
core=s[:a]+"const scene=new T.Scene();const renderer={capabilities:{getMaxAnisotropy:()=>1}};\n"+s[b:c]
# Export individual static nodes, preserving identical repeated buffers; runtime HTML still merges draws.
core=core.replace('if(geometries.length>1){const merged=mergeGeometries','if(false&&geometries.length>1){const merged=mergeGeometries')
# For degenerate seam pole normals, GLTFExporter in the merged browser route replaces
# zero vectors with body-space +X. Preserve exactly that fallback in unmerged local nodes.
core=core.replace("root.add(group);return {count,key,group,body,neck,head,legs,pr};",'''for(const o of body.children.filter(x=>x.isMesh)){
 const n=o.geometry.attributes.normal,zero=[];for(let i=0;i<n.count;i++)if(n.getX(i)**2+n.getY(i)**2+n.getZ(i)**2<1e-12)zero.push(i);
 if(zero.length){o.updateMatrix();const inv=new T.Matrix3().getNormalMatrix(o.matrix).invert(),local=new T.Vector3(1,0,0).applyMatrix3(inv).normalize(),g=new T.BufferGeometry();for(const [k,a] of Object.entries(o.geometry.attributes))g.setAttribute(k,k==='normal'?a.clone():a);g.setIndex(o.geometry.index);for(const i of zero)g.attributes.normal.setXYZ(i,local.x,local.y,local.z);o.geometry=g;}
 }
 root.add(group);return {count,key,group,body,neck,head,legs,pr};''')

# no extra initial model build? retain one, lazy.
header="""import fs from 'node:fs';import crypto from 'node:crypto';
import {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js';
globalThis.self=globalThis;
const exactTextureSha='d93ae77bac6539a5ef05e93a694200a29d9bc547c72b1dfbfa2da79b7b861010';
globalThis.createImageBitmap=async blob=>{const bytes=Buffer.from(await blob.arrayBuffer());const sha=crypto.createHash('sha256').update(bytes).digest('hex');if(sha!==exactTextureSha)throw Error('source image SHA mismatch: '+sha);return {width:1024,height:1024,bytes,close(){}}};
globalThis.OffscreenCanvas=class{constructor(w,h){this.width=w;this.height=h}getContext(){const o=this;return{translate(){throw Error('unexpected flip')},scale(){throw Error('unexpected scale')},drawImage(image,x,y,w,h){if(x||y||w!==image.width||h!==image.height||!image.bytes)throw Error('unexpected image transform');o.bytes=image.bytes}}}async convertToBlob(opts){if(!this.bytes||opts.type!=='image/jpeg')throw Error('unsupported image output');return new Blob([this.bytes],{type:'image/jpeg'})}};
globalThis.FileReader=class{readAsArrayBuffer(b){b.arrayBuffer().then(v=>{this.result=v;this.onloadend?.()})}readAsDataURL(b){b.arrayBuffer().then(v=>{this.result='data:'+b.type+';base64,'+Buffer.from(v).toString('base64');this.onloadend?.()})}};
"""
# original headers imports need stay before async expression; inject before body open.
core=core.replace("(async()=>{",header+"\n(async()=>{")
end="""
for(const c of [4,6])for(const k of ['base','head','tank','stalker','spined']){
 count=c;variant=k;action='idle';const m=getModel(c,k),nodes=[m.body,m.neck,...m.legs.flatMap(l=>l.bones)];m.group.name='Chitin_'+c+'_'+k;m.body.name='thorax';m.neck.name='head';m.group.userData={source:'ChitinMonster-v1',legCount:c,variant:k,gait:'in-place; drive speed externally',walkSpeed:.22*m.pr.v.speed*m.pr.v.speed/1.22,runSpeed:.32*m.pr.v.speed*m.pr.v.speed/.62,attackContactWindow:[.46*1.24,.56*1.24],attack:'planted foreclaw strike'};
 const clips=[];for(const act of ['idle','walk','run','attack']){action=act;let dur=act==='attack'?1.24:(act==='run'?.62:1.22)/m.pr.v.speed,TIMES=[],data=nodes.map(()=>({p:[],q:[]}));for(let f=0;f<=60;f++){const t=f/60*dur;TIMES.push(t);pose(t);for(let i=0;i<nodes.length;i++){data[i].p.push(...nodes[i].position.toArray());data[i].q.push(...nodes[i].quaternion.toArray())}}const tracks=[];for(let i=0;i<nodes.length;i++)tracks.push(new T.VectorKeyframeTrack(nodes[i].uuid+'.position',TIMES,data[i].p),new T.QuaternionKeyframeTrack(nodes[i].uuid+'.quaternion',TIMES,data[i].q));clips.push(new T.AnimationClip(act,dur,tracks))}
 action='idle';pose(0);m.group.updateMatrixWorld(true);const data=await new GLTFExporter().parseAsync(m.group,{binary:true,animations:clips,trs:true,onlyVisible:false,maxTextureSize:1024});fs.writeFileSync('split/Chitin'+c+'-'+k+'.glb',Buffer.from(data));console.log(c,k,data.byteLength)
}
})().catch(e=>{console.error(e);process.exitCode=1});"""
(p/'node-export.mjs').write_text(core+end)
