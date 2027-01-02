// Small independent bounded circuits. Compute once per frame and reuse the very same
// Float32 factors in tube emission and the source-owned light uniforms.
export function createCircuit(ids,patterns,offsets) {
 if(!Array.isArray(ids)||ids.length<1||ids.length>8||new Set(ids).size!==ids.length||ids.some(n=>!Number.isInteger(n))||patterns.length!==ids.length||offsets.length!==ids.length||patterns.some(p=>p.length<2||p.length>64||p.some(x=>!Number.isFinite(x)||x<0||x>1))||offsets.some(x=>!Number.isFinite(x)))throw Error("invalid circuits");
 ids=ids.slice();patterns=patterns.map(p=>p.slice());offsets=offsets.slice();
 const values=new Float32Array(8);let enabled=true,previous=NaN,valid=false;
 function at(t){if(!Number.isFinite(t))throw Error("invalid circuit time");if(!valid||t!==previous){previous=t;valid=true;values.fill(1);if(enabled)for(let i=0;i<ids.length;i++){const a=patterns[i],phase=t*4+offsets[i],k=Math.floor(phase),u=phase-k,w=u*u*(3-2*u),j=((k%a.length)+a.length)%a.length;values[i]=a[j]*(1-w)+a[(j+1)%a.length]*w}}return values}
 return {at,select(id,t){const k=ids.indexOf(id);return k<0?1:at(t)[k]},set(on){enabled=!!on;valid=false}}
}
