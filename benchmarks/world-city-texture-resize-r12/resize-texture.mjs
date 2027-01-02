// Preserve a live DataTexture object and its material references while reallocating immutable GPU storage.
export function upgradeRGBA8(texture,bytes,width,height){
 if(!texture||typeof texture.dispose!=='function'||!texture.image||!(texture.image.data instanceof Uint8Array)||!(bytes instanceof Uint8Array)||!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width>8192||height>8192||bytes.length!==4*width*height)throw Error('RGBA8 texture upgrade contract');
 const previous=texture.image;
 if(!Number.isSafeInteger(previous.width)||!Number.isSafeInteger(previous.height)||previous.width<1||previous.height<1||previous.data.length!==4*previous.width*previous.height)throw Error('prior texture contract');
 const resized=previous.width!==width||previous.height!==height;
 // Three.js dispose before replacement invalidates WebGLTexture and cached immutable storage.
 if(resized)texture.dispose();
 texture.image={data:bytes,width,height};texture.needsUpdate=true;
 return {texture,resized,previousWidth:previous.width,previousHeight:previous.height,width,height};
}
