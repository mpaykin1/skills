const fs=require('fs'),path=require('path');
const dir=process.argv[2]||__dirname;
const sdk=process.argv[3]||path.join(__dirname,'basis-official');
(async()=>{const B=await require(path.join(sdk,'basis_encoder.js'))({wasmBinary:fs.readFileSync(path.join(sdk,'basis_encoder.wasm'))});B.initializeBasis();
const w=512,h=256,rgba=new Uint8Array(w*h*4),craters=[];let seed=76321;const r=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
for(let i=0;i<88;i++)craters.push([r(),.05+r()*.9,.008+Math.pow(r(),2)*.072,.012+r()*.08]);
for(let y=0;y<h;y++)for(let x=0;x<w;x++){const u=x/w,v=y/h;let lum=.88+.035*Math.sin(u*Math.PI*10+Math.sin(v*8))+.025*Math.sin(u*Math.PI*30+v*17)+.015*Math.sin(u*Math.PI*94+v*64);for(const [a,b,s,k] of craters){const dx=Math.min(Math.abs(u-a),1-Math.abs(u-a))*2,dy=v-b,t=Math.hypot(dx,dy)/s;if(t<1.4){lum-=k*Math.exp(-t*t*3);lum+=k*.55*Math.exp(-Math.pow((t-1)*9,2));}}const i=(y*w+x)*4,c=Math.round(Math.max(.68,Math.min(1,lum))*255);rgba.set([c,c,c,255],i);}
const enc=new B.BasisEncoder();enc.setSliceSourceImage(0,rgba,w,h,false);enc.setUASTC(false);enc.setQualityLevel(220);enc.setCompressionLevel(2);enc.setPerceptual(true);enc.setCheckForAlpha(false);enc.setMipGen(false);const out=new Uint8Array(w*h*8),size=enc.encode(out);enc.delete();if(!size)throw Error('encode failed');
const bytes=Buffer.from(out.subarray(0,size));fs.writeFileSync(path.join(dir,'moon.basis.b64'),bytes.toString('base64')+'\n');
const D=await require(path.join(sdk,'basis_transcoder.js'))({wasmBinary:fs.readFileSync(path.join(sdk,'basis_transcoder.wasm'))});D.initializeBasis();const f=new D.BasisFile(bytes);if(!f.startTranscoding())throw Error('transcode');const n=f.getImageTranscodedSizeInBytes(0,0,13),decoded=new Uint8Array(n);if(!f.transcodeImage(decoded,0,0,13,0,0))throw Error('rgba transcode');let se=0;for(let i=0;i<rgba.length;i+=4)se+=(decoded[i]-rgba[i])**2;f.close();f.delete();console.log(JSON.stringify({w,h,raw:rgba.length,basis:size,rgbaDecoded:n,psnr:10*Math.log10(255**2/(se/(w*h)))}));
})().catch(e=>{console.error(e);process.exitCode=1});
