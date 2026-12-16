// Pure atlas consumer: one texture upload, UV changes only, stable time and frame order.
export function validateAtlas(m){
 if(m?.schema!=="meta-pixel-atlas/1"||m.origin!=="top-left"||!Number.isInteger(m.width)||!Number.isInteger(m.height)||m.width<1||m.height<1||!Array.isArray(m.frames)||!m.frames.length||m.frames.length>128||!Number.isInteger(m.padding)||m.padding<0)throw Error("Invalid META atlas");
 for(const f of m.frames){if(![f.x,f.y,f.w,f.h].every(Number.isInteger)||f.w<1||f.h<1||f.x<m.padding||f.y<m.padding||f.x+f.w+m.padding>m.width||f.y+f.h+m.padding>m.height)throw Error("Atlas frame out of bounds");}
 return m;
}
export function atlasRegion(m,i,{flipY=true,texelCenters=true}={}){
 if(!Number.isInteger(i)||i<0||i>=m.frames.length)throw Error("Frame index out of bounds");
 const f=m.frames[i],d=texelCenters?.5:0;
 return [(f.x+d)/m.width,(flipY?m.height-f.y-f.h+d:f.y+d)/m.height,(f.w-2*d)/m.width,(f.h-2*d)/m.height];
}
export function frameAt(m,t,loop=true){let fps=Number(m.fps)||8;if(fps<=0||!Number.isFinite(t))throw Error("Invalid animation clock");let i=Math.floor(Math.max(t,0)*fps);return loop?i%m.frames.length:Math.min(i,m.frames.length-1);}
export function applyAtlasFrame(m,i,baseUV,out,options){
 if(baseUV===out||baseUV.length!==out.length||baseUV.length%2)throw Error("Separate matching UV buffers required");
 const [x,y,w,h]=atlasRegion(m,i,options);
 for(let j=0;j<baseUV.length;j+=2){out[j]=x+baseUV[j]*w;out[j+1]=y+baseUV[j+1]*h;}return out;
}
// Three geometry must belong to this sprite, not other independent instances.
// All matching color/data atlases use the same geometry UV and flipY convention.
export function attachAtlasPlayer(geometry,m,options={}){
 validateAtlas(m);const uv=geometry.getAttribute("uv");if(!uv||uv.itemSize!==2||uv.isInterleavedBufferAttribute)throw Error("Non-interleaved UV attribute required");
 const base=new Float32Array(uv.array);let last=-1;
 const setFrame=i=>{if(i!==last){applyAtlasFrame(m,i,base,uv.array,options);uv.needsUpdate=true;last=i;}};
 return {setFrame,update(t){setFrame(frameAt(m,t,options.loop!==false));},dispose(){uv.array.set(base);uv.needsUpdate=true;last=-1;}};
}
