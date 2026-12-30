// Owner-authorized asset route. No model, textures, private source, or motion supplied.
import {createHash} from 'node:crypto';
const sha = b => createHash('sha256').update(b).digest('hex');
export function verifyTriangleCycles(src,dst) {
 if(src.length!==dst.length || src.length%3) throw Error('triangle count');
 const hist=[0,0,0];
 for(let i=0;i<src.length;i+=3){let k=0;while(k<3&&![0,1,2].every(j=>src[i+j]===dst[i+(j+k)%3]))k++;if(k===3)throw Error('triangle winding or connectivity');hist[k]++;}
 return hist;
}
export function verifyProtectedBytes(before,after,keys) {
 for(const key of keys){if(!before[key]||!after[key]||sha(before[key])!==sha(after[key]))throw Error('protected stream '+key);}
 return true;
}
export function validateLocalMaterialMask(mask,protectedMask,oldRGB,newRGB) {
 if(oldRGB.length!==3*mask.length||oldRGB.length!==newRGB.length||protectedMask.length!==mask.length)throw Error('mask shape');
 let untouched=0,edited=0;
 for(let i=0;i<mask.length;i++) {
  if(!Number.isFinite(mask[i])||mask[i]<0||mask[i]>1)throw Error('mask range');
  if(protectedMask[i]&&mask[i]!==0)throw Error('protected region');
  const differs=[0,1,2].some(c=>oldRGB[i*3+c]!==newRGB[i*3+c]);
  if(mask[i]===0){if(differs)throw Error('untargeted texel altered');untouched++;}
  else if(differs)edited++;
 }
 return{untouched,edited};
}
export function acceptNativePairGate(rows,{minMaskedSSIM=.995,maxMaskedMAE=.5}={}) {
 if(!rows.length)throw Error('missing render proofs');
 for(const row of rows){if(!Number.isFinite(row.maskedSSIM)||!Number.isFinite(row.maskedMAE_RGB255))throw Error('non-finite metrics');if(row.maskedSSIM<minMaskedSSIM||row.maskedMAE_RGB255>maxMaskedMAE)throw Error('native visual gate');}
 return true;
}
export function verifyDonorMotion(source,candidate,{channels,sourceLicense}) {
 if(!sourceLicense||!channels?.length) throw Error('unverified donor rights/channel mapping');
 verifyProtectedBytes(source,candidate,channels);
 return true; // Only verified mapped channel bytes; NOT anatomical rig, contact, locomotion, or collision proof.
}
export function checkTransport({sourceRGBA,decodedRGBA,nativePairHashes,networkRequests,errors,completeBytes}) {
 if(!Buffer.from(sourceRGBA).equals(Buffer.from(decodedRGBA)))throw Error('image pixels differ');
 if(!nativePairHashes.length||nativePairHashes.some(x=>x.length!==2||x[0]!==x[1]))throw Error('native transport mismatch');
 if(networkRequests!==0||errors!==0||!Number.isSafeInteger(completeBytes)||completeBytes<=0)throw Error('transport startup');
 return{completeBytes,under500k:completeBytes<500000};
}
