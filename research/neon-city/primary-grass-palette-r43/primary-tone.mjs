// Exact alpha-preserving primary grass palette derived from the existing source raster/shade.
export function primaryToneTexture(src,variant){
 const data=src.data.slice(),shade=src.colorFactors,w=src.width,h=src.height;
 if(!(data instanceof Uint8Array)||data.length!==w*h*4||!shade||shade.length!==w*h)throw Error('primary grass source texture');
 // Muted wet olive / green / old ochre, with seed-specific root and tip palettes.
 const palettes=[[[39,56,22],[116,133,63]],[[43,63,27],[124,146,73]],[[54,61,25],[159,144,72]],[[38,53,26],[103,131,67]]],p=palettes[variant];
 if(!p)throw Error('primary grass palette');
 let alphaChanged=0,rgbChanged=0,visible=0,minShade=Infinity,maxShade=-Infinity;
 for(let i=0;i<w*h;i++){
  const k=i*4;if(data[k+3]===0)continue;visible++;
  const x=(i%w+.5)/w,y=(Math.floor(i/w)+.5)/h,t=y*y*(3-2*y),v=shade[i];if(!Number.isFinite(v))throw Error('primary shade');
  minShade=Math.min(minShade,v);maxShade=Math.max(maxShade,v);
  const light=Math.max(.52,Math.min(1.34,v)),striation=.94+.085*Math.sin(x*117.1+y*7.4+variant*1.3),dry=.91+.11*Math.sin(x*31.7+variant*4.1);
  for(let c=0;c<3;c++){const a=p[0][c]+(p[1][c]-p[0][c])*t,kc=c===0?dry:c===1?2-dry:1;data[k+c]=Math.max(0,Math.min(255,Math.round(a*light*striation*kc)));}
  if(data[k]!==src.data[k]||data[k+1]!==src.data[k+1]||data[k+2]!==src.data[k+2])rgbChanged++;
 }
 for(let i=3;i<data.length;i+=4)if(data[i]!==src.data[i])alphaChanged++;
 if(alphaChanged)throw Error('primary alpha changed');
 return {width:w,height:h,data,stats:{variant,width:w,height:h,visible,rgbChanged,alphaChanged,minShade,maxShade,bytes:data.byteLength}};
}

// Same existing RGBA8 texture, matching actual original initialization unpack state.
// No per-frame work. Call only where every other consumer is explicitly RGB/alpha independent.
export function updateExistingRGBA8(gl,texture,src,sourceUnpack,independent){
 if(independent!==true||!texture||!(src.data instanceof Uint8Array)||!Number.isSafeInteger(src.width)||!Number.isSafeInteger(src.height)||src.width<=0||src.height<=0||src.data.length!==src.width*src.height*4)throw Error('invalid shared texture update');
 const keys=[gl.UNPACK_ALIGNMENT,gl.UNPACK_FLIP_Y_WEBGL,gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.UNPACK_ROW_LENGTH,gl.UNPACK_SKIP_ROWS,gl.UNPACK_SKIP_PIXELS,gl.UNPACK_IMAGE_HEIGHT,gl.UNPACK_SKIP_IMAGES];
 if(!Array.isArray(sourceUnpack)||sourceUnpack.length!==keys.length)throw Error('missing original unpack state');
 const active=gl.getParameter(gl.ACTIVE_TEXTURE),binding=gl.getParameter(gl.TEXTURE_BINDING_2D),prior=keys.map(k=>gl.getParameter(k));
 try{
  keys.forEach((k,i)=>gl.pixelStorei(k,sourceUnpack[i]));gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,src.width,src.height,gl.RGBA,gl.UNSIGNED_BYTE,src.data);gl.generateMipmap(gl.TEXTURE_2D);
 }finally{
  keys.forEach((k,i)=>gl.pixelStorei(k,prior[i]));gl.activeTexture(active);gl.bindTexture(gl.TEXTURE_2D,binding);
 }
}
