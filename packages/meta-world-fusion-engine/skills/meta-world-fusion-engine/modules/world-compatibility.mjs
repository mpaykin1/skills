// Explicit compatibility negotiation; never mutate original materials or engines.
const styles=new Set(['PBR','ASCII','Voxel','SpriteStacking']);
export function negotiateWorld(a,b,host){
 for(const w of [a,b]){
  if(!w?.id||!w.engine||!styles.has(w.style)||!Number.isFinite(w.unitsPerMeter)||w.unitsPerMeter<=0||!['Y','Z'].includes(w.up)||!['linear','srgb'].includes(w.colorSpace))throw Error('Invalid world manifest');
 }
 const requirements=[...new Set([...(a.features||[]),...(b.features||[])])];
 const missing=requirements.filter(f=>!host.features?.includes(f));
 const sameEngine=a.engine===b.engine&&a.revision===b.revision&&!!a.revision;
 const mode=sameEngine&&host.sharedScene?'shared-scene':host.isolatedLayers?'isolated-layers':null;
 if(!mode||missing.length)throw Error('Incompatible worlds: '+missing.join(','));
 if(a.style!==b.style&&!host.styleBridge)throw Error('Style bridge required');
 return Object.freeze({mode,styleBridge:a.style!==b.style,worlds:[a.id,b.id],preserveMaterials:true});
}
export function canonicalPosition(p,manifest){
 if(!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite)||!Number.isFinite(manifest.unitsPerMeter)||manifest.unitsPerMeter<=0)throw Error('Invalid coordinates');
 const [x,y,z]=p.map(v=>v/manifest.unitsPerMeter);
 if(manifest.up==='Y')return [x,y,z];
 if(manifest.up==='Z')return [x,z,-y];
 throw Error('Unsupported axis');
}
export function nativePosition(p,m){
 if(!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite)||!Number.isFinite(m.unitsPerMeter)||m.unitsPerMeter<=0||!['Y','Z'].includes(m.up))throw Error('Invalid coordinates');
 const [x,y,z]=p;return (m.up==='Z'?[x,-z,y]:p).map(v=>v*m.unitsPerMeter);
}
export function linearRGB(rgb,space){if(!Array.isArray(rgb)||rgb.length!==3||!rgb.every(v=>Number.isFinite(v)&&v>=0)||!['linear','srgb'].includes(space))throw Error('Invalid color');return rgb.map(v=>space==='linear'?v:v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);}
