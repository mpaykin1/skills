// Conservative selection only. Baseline must be actual readPixels COLOR_ATTACHMENT1, not a screenshot.
// mask is a conservative projected footprint (including margin) in the exact framebuffer orientation.
export function preflightEmission({rgba,mask,emitter,width,height,allowEmpty=false}){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<=0||height<=0||!(rgba instanceof Float32Array)||!(mask instanceof Uint8Array)||!(emitter instanceof Uint8Array)||rgba.length!==width*height*4||mask.length!==width*height||emitter.length!==mask.length)throw Error('invalid actual emission preflight');
 let count=0,unsafe=0,alpha=0,rgb=0,protectedEmitter=0;
 for(let i=0;i<mask.length;i++){
  if(mask[i]>1||emitter[i]>1)throw Error('mask must be binary');
  if(!mask[i])continue;
  count++;const p=i*4;
  if(!Number.isFinite(rgba[p])||!Number.isFinite(rgba[p+1])||!Number.isFinite(rgba[p+2])||!Number.isFinite(rgba[p+3]))throw Error('nonfinite emission in footprint');
  const a=rgba[p+3]!==1,c=rgba[p]!==0||rgba[p+1]!==0||rgba[p+2]!==0,e=emitter[i]!==0;
  if(a)alpha++;if(c)rgb++;if(e)protectedEmitter++;if(a||c||e)unsafe++;
 }
 return {accepted:(allowEmpty||count>0)&&unsafe===0,count,unsafe,alpha,rgb,protectedEmitter,empty:count===0};
}
