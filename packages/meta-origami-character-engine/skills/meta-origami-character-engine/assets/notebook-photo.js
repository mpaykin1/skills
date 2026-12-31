// Owner-authorized notebook photograph, preserved exact JPEG bytes.
// Texture sampling only; source photo is embedded in the authorized Origami5 demo.
const photoData='data:image/jpeg;base64,__NOTEBOOK_PHOTO_BASE64__';
let sourcePhoto=null;
export async function prepareNotebookPhoto(){
 if(sourcePhoto)return true;
 return new Promise(resolve=>{let im=new Image(),done=false;
  const finish=(ok)=>{if(done)return;done=true;clearTimeout(timer);if(ok)sourcePhoto=im;resolve(ok)};
  const timer=setTimeout(()=>finish(false),5000);
  im.onload=()=>finish(im.naturalWidth===1152&&im.naturalHeight===1536);
  im.onerror=()=>finish(false);im.src=photoData;
 });
}
export function notebookPhotoReady(){return !!sourcePhoto}
export function photoNotebookCanvas(ctx,seed=1){
 if(!sourcePhoto)return false;
 // Real page cropping at texture sampling, rotated to upright handwriting.
 // Source page top is a real continuous square, no reconstructed or copied handwriting.
 const W=1024,r=Math.abs(seed)%5,size=688,sx=182+r*24,sy=9+r*3;
 ctx.save();ctx.translate(0,W);ctx.rotate(-Math.PI/2);
 ctx.globalAlpha=.97;ctx.drawImage(sourcePhoto,sx,sy,size,size,0,0,W,W);
 ctx.restore();return true;
}
