// Host-provided geometry descriptors only; no extraction or mutation of source meshes.
const finite3=v=>v?.length===3&&Array.from(v).every(Number.isFinite);
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*t*(10+t*(-15+6*t));};
export function geometryCorrespondence(a,b){
 if(!a||!b||a.protected||b.protected||a.skinned||b.skinned||!a.morphKey||a.morphKey!==b.morphKey||!a.topologyKey||a.topologyKey!==b.topologyKey)return {mode:'mask'};
 const p=a.positions,q=b.positions;
 if(!p||!q||p.length!==q.length||!p.length||p.length%3||!Array.from(p).every(Number.isFinite)||!Array.from(q).every(Number.isFinite))return {mode:'mask'};
 if(a.coordinateSpace!==b.coordinateSpace||!a.coordinateSpace)return {mode:'mask'};
 return {mode:'vertex',source:Float32Array.from(p),target:Float32Array.from(q)};
}
export function sampleGeometry(plan,progress,out){
 if(!Number.isFinite(progress))throw Error('Invalid morph progress');const t=smooth(progress);
 if(plan.mode!=='vertex')return {mode:'mask',sourceWeight:1-t,targetWeight:t};
 if(!out||out.length!==plan.source.length||out===plan.source||out===plan.target)throw Error('Independent reusable output required');
 for(let i=0;i<out.length;i++)out[i]=plan.source[i]+(plan.target[i]-plan.source[i])*t;
 return {mode:'vertex',positions:out,weight:t};
}
export function prepareGeometryPairs(pairs,describe,{maxBytes=8*1024*1024}={}){
 let bytes=0;return pairs.map(pair=>{const a=pair.source&&describe(pair.source),b=pair.target&&describe(pair.target);const cost=(a?.positions?.length||0)*12;const plan=cost<=maxBytes-bytes?geometryCorrespondence(a,b):{mode:'mask'};const output=plan.mode==='vertex'?new Float32Array(plan.source.length):null;if(output)bytes+=cost;return {plan,output};});
}
