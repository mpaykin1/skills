import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {decodeProfile,subsetProfile,matchBand,ALGORITHM_VERSION} from '@ascii-fx/core';
const here=path.dirname(fileURLToPath(import.meta.url));
const dir=process.argv[2]||here;
const input=process.argv[3]||path.join(here,'ascii-fx-default.asciip');
const src=decodeProfile(fs.readFileSync(input));
const chars=Array.from(' .,:;-=+*#%@|/\\_!()xXoO<>');
const p=subsetProfile(src,chars);
const n=768,sw=n*8,reduced=new Uint8Array(sw*8*4);
for(let c=0;c<n;c++)for(let y=0;y<8;y++)for(let x=0;x<8;x++){
 const bit=Math.floor(y*3/8)*3+Math.floor(x*3/8);
 const v=c<512?(((c>>bit)&1)*255):c-512;
 const j=(y*sw+c*8+x)*4;reduced.set([v,v,v,255],j);
}
const result=matchBand(reduced,n,1,{profile:p,color:'mono',alpha:'ignore',foreground:[255,255,255],background:[0,0,0]});
const lut=Uint8Array.from(result.glyphIds);
if(lut.some(i=>i>=p.glyphCount)||new Set(lut.subarray(0,512)).size<8)throw Error('insufficient structural choices');
const a=p.atlas,w=a.cellWidth,h=a.cellHeight,cols=p.glyphCount,packed=new Uint8Array(w*h*cols);
for(let i=0;i<cols;i++)for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const sx=(i%a.columns)*a.pitchWidth+a.padding+x,sy=Math.floor(i/a.columns)*a.pitchHeight+a.padding+y;
 packed[y*w*cols+i*w+x]=a.data[sy*a.width+sx];
}
const out={algorithm:ALGORITHM_VERSION,adaptation:'3x3 binary patterns expanded to 8x8; flat ramp exact matcher; GPU lookup approximate for live scenes',glyphs:p.glyphs,width:w*cols,height:h,cellWidth:w,cellHeight:h,atlas:Buffer.from(packed).toString('base64'),lut:Buffer.from(lut).toString('base64'),sourceProfile:src.fingerprint};
fs.writeFileSync(path.join(dir,'ascii-fx-lut.json'),JSON.stringify(out));
console.log(JSON.stringify({glyphs:p.glyphCount,patternChoices:new Set(lut.subarray(0,512)).size,flatChoices:new Set(lut.subarray(512)).size,algorithm:ALGORITHM_VERSION,atlasBytes:packed.length,lutBytes:lut.length,profile:src.metadata}));
