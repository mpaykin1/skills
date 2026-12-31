/* Generic discrete phalange composition. Caller supplies authorized local source.
 * No source mesh, anatomical coordinates, material, model or screenshot bundled.
 * The offline BVH receipt establishes evidence; the SHA checks only bind it to exact inputs. */
const finite=a=>a.every(Number.isFinite),assert=(v,m)=>{if(!v)throw Error(m)};
const equalF=(a,b)=>Object.is(a,b);
function bytesLE(a,type){const size=type==='f32'?4:4,b=new Uint8Array(a.length*size),v=new DataView(b.buffer);for(let i=0;i<a.length;i++)type==='f32'?v.setFloat32(i*4,a[i],true):v.setUint32(i*4,a[i],true);return b;}
const digest=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a))).map(x=>x.toString(16).padStart(2,'0')).join('');
const text=a=>new TextEncoder().encode(JSON.stringify(a));
const key=t=>t.join(',');
export async function prepareProtectedPhalanges({rest,indices,weld,protectedWelds,tracks}){
 assert(rest instanceof Float32Array&&rest.length%3===0&&finite(rest),'finite Float32 rest');const n=rest.length/3;
 assert(weld instanceof Uint32Array&&weld.length===n&&indices instanceof Uint32Array&&indices.length%3===0&&indices.every(i=>i<n),'invalid source topology');
 assert(protectedWelds instanceof Uint32Array&&Array.isArray(tracks)&&tracks.length>0,'protected source declarations required');
 let nw=0;for(const x of weld)nw=Math.max(nw,x+1);assert(nw<=n,'weld range');const first=new Int32Array(nw).fill(-1),members=Array.from({length:nw},()=>[]);
 for(let i=0;i<n;i++){const k=weld[i];members[k].push(i);if(first[k]===-1)first[k]=i;else for(let x=0;x<3;x++)assert(equalF(rest[i*3+x],rest[first[k]*3+x]),'nonidentical source weld');}assert(!first.includes(-1),'weld hole');
 const protectedSet=new Set();for(const i of protectedWelds){assert(i<nw&&!protectedSet.has(i),'invalid protected weld');protectedSet.add(i)}
 const owner=new Int32Array(nw).fill(-1),ids=new Set(),cp=[];
 for(const [ti,t] of tracks.entries()){
  assert(typeof t.id==='string'&&t.id.length>0&&!ids.has(t.id),'duplicate track');ids.add(t.id);assert(Number.isSafeInteger(t.phaseCount)&&t.phaseCount>=2&&t.phaseCount<=1024&&t.movingWelds instanceof Uint32Array&&t.movingWelds.length>0,'invalid phase track');const k=t.movingWelds.length;assert(t.samples instanceof Float32Array&&t.samples.length===t.phaseCount*k*3&&finite(t.samples),'invalid sparse samples');
  for(let j=0;j<k;j++){let v=t.movingWelds[j];assert(v<nw&&owner[v]===-1&&!protectedSet.has(v),'track overlaps protected/other source component');owner[v]=ti;for(let a=0;a<3;a++)assert(equalF(t.samples[j*3+a],rest[first[v]*3+a]),'phase-zero source not exact');}
  cp.push({id:t.id,phaseCount:t.phaseCount,movingWelds:t.movingWelds.slice(),samples:t.samples.slice()});
 }
 const restCopy=rest.slice(),weldCopy=weld.slice(),indicesCopy=indices.slice(),proCopy=protectedWelds.slice();
 const sourceDigest=await digest(text({rest:await digest(bytesLE(restCopy,'f32')),weld:await digest(bytesLE(weldCopy,'u32')),indices:await digest(bytesLE(indicesCopy,'u32')),protectedWelds:await digest(bytesLE(proCopy,'u32'))}));
 const trackDigest=await digest(text(await Promise.all(cp.map(async t=>({id:t.id,phaseCount:t.phaseCount,movingWelds:await digest(bytesLE(t.movingWelds,'u32')),samples:await digest(bytesLE(t.samples,'f32'))})))));
 const phaseCounts=cp.map(t=>t.phaseCount);
 const checkTuple=t=>assert(Array.isArray(t)&&t.length===cp.length&&t.every((x,i)=>Number.isSafeInteger(x)&&x>=0&&x<phaseCounts[i]),'uncertified/non-discrete phase tuple');
 function unsafeOfflineCompose(tuple,output=null){checkTuple(tuple);const p=output===null?restCopy.slice():output;assert(p instanceof Float32Array&&p.length===restCopy.length,'invalid destination buffer');if(output!==null)p.set(restCopy);for(let ti=0;ti<cp.length;ti++){const t=cp[ti],base=tuple[ti]*t.movingWelds.length*3;for(let j=0;j<t.movingWelds.length;j++)for(const i of members[t.movingWelds[j]])for(let a=0;a<3;a++)p[i*3+a]=t.samples[base+j*3+a];}return p;}
 // Offline-only exact samples for an actual BVH audit. No runtime approval implied.
 return Object.freeze({sourceDigest,trackDigest,phaseCounts:Object.freeze(phaseCounts.slice()),trackIDs:Object.freeze(cp.map(t=>t.id)),unsafeOfflineCompose,
  validateCertificate(c){assert(c?.schema==='meta-protected-phalange-discrete-v1'&&c.sourceDigest===sourceDigest&&c.trackDigest===trackDigest&&c.state==='CPU_DISCRETE_PASS','certificate source/track mismatch');assert(c.evidence?.engine==='Blender BVHTree'&&c.evidence.actualPairIDs===true&&c.evidence.negativeControl===true,'actual BVH evidence required');assert(Number.isFinite(c.maxStrain)&&c.maxStrain>0&&c.maxStrain<=.071,'invalid or weakened strain limit');assert(Array.isArray(c.tuples)&&c.tuples.length>0,'no certified tuples');const allowed=new Set();for(const v of c.tuples){checkTuple(v.phaseTuple);const k=key(v.phaseTuple);assert(!allowed.has(k),'duplicate phase tuple');assert(v.newPairs===0&&v.protectedExact===true&&v.weldExact===true&&Number.isFinite(v.strain)&&v.strain<=c.maxStrain&&v.strain>=0&&v.newDegenerate===0&&v.faceFlips===0&&Number.isFinite(v.minAreaRatio)&&v.minAreaRatio>=.9&&Number.isFinite(v.maxAreaRatio)&&v.maxAreaRatio<=1.1&&Number.isFinite(v.minNormalCosine)&&v.minNormalCosine>=.9,'unsafe tuple receipt');allowed.add(k);}assert(allowed.has(key(cp.map(()=>0))),'neutral not certified');
   // Whitelist bound to exact input. Cannot infer continuous collision safety or trust an unreviewed receipt.
   return Object.freeze({sourceDigest,trackDigest,phaseCounts:Object.freeze(phaseCounts.slice()),certifiedTupleCount:allowed.size,compose(tuple){checkTuple(tuple);assert(allowed.has(key(tuple)),'phase tuple not CPU-BVH-certified');return unsafeOfflineCompose(tuple);},composeInto(tuple,output){checkTuple(tuple);assert(allowed.has(key(tuple)),'phase tuple not CPU-BVH-certified');return unsafeOfflineCompose(tuple,output);},isCertified(tuple){try{checkTuple(tuple);return allowed.has(key(tuple));}catch{return false}}});
  }
 });
}
