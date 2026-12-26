// Native scene extraction. Only existing fixed industrial source shells, foundations, terrain/road/snowbank receivers.
function m14sBakeActual(T,S,config){
 const groups=[],receivers=[],meshes=[],meshData=[],triangles=[],receiverTris=[];
 const boxOverlap=(a,b)=>a.max.x>=b[0]&&a.min.x<=b[1]&&a.max.z>=b[2]&&a.min.z<=b[3]&&a.max.y>-.6&&a.min.y<13;
 const region=config.bounds;
 S.updateMatrixWorld(true);
 S.traverse(o=>{if(o.userData.m14qWindows)groups.push(o);if(!o.isMesh||o.isInstancedMesh||!o.geometry?.attributes.position||Array.isArray(o.material))return;
 let tag=o.geometry.attributes.m14bMask?'terrain':o.userData.m14jRoad?'road':o.userData.m14hSnowbank?'bank':null,arch=false,foundation=false;
 for(let q=o;q&&q!==S;q=q.parent){if(q.userData.colMoving||q.userData.dynamic)return;if(q.userData.industryHouse)arch=true;if(q.userData.pickName==='Фундамент, опорные анкеры и снег')foundation=true;}
 if(!tag&&!arch&&!foundation)return;if(o.material.transparent&&!o.material.userData.m14qGlass)return;
 let box=new T.Box3().setFromObject(o);if(!boxOverlap(box,[region[0]-2,region[1]+2,region[2]-2,region[3]+2]))return;
 let id=meshes.length;meshes.push(o);meshData.push({id,tag,arch,foundation,name:o.userData.pickName||o.parent?.userData.pickName||'',ranges:o.userData.m12Ranges?.map(r=>[r.start,r.end,r.name])||[],material:o.material.type});if(tag)receivers.push({mesh:id,tag,name:o.userData.pickName});
 let geo=o.geometry,p=geo.attributes.position,ix=geo.index,world=[];for(let j=0;j<p.count;j++){let v=new T.Vector3().fromBufferAttribute(p,j).applyMatrix4(o.matrixWorld);world.push(v.toArray())}
 let ranges=o.userData.m12Ranges||[],cursor=0,n=(ix?.count??p.count)/3;
 for(let f=0;f<n;f++){while(cursor<ranges.length&&ranges[cursor].end<=f)cursor++;let r=ranges[cursor],name=r&&r.start<=f?r.name:'',kind=tag?'receiver':'opaque',label=name;
 if(name.startsWith('Матовый светящийся сердечник'))kind='emitter';else if(name.startsWith('Прозрачное стекло в утопленной раме')){kind='glass';label=name.split(' ').at(-1)}else if(name.startsWith('Настоящая ткань со складками'))kind='cloth';
 let t=m14sTriangle(...[0,1,2].map(j=>world[ix?ix.getX(f*3+j):f*3+j]),kind,label,id,f);
 if(t.hi[0]<region[0]-2||t.lo[0]>region[1]+2||t.hi[2]<region[2]-2||t.lo[2]>region[3]+2)continue;
 triangles.push(t);if(tag)receiverTris.push(t);
 }
 });
 let sources=[];for(let [i,g] of groups.entries())for(let o of g.children){if(!o.isMesh)continue;for(let r of o.userData.m12Ranges||[]){if(!r.name.startsWith('Матовый светящийся сердечник'))continue;let id=r.name.split(' ').at(-1),c=r.box.getCenter(new T.Vector3()),sz=r.box.getSize(new T.Vector3()),side=Math.sign(c.x),normal=new T.Vector3(side,0,0).transformDirection(o.matrixWorld),tangent=new T.Vector3(0,0,1).transformDirection(o.matrixWorld),p=c.clone();p.x=side>0?r.box.max.x+.002:r.box.min.x-.002;p.applyMatrix4(o.matrixWorld);if(p.x<region[0]+1||p.x>region[1]-1||p.z<region[2]+.2||p.z>region[3]-.2)continue;
 let color=o.material.emissive.toArray(),intensity=o.material.emissiveIntensity;let width=Math.min(sz.z*.28,.045);sources.push({id,i,root:g.parent.userData.pickName,position:p.toArray(),normal:normal.toArray(),tangent:tangent.toArray(),width,color,intensity,strength:config.strength});
 }}
 const receiveBVH=m14sBVH(receiverTris),solidBVH=m14sBVH(triangles),audit={scope:'actual static industrial apertures and three actual ground receiver meshes',sources:[],allSources:sources.length,meshes:meshData.length,receiverMeshes:receivers,occluderTriangles:triangles.length,receiverTriangles:receiverTris.length,actualRays:0,litRays:0,blockedRays:0,clothRays:0,clothTransmittedRays:0,glassRays:0,noPaneRays:0,groundRays:0,misses:0,sourceProbe:[],raysCompared:[],litPixels:0,litReceiverPixels:{terrain:0,road:0,bank:0},peak:0,blockedExamples:[],positiveExamples:[],clothPositiveExamples:[]};
 function ground(x,z,track=true){if(track)audit.groundRays++;let h=m14sHits(receiveBVH,[x,2,z],[0,-1,0],4,true)[0];if(!h){if(track)audit.misses++;return null;}let n=h.t.n.slice();if(n[1]<0)n=n.map(v=>-v);if(n[1]<.25)return null;return{p:[x,2-h.distance,z],n,tag:meshData[h.t.mesh].tag,mesh:h.t.mesh,face:h.t.face}}
 function ray(src,target,track=true,j=0){let pos=src.position.map((v,k)=>v+j*src.width*src.tangent[k]),d=m14sSub(target.p,pos),len=Math.hypot(...d);if(len<.2||len>9||m14sDot(src.normal,d)<=0)return null;let dir=d.map(v=>v/len);
 let hits=m14sHits(solidBVH,pos,dir,len-.012),tr=m14sTransmission(hits,src.id),en=m14sEnergy({...src,position:pos},target.p,target.n,tr.value);
 let ex={source:src.id,origin:pos,dir,max:len-.012,target:target.p,transmission:tr.value,glass:tr.glass,cloth:tr.cloth,blocked:tr.blocked?.id||null,blockMesh:tr.blocked?.mesh??null,energy:en,tag:target.tag};
 if(track){audit.actualRays++;if(en>0)audit.litRays++;if(tr.glass)audit.glassRays++;if(tr.cloth){audit.clothRays++;if(en>0){audit.clothTransmittedRays++;if(audit.clothPositiveExamples.length<12)audit.clothPositiveExamples.push(ex);}}if(tr.blocked)audit.blockedRays++;if(!tr.glass)audit.noPaneRays++;
 if(en>0&&audit.positiveExamples.length<40&&(!audit.positiveExamples.some(x=>x.source===src.id)||audit.positiveExamples.length<12))audit.positiveExamples.push(ex);
 if(tr.blocked&&audit.blockedExamples.length<40&&(!audit.blockedExamples.some(x=>x.source===src.id)||audit.blockedExamples.length<12))audit.blockedExamples.push(ex);
 }
 return{energy:en,transmission:tr.value,ex};
 }
 // Nominate only actual source fixtures with a demonstrated clear outgoing path to ground.
 for(let s of sources){let hits=0,sum=0,blocked=0,cloth=0;for(let i=0;i<9;i++)for(let j=0;j<9;j++){let out=1+i*.72,lat=(j-4)*.65,x=s.position[0]+s.normal[0]*out+s.tangent[0]*lat,z=s.position[2]+s.normal[2]*out+s.tangent[2]*lat;if(x<region[0]||x>region[1]||z<region[2]||z>region[3])continue;let g=ground(x,z,false);if(!g)continue;let q=ray(s,g,false);if(!q)continue;if(q.energy>0){hits++;sum+=q.energy}if(q.ex.blocked)blocked++;if(q.ex.cloth)cloth++}
 audit.sourceProbe.push({id:s.id,i:s.i,hits,sum,blocked,cloth,color:s.color});s.score=sum;
 }
 let selected=[];for(let i=0;i<groups.length;i++){let arr=sources.filter(s=>s.i===i&&s.score>.02).sort((a,b)=>b.score-a.score);if(arr.length)selected.push(arr[0]);if(arr.length>1&&arr[1].score>.5*arr[0].score)selected.push(arr[1]);}
 if(selected.length<4)throw Error('insufficient real transmitting industrial apertures '+JSON.stringify(audit.sourceProbe));
 let W=config.W,H=config.H,rgba=new Uint8Array(W*H*4),heights=new Float32Array(W*H);heights.fill(NaN);
 let ss=Object.fromEntries(selected.map(s=>[s.id,{id:s.id,i:s.i,root:s.root,position:s.position,normal:s.normal,color:s.color,score:s.score,litRays:0,blockedRays:0,clothRays:0,glassRays:0,litPixels:0,maxEnergy:0,peakPoint:null}]));
 let cellx=(region[1]-region[0])/W,cellz=(region[3]-region[2])/H;
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){let x=region[0]+(i+.5)*cellx,z=region[2]+(j+.5)*cellz,candidates=selected.filter(s=>{let dx=x-s.position[0],dz=z-s.position[2];return dx*dx+dz*dz<81&&dx*s.normal[0]+dz*s.normal[2]>.12;});if(!candidates.length)continue;let g=ground(x,z);if(!g)continue;let p=j*W+i;heights[p]=g.p[1];let E=[0,0,0];for(let s of candidates){let e=0;for(let off of [-1,0,1]){let q=ray(s,g,true,off);if(!q)continue;
 if(q.energy>0)ss[s.id].litRays++;if(q.ex.blocked)ss[s.id].blockedRays++;if(q.ex.cloth)ss[s.id].clothRays++;if(q.ex.glass)ss[s.id].glassRays++;e+=q.energy/3;}
 if(e>0){ss[s.id].litPixels++;if(e>ss[s.id].maxEnergy){ss[s.id].maxEnergy=e;ss[s.id].peakPoint=g.p.slice()}for(let k=0;k<3;k++)E[k]+=e*s.color[k];}
 }
 let max=Math.max(...E);if(max<1/510)continue;audit.litPixels++;audit.litReceiverPixels[g.tag]++;audit.peak=Math.max(audit.peak,max);for(let k=0;k<3;k++)rgba[p*4+k]=Math.round(Math.min(1,E[k])*255);rgba[p*4+3]=Math.max(1,Math.min(255,Math.round((g.p[1]+2)/4*255)));
 }
 // Adjacent support heights preserve interpolation at the mask boundary without inventing illumination.
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){let p=j*W+i;if(rgba[p*4+3]||!Number.isFinite(heights[p]))continue;let near=false;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(i+dx<0||i+dx>=W||j+dy<0||j+dy>=H)continue;let q=((j+dy)*W+i+dx)*4;if(rgba[q]||rgba[q+1]||rgba[q+2])near=true;}if(near)rgba[p*4+3]=Math.max(1,Math.min(255,Math.round((heights[p]+2)/4*255)));}
 audit.sources=Object.values(ss);audit.bounds=region;audit.W=W;audit.H=H;audit.cell=[cellx,cellz];audit.rawBytes=rgba.length;
 // Independent Three.js native raycast over EXACT original source meshes, double-sided for physical occlusion.
 function classify(h){let id=meshes.indexOf(h.object),m=meshData[id],name=m.ranges.find(r=>r[0]<=h.faceIndex&&h.faceIndex<r[1])?.[2]||'',kind=m.tag?'receiver':'opaque',label=name;if(name.startsWith('Матовый светящийся сердечник'))kind='emitter';else if(name.startsWith('Прозрачное стекло в утопленной раме')){kind='glass';label=name.split(' ').at(-1)}else if(name.startsWith('Настоящая ткань со складками'))kind='cloth';return{t:{kind,id:label,mesh:id,face:h.faceIndex},distance:h.distance}}
 let examples=[...audit.positiveExamples.slice(0,12),...audit.blockedExamples.slice(0,12),...audit.clothPositiveExamples,...audit.positiveExamples.filter((q,i,a)=>a.findIndex(v=>v.source===q.source)===i),...audit.blockedExamples.filter((q,i,a)=>a.findIndex(v=>v.source===q.source)===i)],saved=new Map(),raycaster=new T.Raycaster();
 try{for(let m of meshes){let mat=m.material;if(!saved.has(mat)){saved.set(mat,mat.side);mat.side=T.DoubleSide;}}
 for(let ex of examples){raycaster.set(new T.Vector3(...ex.origin),new T.Vector3(...ex.dir));raycaster.near=.00001;raycaster.far=ex.max;let h=raycaster.intersectObjects(meshes,false).map(classify),tr=m14sTransmission(h,ex.source);audit.raysCompared.push({source:ex.source,expected:ex.transmission,native:tr.value,actualBlocked:!!tr.blocked,expectedBlocked:ex.blocked!==null,glass:tr.glass,cloth:tr.cloth,match:Math.abs(tr.value-ex.transmission)<1e-9});}
 }finally{for(let [m,side] of saved)m.side=side;}
 if(audit.raysCompared.some(x=>!x.match))throw Error('native independent ray divergence '+JSON.stringify(audit.raysCompared));
 let packed=m14sPackRGBA(rgba),restored=m14sUnpackRGBA(packed.bytes,W*H);if(!rgba.every((v,i)=>v===restored[i]))throw Error('light field exact codec mismatch');audit.runCount=packed.runs.length;audit.packedBytes=packed.bytes.length;audit.roundTripBytes=rgba.length;
 let str='';for(let i=0;i<packed.bytes.length;i+=8192)str+=String.fromCharCode(...packed.bytes.subarray(i,i+8192));
 return{audit,packed:btoa(str)};
}
