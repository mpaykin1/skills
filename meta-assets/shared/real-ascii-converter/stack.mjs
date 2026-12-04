// Render-only adapter: authored RGBA slices, local XYZ, no physics or animation ownership.
export function stackFrame(slices,{pixel=1,spacing=pixel,alphaMin=128,maxPoints=1000000}={}) {
 if(!Array.isArray(slices)||!slices.length||![pixel,spacing].every(v=>Number.isFinite(v)&&v>0)||!Number.isInteger(maxPoints)||maxPoints<1||!Number.isInteger(alphaMin)||alphaMin<1||alphaMin>255) throw new RangeError('Invalid stack options');
 const {width:w,height:h}=slices[0];
 if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||h<1||!Number.isSafeInteger(w*h*4)) throw new RangeError('Invalid dimensions');
 const pos=[],tone=[];
 for(let z=0;z<slices.length;z++){
 const s=slices[z]; if(s.width!==w||s.height!==h||!(s.data instanceof Uint8Array||s.data instanceof Uint8ClampedArray)||s.data.length!==w*h*4) throw new RangeError('Invalid slice');
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const i=(y*w+x)*4;if(s.data[i+3]<alphaMin)continue;
 if(tone.length>=maxPoints)throw new RangeError('Point budget exceeded');
 pos.push((x-(w-1)/2)*pixel,z*spacing,((h-1)/2-y)*pixel);
 tone.push(Math.round(.2126*s.data[i]+.7152*s.data[i+1]+.0722*s.data[i+2]));
 }}return {positions:Float32Array.from(pos),luminance:Uint8Array.from(tone)};
}
// Authored frame durations; caller owns elapsed simulation time and root transform.
export function frameIndex(durations,elapsed,loop=true){
 if(!Array.isArray(durations)||!durations.length||durations.some(v=>!Number.isFinite(v)||v<=0)||!Number.isFinite(elapsed))throw new RangeError('Invalid timeline');
 const total=durations.reduce((a,b)=>a+b,0);if(!Number.isFinite(total))throw new RangeError('Invalid duration');
 let t=Math.max(0,elapsed);if(loop)t%=total;else if(t>=total)return durations.length-1;
 for(let i=0;i<durations.length;i++){if(t<durations[i])return i;t-=durations[i];}return durations.length-1;
}
