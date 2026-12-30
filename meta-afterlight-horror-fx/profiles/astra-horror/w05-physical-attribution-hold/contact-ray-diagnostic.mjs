// Source-only diagnostic helpers; no runtime mask, threshold modification or rendering change.
// Original signed shore encoding is range [-2,+2] metres; source contact texture uses RGBA8 LINEAR.
export function sampleWaterContact({bytes,width,height,origin,span},x,z){
 if(!(bytes instanceof Uint8Array)||bytes.length!==width*height*4||width<1||height<1||span.some(v=>!(v>0)))throw Error('actual contact texture contract');
 const u=(x-origin[0])/span[0],v=(z-origin[1])/span[1];
 if(u<0||u>1||v<0||v>1)return [2,2,2];
 const px=u*width-.5,pz=v*height-.5,ix=Math.floor(px),iz=Math.floor(pz),f=px-ix,g=pz-iz;
 const c=(i,j,k)=>(bytes[(Math.max(0,Math.min(height-1,j))*width+Math.max(0,Math.min(width-1,i)))*4+k]/255-.5)*4;
 return [0,1,2].map(k=>(1-g)*((1-f)*c(ix,iz,k)+f*c(ix+1,iz,k))+g*((1-f)*c(ix,iz+1,k)+f*c(ix+1,iz+1,k)));
}
export function signedShoreAt(v,wave,swell=.018){
 const f=Math.max(-1,Math.min(1,wave/swell));
 return f<0?v[1]+(v[0]-v[1])*(-f):v[1]+(v[2]-v[1])*f;
}
// Compare independent facts: source's vertical water domain and camera ray's possible water-surface discard.
// This is a wave-height envelope at fixed source geometry, not native rasterization or shader phase.
export function diagnoseWaterRay(contact,origin,direction,sourcePoint,{level=.225,swell=.018,samples=13,discardThreshold=.004}={}){
 if(direction.length!==3||origin.length!==3||sourcePoint.length!==3||![...direction,...origin,...sourcePoint].every(Number.isFinite)||Math.abs(direction[1])<1e-10||!(swell>0)||!(samples>=2))throw Error('ray input');
 const vertical=sampleWaterContact(contact,sourcePoint[0],sourcePoint[2]);let rayMin=Infinity,rayMax=-Infinity;
 for(let i=0;i<samples;i++){const y=-swell+2*swell*i/(samples-1),t=(level+y-origin[1])/direction[1];if(t<0)throw Error('surface ray behind origin');const q=sampleWaterContact(contact,origin[0]+direction[0]*t,origin[2]+direction[2]*t),s=signedShoreAt(q,y,swell);rayMin=Math.min(rayMin,s);rayMax=Math.max(rayMax,s);}
 return {rayMin,rayMax,possibleDirectFringe:rayMin<discardThreshold,allWaveEnvelopeDiscard:rayMax<discardThreshold,verticalMin:Math.min(...vertical),verticalMax:Math.max(...vertical),sourceVerticallyWet:Math.min(...vertical)>=discardThreshold};
}
