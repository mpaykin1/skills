// Original META guard, scoped to exact RGBA8 DataTexture with no distinct Source aliases.
export function resizeRGBA8DataTexture(texture,data,width,height,{sourceTextures,rgbaFormat,unsignedByteType,maxTextureSize=16384}={}){
 if(!texture?.isDataTexture||!texture.source||texture.source.data!==texture.image||!texture.image||!Array.isArray(sourceTextures)||new Set(sourceTextures).size!==1||sourceTextures[0]!==texture)throw Error('unique Source allocation ownership not established; enumerate aliases');
 if(texture.format!==rgbaFormat||texture.type!==unsignedByteType||!(data instanceof Uint8Array)||!Number.isSafeInteger(maxTextureSize)||maxTextureSize<=0||!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<=0||height<=0||width>maxTextureSize||height>maxTextureSize||!Number.isSafeInteger(width*height*4)||data.length!==width*height*4||texture.mipmaps?.length)throw Error('unverified extent, format, or explicit mip chain');
 const changed=texture.image.width!==width||texture.image.height!==height;
 // Only a demonstrated unique source allocation can use this identity-preserving lifecycle.
 if(changed)texture.dispose();
 texture.image={data,width,height};texture.needsUpdate=true;
 return{texture,source:texture.source,resized:changed};
}
